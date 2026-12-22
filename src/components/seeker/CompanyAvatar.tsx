/**
 * Company logo with a colored-initials fallback — deterministic per name
 * so every render of "Adani Group" picks the same colour.
 */
import { cn } from '@/lib/utils';
import { Building2 } from 'lucide-react';

// Deterministic coloured-initials palette that reads cleanly in BOTH modes.
// Uses translucent backgrounds (ring + /20 bg) that sit nicely on light and dark.
const PALETTE = [
  'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  'bg-orange-500/15 text-orange-700 dark:text-orange-300',
];

function pick(name?: string | null) {
  if (!name) return PALETTE[0];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function initials(name?: string | null) {
  if (!name) return '';
  const words = name.trim().split(/\s+/).slice(0, 2);
  return words.map((w) => w[0]?.toUpperCase() || '').join('');
}

interface Props {
  name?: string | null;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-9 w-9 text-[11px]',
  md: 'h-12 w-12 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function CompanyAvatar({ name, src, size = 'md', className }: Props) {
  const sz = SIZE_MAP[size];
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={cn('shrink-0 rounded-lg object-cover ring-1 ring-border', sz, className)}
      />
    );
  }
  const letters = initials(name);
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg font-bold ring-1 ring-border',
        pick(name),
        sz,
        className,
      )}
    >
      {letters || <Building2 className="h-1/2 w-1/2 opacity-70" />}
    </div>
  );
}
