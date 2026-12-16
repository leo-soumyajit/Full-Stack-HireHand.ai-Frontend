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

  // ─ derive which jobs to show per tab ───────────────────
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

  // ─ filtering + sort ────────────────────────────────────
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

  // ─ Trending companies (unique company names from recs or jobs) ──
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

  // ─ hero headline ─
  const heroHeadline = (() => {
    if (!isAuth) return <>Find a job that <span className="text-[#0369A1]">fits you</span></>;
    const name = seeker?.name?.split(' ')[0] || 'there';
    if (!canPersonalise) return <>Hi {name}, <span className="text-[#0369A1]">let's find your next role</span></>;
    const role = seeker?.current_role || seeker?.headline || 'your profile';
    return <>Hi {name}, <span className="text-[#0369A1]">{recs!.length}</span> roles match your <span className="whitespace-nowrap">{role}</span></>;
  })();

  return (
    <div className="min-h-screen bg-[#F7FAFC]">
      <SeekerNav />

      {/* ─── Hero ────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        {/* subtle, non-"AI-looking" dot grid */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
            backgroundSize: '22px 22px',
            maskImage: 'linear-gradient(to bottom, black 20%, transparent 100%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-[42px]">
              {heroHeadline}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
              {isAuth
                ? "Only roles that actually fit your skills, experience and preferences — no noise."
                : <>Smart job matches from companies hiring right now. <Link to="/seeker/signup" className="font-semibold text-[#0369A1] hover:underline">Create a free profile</Link> to personalise this feed.</>}
            </p>

            {/* Big search bar */}
            <form onSubmit={(e) => e.preventDefault()}
              className="mx-auto mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_32px_-12px_rgba(3,105,161,0.15)] sm:flex-row sm:rounded-full sm:border sm:p-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Job title, skill or company"
                  className="w-full rounded-xl border-0 bg-transparent py-3 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none sm:rounded-full"
                />
              </div>
              <div className="relative flex-1 border-t border-slate-100 sm:border-l sm:border-t-0">
                <MapPin className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or Remote"
                  className="w-full rounded-xl border-0 bg-transparent py-3 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none sm:rounded-full"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-[#0369A1] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0C4A6E] sm:rounded-full"
              >
                Search
              </button>
            </form>

            {/* Popular searches */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
              <span>Popular:</span>
              {popularSearches.map((s) => (
                <button
                  key={s}
                  onClick={() => setQ(s)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700 transition-colors hover:border-[#0369A1]/40 hover:text-[#0369A1]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Trending companies strip */}
          {trendingCompanies.length > 0 && (
            <div className="relative mx-auto mt-10 max-w-5xl">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <TrendingUp className="h-3.5 w-3.5 text-[#0369A1]" /> Companies hiring now
                </h3>
                <span className="text-xs text-slate-400">{jobs?.length ?? 0} open roles</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {trendingCompanies.map((c) => (
                  <div key={c.name} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5">
                    <CompanyAvatar name={c.name} src={c.logo} size="sm" className="h-6 w-6 rounded-full" />
                    <span className="text-xs font-medium text-slate-700">{c.name}</span>
                    {c.count > 1 && <span className="text-[10px] text-slate-400">×{c.count}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── Tabs ─────────────────────────────────────── */}
      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4">
          <Tab id="recommended" active={tab} onClick={setTab} count={canPersonalise ? recs!.length : null}>
            Recommended
          </Tab>
          <Tab id="recent" active={tab} onClick={setTab} count={jobs?.length ?? null}>
            Recent
          </Tab>
          {isAuth && (
            <Tab id="saved" active={tab} onClick={setTab} count={saved?.length ?? null}>
              Saved
            </Tab>
          )}
          <Tab id="all" active={tab} onClick={setTab} count={jobs?.length ?? null}>
            All jobs
          </Tab>
        </div>
      </div>

      {/* ─── Body: filter rail + grid ─────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Filter rail */}
          <aside className={cn(
            'h-fit rounded-xl border border-slate-200 bg-white p-4 lg:sticky lg:top-32',
            filterOpen ? 'block' : 'hidden lg:block',
          )}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Filters {activeFilterCount > 0 && (
                  <span className="ml-1 rounded-full bg-[#0369A1]/10 px-2 py-0.5 text-xs text-[#0369A1]">{activeFilterCount}</span>
                )}
              </h3>
              {activeFilterCount > 0 && (
                <button onClick={clearAll} className="text-xs font-medium text-[#0369A1] hover:underline">Clear all</button>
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
                        ? 'border-[#0369A1] bg-[#0369A1]/8 font-semibold text-[#0369A1]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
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
                  <label key={d.label} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                    <input
                      type="radio"
                      checked={dateWindow === d.days}
                      onChange={() => setDateWindow(d.days)}
                      className="h-4 w-4 accent-[#0369A1]"
                    />
                    {d.label}
                  </label>
                ))}
              </div>
            </FilterBlock>

            <FilterBlock title="Workplace">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => setRemoteOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#0369A1]"
                />
                Remote only
              </label>
            </FilterBlock>
          </aside>

          {/* Results */}
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-500">
                {isLoading ? 'Loading…' : (
                  <>
                    <span className="font-semibold text-slate-800">{filtered.length}</span>{' '}
                    {tab === 'recommended' && canPersonalise ? 'personalised matches' : `role${filtered.length !== 1 ? 's' : ''}`}
                  </>
                )}
              </p>
              <div className="flex items-center gap-2">
                <button
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 lg:hidden"
                  onClick={() => setFilterOpen((o) => !o)}
                >
                  {filterOpen ? <X className="h-3.5 w-3.5" /> : <Filter className="h-3.5 w-3.5" />}
                  Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
                </button>
                <label className="text-xs text-slate-500">Sort:</label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortMode)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-[#0369A1]"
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

function Tab({ id, active, onClick, children, count }: { id: TabId; active: TabId; onClick: (t: TabId) => void; children: React.ReactNode; count?: number | null }) {
  const is = id === active;
  return (
    <button
      onClick={() => onClick(id)}
      className={cn(
        'relative whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors',
        is ? 'text-[#0369A1]' : 'text-slate-600 hover:text-slate-900',
      )}
    >
      {children}
      {count != null && (
        <span className={cn(
          'ml-1.5 rounded-full px-1.5 py-0 text-[10px] font-semibold',
          is ? 'bg-[#0369A1]/10 text-[#0369A1]' : 'bg-slate-100 text-slate-500',
        )}>{count}</span>
      )}
      {is && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-[#0369A1]" />}
    </button>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-slate-100 py-4 first:border-t-0 first:pt-0">
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</h4>
      {children}
    </div>
  );
}

function EmptyBoard({
  tab, canPersonalise, isAuth, onClear, activeFilterCount,
}: { tab: TabId; canPersonalise: boolean; isAuth: boolean; onClear: () => void; activeFilterCount: number }) {
  let msg = 'No jobs match your filters. Try adjusting them.';
  let cta: React.ReactNode = null;

  if (tab === 'saved') {
    msg = "You haven't saved any jobs yet. Tap the bookmark icon on a job to save it.";
  } else if (tab === 'recommended' && isAuth && !canPersonalise) {
    msg = 'Upload your resume to unlock personalised matches.';
    cta = <Link to="/seeker/onboarding" className="rounded-full bg-[#0369A1] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0C4A6E]">Complete profile</Link>;
  } else if (tab === 'recommended' && canPersonalise) {
    msg = 'No published jobs fit your profile with these filters. Try widening filters or switch to "All jobs".';
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-slate-500">
      <Briefcase className="h-10 w-10 opacity-40" />
      <p className="max-w-md text-sm leading-relaxed">{msg}</p>
      <div className="flex items-center gap-2">
        {activeFilterCount > 0 && (
          <button onClick={onClear} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0369A1]/40">
            Clear filters
          </button>
        )}
        {cta}
        {!cta && isAuth && (
          <Link to="/seeker/dashboard" className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0369A1]/40">
            <Sparkles className="h-3.5 w-3.5" /> Go to dashboard <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
