/**
 * Company logo with a colored-initials fallback — deterministic per name
 * so every render of "Adani Group" picks the same colour.
 */
import { cn } from '@/lib/utils';
import { Building2 } from 'lucide-react';

const PALETTE = [
  'bg-sky-100 text-sky-700',
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
  'bg-orange-100 text-orange-700',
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
        className={cn('shrink-0 rounded-lg object-cover ring-1 ring-slate-200', sz, className)}
      />
    );
  }
  const letters = initials(name);
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg font-bold ring-1 ring-slate-200',
        pick(name),
        sz,
        className,
      )}
    >
      {letters || <Building2 className="h-1/2 w-1/2 opacity-70" />}
    </div>
  );
}
