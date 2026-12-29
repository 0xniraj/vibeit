import { Link, useParams } from 'react-router';
import { parseMarkdown } from '../lib/markdown.js';
import AppShell from '../components/AppShell.jsx';
import MarkdownView from '../components/MarkdownView.jsx';

const rawPosts = import.meta.glob('../content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const POSTS = Object.entries(rawPosts)
  .map(([path, raw]) => {
    const slug = path.split('/').pop().replace(/\.md$/, '');
    const { meta, blocks } = parseMarkdown(raw);
    return {
      slug,
      title: meta.title || slug,
      date: meta.date || '',
      summary: meta.summary || '',
      blocks,
    };
  })
  .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

export default function BlogPage() {
  const { slug } = useParams();

  if (slug) {
    const post = POSTS.find((entry) => entry.slug === slug);

    if (!post) {
      return (
        <AppShell title="Blog">
          <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
            <div className="card-flat stripes flex flex-col items-start gap-4 border-dashed p-6 sm:p-8">
              <span className="label">Blog</span>
              <h1 className="headline text-[24px] text-[var(--ink)]">Post not found</h1>
              <p className="m-0 text-[14px] leading-[1.5] text-[var(--ink-2)]">
                There is no blog post at this address.
              </p>
              <Link to="/blog" className="btn btn-secondary min-h-[44px]">
                &larr; All posts
              </Link>
            </div>
          </div>
        </AppShell>
      );
    }

    return (
      <AppShell title="Blog">
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex items-center justify-between gap-3">
            <Link to="/blog" className="btn btn-secondary min-h-[44px]">
              &larr; All posts
            </Link>
            {post.date && (
              <time className="font-mono text-[12px] tabular-nums text-[var(--ink-3)]">
                {post.date}
              </time>
            )}
          </div>

          <article className="card flex flex-col gap-6 p-5 sm:p-8">
            <header className="flex flex-col gap-2 border-b border-[var(--line-soft)] pb-5">
              <h1 className="display text-[28px] leading-[1.1] text-[var(--ink)] sm:text-[34px]">
                {post.title}
              </h1>
              {post.summary && (
                <p className="m-0 text-[15px] leading-[1.5] text-[var(--ink-2)]">
                  {post.summary}
                </p>
              )}
            </header>

            <MarkdownView blocks={post.blocks} />
          </article>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Blog">
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex items-center gap-3">
          <h1 className="headline text-[22px] text-[var(--ink)] sm:text-[24px]">Blog</h1>
          <span aria-hidden="true" className="h-px flex-1 bg-[var(--edge)]" />
        </div>

        {POSTS.length === 0 ? (
          <div className="card-flat stripes border-dashed p-6 text-[14px] text-[var(--ink-2)]">
            No posts yet.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {POSTS.map((post) => (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                className="card press group flex flex-col gap-2 p-5 text-left text-[var(--ink)] no-underline sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[12px] tabular-nums text-[var(--ink-3)]">
                    {post.date || 'Post'}
                  </span>
                  <span
                    aria-hidden="true"
                    className="icon-box h-8 w-8 text-[13px] font-semibold group-hover:-rotate-6"
                  >
                    &rarr;
                  </span>
                </div>
                <h2 className="headline text-[20px] text-[var(--ink)] sm:text-[22px]">
                  {post.title}
                </h2>
                {post.summary && (
                  <p className="m-0 text-[14px] leading-[1.5] text-[var(--ink-2)]">
                    {post.summary}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}

        <div>
          <Link to="/" className="btn btn-secondary min-h-[44px]">
            &larr; Back to Vibeit
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
