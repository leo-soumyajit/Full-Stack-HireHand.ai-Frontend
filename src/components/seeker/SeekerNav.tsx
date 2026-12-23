import { Link, useNavigate, NavLink } from 'react-router-dom';
import { Briefcase, LayoutDashboard, LogOut, User, Moon, Sun, Building, Search } from 'lucide-react';
import { useSeekerStore } from '@/store/seekerStore';
import { useTheme } from '@/components/ThemeProvider';
import { cn } from '@/lib/utils';

/** Tiny inline theme toggle that uses the global ThemeProvider. */
function SeekerThemeToggle() {
  const { theme, setTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-[hsl(var(--seeker-text-muted))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--seeker-text))]"
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </button>
  );
}

export function SeekerNav() {
  const { isAuthenticated, seeker, logout } = useSeekerStore();
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) => cn(
    'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1.5 text-sm font-medium transition-colors sm:px-3',
    isActive
      ? 'bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))]'
      : 'text-[hsl(var(--seeker-text-muted))] hover:text-[hsl(var(--seeker-text))]',
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[hsl(var(--border))] bg-[hsl(var(--seeker-surface)/0.9)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4">
        <Link to="/jobs" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]">
            <Briefcase className="h-5 w-5" />
          </div>
          <span className="font-display whitespace-nowrap text-base font-bold sm:text-lg tracking-tight text-[hsl(var(--seeker-text))]">
            HireHand<span className="text-[hsl(var(--primary))]"> Jobs</span>
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          <NavLink to="/jobs" end className={(s) => cn(navLinkClass(s), !isAuthenticated && 'hidden sm:inline-flex')} aria-label="Browse jobs">
            <Search className="h-4 w-4 sm:hidden" /> <span className="hidden sm:inline">Browse jobs</span>
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/seeker/dashboard" className={navLinkClass} aria-label="Dashboard">
                <LayoutDashboard className="h-4 w-4" /> <span className="hidden sm:inline">Dashboard</span>
              </NavLink>

              <SeekerThemeToggle />

              <Link
                to="/seeker/onboarding"
                className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-[hsl(var(--border))] hover:ring-[hsl(var(--primary)/0.4)]"
                title="Profile"
              >
                {seeker?.avatar_url
                  ? <img src={seeker.avatar_url} alt="me" className="h-8 w-8 rounded-full object-cover" />
                  : <User className="h-4 w-4 text-[hsl(var(--seeker-text-muted))]" />}
              </Link>
              <button
                onClick={() => { logout(); navigate('/jobs'); }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[hsl(var(--seeker-text-muted))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--seeker-text))]"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <SeekerThemeToggle />
              <Link
                to="/login"
                className="hidden items-center gap-1 rounded-full px-3 py-1.5 text-sm text-[hsl(var(--seeker-text-muted))] hover:text-[hsl(var(--seeker-text))] sm:inline-flex"
                title="Recruiter login"
              >
                <Building className="h-3.5 w-3.5" /> For employers
              </Link>
              <Link
                to="/seeker/login"
                className="whitespace-nowrap rounded-full px-2 py-1.5 text-sm font-medium sm:px-3 text-[hsl(var(--seeker-text-muted))] hover:text-[hsl(var(--seeker-text))]"
              >
                Sign in
              </Link>
              <Link
                to="/seeker/signup"
                className="whitespace-nowrap rounded-full bg-[hsl(var(--primary))] px-4 py-1.5 text-sm font-semibold text-[hsl(var(--primary-foreground))] hover:opacity-90"
              >
                <span className="sm:hidden">Sign up</span><span className="hidden sm:inline">Get started</span>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
