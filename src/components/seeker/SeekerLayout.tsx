/**
 * SeekerLayout — scoped design system wrapper for all job-seeker pages.
 *
 * Scoped palette: HR dashboard keeps its existing dark/light palette
 * untouched. The seeker side overrides shadcn tokens with the Flat-Design
 * sky/blue palette inside its DOM subtree only.
 *
 * Theme follows the global ThemeProvider (default: dark). Both dark and
 * light variants are defined in `styles/seeker.css`; a user who toggles
 * the theme sees the correct variant without any JS switching logic here.
 *
 * Also loads Lexend + Source Sans 3 once per session.
 */
import { useEffect } from 'react';
import '@/styles/seeker.css';

export function SeekerLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const id = 'seeker-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700;800&family=Source+Sans+3:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  return <div className="seeker-scope">{children}</div>;
}
