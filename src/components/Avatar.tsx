import { initials } from '@/lib/format';

interface AvatarProps {
  name: string;
  url?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizes = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export default function Avatar({ name, url, size = 'md', className = '' }: AvatarProps) {
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className={`${sizes[size]} shrink-0 rounded-full border border-line object-cover ${className}`}
      />
    );
  }
  return (
    <span
      className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full bg-sage-light font-semibold text-forest ${className}`}
      aria-hidden
    >
      {initials(name) || '?'}
    </span>
  );
}
