import { Link } from 'react-router-dom';
import {
  Briefcase, Building2, ArrowRight, CheckCircle2, Sparkles, Users, FileText, Target, Zap,
} from 'lucide-react';
import { SeekerNav } from '@/components/seeker/SeekerNav';

/**
 * /get-started — clear two-path entry point that separates job seekers
 * from recruiters (HR). Each card leads to the right signup / login.
 */
export default function GetStarted() {
  return (
    <div className="min-h-screen bg-background">
      <SeekerNav />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-[42px]">
            Let's get you to the <span className="text-primary">right place</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            HireHand is two products in one — pick the side that fits you.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {/* Job seeker card */}
          <RoleCard
            tone="brand"
            icon={<Briefcase className="h-6 w-6" />}
            title="I'm looking for a job"
            subtitle="Job Seeker"
            description="Create a free profile, upload your resume, and get AI-matched to roles that actually fit your skills."
            bullets={[
              'Personalised recommendations ranked by match',
              'One-tap apply, track every application',
              'Save jobs, see similar roles, skills to add',
            ]}
            primaryCta="Create free profile"
            primaryHref="/seeker/signup"
            secondaryCta="Sign in"
            secondaryHref="/seeker/login"
          />

          {/* HR / Recruiter card */}
          <RoleCard
            tone="neutral"
            icon={<Building2 className="h-6 w-6" />}
            title="I'm hiring"
            subtitle="Recruiter / HR"
            description="Post roles, auto-screen resumes, run AI interviews, and shortlist with evidence-backed insights."
            bullets={[
              'AI resume screening against your JD',
              'Autonomous AI interviews with scoring',
              'Psychometric fitment + interview intelligence',
            ]}
            primaryCta="Create company account"
            primaryHref="/signup"
            secondaryCta="Sign in"
            secondaryHref="/login"
          />
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          <Feature icon={<Sparkles />} title="AI that actually matches" text="Semantic + skill + experience signals — not just keyword spam." />
          <Feature icon={<Target />} title="Only relevant roles" text="Mechanical for mechanical, frontend for frontend. No noise." />
          <Feature icon={<Zap />} title="Easy Apply" text="Your resume + profile travel with you, in one tap." />
        </div>
      </section>
    </div>
  );
}

function RoleCard({
  tone, icon, title, subtitle, description, bullets, primaryCta, primaryHref, secondaryCta, secondaryHref,
}: {
  tone: 'brand' | 'neutral';
  icon: React.ReactNode; title: string; subtitle: string; description: string;
  bullets: string[]; primaryCta: string; primaryHref: string; secondaryCta: string; secondaryHref: string;
}) {
  const brand = tone === 'brand';
  return (
    <div className={`pro-card group relative flex flex-col overflow-hidden p-7 transition-transform hover:-translate-y-0.5 ${brand ? 'ring-2 ring-primary/30' : ''}`}>
      {brand && (
        <span className="absolute right-5 top-5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary ring-1 ring-primary/20">
          <Users className="mr-1 inline h-3 w-3" /> Most popular
        </span>
      )}
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${brand ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground/80'}`}>
        {icon}
      </div>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{subtitle}</p>
      <h2 className="font-display mt-1 text-xl font-bold text-foreground sm:text-2xl">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>

      <ul className="mt-5 space-y-2">
        {bullets.map((b) => (
          <li key={b} className="flex items-start gap-2 text-sm text-foreground/85">
            <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${brand ? 'text-primary' : 'text-emerald-500'}`} />
            <span>{b}</span>
          </li>
        ))}
      </ul>

      <div className="mt-7 flex flex-col gap-2 sm:flex-row">
        <Link
          to={primaryHref}
          className={`inline-flex items-center justify-center gap-1 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${brand ? 'bg-primary text-primary-foreground' : 'bg-foreground text-background'}`}
        >
          {primaryCta} <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to={secondaryHref}
          className="inline-flex items-center justify-center gap-1 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground/85 hover:border-primary/40 hover:text-primary"
        >
          {secondaryCta}
        </Link>
      </div>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary [&>svg]:h-4 [&>svg]:w-4">
        {icon}
      </div>
      <h3 className="mt-3 font-display text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        <FileText className="mr-1 inline h-3 w-3 opacity-0" /> {text}
      </p>
    </div>
  );
}
