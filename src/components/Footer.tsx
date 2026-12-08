import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  onSelectService: (serviceId: string) => void;
}

export function Footer({ onNavigate, onSelectService }: FooterProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="bg-[#17324D] dark:bg-[#070D14] text-slate-200 border-t border-slate-800 mt-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-4 space-y-3">
          <div className="text-lg font-bold text-white">CarePlus Medical Center</div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Joint Commission accredited multi-specialty outpatient clinic, diagnostic imaging suite,
            and 24/7 emergency stabilization unit.
          </p>
          <p className="text-xs text-slate-400">
            450 Medical Plaza Way, Suite 100 · Emergency Desk: (555) 234-8900
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Navigation
          </div>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="block text-slate-300 hover:text-white transition-colors"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="block text-slate-300 hover:text-white transition-colors"
          >
            About Us &amp; Standards
          </button>
          <button
            type="button"
            onClick={() => onNavigate('doctors')}
            className="block text-slate-300 hover:text-white transition-colors"
          >
            Doctors Directory
          </button>
          <button
            type="button"
            onClick={() => onNavigate('booking')}
            className="block text-slate-300 hover:text-white transition-colors"
          >
            Book Appointment
          </button>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Key Departments
          </div>
          {[
            { id: 'cardiology', label: 'Cardiology' },
            { id: 'general-consultation', label: 'General Consultation' },
            { id: 'diagnostic-services', label: 'Diagnostic Services' },
            { id: 'emergency-care', label: 'Emergency Care' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectService(item.id)}
              className="block text-slate-300 hover:text-white transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="md:col-span-2 space-y-3 text-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Portals &amp; Theme
          </div>
          <button
            type="button"
            onClick={() => onNavigate('patient-portal')}
            className="block text-slate-300 hover:text-white transition-colors"
          >
            Patient Portal
          </button>
          <button
            type="button"
            onClick={() => onNavigate('doctor-portal')}
            className="block text-slate-300 hover:text-white transition-colors"
          >
            Doctor Dashboard
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="mt-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>© 2026 CarePlus Medical Center. All clinical records encrypted &amp; access-controlled.</span>
          <span>Outpatient Hours: Mon–Fri 08:00–20:00 · Emergency: 24/7</span>
        </div>
      </div>
    </footer>
  );
}
