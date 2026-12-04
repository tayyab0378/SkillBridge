
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock } from 'lucide-react';
import { fetchBlogPost } from '@/lib/api';
import { blogReadingTime } from '@/types/db';
import { formatDate } from '@/lib/format';
import type { BlogPost } from '@/types/db';
import Spinner from '@/components/Spinner';

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null | 'missing'>(null);

  useEffect(() => {
    if (!slug) return;
    fetchBlogPost(slug)
      .then((p) => setPost(p ?? 'missing'))
      .catch(() => setPost('missing'));
  }, [slug]);

  if (post === null) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Spinner className="mx-auto h-8 w-8" />
      </div>
    );
  }
  if (post === 'missing') {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold text-charcoal">Article not found</h1>
        <p className="mt-2 text-sm text-charcoal-soft">This article may have been unpublished.</p>
        <Link to="/blog" className="btn-primary mt-6">Back to blog</Link>
      </div>
    );
  }

  const paragraphs = post.content.split('\n').filter((p) => p.trim().length > 0);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <Link to="/blog" className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline">
        <ArrowLeft className="h-4 w-4" /> All articles
      </Link>
      <article className="mt-6">
        <span className="badge bg-sage-light text-forest">{post.category}</span>
        <h1 className="mt-4 text-3xl font-semibold leading-tight text-charcoal [overflow-wrap:anywhere] sm:text-4xl">{post.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-charcoal-muted">
          <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {formatDate(post.published_at ?? post.created_at)}</span>
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {blogReadingTime(post.content)}</span>
          {post.author && <span>By {post.author.full_name}</span>}
        </div>
        {post.cover_image && (
          <div className="mt-8 overflow-hidden rounded-2xl bg-mint/30">
            <img src={post.cover_image} alt="" className="w-full object-cover" />
          </div>
        )}
        <div className="mt-8 space-y-5">
          {paragraphs.map((p, i) => (
            <p key={i} className="text-base leading-relaxed text-charcoal-soft [overflow-wrap:anywhere]">{p}</p>
          ))}
        </div>
      </article>
    </div>
  );
}
