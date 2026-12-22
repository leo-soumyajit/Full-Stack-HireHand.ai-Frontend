import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Sparkles, Briefcase, AlertCircle, FileText, Bookmark,
  TrendingUp, Zap, Target, ArrowRight, Check, CheckCircle2, Clock, Pencil,
} from 'lucide-react';
import { SeekerNav } from '@/components/seeker/SeekerNav';
import { JobCard } from '@/components/seeker/JobCard';
import { JobCardSkeleton } from '@/components/seeker/Skeleton';
import { CompanyAvatar } from '@/components/seeker/CompanyAvatar';
import { seekerApi, type Application } from '@/lib/seekerApi';
import { useSeekerStore } from '@/store/seekerStore';
import { cn } from '@/lib/utils';
import { fromDays } from '@/lib/timeago';

const STATUS_STYLE: Record<string, string> = {
  'Under review': 'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300',
  'Shortlisted': 'bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300',
  'Interview': 'bg-indigo-500/15 text-indigo-700 ring-indigo-500/30 dark:text-indigo-300',
  'Selected': 'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300',
  'Not selected': 'bg-red-500/15 text-red-700 ring-red-500/30 dark:text-red-300',
};

export default function SeekerDashboard() {
  const seeker = useSeekerStore((s) => s.seeker);

  const { data: recs, isLoading: recsLoading } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => seekerApi.recommendations({ limit: 25 }),
    enabled: !!seeker?.has_resume,
  });
  const { data: apps, isLoading: appsLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => seekerApi.myApplications(),
  });
  const { data: saved } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: () => seekerApi.savedJobs(),
    enabled: !!seeker?.has_resume,
  });
  const { data: strength } = useQuery({
    queryKey: ['profile-strength'],
    queryFn: () => seekerApi.profileStrength(),
  });

  const skillGaps = useMemo(() => {
    if (!recs) return [];
    const counts = new Map<string, number>();
    recs.slice(0, 15).forEach((r) =>
      r.missing_skills.slice(0, 3).forEach((s) => counts.set(s, (counts.get(s) || 0) + 1))
    );
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([s, n]) => ({ skill: s, count: n }));
  }, [recs]);

  const topPicks = recs?.filter((r) => !r.already_applied).slice(0, 4) || [];
  const morePicks = recs?.filter((r) => !r.already_applied).slice(4, 10) || [];
  const newToday = recs?.filter((r) => (r.days_ago ?? 99) <= 1).length || 0;
  const interviewCount = apps?.filter((a) => a.status === 'Interview' || a.status === 'Shortlisted').length || 0;

  return (
    <div className="min-h-screen bg-background">
      <SeekerNav />

      <div className="mx-auto max-w-7xl px-4 py-6">
        <WelcomeStrip
          seeker={seeker}
          newToday={newToday}
          topMatches={topPicks.length + morePicks.length}
          applications={apps?.length || 0}
          inProgress={interviewCount}
        />

        {!seeker?.has_resume && (
          <Link
            to="/seeker/onboarding"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:items-center"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Upload your resume to unlock personalised matches</p>
              <p className="text-xs text-amber-800/80 dark:text-amber-200/70">We match you to jobs based on your skills, experience and preferences.</p>
            </div>
            <span className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Complete profile</span>
          </Link>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-8">
            <Section
              title="Jobs picked for you"
              subtitle={canShowPicks(seeker, recs)
                ? (recs && recs.length > 0
                    ? `${recs.length} role${recs.length === 1 ? '' : 's'} match your profile`
                    : 'Only roles that fit your profile')
                : 'Complete your profile to unlock'}
              action={recs && recs.length > 4 ? <Link to="/jobs" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">See all <ArrowRight className="h-3.5 w-3.5" /></Link> : undefined}
            >
              {!seeker?.has_resume ? (
                <EmptyState
                  icon={<Sparkles />}
                  text="Upload your resume — our AI matches you to jobs that fit your skills, not just keywords."
                  cta="Complete profile"
                  to="/seeker/onboarding"
                />
              ) : recsLoading ? (
                <GridSkeleton count={4} />
              ) : topPicks.length === 0 ? (
                <NoMatchesState />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {topPicks.map((r) => (
                    <JobCard
                      key={r.job.id}
                      job={r.job}
                      matchPercent={r.match_percent}
                      reason={r.reason}
                      matchedSkills={r.matched_skills}
                      missingSkills={r.missing_skills}
                      alreadyApplied={r.already_applied}
                      saved={r.saved}
                      daysAgo={r.days_ago}
                      breakdown={r.breakdown}
                    />
                  ))}
                </div>
              )}
            </Section>

            {morePicks.length > 0 && (
              <Section title="More roles for you" subtitle="Ranked by match score">
                <div className="grid gap-4 sm:grid-cols-2">
                  {morePicks.map((r) => (
                    <JobCard
                      key={r.job.id}
                      job={r.job}
                      matchPercent={r.match_percent}
                      matchedSkills={r.matched_skills}
                      missingSkills={r.missing_skills}
                      alreadyApplied={r.already_applied}
                      saved={r.saved}
                      daysAgo={r.days_ago}
                      breakdown={r.breakdown}
                    />
                  ))}
                </div>
              </Section>
            )}

            <Section title="Your applications" subtitle={apps?.length ? `${apps.length} submitted` : 'Nothing yet'}>
              {appsLoading ? (
                <GridSkeleton count={2} />
              ) : !apps || apps.length === 0 ? (
                <EmptyState icon={<Briefcase />} text="You haven't applied to any jobs yet." cta="Browse jobs" to="/jobs" />
              ) : (
                <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                  {apps.slice(0, 5).map((a) => <AppRow key={a.id} app={a} />)}
                  {apps.length > 5 && (
                    <div className="bg-muted/40 p-3 text-center">
                      <Link to="/jobs" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        View all {apps.length} applications <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </Section>

            {saved && saved.length > 0 && (
              <Section
                title="Your saved jobs"
                subtitle={`${saved.length} bookmarked`}
                action={<Link to="/jobs" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {saved.slice(0, 4).map((r) => (
                    <JobCard
                      key={r.job.id}
                      job={r.job}
                      matchPercent={r.match_percent}
                      matchedSkills={r.matched_skills}
                      missingSkills={r.missing_skills}
                      alreadyApplied={r.already_applied}
                      saved
                      daysAgo={r.days_ago}
                    />
                  ))}
                </div>
              </Section>
            )}
          </div>

          <aside className="space-y-4">
            {strength && (
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-foreground">Profile strength</h3>
                  <span className={cn('text-xs font-bold',
                    strength.percent >= 80 ? 'text-emerald-600 dark:text-emerald-400' : strength.percent >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400')}>
                    {strength.percent}%
                  </span>
                </div>
                <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn('h-full rounded-full transition-[width] duration-500',
                      strength.percent >= 80 ? 'bg-emerald-500' : strength.percent >= 50 ? 'bg-amber-500' : 'bg-red-500')}
                    style={{ width: `${strength.percent}%` }}
                  />
                </div>
                {strength.tips.length > 0 ? (
                  <>
                    <p className="mb-2 text-xs text-muted-foreground">Quick wins:</p>
                    <ul className="space-y-2">
                      {strength.tips.map((t) => (
                        <li key={t.field} className="flex items-center justify-between gap-2">
                          <span className="text-xs text-foreground/85">{t.label}</span>
                          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary ring-1 ring-primary/20">+{t.points}%</span>
                        </li>
                      ))}
                    </ul>
                    <Link to="/seeker/onboarding" className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-full border border-border bg-card px-3 py-2 text-xs font-medium text-foreground/85 hover:border-primary/40 hover:text-primary">
                      <Pencil className="h-3.5 w-3.5" /> Complete profile
                    </Link>
                  </>
                ) : (
                  <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" /> All set — you're attracting more matches
                  </p>
                )}
              </div>
            )}

            {skillGaps.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="mb-1 flex items-center gap-1.5 font-display text-sm font-semibold text-foreground">
                  <TrendingUp className="h-4 w-4 text-primary" /> Skills in demand
                </h3>
                <p className="mb-3 text-xs text-muted-foreground">Add these to unlock {Math.min(skillGaps.reduce((a, b) => a + b.count, 0), 15)}+ more matches:</p>
                <div className="flex flex-wrap gap-1.5">
                  {skillGaps.map((g) => (
                    <span key={g.skill} className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary ring-1 ring-primary/20">
                      {g.skill} <span className="opacity-60">×{g.count}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground">
              <div aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
              <div aria-hidden className="absolute -right-10 -bottom-10 h-28 w-28 rounded-full bg-white/5" />
              <div className="relative">
                <h3 className="font-display font-semibold">Browse the full board</h3>
                <p className="mt-1 text-xs opacity-90">Every open role, with filters and sort.</p>
                <Link to="/jobs" className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-full bg-background px-3 py-2 text-xs font-semibold text-primary hover:opacity-90">
                  Open job board <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function canShowPicks(seeker: ReturnType<typeof useSeekerStore.getState>['seeker'], recs: unknown[] | undefined) {
  return !!seeker?.has_resume && !!recs;
}

function WelcomeStrip({
  seeker, newToday, topMatches, applications, inProgress,
}: {
  seeker: ReturnType<typeof useSeekerStore.getState>['seeker'];
  newToday: number; topMatches: number; applications: number; inProgress: number;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {seeker?.avatar_url ? (
            <img src={seeker.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover ring-2 ring-primary/20" />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary ring-2 ring-primary/20">
              {seeker?.name?.[0]?.toUpperCase() || '?'}
            </div>
          )}
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Welcome back, {seeker?.name?.split(' ')[0] || 'there'}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {seeker?.headline || seeker?.current_role || 'Set a headline on your profile'}
            </p>
          </div>
        </div>
        <Link
          to="/seeker/onboarding"
          className="inline-flex items-center gap-1 self-start rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground/85 hover:border-primary/40 hover:text-primary sm:self-auto"
        >
          <FileText className="h-4 w-4" /> Edit profile
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        <Stat icon={<Sparkles />} label="New today" value={newToday} />
        <Stat icon={<Target />} label="Top matches" value={topMatches} />
        <Stat icon={<Briefcase />} label="Applications" value={applications} />
        <Stat icon={<Zap />} label="In progress" value={inProgress} />
      </div>
    </section>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 bg-card p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary [&>svg]:h-5 [&>svg]:w-5">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="font-display text-xl font-bold leading-tight text-foreground">{value}</p>
      </div>
    </div>
  );
}

function Section({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-foreground">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function AppRow({ app }: { app: Application }) {
  return (
    <Link to={`/jobs/${app.position_id}`} className="flex items-center gap-3 bg-card p-4 transition-colors hover:bg-muted/50">
      <CompanyAvatar name={app.company_name} src={app.company_logo} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{app.job_title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {app.company_name || 'Company'}
          {app.location ? ` · ${app.location}` : ''}
          {' · '}
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />{fromDays(Math.floor((Date.now() - new Date(app.applied_at).getTime()) / 86400000))}
          </span>
        </p>
      </div>
      {typeof app.match_percent === 'number' && (
        <span className="hidden text-xs text-muted-foreground sm:block">{app.match_percent}% match</span>
      )}
      <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1', STATUS_STYLE[app.status] || 'bg-muted text-muted-foreground ring-border')}>
        {app.status}
      </span>
    </Link>
  );
}

function GridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => <JobCardSkeleton key={i} />)}
    </div>
  );
}

function EmptyState({ icon, text, cta, to }: { icon: React.ReactNode; text: string; cta?: string; to?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center text-muted-foreground">
      <div className="opacity-50 [&>svg]:h-9 [&>svg]:w-9 [&>svg]:text-primary">{icon}</div>
      <p className="max-w-md text-sm leading-relaxed">{text}</p>
      {cta && to && (
        <Link to={to} className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-foreground/85 hover:border-primary/40 hover:text-primary">
          <CheckCircle2 className="h-3.5 w-3.5" /> {cta}
        </Link>
      )}
      <Bookmark className="hidden" />
    </div>
  );
}

/**
 * No-matches state — honest, no cross-domain fallback.
 * We intentionally DO NOT point the user to "Browse all jobs" here,
 * because that would surface roles outside their profile domain.
 */
function NoMatchesState() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-14 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-10 mx-auto h-40 w-40 rounded-full bg-primary/5 blur-3xl" />
      <div className="relative flex flex-col items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/15">
          <Sparkles className="h-6 w-6 text-primary" />
        </div>
        <h3 className="font-display text-base font-semibold text-foreground">No matches for your profile yet</h3>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          We only surface roles that genuinely fit your skills, experience and preferences —
          nothing off-topic. New jobs are posted every day; check back soon.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <Link
            to="/seeker/onboarding"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-foreground/85 hover:border-primary/40 hover:text-primary"
          >
            <Pencil className="h-3.5 w-3.5" /> Add more skills
          </Link>
        </div>
      </div>
    </div>
  );
}
