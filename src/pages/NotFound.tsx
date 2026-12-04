
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sage-light text-forest">
        <Compass className="h-8 w-8" />
      </span>
      <h1 className="mt-6 text-5xl font-semibold text-charcoal">404</h1>
      <p className="mt-2 text-lg font-medium text-charcoal">This page wandered off campus.</p>
      <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
        The page you are looking for does not exist or has moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">Back to home</Link>
        <Link to="/explore" className="btn-secondary">Explore skills</Link>
      </div>
    </div>
  );
}
