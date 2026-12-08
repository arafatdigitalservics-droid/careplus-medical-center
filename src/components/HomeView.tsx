import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  HeartPulse,
  Microscope,
  Moon,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CLINIC_EQUIPMENT,
  CLINIC_IMAGES,
  CLINIC_TRUST_METRICS,
  HEALTHCARE_ARTICLES,
  MEDICAL_SERVICES,
  OPENING_HOURS,
  PATIENT_TESTIMONIALS,
} from '../data/clinicCatalog';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { newsletterSchema, type Article, type Doctor } from '../types/clinic';
import type { AppRoute } from './Navbar';
import { DoctorAvatar } from './DoctorAvatar';

interface HomeViewProps {
  doctors: Doctor[];
  onNavigate: (route: AppRoute) => void;
  onSelectService: (serviceId: string) => void;
  onBookWithDoctor: (doctor: Doctor) => void;
}

export function HomeView({
  doctors,
  onNavigate,
  onSelectService,
  onBookWithDoctor,
}: HomeViewProps) {
  const { user, signInWithGoogle, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [facilityImgFailed, setFacilityImgFailed] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<{
    status: 'idle' | 'submitting' | 'success' | 'error';
    message: string;
  }>({ status: 'idle', message: '' });

  const featuredDoctors = doctors.filter((d) => d.featured).slice(0, 4);
  const popularServices = MEDICAL_SERVICES.slice(0, 6);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = newsletterSchema.safeParse({ email: newsletterEmail });
    if (!parsed.success) {
      setNewsletterState({
        status: 'error',
        message: parsed.error.issues[0]?.message || 'Enter a valid email address.',
      });
      return;
    }

    setNewsletterState({ status: 'submitting', message: '' });
    try {
      const resp = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: parsed.data.email }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to subscribe right now.');
      }
      setNewsletterState({ status: 'success', message: data.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Subscription failed. Please try again.',
      });
    }
  };

  return (
    <div className="space-y-20 pb-20">
      {/* Contextual Utility Strip (below navbar, preserving 3-zone header contract) */}
      <div className="bg-[#F4F9FC] dark:bg-[#111C2B] border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-[#17324D] dark:text-slate-100">
              24/7 Urgent Triage: (555) 234-8900
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span>450 Medical Plaza Way, Suite 100</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#1677D2] dark:hover:text-sky-400 font-medium transition-colors whitespace-nowrap"
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            {user ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('patient-portal')}
                  className="font-semibold text-[#1677D2] dark:text-sky-400 hover:underline whitespace-nowrap"
                >
                  Patient Portal ({user.displayName?.split(' ')[0] || 'Account'})
                </button>
                {isAdmin && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      /
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('doctor-portal')}
                      className="font-semibold text-[#27AE75] hover:underline whitespace-nowrap"
                    >
                      Doctor Dashboard
                    </button>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="font-semibold text-[#1677D2] dark:text-sky-400 hover:underline whitespace-nowrap"
              >
                Patient &amp; Staff Sign In
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 1. Hero Section (2-column balanced split) */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-4 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8">
            <p className="text-sm font-semibold text-[#27AE75] mb-3 tracking-normal">
              Joint Commission Accredited · Multi-Specialty Outpatient &amp; Diagnostic Center
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#17324D] dark:text-white leading-[1.12] [text-wrap:balance] mb-5">
              Your Health, Our Priority.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-[60ch] mb-8">
              CarePlus Medical Center brings 10 specialized clinical departments, wide-bore 3T
              diagnostic imaging, and same-day laboratory medicine together under one roof—with
              real-time online scheduling and direct physician portal continuity.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('booking')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Appointment</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111C2B] hover:bg-[#F4F9FC] dark:hover:bg-slate-800 text-[#17324D] dark:text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Services</span>
                <ArrowRight className="w-4 h-4 text-[#1677D2]" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#F4F9FC] dark:bg-[#111C2B]">
              {!heroImgFailed ? (
                <img
                  src={CLINIC_IMAGES.hero}
                  alt="CarePlus Medical Center modern sunlit atrium and clinical consultation wing"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <HeartPulse className="w-12 h-12 text-[#1677D2] mb-3" />
                  <p className="font-semibold text-[#17324D] dark:text-white">
                    CarePlus Medical Center Main Pavilion
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B131E]/85 via-[#0B131E]/45 to-transparent p-6 text-white">
                <p className="text-xs font-medium text-emerald-300 mb-1">
                  Same-Day Primary &amp; Specialist Availability
                </p>
                <p className="text-sm sm:text-base font-semibold">
                  Integrated consultation, 3T MRI imaging, and automated clinical laboratory on-site.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Full-Width 4-Column Trust Indicators & Statistics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
          {CLINIC_TRUST_METRICS.map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-200/90 dark:border-slate-800 p-5"
            >
              <div className="text-2xl sm:text-3xl font-bold text-[#1677D2] dark:text-sky-400 tabular-nums mb-1">
                {metric.value}
              </div>
              <div className="text-sm font-semibold text-[#17324D] dark:text-white">
                {metric.label}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">{metric.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Popular Medical Services (Asymmetric Bento Layout) */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-semibold text-[#1677D2] mb-1.5">Clinical Departments</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17324D] dark:text-white">
              Comprehensive Medical Services
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] hover:underline whitespace-nowrap shrink-0"
          >
            <span>View All 10 Services</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {popularServices.map((service, idx) => (
            <div
              key={service.id}
              className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 flex flex-col justify-between transition-colors hover:border-[#1677D2]/50 ${
                idx === 0 ? 'lg:col-span-2 bg-[#F4F9FC]/60 dark:bg-[#111C2B]' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400 mb-3">
                  <span className="font-mono font-medium text-[#1677D2] dark:text-sky-400">
                    {String(idx + 1).padStart(2, '0')} · {service.durationMinutes} min consult
                  </span>
                  <span className="tabular-nums font-medium">From ${service.baseFee}</span>
                </div>
                <h3 className="text-xl font-bold text-[#17324D] dark:text-white mb-2">
                  {service.name}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  {service.tagline}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onSelectService(service.id)}
                  className="text-sm font-semibold text-[#1677D2] dark:text-sky-400 hover:underline inline-flex items-center gap-1.5"
                >
                  <span>Department Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectService(service.id)}
                  className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#27AE75]"
                >
                  Prep &amp; Benefits
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Featured Doctors */}
      <section className="bg-[#F4F9FC] dark:bg-[#0E1826] border-y border-slate-200/80 dark:border-slate-800 py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-sm font-semibold text-[#27AE75] mb-1.5">Medical Leadership</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17324D] dark:text-white">
                Featured Board-Certified Physicians
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Browse All {doctors.length} Specialists</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {featuredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="rounded-2xl bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row gap-5"
              >
                <DoctorAvatar
                  name={doc.name}
                  avatarUrl={doc.avatarUrl}
                  specialty={doc.specialty}
                  sizeClass="w-24 h-24 sm:w-28 sm:h-28"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span>{doc.specialty}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{doc.experienceYears} yrs exp.</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">★ {doc.rating.toFixed(1)}</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#17324D] dark:text-white truncate">
                      {doc.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-2.5">
                      {doc.qualifications}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mb-4">
                      {doc.bio}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="font-semibold text-[#17324D] dark:text-white">
                        ${doc.consultationFee}
                      </span>{' '}
                      · {doc.availableDays.join(', ')}
                    </div>
                    <button
                      type="button"
                      onClick={() => onBookWithDoctor(doc)}
                      className="px-4 py-2 rounded-lg bg-[#1677D2] hover:bg-[#1262AE] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Book Visit
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Clinic Facilities Gallery & Diagnostic Technology */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#F4F9FC] dark:bg-[#111C2B]">
              {!facilityImgFailed ? (
                <img
                  src={CLINIC_IMAGES.diagnostics}
                  alt="CarePlus 3-Tesla MRI and Cardiac Imaging Diagnostic Suite"
                  referrerPolicy="no-referrer"
                  onError={() => setFacilityImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <Microscope className="w-12 h-12 text-[#1677D2] mb-3" />
                  <p className="font-semibold text-[#17324D] dark:text-white">
                    Wide-Bore 3-Tesla MRI &amp; Diagnostic Center
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B131E]/85 via-[#0B131E]/40 to-transparent p-6 text-white">
                <p className="text-xs font-medium text-sky-300 mb-1">Imaging &amp; Diagnostic Wing</p>
                <p className="text-sm font-semibold">
                  Wide-Bore 3T MRI Suite · 24-Hour Radiologist Interpretation
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#1677D2] mb-1.5">Facilities &amp; Technology</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17324D] dark:text-white mb-4">
              Hospital-Grade Diagnostics in a Calm Outpatient Setting
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              Every diagnostic wing at CarePlus is calibrated for quiet patient comfort and rapid
              clinical accuracy—eliminating external imaging delays.
            </p>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              {CLINIC_EQUIPMENT.map((item) => (
                <div key={item.title} className="py-4">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-sm font-bold text-[#17324D] dark:text-white">{item.title}</h3>
                    <span className="text-xs text-[#27AE75] font-medium whitespace-nowrap">
                      {item.department}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Patient Testimonials */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold text-[#27AE75] mb-1.5">Verified Patient Outcomes</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17324D] dark:text-white">
            Trusted by Families Across the Region
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PATIENT_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 flex flex-col justify-between"
            >
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed mb-6">
                “{t.quote}”
              </p>
              <footer className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="text-sm font-bold text-[#17324D] dark:text-white">{t.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.context}</div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* 7. Emergency Contact & Opening Hours */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-2xl bg-[#17324D] dark:bg-[#111C2B] border border-[#17324D] dark:border-slate-800 text-white p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-emerald-300 text-xs font-semibold mb-3">
                <Activity className="w-4 h-4" />
                <span>24/7 Emergency &amp; Trauma Triage</span>
              </div>
              <h2 className="text-2xl font-bold mb-3">Immediate Acute Medical Assistance</h2>
              <p className="text-sm text-slate-200 leading-relaxed mb-6">
                Our Emergency Unit is staffed around the clock by board-certified emergency physicians
                with direct access to cardiac telemetry, CT angiography, and stat lab testing.
              </p>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl bg-white/10 p-4 flex items-center gap-4">
                <PhoneCall className="w-5 h-5 text-emerald-300 shrink-0" />
                <div>
                  <div className="text-xs text-slate-300">24/7 Direct Emergency Desk</div>
                  <div className="text-lg font-bold font-mono tabular-nums">(555) 234-8900</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectService('emergency-care')}
                className="w-full py-3 rounded-xl bg-[#27AE75] hover:bg-[#219665] text-white text-sm font-semibold transition-colors"
              >
                View Emergency Care Protocols
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-8">
            <div className="flex items-center gap-2 text-[#1677D2] dark:text-sky-400 text-sm font-semibold mb-2">
              <Clock className="w-4 h-4" />
              <span>Clinic Schedule</span>
            </div>
            <h2 className="text-2xl font-bold text-[#17324D] dark:text-white mb-6">
              Opening Hours &amp; Walk-In Availability
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {OPENING_HOURS.map((row) => (
                <div
                  key={row.days}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#17324D] dark:text-white">
                      {row.days}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{row.note}</div>
                  </div>
                  <div className="text-sm font-mono font-semibold text-[#1677D2] dark:text-sky-400 tabular-nums">
                    {row.hours}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Latest Healthcare Articles */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold text-[#1677D2] mb-1.5">Clinical Knowledge Base</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17324D] dark:text-white">
            Latest Healthcare Articles
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {HEALTHCARE_ARTICLES.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span className="font-semibold text-[#27AE75]">{article.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{article.publishedDate}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{article.readTime}</span>
                </div>
                <h3 className="text-lg font-bold text-[#17324D] dark:text-white mb-2">
                  {article.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  {article.excerpt}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  By {article.authorName}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(article)}
                  className="text-sm font-semibold text-[#1677D2] dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>Read Article</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 9. Newsletter Subscription */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="rounded-2xl bg-[#E8F8EF] dark:bg-[#102620] border border-[#27AE75]/25 p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#27AE75] mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Evidence-Based Clinical Bulletin</span>
            </div>
            <h2 className="text-2xl font-bold text-[#17324D] dark:text-white mb-2">
              Receive Seasonal Prevention &amp; Screening Guides
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Monthly physician-authored updates on preventive screenings, immunization schedules,
              and new specialist availability at CarePlus Medical Center.
            </p>
          </div>
          <form onSubmit={handleNewsletterSubmit} className="w-full lg:w-auto lg:min-w-[400px]">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email address for healthcare newsletter"
                className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-[#0B131E] border border-slate-300 dark:border-slate-700 text-sm text-[#17324D] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
              />
              <button
                type="submit"
                disabled={newsletterState.status === 'submitting'}
                className="px-6 py-3 rounded-xl bg-[#27AE75] hover:bg-[#219665] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {newsletterState.status === 'submitting' ? 'Subscribing...' : 'Subscribe'}
              </button>
            </div>
            {newsletterState.status !== 'idle' && newsletterState.message && (
              <p
                className={`mt-2.5 text-xs font-medium flex items-center gap-1.5 ${
                  newsletterState.status === 'success'
                    ? 'text-[#27AE75]'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {newsletterState.status === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{newsletterState.message}</span>
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
        >
          <div className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-[#27AE75]">{selectedArticle.category}</span>
                <span aria-hidden="true"> · </span>
                <span>{selectedArticle.publishedDate}</span>
                <span aria-hidden="true"> · </span>
                <span>{selectedArticle.readTime}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close article"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2
              id="article-modal-title"
              className="text-2xl font-bold text-[#17324D] dark:text-white mb-2"
            >
              {selectedArticle.title}
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-6 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#1677D2]" />
              <span>Authored by {selectedArticle.authorName}</span>
            </p>
            <div className="space-y-4 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {selectedArticle.content}
            </div>
            <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  onNavigate('booking');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1262AE] transition-colors inline-flex items-center gap-2"
              >
                <Stethoscope className="w-4 h-4" />
                <span>Book Specialist Consultation</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
