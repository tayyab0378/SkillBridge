import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
}

const sizeCls = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-8 w-8' };

export default function StarRating({ value, onChange, size = 'md', showValue = false }: StarRatingProps) {
  const interactive = Boolean(onChange);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(n)}
          className={interactive ? 'transition-transform hover:scale-110' : 'cursor-default'}
          aria-label={interactive ? n + ' star' + (n > 1 ? 's' : '') : undefined}
        >
          <Star className={`${sizeCls[size]} ${n <= value ? 'fill-warning text-warning' : 'text-line'}`} />
        </button>
      ))}
      {showValue && <span className="ml-1.5 text-sm font-semibold text-charcoal">{value > 0 ? value.toFixed(1) : 'New'}</span>}
    </div>
  );
}
