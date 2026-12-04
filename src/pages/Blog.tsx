
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CalendarDays, Clock } from 'lucide-react';
import { fetchBlogPosts } from '@/lib/api';
import { blogReadingTime } from '@/types/db';
import { formatDate } from '@/lib/format';
import type { BlogPost } from '@/types/db';
import Spinner from '@/components/Spinner';
import EmptyState from '@/components/EmptyState';

// Category-based fallback images
const blogFallbackImages: Record<string, string> = {
  Technology:
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&auto=format&fit=crop&q=80',

  Programming:
    'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=900&auto=format&fit=crop&q=80',

  Education:
    'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=900&auto=format&fit=crop&q=80',

  Learning:
    'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=900&auto=format&fit=crop&q=80',

  Career:
    'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop&q=80',

  Business:
    'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=900&auto=format&fit=crop&q=80',

  Skills:
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&auto=format&fit=crop&q=80',
};

const defaultBlogImage =
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900&auto=format&fit=crop&q=80';

// Get existing cover image or category-based fallback
function getBlogImage(post: BlogPost) {
  return post.cover_image || blogFallbackImages[post.category] || defaultBlogImage;
}

export default function Blog() {
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    fetchBlogPosts()
      .then(setPosts)
      .catch((err) => {
        setError(err.message);
        setPosts([]);
      });
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set((posts ?? []).map((p) => p.category)))],
    [posts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return (posts ?? [])
      .filter((p) => (category === 'All' ? true : p.category === category))
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q)
      );
  }, [posts, query, category]);

  if (posts === null) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Spinner className="mx-auto h-8 w-8" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <p className="text-center text-sm text-error">{error}</p>
      </div>
    );
  }

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">

      {/* Blog Header */}
      <section className="text-center">
        <span className="badge mx-auto bg-sage-light text-forest">
          Blog
        </span>

        <h1 className="mt-4 text-3xl font-semibold text-charcoal sm:text-4xl">
          Ideas from the SkillBridge community
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-charcoal-soft">
          Teaching tips, learning strategies, and stories from students who
          trade skills every week.
        </p>
      </section>

      {/* Search and Categories */}
      <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">

        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />

          <input
            className="input-field pl-10"
            placeholder="Search articles..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={
                'badge transition-colors ' +
                (category === c
                  ? 'bg-forest text-white'
                  : 'bg-sage-light text-forest hover:bg-mint/60')
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Blog Posts */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No articles found"
          description="Try a different search or category."
        />
      ) : (
        <>
          {/* Featured Blog */}
          <Link
            to={'/blog/' + featured.slug}
            className="card mt-8 block overflow-hidden transition-shadow hover:shadow-lg"
          >
            <div className="grid md:grid-cols-2">

              <div className="p-6 sm:p-8">
                <span className="badge bg-sage-light text-forest">
                  {featured.category}
                </span>

                <h2 className="mt-3 text-xl font-semibold text-charcoal [overflow-wrap:anywhere] sm:text-2xl">
                  {featured.title}
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
                  {featured.excerpt}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-charcoal-muted">

                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(featured.published_at ?? featured.created_at)}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {blogReadingTime(featured.content)}
                  </span>

                </div>
              </div>

              {/* Featured Blog Image */}
              <div className="relative min-h-48 bg-mint/30">
                <img
                  src={getBlogImage(featured)}
                  alt={featured.title}
                  loading="eager"
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = defaultBlogImage;
                  }}
                />
              </div>

            </div>
          </Link>

          {/* Remaining Blog Cards */}
          {rest.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

              {rest.map((p) => (
                <Link
                  key={p.id}
                  to={'/blog/' + p.slug}
                  className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-lg"
                >

                  {/* Blog Image */}
                  <div className="relative h-40 bg-mint/30 overflow-hidden">
                    <img
                      src={getBlogImage(p)}
                      alt={p.title}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = defaultBlogImage;
                      }}
                    />
                  </div>

                  {/* Blog Information */}
                  <div className="flex min-w-0 flex-1 flex-col p-5">

                    <span className="badge bg-sage-light text-forest">
                      {p.category}
                    </span>

                    <h3 className="mt-2.5 font-semibold text-charcoal [overflow-wrap:anywhere]">
                      {p.title}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-charcoal-soft">
                      {p.excerpt}
                    </p>

                    <div className="mt-auto flex items-center gap-3 pt-3 text-xs text-charcoal-muted">

                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(p.published_at ?? p.created_at)}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {blogReadingTime(p.content)}
                      </span>

                    </div>
                  </div>

                </Link>
              ))}

            </div>
          )}
        </>
      )}
    </div>
  );
}
