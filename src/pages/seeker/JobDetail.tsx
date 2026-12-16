import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, Users, Loader2, ArrowLeft, CheckCircle2, Briefcase,
  GraduationCap, ListChecks, Bookmark, BookmarkCheck, Clock, Share2,
  Sparkles, Zap, Building2, Target, ArrowRight, TrendingUp,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SeekerNav } from '@/components/seeker/SeekerNav';
import { JobCard } from '@/components/seeker/JobCard';
import { CompanyAvatar } from '@/components/seeker/CompanyAvatar';
import { seekerApi, type MatchBreakdown } from '@/lib/seekerApi';
import { useSeekerStore } from '@/store/seekerStore';
import { fromDays, fromISO } from '@/lib/timeago';
import { cn } from '@/lib/utils';

type TabId = 'overview' | 'match' | 'company';

function barColor(score: number) {
  if (score >= 75) return 'bg-[#0369A1]';
  if (score >= 55) return 'bg-sky-500';
  if (score >= 35) return 'bg-amber-500';
  return 'bg-slate-400';
}

export default function JobDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { isAuthenticated, seeker } = useSeekerStore();

  const [tab, setTab] = useState<TabId>('overview');
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  const { data: job, isLoading } = useQuery({ queryKey: ['job', id], queryFn: () => seekerApi.getJob(id) });
  const { data: myApps } = useQuery({
    queryKey: ['my-apps-check'],
    queryFn: () => seekerApi.myApplications(),
    enabled: isAuthenticated,
  });
  const { data: similar } = useQuery({
    queryKey: ['similar', id],
    queryFn: () => seekerApi.similarJobs(id, 4),
    enabled: isAuthenticated,
  });
  const { data: recs } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => seekerApi.recommendations({ limit: 50 }),
    enabled: isAuthenticated,
  });
  const rec = recs?.find((r) => r.job.id === id);
  const breakdown: MatchBreakdown | null | undefined = rec?.breakdown;

  const alreadyApplied = applied || !!myApps?.some((a) => a.position_id === id);
  const [localSaved, setLocalSaved] = useState<boolean | undefined>(undefined);
  const saved = localSaved ?? rec?.saved ?? false;

  const toggleSave = useMutation({
    mutationFn: () => (saved ? seekerApi.unsaveJob(id) : seekerApi.saveJob(id)),
    onMutate: () => setLocalSaved(!saved),
    onError: () => setLocalSaved(saved),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recommendations'] });
      qc.invalidateQueries({ queryKey: ['saved-jobs'] });
    },
  });

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: job?.title, url });
      else { await navigator.clipboard.writeText(url); toast({ title: 'Link copied' }); }
    } catch { /* ignore */ }
  };

  const handleApply = async () => {
    if (!isAuthenticated) {
      toast({ title: 'Sign in to apply' });
      navigate('/seeker/login', { state: { from: { pathname: `/jobs/${id}` } } });
      return;
    }
    if (!seeker?.has_resume) {
      toast({ title: 'Upload your resume first' });
      navigate('/seeker/onboarding');
      return;
    }
    setApplying(true);
    try {
      await seekerApi.apply(id);
      setApplied(true);
      toast({ title: 'Application sent', description: 'Track it from your dashboard.' });
      qc.invalidateQueries({ queryKey: ['my-apps-check'] });
      qc.invalidateQueries({ queryKey: ['my-applications'] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Try again';
      if (msg.toLowerCase().includes('already')) { setApplied(true); toast({ title: 'Already applied' }); }
      else toast({ title: 'Could not apply', description: msg, variant: 'destructive' });
    } finally { setApplying(false); }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7FAFC]">
        <SeekerNav />
        <div className="flex justify-center py-32"><Loader2 className="h-6 w-6 animate-spin text-[#0369A1]" /></div>
      </div>
    );
  }
  if (!job) {
    return (
      <div className="min-h-screen bg-[#F7FAFC]">
        <SeekerNav />
        <div className="py-32 text-center text-slate-500">
          Job not found. <Link to="/jobs" className="text-[#0369A1] hover:underline">Browse jobs</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAFC]">
      <SeekerNav />

      {/* ── Hero ───────────────────────────────── */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <Link to="/jobs" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" /> All jobs
          </Link>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <CompanyAvatar name={job.company_name} src={job.company_logo} size="xl" />
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[32px]">
                  {job.title}
                </h1>
                <p className="mt-1 text-base text-slate-700">
                  {job.company_name || 'Company'}
                  {job.business_unit ? <span className="text-slate-400"> · {job.business_unit}</span> : null}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{job.location}</span>
                  <span className="rounded-md bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">{job.level}</span>
                  {job.years_of_experience && <span>{job.years_of_experience} yrs</span>}
                  <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" />{fromISO(job.published_at)}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{job.applicant_count} applicants</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {alreadyApplied ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-4 w-4" /> Applied
                </span>
              ) : (
                <button
                  onClick={handleApply}
                  disabled={applying}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0369A1] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C4A6E] disabled:opacity-60"
                >
                  {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Easy Apply
                </button>
              )}
              {isAuthenticated && (
                <button
                  onClick={() => toggleSave.mutate()}
                  disabled={toggleSave.isPending}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:border-[#0369A1]/40 hover:text-[#0369A1]"
                >
                  {toggleSave.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <BookmarkCheck className="h-4 w-4 text-[#0369A1]" /> : <Bookmark className="h-4 w-4" />}
                  {saved ? 'Saved' : 'Save'}
                </button>
              )}
              <button
                onClick={share}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:border-[#0369A1]/40 hover:text-[#0369A1]"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
            </div>
          </div>

          {/* tabs */}
          <div className="mt-6 flex items-center gap-1 border-t border-slate-100 pt-3">
            <Tab id="overview" active={tab} set={setTab}>Overview</Tab>
            <Tab id="match" active={tab} set={setTab} badge={typeof rec?.match_percent === 'number' ? `${rec.match_percent}%` : undefined}>
              How you match
            </Tab>
            <Tab id="company" active={tab} set={setTab}>Company</Tab>
          </div>
        </div>
      </section>

      {/* ── Body ───────────────────────────────── */}
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {tab === 'overview' && <OverviewTab job={job} matched={rec?.matched_skills} />}
            {tab === 'match' && <MatchTab rec={rec} isAuth={isAuthenticated} />}
            {tab === 'company' && <CompanyTab job={job} />}

            {/* Similar roles */}
            {similar && similar.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-3 flex items-end justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">Similar roles you might like</h2>
                    <p className="text-xs text-slate-500">Based on your profile and this role</p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {similar.map((r) => (
                    <JobCard
                      key={r.job.id}
                      job={r.job}
                      matchPercent={r.match_percent}
                      matchedSkills={r.matched_skills}
                      missingSkills={r.missing_skills}
                      alreadyApplied={r.already_applied}
                      saved={r.saved}
                      daysAgo={r.days_ago}
                      compact
                    />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* right rail — persistent match card */}
          <aside className="h-fit space-y-4 lg:sticky lg:top-20">
            {rec ? (
              <MatchSummaryCard rec={rec} breakdown={breakdown} />
            ) : !isAuthenticated ? (
              <div className="rounded-2xl border border-[#0369A1]/15 bg-white p-5">
                <Sparkles className="mb-2 h-5 w-5 text-[#0369A1]" />
                <h3 className="font-display font-semibold text-slate-900">See your match score</h3>
                <p className="mt-1 text-xs text-slate-600">Sign in to see how well this role fits you.</p>
                <Link
                  to="/seeker/login"
                  state={{ from: { pathname: `/jobs/${id}` } }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-full bg-[#0369A1] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0C4A6E]"
                >
                  Sign in <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
                Upload your resume to see how well you match.
                <Link to="/seeker/onboarding" className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-full bg-[#0369A1] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0C4A6E]">
                  Complete profile
                </Link>
              </div>
            )}

            {/* About company card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 inline-flex items-center gap-1.5 font-display text-sm font-semibold text-slate-900">
                <Building2 className="h-4 w-4 text-[#0369A1]" /> About the company
              </h3>
              <div className="flex items-start gap-3">
                <CompanyAvatar name={job.company_name} src={job.company_logo} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{job.company_name || 'Company'}</p>
                  <p className="truncate text-xs text-slate-500">{job.location}</p>
                  {job.business_unit && <p className="mt-0.5 truncate text-xs text-slate-500">{job.business_unit} team</p>}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

// ─── Tabs + sub-sections ────────────────────────────────────────
function Tab({ id, active, set, children, badge }: {
  id: TabId; active: TabId; set: (t: TabId) => void; children: React.ReactNode; badge?: string;
}) {
  const is = id === active;
  return (
    <button
      onClick={() => set(id)}
      className={cn(
        'relative inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors',
        is ? 'text-[#0369A1]' : 'text-slate-600 hover:text-slate-900',
      )}
    >
      {children}
      {badge && (
        <span className={cn('rounded-full px-1.5 py-0 text-[10px] font-bold',
          is ? 'bg-[#0369A1]/10 text-[#0369A1]' : 'bg-slate-100 text-slate-500')}>
          {badge}
        </span>
      )}
      {is && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-[#0369A1]" />}
    </button>
  );
}

function OverviewTab({ job, matched }: { job: ReturnType<typeof useQuery<typeof seekerApi.getJob>> extends never ? never : NonNullable<Awaited<ReturnType<typeof seekerApi.getJob>>>; matched?: string[] }) {
  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
      {job.purpose && (
        <section>
          <h2 className="font-display mb-2 text-lg font-bold text-slate-900">About the role</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{job.purpose}</p>
        </section>
      )}
      <RoleList icon={<ListChecks className="h-4 w-4 text-[#0369A1]" />} title="What you'll do" items={job.responsibilities} />
      <RoleList icon={<Briefcase className="h-4 w-4 text-[#0369A1]" />} title="Experience you'll bring" items={job.experience} />
      <RoleList icon={<GraduationCap className="h-4 w-4 text-[#0369A1]" />} title="Education" items={job.education} />

      {job.skills?.length > 0 && (
        <section>
          <h2 className="font-display mb-2 text-lg font-bold text-slate-900">Skills</h2>
          <div className="flex flex-wrap gap-2">
            {job.skills.map((s) => {
              const hit = matched?.some((m) => m.toLowerCase() === s.toLowerCase());
              return (
                <span key={s} className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium ring-1',
                  hit ? 'bg-emerald-50 text-emerald-700 ring-emerald-100' : 'bg-[#0369A1]/8 text-[#0369A1] ring-[#0369A1]/15',
                )}>
                  {hit && <CheckCircle2 className="mr-1 inline h-3 w-3" />}
                  {s}
                </span>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function MatchTab({ rec, isAuth }: { rec: NonNullable<ReturnType<typeof useSeekerStore.getState>>['seeker'] extends never ? never : any; isAuth: boolean }) {
  if (!isAuth) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500">
        <Sparkles className="mx-auto mb-2 h-6 w-6 text-[#0369A1]" />
        <p>Sign in to see how well you match.</p>
      </div>
    );
  }
  if (!rec) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500">
        We can't compute a match yet — please complete your profile first.
      </div>
    );
  }
  const b = rec.breakdown;
  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">How you match</h2>
          <p className="text-xs text-slate-500">Our multi-factor score with per-signal breakdown</p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-[#0369A1] px-3 py-1.5 text-sm font-bold text-white">
          <Target className="h-3.5 w-3.5" /> {rec.match_percent}%
        </div>
      </header>

      {rec.reason && (
        <p className="rounded-xl border border-[#0369A1]/15 bg-[#0369A1]/5 p-3 text-sm italic leading-relaxed text-slate-700">
          <Sparkles className="mr-1 inline h-4 w-4 text-[#0369A1]" />
          {rec.reason}
        </p>
      )}

      {b && (
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {([
            ['Skills', b.skills.score, b.skills.weight, undefined],
            ['Semantic fit', b.semantic.score, b.semantic.weight, b.semantic.available ? undefined : 'AI off'],
            ['Experience', b.experience.score, b.experience.weight, b.experience.reason],
            ['Title relevance', b.title.score, b.title.weight, b.title.reason],
            ['Location', b.location.score, b.location.weight, b.location.reason],
            ['Posted', b.recency.score, b.recency.weight, fromDays(b.recency.days_ago)],
          ] as [string, number, number, string | undefined][]).map(([label, score, weight, note]) => (
            <div key={label}>
              <div className="mb-1 flex items-baseline justify-between text-xs">
                <span className="font-medium text-slate-700">{label}</span>
                <span className="font-semibold text-slate-900">{score}<span className="text-[10px] text-slate-400"> / weight {weight}</span></span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={cn('h-full rounded-full', barColor(score))} style={{ width: `${score}%` }} />
              </div>
              {note && <p className="mt-1 text-[10px] text-slate-500">{note}</p>}
            </div>
          ))}
        </div>
      )}

      {/* matched + missing */}
      {(rec.matched_skills?.length || rec.missing_skills?.length) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {rec.matched_skills?.length > 0 && (
            <div>
              <h3 className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Skills you have
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {rec.matched_skills.map((s: string) => (
                  <span key={s} className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-100">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
          {rec.missing_skills?.length > 0 && (
            <div>
              <h3 className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <TrendingUp className="h-3.5 w-3.5" /> Skills to add
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {rec.missing_skills.slice(0, 8).map((s: string) => (
                  <span key={s} className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-600 ring-1 ring-slate-200">
                    + {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CompanyTab({ job }: { job: any }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center gap-4">
        <CompanyAvatar name={job.company_name} src={job.company_logo} size="xl" />
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">{job.company_name || 'Company'}</h2>
          <p className="text-sm text-slate-600">{job.location}{job.business_unit ? ` · ${job.business_unit}` : ''}</p>
        </div>
      </div>
      <p className="mt-6 text-sm leading-relaxed text-slate-600">
        {job.company_name || 'This company'} is hiring for the <span className="font-semibold text-slate-900">{job.title}</span> role.
        Apply directly through HireHand to have your profile evaluated against this JD automatically.
      </p>
    </div>
  );
}

function MatchSummaryCard({ rec, breakdown }: { rec: any; breakdown: MatchBreakdown | null | undefined }) {
  return (
    <div className="rounded-2xl border border-[#0369A1]/15 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-slate-900">
          <Sparkles className="h-4 w-4 text-[#0369A1]" /> Your match
        </h3>
        <span className="rounded-full bg-[#0369A1] px-3 py-1 text-xs font-bold text-white">{rec.match_percent}%</span>
      </div>
      {breakdown && (
        <div className="space-y-2">
          {([
            ['Skills', breakdown.skills.score],
            ['Semantic', breakdown.semantic.score],
            ['Experience', breakdown.experience.score],
            ['Location', breakdown.location.score],
          ] as [string, number][]).map(([label, score]) => (
            <div key={label}>
              <div className="mb-1 flex items-baseline justify-between text-[11px] text-slate-600">
                <span>{label}</span>
                <span className="font-semibold text-slate-800">{score}</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={cn('h-full rounded-full', barColor(score))} style={{ width: `${score}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
      {rec.missing_skills?.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Close the gap</p>
          <div className="flex flex-wrap gap-1.5">
            {rec.missing_skills.slice(0, 5).map((s: string) => (
              <span key={s} className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-600 ring-1 ring-slate-200">
                + {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RoleList({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold text-slate-900">{icon} {title}</h2>
      <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#0369A1]" /> {it}
          </li>
        ))}
      </ul>
    </section>
  );
}
