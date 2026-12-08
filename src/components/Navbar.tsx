import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppRoute =
  | 'home'
  | 'services'
  | 'doctors'
  | 'about'
  | 'booking'
  | 'patient-portal'
  | 'doctor-portal';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function Navbar({ activeRoute, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; route: AppRoute }[] = [
    { label: 'Home', route: 'home' },
    { label: 'Services', route: 'services' },
    { label: 'Doctors', route: 'doctors' },
    { label: 'About', route: 'about' },
    { label: 'Portals', route: 'patient-portal' },
  ];

  const isPortalRoute = activeRoute === 'patient-portal' || activeRoute === 'doctor-portal';

  const handleNav = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B131E]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-left text-lg sm:text-xl font-bold tracking-tight text-[#17324D] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677D2]"
        >
          CarePlus Medical Center
        </button>

        {/* Zone 2: 5 Single-line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive =
              item.route === 'patient-portal' ? isPortalRoute : activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#1677D2] border-[#1677D2]'
                    : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#17324D] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('booking')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677D2]"
          >
            Book Appointment
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#17324D] dark:text-slate-200 hover:bg-[#F4F9FC] dark:hover:bg-slate-800 transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B131E] px-5 py-4 space-y-2">
          {navItems.map((item) => {
            const isActive =
              item.route === 'patient-portal' ? isPortalRoute : activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#F4F9FC] dark:bg-slate-800 text-[#1677D2]'
                    : 'text-[#17324D] dark:text-slate-200 hover:bg-[#F4F9FC] dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNav('booking')}
            className="w-full mt-2 px-4 py-2.5 rounded-lg bg-[#1677D2] text-white text-sm font-semibold text-center"
          >
            Book Appointment
          </button>
        </div>
      )}
    </header>
  );
}
