import { Link } from 'react-router';
import AppShell from '../components/AppShell.jsx';

const SECTIONS = [
  {
    title: 'Anonymous voting',
    body: 'When you vote on a quote, Supabase creates an anonymous session ID stored in your browser so you get one vote per quote version. Only combined upvote and downvote totals are shown publicly. You can reset your browser session anytime by clearing site data.',
  },
  {
    title: 'Private feedback',
    body: 'Messages submitted on the Feedback page (plus an optional name) are stored privately in Supabase with insert-only access for visitors. Feedback is read only by the site owner and is never published publicly.',
  },
  {
    title: 'Original quotes and parody',
    body: 'Quotes on the Motivate side are real historical lines with source references. Lines on the Demotivate side (both Honest and Funny) are original modern parodies clearly labeled "Parody, after [author]" and are never presented as the author\'s real words.',
  },
  {
    title: 'AI-made author portraits',
    body: 'Author portraits on Vibeit are stylized 3D illustrations inspired by historical likenesses, generated with AI image tools rather than archival photographs.',
  },
  {
    title: 'Hosting & cookies',
    body: 'Vibeit is hosted on Vercel with Supabase providing anonymous voting and private feedback storage. Vibeit runs no ads and uses no third-party tracking cookies.',
  },
];

export default function TermsPage() {
  return (
    <AppShell title="Terms & Privacy">
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex items-center gap-3">
          <h1 className="headline text-[22px] text-[var(--ink)] sm:text-[24px]">
            Terms &amp; Privacy
          </h1>
          <span aria-hidden="true" className="h-px flex-1 bg-[var(--edge)]" />
        </div>

        <p className="m-0 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface-2)] px-4 py-3 text-[13px] text-[var(--ink-2)]">
          Draft for owner review &mdash; plain-English summary, not formal legal advice.
        </p>

        <div className="card divide-y divide-[var(--line-soft)] px-5 py-2 sm:px-7 sm:py-3">
          {SECTIONS.map((section) => (
            <section key={section.title} className="py-4 sm:py-5">
              <h2 className="headline text-[17px] text-[var(--ink)]">{section.title}</h2>
              <p className="mt-2 mb-0 text-[14px] leading-[1.6] text-[var(--ink-2)]">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div>
          <Link to="/" className="btn btn-secondary min-h-[44px]">
            &larr; Back to Vibeit
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
