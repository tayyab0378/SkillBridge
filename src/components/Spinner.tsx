export default function Spinner({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-line border-t-forest ${className}`}
      aria-label="Loading"
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div key={n} className="card animate-pulse p-5">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-sage-light" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-2/3 rounded bg-sage-light" />
              <div className="h-3 w-1/3 rounded bg-sage-light" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-3 w-full rounded bg-ivory" />
            <div className="h-3 w-4/5 rounded bg-ivory" />
          </div>
        </div>
      ))}
    </div>
  );
}
