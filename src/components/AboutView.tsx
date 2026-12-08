import { Award, Building2, CheckCircle2, HeartHandshake, Microscope, ShieldCheck } from 'lucide-react';
import { CLINIC_EQUIPMENT, CLINIC_IMAGES } from '../data/clinicCatalog';
import type { Doctor } from '../types/clinic';
import type { AppRoute } from './Navbar';
import { DoctorAvatar } from './DoctorAvatar';

interface AboutViewProps {
  doctors: Doctor[];
  onNavigate: (route: AppRoute) => void;
}

export function AboutView({ doctors, onNavigate }: AboutViewProps) {
  const milestones = [
    {
      year: '2012',
      title: 'Clinic Founding',
      detail: 'Opened as a 4-physician internal medicine and preventive family care practice.',
    },
    {
      year: '2017',
      title: 'Diagnostic & Heart Wing Expansion',
      detail: 'Commissioned wide-bore 3T MRI, echocardiography, and CAP-accredited clinical lab.',
    },
    {
      year: '2021',
      title: '24/7 Urgent & Pediatric Center',
      detail: 'Added dedicated pediatric sensory-calm suites and round-the-clock physician triage.',
    },
    {
      year: '2026',
      title: 'Unified Digital Care Platform',
      detail: 'Launched real-time slot scheduling, unified patient portals, and telehealth continuity.',
    },
  ];

  const coreValues = [
    {
      title: 'Clinical Transparency',
      description: 'Plain-language explanations, upfront fee visibility, and immediate digital visit receipts.',
    },
    {
      title: 'Same-Roof Coordination',
      description: 'Primary care physicians, specialists, imaging, and laboratory teams share unified clinical timelines.',
    },
    {
      title: 'Zero-Compromise Safety',
      description: 'Hospital-grade sterilization, Joint Commission protocols, and verified patient data privacy.',
    },
    {
      title: 'Unhurried Care',
      description: 'Dedicated 30-to-45-minute specialist consultations designed around listening before prescribing.',
    },
  ];

  const qualityStandards = [
    'Joint Commission Ambulatory Health Care Accreditation (Renewed 2026)',
    'College of American Pathologists (CAP) Laboratory Excellence Certification',
    'American College of Radiology (ACR) 3T MRI & Low-Dose CT Accreditation',
    'HIPAA-aligned encrypted patient records and role-scoped access enforcement',
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-16">
      {/* Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <p className="text-sm font-semibold text-[#1677D2] mb-2">About CarePlus Medical Center</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#17324D] dark:text-white [text-wrap:balance] mb-4">
            Built Around Coordinated Medicine, Not Fragmented Referrals
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
            Founded in 2012, CarePlus Medical Center has grown into an integrated multi-specialty
            medical organization housing 10 clinical departments, on-site advanced radiology, and a
            24/7 emergency stabilization unit. Every patient benefits from direct communication between
            primary physicians, subspecialists, and diagnostic teams.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('booking')}
              className="px-5 py-3 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold transition-colors"
            >
              Schedule a Consultation
            </button>
            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-[#17324D] dark:text-white hover:bg-[#F4F9FC] dark:hover:bg-slate-800 transition-colors"
            >
              Meet Our Physicians
            </button>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[4/3] bg-[#F4F9FC] dark:bg-[#111C2B]">
            <img
              src={CLINIC_IMAGES.diagnostics}
              alt="CarePlus modern diagnostic imaging suite"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-8">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] mb-2">
            <Building2 className="w-4 h-4" />
            <span>Our Mission</span>
          </div>
          <h2 className="text-xl font-bold text-[#17324D] dark:text-white mb-3">
            Deliver Timely, Evidence-Based Care Under One Roof
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            To eliminate diagnostic bottlenecks and impersonal clinic experiences by uniting
            board-certified specialists, rapid on-site laboratory testing, and transparent digital
            scheduling for every family we serve.
          </p>
        </div>

        <div className="rounded-2xl bg-[#E8F8EF] dark:bg-[#102620] border border-[#27AE75]/25 p-8">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#27AE75] mb-2">
            <HeartHandshake className="w-4 h-4" />
            <span>Our Vision</span>
          </div>
          <h2 className="text-xl font-bold text-[#17324D] dark:text-white mb-3">
            Setting the Regional Standard for Preventive Outcomes
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            A healthcare ecosystem where early cardiac, metabolic, and oncologic screening catches
            risk years earlier—empowering patients with accessible data, clear guidance, and lifelong
            clinical trust.
          </p>
        </div>
      </section>

      {/* Clinic History Timeline */}
      <section>
        <h2 className="text-2xl font-bold text-[#17324D] dark:text-white mb-6">Clinic History</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {milestones.map((m) => (
            <div
              key={m.year}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6"
            >
              <div className="text-xl font-mono font-bold text-[#1677D2] tabular-nums mb-2">
                {m.year}
              </div>
              <h3 className="text-base font-bold text-[#17324D] dark:text-white mb-1.5">
                {m.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{m.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Values */}
      <section>
        <h2 className="text-2xl font-bold text-[#17324D] dark:text-white mb-6">Core Values</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {coreValues.map((val, idx) => (
            <div
              key={val.title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6"
            >
              <div className="text-xs font-mono font-semibold text-[#27AE75] mb-2">
                0{idx + 1}
              </div>
              <h3 className="text-base font-bold text-[#17324D] dark:text-white mb-2">
                {val.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {val.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Equipment & Quality Standards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1677D2] mb-2">
            <Microscope className="w-4 h-4" />
            <span>Modern Medical Equipment</span>
          </div>
          <h2 className="text-xl font-bold text-[#17324D] dark:text-white mb-4">
            On-Site Diagnostic Infrastructure
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {CLINIC_EQUIPMENT.map((eq) => (
              <div key={eq.title} className="py-3.5">
                <div className="text-sm font-semibold text-[#17324D] dark:text-white">
                  {eq.title}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">{eq.detail}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#27AE75] mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Healthcare Quality Standards &amp; Achievements</span>
            </div>
            <h2 className="text-xl font-bold text-[#17324D] dark:text-white mb-4">
              Accredited Clinical Governance
            </h2>
            <ul className="space-y-3 mb-6">
              {qualityStandards.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#27AE75] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
            <Award className="w-8 h-8 text-[#1677D2] shrink-0" />
            <div>
              <div className="text-sm font-bold text-[#17324D] dark:text-white">
                2026 Regional Patient Safety Distinction
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                98.4% verified patient satisfaction across 48,500+ annual outpatient visits.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Medical Leadership Team Summary */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-bold text-[#17324D] dark:text-white">
            Department Heads &amp; Medical Team
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('doctors')}
            className="text-sm font-semibold text-[#1677D2] hover:underline"
          >
            View Full Directory
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {doctors.slice(0, 4).map((doc) => (
            <div
              key={doc.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-5"
            >
              <DoctorAvatar
                name={doc.name}
                avatarUrl={doc.avatarUrl}
                specialty={doc.specialty}
                sizeClass="w-16 h-16 mb-3"
              />
              <h3 className="text-sm font-bold text-[#17324D] dark:text-white">{doc.name}</h3>
              <p className="text-xs text-[#1677D2] font-medium mt-0.5">{doc.specialty}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{doc.officeSuite}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
