import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, Users, Bookmark, BookmarkCheck, X, CheckCircle2,
  Clock, Briefcase, Loader2, Zap, Flame, Award,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { seekerApi, type Job, type MatchBreakdown } from '@/lib/seekerApi';
import { fromDays } from '@/lib/timeago';
import { useSeekerStore } from '@/store/seekerStore';
import { cn } from '@/lib/utils';
import { CompanyAvatar } from '@/components/seeker/CompanyAvatar';

interface Props {
  job: Job;
  matchPercent?: number;
  reason?: string | null;
  matchedSkills?: string[];
  missingSkills?: string[];
  alreadyApplied?: boolean;
  saved?: boolean;
  daysAgo?: number | null;
  breakdown?: MatchBreakdown | null;
  compact?: boolean;
}

/**
 * Match pill — adapts to both light and dark variants.
 * Colours use the seeker-scope hsl tokens so they shift automatically.
 */
function matchPill(p?: number) {
  if (p == null) return 'bg-muted text-muted-foreground ring-border';
  if (p >= 85) return 'bg-primary text-primary-foreground ring-primary';
  if (p >= 70) return 'bg-primary/10 text-primary ring-primary/25';
  if (p >= 50) return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-amber-500/30';
  return 'bg-muted text-muted-foreground ring-border';
}

function barColor(score: number) {
  if (score >= 75) return 'bg-primary';
  if (score >= 55) return 'bg-sky-500';
  if (score >= 35) return 'bg-amber-500';
  return 'bg-muted-foreground/40';
}

export function JobCard(props: Props) {
  const {
    job, matchPercent, reason, matchedSkills = [], missingSkills = [],
    alreadyApplied, saved, daysAgo, compact,
  } = props;

  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const isAuth = useSeekerStore((s) => s.isAuthenticated);
  const [localSaved, setLocalSaved] = useState(!!saved);
  const [hidden, setHidden] = useState(false);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['recommendations'] });
    qc.invalidateQueries({ queryKey: ['recommendations-for-board'] });
    qc.invalidateQueries({ queryKey: ['saved-jobs'] });
  };

  const toggleSave = useMutation({
    mutationFn: () => (localSaved ? seekerApi.unsaveJob(job.id) : seekerApi.saveJob(job.id)),
    onMutate: () => setLocalSaved((s) => !s),
    onError: () => { setLocalSaved((s) => !s); toast({ title: 'Try again', variant: 'destructive' }); },
    onSuccess: () => invalidate(),
  });

  const dismiss = useMutation({
    mutationFn: () => seekerApi.dismissJob(job.id),
    onMutate: () => setHidden(true),
    onError: () => { setHidden(false); toast({ title: 'Try again', variant: 'destructive' }); },
    onSuccess: () => { toast({ title: 'Hidden from recommendations' }); invalidate(); },
  });
  // Mark barColor used by nothing in this file right now but keep for consumers
  void barColor;

  if (hidden) return null;

  if (compact) {
    return (
      <Link to={`/jobs/${job.id}`} className="group pro-card flex items-start gap-3 p-3">
        <CompanyAvatar name={job.company_name} src={job.company_logo} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">{job.title}</p>
          <p className="truncate text-xs text-muted-foreground">{job.company_name || 'Company'} · {job.location}</p>
          {typeof matchPercent === 'number' && (
            <span className={cn('mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', matchPill(matchPercent))}>
              {matchPercent}% match
            </span>
          )}
        </div>
      </Link>
    );
  }

  // Smart badges
  const badges: { icon: React.ReactNode; label: string; cls: string }[] = [];
  if (matchPercent != null && matchPercent >= 85) {
    badges.push({ icon: <Award className="h-3 w-3" />, label: 'Top match', cls: 'bg-primary text-primary-foreground ring-primary' });
  }
  if (daysAgo != null && daysAgo <= 1) {
    badges.push({
      icon: <Zap className="h-3 w-3" />,
      label: daysAgo === 0 ? 'Just posted' : 'New',
      cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30',
    });
  }
  if (job.applicant_count >= 25 && badges.length < 2) {
    badges.push({
      icon: <Flame className="h-3 w-3" />,
      label: 'Actively hiring',
      cls: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 ring-orange-500/30',
    });
  }

  const snippet = (job.purpose || '').trim().slice(0, 240);

  return (
    <article className="pro-card group relative flex flex-col p-5">
      <div className="flex items-start gap-3">
        <Link to={`/jobs/${job.id}`}>
          <CompanyAvatar name={job.company_name} src={job.company_logo} size="md" />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/jobs/${job.id}`} className="block">
            <h3 className="font-display truncate text-[17px] font-semibold leading-tight text-foreground hover:text-primary">
              {job.title}
            </h3>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {job.company_name || 'Company'}
              {job.business_unit ? <span className="opacity-70"> · {job.business_unit}</span> : null}
            </p>
          </Link>
        </div>
        {typeof matchPercent === 'number' && (
          <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-tight ring-1', matchPill(matchPercent))}>
            {matchPercent}%
          </span>
        )}
      </div>

      {badges.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {badges.map((b) => (
            <span key={b.label} className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', b.cls)}>
              {b.icon}{b.label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>
        <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground/80">{job.level}</span>
        {job.years_of_experience && (
          <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" />{job.years_of_experience}y</span>
        )}
        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{fromDays(daysAgo)}</span>
        <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{job.applicant_count}</span>
      </div>

      {snippet && (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{snippet}</p>
      )}

      {reason && (
        <p className="mt-2 border-l-2 border-primary/40 pl-3 text-xs italic leading-relaxed text-muted-foreground">
          {reason}
        </p>
      )}

      {(matchedSkills.length > 0 || job.skills.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {matchedSkills.slice(0, 4).map((s) => (
            <span key={`m-${s}`} className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> {s}
            </span>
          ))}
          {job.skills
            .filter((s) => !matchedSkills.some((m) => m.toLowerCase() === s.toLowerCase()))
            .slice(0, Math.max(0, 6 - matchedSkills.slice(0, 4).length))
            .map((s) => (
              <span key={`s-${s}`} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground ring-1 ring-border">
                {s}
              </span>
            ))}
          {missingSkills.length > 0 && (
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground ring-1 ring-border">
              +{missingSkills.length} more
            </span>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        {alreadyApplied ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Applied
          </span>
        ) : (
          <button
            onClick={() => navigate(`/jobs/${job.id}`)}
            className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Zap className="h-3.5 w-3.5" /> Easy Apply
          </button>
        )}
        {isAuth && (
          <>
            <button
              onClick={() => toggleSave.mutate()}
              disabled={toggleSave.isPending}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              title={localSaved ? 'Unsave' : 'Save'}
            >
              {toggleSave.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
               : localSaved ? <BookmarkCheck className="h-3.5 w-3.5 text-primary" /> : <Bookmark className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => dismiss.mutate()}
              disabled={dismiss.isPending}
              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              title="Not interested"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </article>
  );
}
