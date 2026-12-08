import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { MEDICAL_SERVICES } from '../data/clinicCatalog';
import { useAuth } from '../context/AuthContext';
import {
  bookAppointmentAtomic,
  downloadAppointmentReceipt,
  subscribeBookedSlots,
} from '../services/clinicService';
import {
  bookingFormSchema,
  type Appointment,
  type AppointmentType,
  type Doctor,
} from '../types/clinic';
import type { AppRoute } from './Navbar';

interface BookingViewProps {
  doctors: Doctor[];
  preselectedDepartmentId?: string | null;
  preselectedDoctorId?: string | null;
  onNavigate: (route: AppRoute) => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDayAbbrev(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()] || '';
}

export function BookingView({
  doctors,
  preselectedDepartmentId,
  preselectedDoctorId,
  onNavigate,
}: BookingViewProps) {
  const { user, profile, signInWithGoogle } = useAuth();

  const initialDoctor =
    doctors.find((d) => d.id === preselectedDoctorId) ||
    doctors.find((d) => d.departmentId === preselectedDepartmentId) ||
    doctors[0];

  const [departmentId, setDepartmentId] = useState(
    preselectedDepartmentId || initialDoctor?.departmentId || MEDICAL_SERVICES[0].id
  );
  const [doctorId, setDoctorId] = useState(initialDoctor?.id || doctors[0]?.id || '');
  const [appointmentDate, setAppointmentDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState('');
  const [appointmentType, setAppointmentType] = useState<AppointmentType>('In-Person Consultation');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [reason, setReason] = useState('');

  const [bookedSlots, setBookedSlots] = useState<Set<string>>(new Set());
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName((prev) => prev || profile.fullName || '');
      setPhone((prev) => prev || profile.phone || '');
      setEmail((prev) => prev || profile.email || '');
      setDateOfBirth((prev) => prev || profile.dateOfBirth || '');
    } else if (user) {
      setFullName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (preselectedDepartmentId) {
      setDepartmentId(preselectedDepartmentId);
      const deptDoc = doctors.find((d) => d.departmentId === preselectedDepartmentId);
      if (deptDoc && !preselectedDoctorId) {
        setDoctorId(deptDoc.id);
      }
    }
    if (preselectedDoctorId) {
      const targetDoc = doctors.find((d) => d.id === preselectedDoctorId);
      if (targetDoc) {
        setDoctorId(targetDoc.id);
        setDepartmentId(targetDoc.departmentId);
      }
    }
  }, [preselectedDepartmentId, preselectedDoctorId, doctors]);

  const departmentDoctors = useMemo(() => {
    const filtered = doctors.filter((d) => d.departmentId === departmentId);
    return filtered.length > 0 ? filtered : doctors;
  }, [doctors, departmentId]);

  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === doctorId) || departmentDoctors[0],
    [doctors, doctorId, departmentDoctors]
  );

  const selectedService = useMemo(
    () => MEDICAL_SERVICES.find((s) => s.id === departmentId) || MEDICAL_SERVICES[0],
    [departmentId]
  );

  // Real-time Firestore slot availability subscription
  useEffect(() => {
    if (!selectedDoctor?.id || !appointmentDate) return;
    setSlotsLoading(true);
    setTimeSlot('');
    const unsub = subscribeBookedSlots(selectedDoctor.id, appointmentDate, (taken) => {
      setBookedSlots(taken);
      setSlotsLoading(false);
    });
    return () => unsub();
  }, [selectedDoctor?.id, appointmentDate]);

  const selectedDayAbbrev = getDayAbbrev(appointmentDate);
  const doctorWorksOnSelectedDay = selectedDoctor
    ? selectedDoctor.availableDays.includes(selectedDayAbbrev)
    : false;

  const handleDepartmentChange = (newDeptId: string) => {
    setDepartmentId(newDeptId);
    const matching = doctors.find((d) => d.departmentId === newDeptId);
    if (matching) {
      setDoctorId(matching.id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg('Please sign in with your patient account to confirm and lock your time slot.');
      return;
    }

    if (!selectedDoctor) {
      setErrorMsg('Please select an attending specialist.');
      return;
    }

    if (!doctorWorksOnSelectedDay) {
      setErrorMsg(
        `${selectedDoctor.name} holds clinic hours on ${selectedDoctor.availableDays.join(', ')}. Please choose an available day.`
      );
      return;
    }

    if (bookedSlots.has(timeSlot)) {
      setErrorMsg('This time slot is already reserved. Please select an open slot.');
      return;
    }

    const parsed = bookingFormSchema.safeParse({
      fullName,
      phone,
      email,
      dateOfBirth,
      departmentId,
      doctorId: selectedDoctor.id,
      appointmentDate,
      timeSlot,
      appointmentType,
      reason,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Please check all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await bookAppointmentAtomic({
        values: parsed.data,
        doctor: selectedDoctor,
        departmentName: selectedService.name,
        patientUid: user.uid,
      });
      setConfirmedAppointment(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete booking. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedAppointment) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14">
        <div className="rounded-2xl bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-8 sm:p-10">
          <div className="w-12 h-12 rounded-xl bg-[#E8F8EF] dark:bg-emerald-950/60 text-[#27AE75] flex items-center justify-center mb-5">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-xs font-mono font-semibold text-[#27AE75] mb-1">
            Booking Reference: {confirmedAppointment.referenceNumber}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#17324D] dark:text-white mb-3">
            Appointment Reserved &amp; Confirmation Sent
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
            Your time slot has been locked in real time and your confirmation notice has been
            dispatched to <span className="font-semibold">{confirmedAppointment.patientEmail}</span>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-800 p-5 mb-8 text-sm">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Specialist</div>
              <div className="font-semibold text-[#17324D] dark:text-white">
                {confirmedAppointment.doctorName}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Department</div>
              <div className="font-semibold text-[#17324D] dark:text-white">
                {confirmedAppointment.departmentName}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Date &amp; Time</div>
              <div className="font-mono font-semibold text-[#1677D2] tabular-nums">
                {confirmedAppointment.appointmentDate} · {confirmedAppointment.timeSlot}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Status &amp; Fee</div>
              <div className="font-semibold text-[#17324D] dark:text-white tabular-nums">
                {confirmedAppointment.status} · ${confirmedAppointment.consultationFee}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => downloadAppointmentReceipt(confirmedAppointment)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download Receipt</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('patient-portal')}
              className="px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-[#17324D] dark:text-white hover:bg-[#F4F9FC] dark:hover:bg-slate-800 transition-colors"
            >
              Manage in Patient Portal
            </button>
            <button
              type="button"
              onClick={() => setConfirmedAppointment(null)}
              className="px-4 py-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-[#1677D2]"
            >
              Book Another Visit
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12">
      <div className="mb-8">
        <p className="text-sm font-semibold text-[#1677D2] mb-1.5">Real-Time Scheduling</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#17324D] dark:text-white mb-2">
          Book a Medical Appointment
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          Live availability checks prevent double-booking and reserve your consultation slot
          atomically.
        </p>
      </div>

      {!user && (
        <div className="mb-8 rounded-2xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-[#1677D2]/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-[#17324D] dark:text-white">
                Patient Sign-In Required to Confirm Reservation
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                You can browse real-time open slots below, then sign in with Google to lock your
                slot and track your booking in the Patient Portal.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            Sign In with Google
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Form Inputs */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
              01. Department, Specialist &amp; Real-Time Slot
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Medical Department *
                </label>
                <select
                  value={departmentId}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                >
                  {MEDICAL_SERVICES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (${s.baseFee})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Attending Doctor *
                </label>
                <select
                  value={selectedDoctor?.id || ''}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                >
                  {departmentDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (${d.consultationFee})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Appointment Date * (Clinic days: {selectedDoctor?.availableDays.join(', ')})
                </label>
                <input
                  type="date"
                  min={getTodayDateString()}
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Appointment Type *
                </label>
                <select
                  value={appointmentType}
                  onChange={(e) => setAppointmentType(e.target.value as AppointmentType)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                >
                  <option value="In-Person Consultation">In-Person Consultation</option>
                  <option value="Follow-Up Visit">Follow-Up Visit</option>
                  <option value="Telehealth Video">Telehealth Video</option>
                  <option value="Diagnostic Review">Diagnostic Review</option>
                </select>
              </div>
            </div>

            {/* Dynamic Real-Time Slot Grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Available Time Slots for {appointmentDate} ({selectedDayAbbrev}) *
                </span>
                {slotsLoading && (
                  <span className="text-xs text-[#1677D2]">Checking live availability...</span>
                )}
              </div>

              {!doctorWorksOnSelectedDay ? (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
                  {selectedDoctor?.name} does not hold clinic hours on {selectedDayAbbrev}. Available
                  days: <span className="font-semibold">{selectedDoctor?.availableDays.join(', ')}</span>.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {selectedDoctor?.availableSlots.map((slot) => {
                    const isBooked = bookedSlots.has(slot);
                    const isSelected = timeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setTimeSlot(slot)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-mono font-semibold tabular-nums transition-colors ${
                          isBooked
                            ? 'bg-slate-100 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-400 line-through cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#1677D2] border-[#1677D2] text-white'
                              : 'bg-white dark:bg-[#0B131E] border-slate-200 dark:border-slate-700 text-[#17324D] dark:text-slate-200 hover:border-[#1677D2]'
                        }`}
                      >
                        {slot}
                        {isBooked ? ' · Booked' : ''}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
              02. Patient Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Patient full legal name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 014-8820"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="patient@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Date of Birth (Optional)
                </label>
                <input
                  type="date"
                  max={getTodayDateString()}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Reason for Visit (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe symptoms, screening requests, or follow-up questions..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] disabled:opacity-60 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>{submitting ? 'Reserving Slot...' : 'Confirm Appointment Booking'}</span>
            </button>
          </div>
        </div>

        {/* Right: Booking Summary Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-6 sticky top-24 space-y-5">
            <h2 className="text-base font-bold text-[#17324D] dark:text-white">
              Appointment Summary
            </h2>
            <div className="space-y-3 text-sm border-y border-slate-200 dark:border-slate-800 py-4">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Department</span>
                <span className="font-semibold text-right text-[#17324D] dark:text-white">
                  {selectedService.name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Specialist</span>
                <span className="font-semibold text-right text-[#17324D] dark:text-white">
                  {selectedDoctor?.name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Suite</span>
                <span className="text-right text-[#17324D] dark:text-slate-200">
                  {selectedDoctor?.officeSuite}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Date &amp; Slot</span>
                <span className="font-mono font-semibold text-[#1677D2] tabular-nums">
                  {appointmentDate} · {timeSlot || 'Select slot'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Consultation Fee</span>
                <span className="font-bold text-[#17324D] dark:text-white tabular-nums">
                  ${selectedDoctor?.consultationFee ?? selectedService.baseFee} USD
                </span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#27AE75] shrink-0 mt-0.5" />
                <span>Atomic double-booking protection locks your slot immediately upon confirmation.</span>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#1677D2] shrink-0 mt-0.5" />
                <span>Free cancellation or rescheduling anytime from your Patient Portal.</span>
              </div>
              <div className="flex items-start gap-2">
                <UserCheck className="w-4 h-4 text-[#27AE75] shrink-0 mt-0.5" />
                <span>Instant HTML receipt &amp; automated email/portal reminder alerts.</span>
              </div>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
