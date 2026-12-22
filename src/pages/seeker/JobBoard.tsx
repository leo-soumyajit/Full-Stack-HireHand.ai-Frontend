import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search, MapPin, Sparkles, Briefcase, Filter, X, TrendingUp, ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeekerNav } from '@/components/seeker/SeekerNav';
import { JobCard } from '@/components/seeker/JobCard';
import { JobCardSkeleton } from '@/components/seeker/Skeleton';
import { CompanyAvatar } from '@/components/seeker/CompanyAvatar';
import { seekerApi, type Job } from '@/lib/seekerApi';
import { useSeekerStore } from '@/store/seekerStore';
import { cn } from '@/lib/utils';

const LEVELS = ['Junior', 'Mid', 'Senior', 'Executive'];
const DATE_WINDOWS: { label: string; days: number | null }[] = [
  { label: 'Anytime', days: null },
  { label: 'Past 24 hours', days: 1 },
  { label: 'Past week', days: 7 },
  { label: 'Past month', days: 30 },
];
type TabId = 'recommended' | 'recent' | 'saved' | 'all';
type SortMode = 'relevance' | 'newest' | 'applicants';

function daysSince(iso?: string | null): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24));
}

export default function JobBoard() {
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [levels, setLevels] = useState<Set<string>>(new Set());
  const [dateWindow, setDateWindow] = useState<number | null>(null);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [sort, setSort] = useState<SortMode>('relevance');
  const [filterOpen, setFilterOpen] = useState(false);
  const [tab, setTab] = useState<TabId>('recommended');

  const isAuth = useSeekerStore((s) => s.isAuthenticated);
  const seeker = useSeekerStore((s) => s.seeker);

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['jobs', q, location],
    queryFn: () => seekerApi.listJobs({ q: q || undefined, location: location || undefined }),
  });
  const { data: recs } = useQuery({
    queryKey: ['recommendations-for-board'],
    queryFn: () => seekerApi.recommendations({ limit: 50 }),
    enabled: isAuth && !!seeker?.has_resume,
  });
  const { data: saved } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: () => seekerApi.savedJobs(),
    enabled: isAuth && !!seeker?.has_resume,
  });

  const recById = useMemo(() => {
    const m = new Map<string, (typeof recs)[number]>();
    recs?.forEach((r) => m.set(r.job.id, r));
    return m;
  }, [recs]);

  const canPersonalise = isAuth && !!seeker?.has_resume && !!recs;

  const activeJobs = useMemo<Job[]>(() => {
    if (!jobs) return [];
    if (tab === 'saved') return (saved || []).map((r) => r.job);
    if (tab === 'recommended' && canPersonalise && recs) return recs.map((r) => r.job);
    if (tab === 'recent') {
      return [...jobs].sort((a, b) =>
        (new Date(b.published_at || 0).getTime()) - (new Date(a.published_at || 0).getTime())
      );
    }
    return jobs as Job[];
  }, [jobs, saved, recs, tab, canPersonalise]);

  const filtered = useMemo(() => {
    let xs = activeJobs;
    if (levels.size) xs = xs.filter((j) => levels.has(j.level));
    if (remoteOnly) xs = xs.filter((j) => j.location.toLowerCase().includes('remote'));
    if (dateWindow != null) {
      xs = xs.filter((j) => {
        const d = daysSince(j.published_at);
        return d != null ? d <= dateWindow : true;
      });
    }
    if (sort === 'newest') {
      xs = [...xs].sort((a, b) => (new Date(b.published_at || 0).getTime()) - (new Date(a.published_at || 0).getTime()));
    } else if (sort === 'applicants') {
      xs = [...xs].sort((a, b) => b.applicant_count - a.applicant_count);
    } else if (sort === 'relevance' && recById.size) {
      xs = [...xs].sort((a, b) => (recById.get(b.id)?.match_percent || 0) - (recById.get(a.id)?.match_percent || 0));
    }
    return xs;
  }, [activeJobs, levels, remoteOnly, dateWindow, sort, recById]);

  const clearAll = () => { setLevels(new Set()); setDateWindow(null); setRemoteOnly(false); };
  const toggleLevel = (lvl: string) => {
    const next = new Set(levels);
    next.has(lvl) ? next.delete(lvl) : next.add(lvl);
    setLevels(next);
  };
  const activeFilterCount = levels.size + (dateWindow != null ? 1 : 0) + (remoteOnly ? 1 : 0);

  const trendingCompanies = useMemo(() => {
    const src = (recs || []).slice(0, 10).map((r) => r.job);
    const seen = new Set<string>();
    const out: { name: string; logo?: string | null; count: number }[] = [];
    for (const j of (src.length ? src : (jobs || []).slice(0, 10))) {
      const name = j.company_name || '';
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const count = (jobs || []).filter((x) => x.company_name === name).length;
      out.push({ name, logo: j.company_logo, count });
      if (out.length >= 6) break;
    }
    return out;
  }, [recs, jobs]);

  const popularSearches = ['Frontend Engineer', 'Backend', 'Full Stack', 'Data Analyst', 'Product Manager', 'DevOps'];

  const heroHeadline = (() => {
    if (!isAuth) return <>Find a job that <span className="text-primary">fits you</span></>;
    const name = seeker?.name?.split(' ')[0] || 'there';
    if (!canPersonalise) return <>Hi {name}, <span className="text-primary">let's find your next role</span></>;
    const role = seeker?.current_role || seeker?.headline || 'your profile';
    return <>Hi {name}, <span className="text-primary">{recs!.length}</span> roles match your <span className="whitespace-nowrap">{role}</span></>;
  })();

  return (
    <div className="min-h-screen bg-background">
      <SeekerNav />

      {/* ── Hero ────────────────────── */}
      <section className="relative overflow-hidden border-b border-border bg-card">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage: 'radial-gradient(hsl(var(--muted-foreground)) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
            maskImage: 'linear-gradient(to bottom, black 20%, transparent 100%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-[42px]">
              {heroHeadline}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
              {isAuth
                ? "Only roles that actually fit your skills, experience and preferences — no noise."
                : <>Smart job matches from companies hiring right now. <Link to="/seeker/signup" className="font-semibold text-primary hover:underline">Create a free profile</Link> to personalise this feed.</>}
            </p>

            <form onSubmit={(e) => e.preventDefault()}
              className="mx-auto mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg shadow-primary/5 sm:flex-row sm:rounded-full sm:p-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Job title, skill or company"
                  className="w-full rounded-xl border-0 bg-transparent py-3 pl-11 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none sm:rounded-full"
                />
              </div>
              <div className="relative flex-1 border-t border-border sm:border-l sm:border-t-0">
                <MapPin className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-muted-foreground" />
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or Remote"
                  className="w-full rounded-xl border-0 bg-transparent py-3 pl-11 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none sm:rounded-full"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:rounded-full"
              >
                Search
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>Popular:</span>
              {popularSearches.map((s) => (
                <button
                  key={s}
                  onClick={() => setQ(s)}
                  className="rounded-full border border-border bg-card px-3 py-1 font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {trendingCompanies.length > 0 && (
            <div className="relative mx-auto mt-10 max-w-5xl">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <TrendingUp className="h-3.5 w-3.5 text-primary" /> Companies hiring now
                </h3>
                <span className="text-xs text-muted-foreground">{jobs?.length ?? 0} open roles</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {trendingCompanies.map((c) => (
                  <div key={c.name} className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
                    <CompanyAvatar name={c.name} src={c.logo} size="sm" className="h-6 w-6 rounded-full" />
                    <span className="text-xs font-medium text-foreground">{c.name}</span>
                    {c.count > 1 && <span className="text-[10px] text-muted-foreground">×{c.count}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Tabs ────────────────────── */}
      <div className="sticky top-16 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4">
          <Tab id="recommended" active={tab} onClick={setTab} count={canPersonalise ? recs!.length : null}>Recommended</Tab>
          <Tab id="recent" active={tab} onClick={setTab} count={jobs?.length ?? null}>Recent</Tab>
          {isAuth && <Tab id="saved" active={tab} onClick={setTab} count={saved?.length ?? null}>Saved</Tab>}
          <Tab id="all" active={tab} onClick={setTab} count={jobs?.length ?? null}>All jobs</Tab>
        </div>
      </div>

      {/* ── Body ────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className={cn(
            'h-fit rounded-xl border border-border bg-card p-4 lg:sticky lg:top-32',
            filterOpen ? 'block' : 'hidden lg:block',
          )}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-foreground">
                Filters {activeFilterCount > 0 && (
                  <span className="ml-1 rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">{activeFilterCount}</span>
                )}
              </h3>
              {activeFilterCount > 0 && (
                <button onClick={clearAll} className="text-xs font-medium text-primary hover:underline">Clear all</button>
              )}
            </div>

            <FilterBlock title="Experience">
              <div className="flex flex-wrap gap-1.5">
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    onClick={() => toggleLevel(l)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs transition-colors',
                      levels.has(l)
                        ? 'border-primary bg-primary/10 font-semibold text-primary'
                        : 'border-border bg-card text-foreground/80 hover:border-primary/30',
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </FilterBlock>

            <FilterBlock title="Date posted">
              <div className="space-y-1.5">
                {DATE_WINDOWS.map((d) => (
                  <label key={d.label} className="flex cursor-pointer items-center gap-2 text-sm text-foreground/85">
                    <input type="radio" checked={dateWindow === d.days} onChange={() => setDateWindow(d.days)} className="h-4 w-4 accent-primary" />
                    {d.label}
                  </label>
                ))}
              </div>
            </FilterBlock>

            <FilterBlock title="Workplace">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground/85">
                <input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} className="h-4 w-4 accent-primary" />
                Remote only
              </label>
            </FilterBlock>
          </aside>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {isLoading ? 'Loading…' : (
                  <>
                    <span className="font-semibold text-foreground">{filtered.length}</span>{' '}
                    {tab === 'recommended' && canPersonalise ? 'personalised matches' : `role${filtered.length !== 1 ? 's' : ''}`}
                  </>
                )}
              </p>
              <div className="flex items-center gap-2">
                <button
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/85 lg:hidden"
                  onClick={() => setFilterOpen((o) => !o)}
                >
                  {filterOpen ? <X className="h-3.5 w-3.5" /> : <Filter className="h-3.5 w-3.5" />}
                  Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
                </button>
                <label className="text-xs text-muted-foreground">Sort:</label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortMode)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                >
                  <option value="relevance">Best match</option>
                  <option value="newest">Newest</option>
                  <option value="applicants">Most applied</option>
                </select>
              </div>
            </div>

            {isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => <JobCardSkeleton key={i} />)}
              </div>
            ) : !filtered.length ? (
              <EmptyBoard tab={tab} canPersonalise={canPersonalise} isAuth={isAuth} onClear={clearAll} activeFilterCount={activeFilterCount} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filtered.map((j) => {
                  const r = recById.get(j.id);
                  return (
                    <JobCard
                      key={j.id}
                      job={j}
                      matchPercent={r?.match_percent}
                      reason={r?.reason}
                      matchedSkills={r?.matched_skills}
                      missingSkills={r?.missing_skills}
                      alreadyApplied={r?.already_applied}
                      saved={r?.saved}
                      daysAgo={r?.days_ago ?? daysSince(j.published_at)}
                      breakdown={r?.breakdown}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Tab({ id, active, onClick, children, count }: {
  id: TabId; active: TabId; onClick: (t: TabId) => void; children: React.ReactNode; count?: number | null;
}) {
  const is = id === active;
  return (
    <button
      onClick={() => onClick(id)}
      className={cn(
        'relative whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors',
        is ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
      {count != null && (
        <span className={cn(
          'ml-1.5 rounded-full px-1.5 py-0 text-[10px] font-semibold',
          is ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
        )}>{count}</span>
      )}
      {is && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />}
    </button>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-border/60 py-4 first:border-t-0 first:pt-0">
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h4>
      {children}
    </div>
  );
}

function EmptyBoard({
  tab, canPersonalise, isAuth, onClear, activeFilterCount,
}: { tab: TabId; canPersonalise: boolean; isAuth: boolean; onClear: () => void; activeFilterCount: number }) {
  let title = 'No jobs match your filters';
  let msg = 'Try adjusting your filters to see more roles.';
  let cta: React.ReactNode = null;

  if (tab === 'saved') {
    title = 'Nothing saved yet';
    msg = 'Tap the bookmark icon on any job to save it for later.';
  } else if (tab === 'recommended' && isAuth && !canPersonalise) {
    title = 'Unlock personalised matches';
    msg = 'Upload your resume so our AI can match you to the right roles.';
    cta = <Link to="/seeker/onboarding" className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90">Complete profile</Link>;
  } else if (tab === 'recommended' && canPersonalise) {
    // Honest copy — we don't push them to "All jobs" since that would include
    // off-domain roles the recommendation engine deliberately filters out.
    title = 'No matches for your profile yet';
    msg = 'We only surface roles that genuinely fit your skills and experience. New jobs are posted every day — check back soon, or add more skills to your profile.';
    cta = (
      <Link to="/seeker/onboarding" className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-foreground/85 hover:border-primary/40 hover:text-primary">
        Add more skills
      </Link>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-16 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-10 mx-auto h-40 w-40 rounded-full bg-primary/5 blur-3xl" />
      <div className="relative flex flex-col items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/15">
          <Briefcase className="h-6 w-6 text-primary" />
        </div>
        <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">{msg}</p>
        <div className="mt-1 flex items-center gap-2">
          {activeFilterCount > 0 && (
            <button onClick={onClear} className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-foreground/85 hover:border-primary/40">
              Clear filters
            </button>
          )}
          {cta}
        </div>
      </div>
    </div>
  );
}
