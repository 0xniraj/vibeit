import { useCallback, useEffect, useRef, useState } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  supabaseConfigError,
} from '../lib/supabase.js';

const VALID_VERSIONS = new Set(['original', 'honest', 'funny']);

export const voteKeyOf = (quoteId, version) => `${quoteId}:${version}`;

function formatVoteError(err, fallback) {
  const code = err?.code;
  const message = String(err?.message ?? '');
  if (
    code === 'anonymous_provider_disabled' ||
    /anonymous sign-ins are disabled/i.test(message)
  ) {
    return 'Anonymous Sign-Ins is disabled in Supabase (Authentication → Sign In / Providers).';
  }
  if (code === 'PGRST202' || code === '42P01') {
    return 'Voting database table is missing. Run 001_quote_votes.sql in Supabase SQL Editor.';
  }
  return fallback;
}

function applyVoteDelta(prevTotals, key, fromVote, toVote) {
  const current = prevTotals[key] ?? { upvotes: 0, downvotes: 0 };
  let upvotes = current.upvotes;
  let downvotes = current.downvotes;

  if (fromVote === 1) upvotes -= 1;
  if (fromVote === -1) downvotes -= 1;
  if (toVote === 1) upvotes += 1;
  if (toVote === -1) downvotes += 1;

  return {
    ...prevTotals,
    [key]: {
      upvotes: Math.max(0, upvotes),
      downvotes: Math.max(0, downvotes),
    },
  };
}

export function useQuoteVotes() {
  const [totals, setTotals] = useState({});
  const [myVotes, setMyVotes] = useState({});
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [savingKey, setSavingKey] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState(supabaseConfigError);

  const myVotesRef = useRef({});
  const inFlightRef = useRef(new Set());
  const mutatedKeysRef = useRef(new Set());
  const authPromiseRef = useRef(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    async function loadInitialVotes() {
      try {
        const [{ data: totalRows, error: totalsError }, { data: sessionData, error: sessionError }] =
          await Promise.all([
            supabase.rpc('get_quote_vote_totals'),
            supabase.auth.getSession(),
          ]);

        if (cancelled) return;
        if (totalsError) throw totalsError;
        if (sessionError) throw sessionError;

        const nextTotals = {};
        for (const row of totalRows ?? []) {
          const key = voteKeyOf(row.quote_id, row.version);
          nextTotals[key] = {
            upvotes: Number(row.upvotes) || 0,
            downvotes: Number(row.downvotes) || 0,
          };
        }

        setTotals((prev) => {
          const merged = { ...prev };
          for (const [key, value] of Object.entries(nextTotals)) {
            if (!inFlightRef.current.has(key) && !mutatedKeysRef.current.has(key)) {
              merged[key] = value;
            }
          }
          return merged;
        });

        // Do not create an anonymous user on page load; only fetch existing votes.
        if (sessionData?.session?.user?.id) {
          const { data: ownRows, error: ownError } = await supabase
            .from('quote_votes')
            .select('quote_id, version, vote');

          if (cancelled) return;
          if (ownError) throw ownError;

          const nextMyVotes = {};
          for (const row of ownRows ?? []) {
            if (row.vote === 1 || row.vote === -1) {
              nextMyVotes[voteKeyOf(row.quote_id, row.version)] = row.vote;
            }
          }

          setMyVotes((prev) => {
            const merged = { ...prev };
            for (const [key, value] of Object.entries(nextMyVotes)) {
              if (!inFlightRef.current.has(key) && !mutatedKeysRef.current.has(key)) {
                merged[key] = value;
              }
            }
            myVotesRef.current = merged;
            return merged;
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(formatVoteError(err, 'Could not load vote counts right now.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialVotes();

    return () => {
      cancelled = true;
    };
  }, []);

  const ensureUserId = useCallback(() => {
    if (!authPromiseRef.current) {
      authPromiseRef.current = (async () => {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (sessionData?.session?.user?.id) {
          return sessionData.session.user.id;
        }
        const { data: signInData, error: signInError } = await supabase.auth.signInAnonymously();
        if (signInError) throw signInError;
        const userId = signInData?.user?.id ?? signInData?.session?.user?.id;
        if (!userId) {
          throw new Error('Anonymous sign-in did not return a user ID.');
        }
        return userId;
      })().finally(() => {
        authPromiseRef.current = null;
      });
    }
    return authPromiseRef.current;
  }, []);

  const castVote = useCallback(
    async (quoteId, version, direction) => {
      if ((direction !== 1 && direction !== -1) || !VALID_VERSIONS.has(version)) {
        return;
      }

      if (!isSupabaseConfigured || !supabase) {
        if (supabaseConfigError) {
          setError(supabaseConfigError);
        } else {
          setStatusMessage("Voting isn't connected yet. Add Supabase keys to .env.local.");
        }
        return;
      }

      const key = voteKeyOf(quoteId, version);
      if (inFlightRef.current.has(key)) {
        return;
      }

      inFlightRef.current.add(key);
      setSavingKey(key);
      setError(null);
      setStatusMessage('');

      let didOptimisticUpdate = false;
      let wasPreviouslyMutated = false;
      let prevVote = 0;
      let nextVote = 0;

      try {
        const userId = await ensureUserId();

        prevVote = myVotesRef.current[key] ?? 0;
        nextVote = prevVote === direction ? 0 : direction;

        const optimisticVotes = { ...myVotesRef.current };
        if (nextVote === 0) {
          delete optimisticVotes[key];
        } else {
          optimisticVotes[key] = nextVote;
        }
        myVotesRef.current = optimisticVotes;
        wasPreviouslyMutated = mutatedKeysRef.current.has(key);
        mutatedKeysRef.current.add(key);
        setMyVotes(optimisticVotes);
        setTotals((prev) => applyVoteDelta(prev, key, prevVote, nextVote));
        didOptimisticUpdate = true;

        if (nextVote === 0) {
          const { error: deleteError } = await supabase
            .from('quote_votes')
            .delete()
            .eq('user_id', userId)
            .eq('quote_id', quoteId)
            .eq('version', version);
          if (deleteError) throw deleteError;
          setStatusMessage('Vote removed.');
        } else {
          const { error: upsertError } = await supabase
            .from('quote_votes')
            .upsert(
              {
                user_id: userId,
                quote_id: quoteId,
                version,
                vote: nextVote,
              },
              { onConflict: 'user_id,quote_id,version' }
            );
          if (upsertError) throw upsertError;
          setStatusMessage(
            nextVote === 1 ? 'Upvoted this version.' : 'Downvoted this version.'
          );
        }
      } catch (err) {
        if (didOptimisticUpdate) {
          const rolledBackVotes = { ...myVotesRef.current };
          if (prevVote === 0) {
            delete rolledBackVotes[key];
          } else {
            rolledBackVotes[key] = prevVote;
          }
          myVotesRef.current = rolledBackVotes;
          if (!wasPreviouslyMutated) {
            mutatedKeysRef.current.delete(key);
          }
          setMyVotes(rolledBackVotes);
          setTotals((prev) => applyVoteDelta(prev, key, nextVote, prevVote));
        }
        setError(formatVoteError(err, 'Could not save your vote. Please try again.'));
      } finally {
        inFlightRef.current.delete(key);
        setSavingKey((curr) =>
          curr === key ? (inFlightRef.current.values().next().value ?? null) : curr
        );
      }
    },
    [ensureUserId]
  );

  return {
    totals,
    myVotes,
    loading,
    savingKey,
    statusMessage,
    error,
    isConfigured: isSupabaseConfigured,
    castVote,
  };
}
