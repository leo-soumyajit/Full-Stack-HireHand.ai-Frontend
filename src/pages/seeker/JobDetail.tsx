import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, Users, Loader2, ArrowLeft, CheckCircle2, Briefcase,
  GraduationCap, ListChecks, Bookmark, BookmarkCheck, Clock, Share2,
  Sparkles, Zap, Building2, ArrowRight, Info,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SeekerNav } from '@/components/seeker/SeekerNav';
import { JobCard } from '@/components/seeker/JobCard';
import { CompanyAvatar } from '@/components/seeker/CompanyAvatar';
import { seekerApi, type Job, type Recommendation } from '@/lib/seekerApi';
import { useSeekerStore } from '@/store/seekerStore';
import { fromDays, fromISO } from '@/lib/timeago';
import { cn } from '@/lib/utils';

type TabId = 'overview' | 'match' | 'company';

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
      <div className="min-h-screen bg-background">
        <SeekerNav />
        <div className="flex justify-center py-32"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      </div>
    );
  }
  if (!job) {
    return (
      <div className="min-h-screen bg-background">
        <SeekerNav />
        <div className="py-32 text-center text-muted-foreground">
          Job not found. <Link to="/jobs" className="text-primary hover:underline">Browse jobs</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SeekerNav />

      {/* ── Hero ───────────────────────────────── */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <Link to="/jobs" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> All jobs
          </Link>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <CompanyAvatar name={job.company_name} src={job.company_logo} size="xl" />
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-[32px]">
                  {job.title}
                </h1>
                <p className="mt-1 text-base text-foreground/85">
                  {job.company_name || 'Company'}
                  {job.business_unit ? <span className="text-muted-foreground/70"> · {job.business_unit}</span> : null}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{job.location}</span>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground/85">{job.level}</span>
                  {job.years_of_experience && <span>{job.years_of_experience} yrs</span>}
                  <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" />{fromISO(job.published_at)}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{job.applicant_count} applicants</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {alreadyApplied ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-4 w-4" /> Applied
                </span>
              ) : (
                <button
                  onClick={handleApply}
                  disabled={applying}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Easy Apply
                </button>
              )}
              {isAuthenticated && (
                <button
                  onClick={() => toggleSave.mutate()}
                  disabled={toggleSave.isPending}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground/85 hover:border-primary/40 hover:text-primary"
                >
                  {toggleSave.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}
                  {saved ? 'Saved' : 'Save'}
                </button>
              )}
              <button
                onClick={share}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground/85 hover:border-primary/40 hover:text-primary"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
            </div>
          </div>

          {/* tabs */}
          <div className="mt-6 flex items-center gap-1 border-t border-border/60 pt-3">
            <Tab id="overview" active={tab} set={setTab}>Overview</Tab>
            <Tab id="match" active={tab} set={setTab}>How you match</Tab>
            <Tab id="company" active={tab} set={setTab}>Company</Tab>
          </div>
        </div>
      </section>

      {/* ── Body ───────────────────────────────── */}
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {tab === 'overview' && <OverviewTab job={job} matched={rec?.matched_skills} />}
            {tab === 'match' && <MatchTab rec={rec} isAuth={isAuthenticated} hasResume={!!seeker?.has_resume} />}
            {tab === 'company' && <CompanyTab job={job} />}

            {/* Similar roles */}
            {similar && similar.length > 0 && (
              <section className="rounded-2xl border border-border bg-card p-6">
                <div className="mb-3 flex items-end justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-foreground">Similar roles you might like</h2>
                    <p className="text-xs text-muted-foreground">Based on your profile and this role</p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {similar.map((r) => (
                    <JobCard
                      key={r.job.id}
                      job={r.job}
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
              <MatchSummaryCard rec={rec} />
            ) : !isAuthenticated ? (
              <div className="rounded-2xl border border-primary/20 bg-card p-5">
                <Sparkles className="mb-2 h-5 w-5 text-primary" />
                <h3 className="font-display font-semibold text-foreground">See how you match</h3>
                <p className="mt-1 text-xs text-muted-foreground">Sign in to see how well this role fits you.</p>
                <Link
                  to="/seeker/login"
                  state={{ from: { pathname: `/jobs/${id}` } }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  Sign in <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : seeker?.has_resume ? (
              recs && <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">{NOT_A_FIT}</div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
                Upload your resume to see how well you match.
                <Link to="/seeker/onboarding" className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white hover:opacity-90">
                  Complete profile
                </Link>
              </div>
            )}

            {/* About company card */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="mb-3 inline-flex items-center gap-1.5 font-display text-sm font-semibold text-foreground">
                <Building2 className="h-4 w-4 text-primary" /> About the company
              </h3>
              <div className="flex items-start gap-3">
                <CompanyAvatar name={job.company_name} src={job.company_logo} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{job.company_name || 'Company'}</p>
                  <p className="truncate text-xs text-muted-foreground">{job.location}</p>
                  {job.business_unit && <p className="mt-0.5 truncate text-xs text-muted-foreground">{job.business_unit} team</p>}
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
function Tab({ id, active, set, children }: {
  id: TabId; active: TabId; set: (t: TabId) => void; children: React.ReactNode;
}) {
  const is = id === active;
  return (
    <button
      onClick={() => set(id)}
      className={cn(
        'relative inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors',
        is ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
      {is && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary" />}
    </button>
  );
}

function OverviewTab({ job, matched }: { job: Job; matched?: string[] }) {
  const isPhrase = (s: string) => s.split(' ').length <= 4;
  const chips = job.key_skills?.length ? job.key_skills : job.skills.filter(isPhrase);
  const sentences = job.skills.filter((s) => !isPhrase(s));
  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card p-6">
      {job.purpose && (
        <section>
          <h2 className="font-display mb-2 text-lg font-bold text-foreground">About the role</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">{job.purpose}</p>
        </section>
      )}
      <RoleList icon={<ListChecks className="h-4 w-4 text-primary" />} title="What you'll do" items={job.responsibilities} />
      <RoleList icon={<Briefcase className="h-4 w-4 text-primary" />} title="Experience you'll bring" items={job.experience} />
      <RoleList icon={<GraduationCap className="h-4 w-4 text-primary" />} title="Education" items={job.education} />

      {chips.length > 0 && (
        <section>
          <h2 className="font-display mb-2 text-lg font-bold text-foreground">Key skills</h2>
          <div className="flex flex-wrap gap-2">
            {chips.map((s) => {
              const hit = matched?.includes(s);
              return (
                <span key={s} className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium ring-1',
                  hit ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/20' : 'bg-primary/10 text-primary ring-primary/20',
                )}>
                  {hit && <CheckCircle2 className="mr-1 inline h-3 w-3" />}
                  {s}
                </span>
              );
            })}
          </div>
        </section>
      )}
      <RoleList icon={<CheckCircle2 className="h-4 w-4 text-primary" />} title="What they're looking for" items={sentences} />
    </div>
  );
}

function MatchTab({ rec, isAuth, hasResume }: { rec?: Recommendation; isAuth: boolean; hasResume: boolean }) {
  if (!isAuth || !rec) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        {!isAuth ? 'Sign in to see how this role fits you.'
          : hasResume ? NOT_A_FIT
          : 'Upload your resume to see how this role fits you.'}
      </div>
    );
  }
  return (
    <div className="space-y-5 rounded-2xl border border-border bg-card p-6">
      <h2 className="font-display text-lg font-bold text-foreground">How you match</h2>
      {rec.reason && <p className="text-sm leading-relaxed text-foreground/85">{rec.reason}</p>}
      <FitFacts rec={rec} />
      <div className="grid gap-5 border-t border-border/60 pt-5 sm:grid-cols-2">
        <SkillChips title="Skills you have" skills={rec.matched_skills} have />
        <SkillChips title="Also asked for" skills={rec.missing_skills} />
      </div>
    </div>
  );
}

const NOT_A_FIT = "This role isn't a close fit for the skills and experience on your profile.";

function FitFacts({ rec }: { rec: Recommendation }) {
  const b = rec.breakdown;
  const facts = [
    b?.experience.reason && { text: b.experience.reason, good: b.experience.score >= 100 },
    b?.location.reason && { text: b.location.reason, good: b.location.score >= 100 },
  ].filter(Boolean) as { text: string; good: boolean }[];
  if (!facts.length) return null;
  return (
    <ul className="space-y-2 text-sm text-foreground/85">
      {facts.map((f) => (
        <li key={f.text} className="flex items-start gap-2">
          {f.good
            ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            : <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
          {f.text}
        </li>
      ))}
    </ul>
  );
}

function SkillChips({ title, skills, have }: { title: string; skills: string[]; have?: boolean }) {
  if (!skills?.length) return null;
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold text-muted-foreground">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {skills.slice(0, 10).map((s) => (
          <span key={s} className={cn('rounded-md px-2 py-0.5 text-xs ring-1',
            have ? 'bg-emerald-500/15 font-medium text-emerald-700 ring-emerald-500/20 dark:text-emerald-300'
              : 'bg-muted text-muted-foreground ring-border')}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function CompanyTab({ job }: { job: Job }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-4">
        <CompanyAvatar name={job.company_name} src={job.company_logo} size="xl" />
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">{job.company_name || 'Company'}</h2>
          <p className="text-sm text-muted-foreground">{job.location}{job.business_unit ? ` · ${job.business_unit}` : ''}</p>
        </div>
      </div>
      <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
        {job.company_name || 'This company'} is hiring for the <span className="font-semibold text-foreground">{job.title}</span> role.
        Apply directly through HireHand to have your profile evaluated against this JD automatically.
      </p>
    </div>
  );
}

function MatchSummaryCard({ rec }: { rec: Recommendation }) {
  return (
    <div className="space-y-4 rounded-2xl border border-primary/20 bg-card p-5">
      <h3 className="font-display text-sm font-semibold text-foreground">
        {rec.fit === 'strong' ? 'Strong match for you' : 'Good match for you'}
      </h3>
      <FitFacts rec={rec} />
      <SkillChips title="Skills you have" skills={rec.matched_skills.slice(0, 6)} have />
      <SkillChips title="Also asked for" skills={rec.missing_skills.slice(0, 5)} />
    </div>
  );
}

function RoleList({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold text-foreground">{icon} {title}</h2>
      <ul className="space-y-1.5 text-sm leading-relaxed text-foreground/85">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" /> {it}
          </li>
        ))}
      </ul>
    </section>
  );
}
