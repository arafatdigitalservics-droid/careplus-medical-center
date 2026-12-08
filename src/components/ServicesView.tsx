import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Clock, FileText, Stethoscope } from 'lucide-react';
import { MEDICAL_SERVICES } from '../data/clinicCatalog';
import type { Doctor } from '../types/clinic';
import { DoctorAvatar } from './DoctorAvatar';

interface ServicesViewProps {
  doctors: Doctor[];
  selectedServiceId: string | null;
  onSelectService: (serviceId: string | null) => void;
  onBookService: (serviceId: string, doctor?: Doctor) => void;
}

export function ServicesView({
  doctors,
  selectedServiceId,
  onSelectService,
  onBookService,
}: ServicesViewProps) {
  const activeService = selectedServiceId
    ? MEDICAL_SERVICES.find((s) => s.id === selectedServiceId) || null
    : null;

  if (activeService) {
    const departmentDoctors = doctors.filter((d) => d.departmentId === activeService.id);
    const leadDoctor =
      doctors.find((d) => d.id === activeService.leadDoctorId) || departmentDoctors[0];

    return (
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-10">
        <button
          type="button"
          onClick={() => onSelectService(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1677D2] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All 10 Medical Services</span>
        </button>

        {/* Service Header */}
        <div className="rounded-2xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <div className="text-xs font-mono font-semibold text-[#27AE75] mb-2">
              CarePlus Department · {activeService.durationMinutes} min Consultation · From $
              {activeService.baseFee}
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#17324D] dark:text-white mb-4">
              {activeService.name}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              {activeService.description}
            </p>
            <button
              type="button"
              onClick={() => onBookService(activeService.id, leadDoctor)}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold transition-colors"
            >
              <Calendar className="w-4 h-4" />
              <span>Book {activeService.name} Appointment</span>
            </button>
          </div>

          <div className="lg:col-span-4 rounded-xl bg-white dark:bg-[#0B131E] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-slate-400">Standard Duration</span>
              <span className="font-mono font-semibold text-[#17324D] dark:text-white tabular-nums">
                {activeService.durationMinutes} minutes
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-slate-400">Consultation Fee</span>
              <span className="font-mono font-semibold text-[#1677D2] tabular-nums">
                ${activeService.baseFee} USD
              </span>
            </div>
            {activeService.equipmentHighlights && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  On-Site Equipment
                </div>
                <ul className="space-y-1.5 text-xs font-medium text-[#17324D] dark:text-slate-200">
                  {activeService.equipmentHighlights.map((eq) => (
                    <li key={eq} className="flex items-center gap-2">
                      <Stethoscope className="w-3.5 h-3.5 text-[#27AE75]" />
                      <span>{eq}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Benefits & Prep Instructions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-7">
            <h2 className="text-xl font-bold text-[#17324D] dark:text-white mb-4">
              Clinical Capabilities &amp; Patient Benefits
            </h2>
            <ul className="space-y-3">
              {activeService.benefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#27AE75] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-7">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1677D2] mb-2">
              <FileText className="w-4 h-4" />
              <span>Visit Preparation</span>
            </div>
            <h2 className="text-xl font-bold text-[#17324D] dark:text-white mb-3">
              Before Your Appointment
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
              {activeService.prepInstructions}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Clock className="w-4 h-4 text-[#27AE75]" />
              <span>Please check in 15 minutes before your scheduled slot.</span>
            </div>
          </div>
        </div>

        {/* Relevant Department Physicians */}
        {departmentDoctors.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-[#17324D] dark:text-white mb-5">
              Specialists in {activeService.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {departmentDoctors.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 flex flex-col sm:flex-row gap-5"
                >
                  <DoctorAvatar
                    name={doc.name}
                    avatarUrl={doc.avatarUrl}
                    specialty={doc.specialty}
                    sizeClass="w-24 h-24"
                  />
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-[#17324D] dark:text-white">
                        {doc.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-2">
                        {doc.qualifications}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mb-3">
                        {doc.bio}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        ${doc.consultationFee} · {doc.availableDays.join(', ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onBookService(activeService.id, doc)}
                        className="px-4 py-2 rounded-lg bg-[#1677D2] hover:bg-[#1262AE] text-white text-xs font-semibold transition-colors"
                      >
                        Book with Doctor
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Quick Switcher Across Other Services */}
        <section className="pt-6 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3">
            Explore Other CarePlus Departments
          </h3>
          <div className="flex flex-wrap gap-2">
            {MEDICAL_SERVICES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectService(s.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  s.id === activeService.id
                    ? 'bg-[#1677D2] text-white border-[#1677D2]'
                    : 'bg-white dark:bg-[#111C2B] border-slate-200 dark:border-slate-700 text-[#17324D] dark:text-slate-200 hover:border-[#1677D2]'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div>
        <p className="text-sm font-semibold text-[#1677D2] mb-1.5">Clinical Departments</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#17324D] dark:text-white mb-3">
          10 Specialized Medical Services
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          Select any department below to review full clinical scope, patient preparation guidelines,
          lead physicians, and direct appointment booking.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {MEDICAL_SERVICES.map((service, index) => {
          const leadDoc = doctors.find((d) => d.id === service.leadDoctorId);
          return (
            <div
              key={service.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 flex flex-col justify-between hover:border-[#1677D2]/50 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400 mb-2.5">
                  <span className="font-mono font-semibold text-[#1677D2] dark:text-sky-400">
                    {String(index + 1).padStart(2, '0')} · {service.durationMinutes} min
                  </span>
                  <span className="tabular-nums font-medium">From ${service.baseFee}</span>
                </div>
                <h2 className="text-xl font-bold text-[#17324D] dark:text-white mb-2">
                  {service.name}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  {service.tagline}
                </p>
                {leadDoc && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                    Department Lead: <span className="font-semibold text-[#17324D] dark:text-slate-200">{leadDoc.name}</span>
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onSelectService(service.id)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] dark:text-sky-400 hover:underline"
                >
                  <span>View Service Page</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onBookService(service.id, leadDoc)}
                  className="px-4 py-2 rounded-lg bg-[#F4F9FC] dark:bg-slate-800 hover:bg-[#1677D2] hover:text-white text-[#17324D] dark:text-slate-200 text-xs font-semibold transition-colors"
                >
                  Book Visit
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
