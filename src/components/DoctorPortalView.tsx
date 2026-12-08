import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock,
  LogOut,
  Moon,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALL_CLINIC_TIME_SLOTS, WEEK_DAYS } from '../data/clinicCatalog';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ADMIN_EMAIL } from '../lib/firebase';
import {
  subscribeAllAppointmentsAdmin,
  updateAppointmentStatusByStaff,
  updateDoctorSchedule,
} from '../services/clinicService';
import {
  doctorScheduleSchema,
  type Appointment,
  type AppointmentStatus,
  type Doctor,
} from '../types/clinic';
import type { AppRoute } from './Navbar';
import { StatusLabel } from './StatusBadge';

interface DoctorPortalViewProps {
  doctors: Doctor[];
  onNavigate: (route: AppRoute) => void;
}

type DoctorTab = 'schedule' | 'weekly' | 'patients' | 'availability';

export function DoctorPortalView({ doctors, onNavigate }: DoctorPortalViewProps) {
  const { user, isAdmin, loading, signInWithGoogle, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<DoctorTab>('schedule');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctors[0]?.id || '');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [patientSearch, setPatientSearch] = useState('');

  // Status update modal
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
  const [newStatus, setNewStatus] = useState<AppointmentStatus>('Confirmed');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Schedule & Doctor Profile Management
  const activeDoctor = useMemo(
    () => doctors.find((d) => d.id === selectedDoctorId) || doctors[0],
    [doctors, selectedDoctorId]
  );
  const [docBio, setDocBio] = useState('');
  const [docSuite, setDocSuite] = useState('');
  const [docFee, setDocFee] = useState<number>(150);
  const [docDays, setDocDays] = useState<string[]>([]);
  const [docSlots, setDocSlots] = useState<string[]>([]);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isAuthorizedStaff = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    if (isAdmin) return true;
    return doctors.some((d) => d.ownerUid && d.ownerUid === user.uid);
  }, [user, isAdmin, doctors]);

  useEffect(() => {
    if (activeDoctor) {
      setDocBio(activeDoctor.bio);
      setDocSuite(activeDoctor.officeSuite);
      setDocFee(activeDoctor.consultationFee);
      setDocDays(activeDoctor.availableDays);
      setDocSlots(activeDoctor.availableSlots);
    }
  }, [activeDoctor]);

  useEffect(() => {
    if (!isAuthorizedStaff) {
      setAppointments([]);
      return;
    }
    const unsub = subscribeAllAppointmentsAdmin((items) => {
      setAppointments(items);
    });
    return () => unsub();
  }, [isAuthorizedStaff]);

  const doctorAppointments = useMemo(
    () => appointments.filter((a) => a.doctorId === activeDoctor?.id),
    [appointments, activeDoctor?.id]
  );

  const dailyAppointments = useMemo(
    () =>
      doctorAppointments
        .filter((a) => a.appointmentDate === selectedDate)
        .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)),
    [doctorAppointments, selectedDate]
  );

  const filteredQueue = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    return doctorAppointments.filter((a) => {
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchQ =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.referenceNumber.toLowerCase().includes(q) ||
        a.patientEmail.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [doctorAppointments, statusFilter, patientSearch]);

  const weeklyDates = useMemo(() => {
    const base = new Date(selectedDate + 'T00:00:00');
    const day = base.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMon);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(monday);
      dt.setDate(monday.getDate() + i);
      const iso = dt.toISOString().split('T')[0];
      return {
        label: WEEK_DAYS[i],
        iso,
        items: doctorAppointments.filter((a) => a.appointmentDate === iso),
      };
    });
  }, [selectedDate, doctorAppointments]);

  const statusChartData = useMemo(() => {
    const statuses: AppointmentStatus[] = [
      'Pending',
      'Confirmed',
      'Completed',
      'Cancelled',
      'Rejected',
      'No-show',
    ];
    return statuses.map((s) => ({
      status: s,
      count: doctorAppointments.filter((a) => a.status === s).length,
    }));
  }, [doctorAppointments]);

  const handleStatusSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppt) return;
    setSavingStatus(true);
    setFeedback(null);
    try {
      await updateAppointmentStatusByStaff(editingAppt, newStatus, doctorNotes);
      setFeedback({
        type: 'ok',
        text: `Updated ${editingAppt.referenceNumber} to ${newStatus} and notified patient.`,
      });
      setEditingAppt(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update appointment status.',
      });
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSaveDoctorSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoctor) return;
    const parsed = doctorScheduleSchema.safeParse({
      bio: docBio,
      officeSuite: docSuite,
      consultationFee: Number(docFee),
      availableDays: docDays,
      availableSlots: docSlots,
    });
    if (!parsed.success) {
      setFeedback({
        type: 'err',
        text: parsed.error.issues[0]?.message || 'Verify doctor schedule fields.',
      });
      return;
    }

    setSavingSchedule(true);
    setFeedback(null);
    try {
      await updateDoctorSchedule(activeDoctor, parsed.data);
      setFeedback({
        type: 'ok',
        text: `Published updated profile & slot schedule for ${activeDoctor.name}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update doctor schedule.',
      });
    } finally {
      setSavingSchedule(false);
    }
  };

  const toggleDay = (day: string) => {
    setDocDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleSlot = (slot: string) => {
    setDocSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16 text-center text-sm text-slate-500">
        Loading Doctor Dashboard...
      </div>
    );
  }

  if (!user || !isAuthorizedStaff) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 py-20">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#17324D] dark:text-white mb-2">
            Doctor &amp; Clinical Staff Authorization Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
            Patient schedules and medical appointment queues are protected by strict role-based
            access control. Sign in with your verified staff or Medical Director account (
            <span className="font-mono">{ADMIN_EMAIL}</span>) to manage clinic schedules.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {!user ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
              >
                Staff Sign In with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('patient-portal')}
                className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
              >
                Go to Patient Portal
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#27AE75]">
            Doctor Portal · Clinical Schedule &amp; Patient Queue
          </p>
          <h1 className="text-2xl font-bold text-[#17324D] dark:text-white">
            {activeDoctor?.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <select
              value={activeDoctor?.id || ''}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              aria-label="Select physician schedule"
              className="px-3.5 py-2 rounded-lg bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#17324D] dark:text-white"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.specialty})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => onNavigate('patient-portal')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#17324D] dark:text-slate-200 hover:border-[#1677D2]"
          >
            Patient Portal
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-6 rounded-xl border p-4 text-sm ${
            feedback.type === 'ok'
              ? 'bg-[#E8F8EF] dark:bg-emerald-950/40 border-[#27AE75]/30 text-[#17324D] dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-1.5">
          {[
            { id: 'schedule' as DoctorTab, label: 'Daily Schedule', icon: Clock },
            { id: 'weekly' as DoctorTab, label: 'Weekly Calendar', icon: CalendarDays },
            {
              id: 'patients' as DoctorTab,
              label: `Patient Queue (${doctorAppointments.length})`,
              icon: Users,
            },
            { id: 'availability' as DoctorTab, label: 'Profile & Time Slots', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-left ${
                  activeTab === tab.id
                    ? 'bg-[#1677D2] text-white'
                    : 'bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 text-[#17324D] dark:text-slate-200 hover:bg-[#F4F9FC] dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <div className="mt-6 rounded-xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
            <div className="font-bold text-[#17324D] dark:text-white">Practice Snapshot</div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pending Review</span>
              <span className="font-mono font-bold text-amber-600 tabular-nums">
                {doctorAppointments.filter((a) => a.status === 'Pending').length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Confirmed</span>
              <span className="font-mono font-bold text-[#1677D2] tabular-nums">
                {doctorAppointments.filter((a) => a.status === 'Confirmed').length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Completed</span>
              <span className="font-mono font-bold text-[#27AE75] tabular-nums">
                {doctorAppointments.filter((a) => a.status === 'Completed').length}
              </span>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'schedule' && (
            <>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
                      Daily Appointment Schedule
                    </h2>
                    <p className="text-xs text-slate-500">
                      {activeDoctor?.officeSuite} · {dailyAppointments.length} scheduled visits
                    </p>
                  </div>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-3.5 py-2 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
                  />
                </div>

                {dailyAppointments.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No appointments scheduled for {selectedDate}.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {dailyAppointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-xs font-mono text-[#1677D2] tabular-nums">
                            {appt.timeSlot} · {appt.referenceNumber} · {appt.appointmentType}
                          </div>
                          <div className="text-base font-bold text-[#17324D] dark:text-white mt-0.5">
                            {appt.patientName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {appt.patientPhone} · {appt.reason || 'Routine evaluation'}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusLabel status={appt.status} />
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAppt(appt);
                              setNewStatus(appt.status);
                              setDoctorNotes(appt.doctorNotes || '');
                            }}
                            className="px-3.5 py-2 rounded-lg bg-[#F4F9FC] dark:bg-slate-800 hover:bg-[#1677D2] hover:text-white text-xs font-semibold transition-colors"
                          >
                            Update Status
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recharts Status Distribution */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6">
                <h3 className="text-base font-bold text-[#17324D] dark:text-white mb-4">
                  Appointment Status Analytics
                </h3>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#27AE75" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {activeTab === 'weekly' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
                  Weekly Clinical Calendar
                </h2>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {weeklyDates.map((day) => {
                  const worksToday = activeDoctor?.availableDays.includes(day.label);
                  return (
                    <div
                      key={day.iso}
                      className={`rounded-xl border p-3 min-h-[180px] flex flex-col ${
                        worksToday
                          ? 'bg-[#F4F9FC]/60 dark:bg-[#0B131E] border-slate-200 dark:border-slate-800'
                          : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/60 opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold mb-2 pb-1.5 border-b border-slate-200 dark:border-slate-800">
                        <span>{day.label}</span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {day.iso.slice(5)}
                        </span>
                      </div>
                      {day.items.length === 0 ? (
                        <span className="text-[11px] text-slate-400">
                          {worksToday ? 'Open slots' : 'Off duty'}
                        </span>
                      ) : (
                        <div className="space-y-2">
                          {day.items.map((appt) => (
                            <button
                              key={appt.id}
                              type="button"
                              onClick={() => {
                                setEditingAppt(appt);
                                setNewStatus(appt.status);
                                setDoctorNotes(appt.doctorNotes || '');
                              }}
                              className="w-full text-left p-2 rounded-lg bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-700 hover:border-[#1677D2]"
                            >
                              <div className="text-[11px] font-mono font-semibold text-[#1677D2] tabular-nums">
                                {appt.timeSlot}
                              </div>
                              <div className="text-xs font-semibold text-[#17324D] dark:text-white truncate">
                                {appt.patientName}
                              </div>
                              <div className="text-[11px] text-slate-500">{appt.status}</div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'patients' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
                  Upcoming &amp; All Patients Queue
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                      placeholder="Search patient or ref..."
                      className="pl-8 pr-3 py-1.5 rounded-lg bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    <option value="all">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Rejected">Rejected</option>
                    <option value="No-show">No-show</option>
                  </select>
                </div>
              </div>

              {filteredQueue.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No patient bookings match the current filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                        <th className="py-3 pr-4 font-semibold">Reference</th>
                        <th className="py-3 pr-4 font-semibold">Patient</th>
                        <th className="py-3 pr-4 font-semibold">Date &amp; Time</th>
                        <th className="py-3 pr-4 font-semibold">Status</th>
                        <th className="py-3 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredQueue.map((appt) => (
                        <tr key={appt.id} className="hover:bg-[#F4F9FC]/60 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 pr-4 font-mono text-xs text-[#1677D2] tabular-nums">
                            {appt.referenceNumber}
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="font-semibold text-[#17324D] dark:text-white">
                              {appt.patientName}
                            </div>
                            <div className="text-xs text-slate-500">{appt.patientPhone}</div>
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-xs tabular-nums">
                            {appt.appointmentDate} · {appt.timeSlot}
                          </td>
                          <td className="py-3.5 pr-4">
                            <StatusLabel status={appt.status} />
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAppt(appt);
                                setNewStatus(appt.status);
                                setDoctorNotes(appt.doctorNotes || '');
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-[#1677D2]"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'availability' && activeDoctor && (
            <form
              onSubmit={handleSaveDoctorSchedule}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 space-y-6"
            >
              <div>
                <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
                  Doctor Profile &amp; Available Time Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Changes publish immediately to the CarePlus Doctors Directory and Appointment Booking slot engine.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Office Suite</label>
                  <input
                    type="text"
                    required
                    value={docSuite}
                    onChange={(e) => setDocSuite(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Consultation Fee (USD)</label>
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    required
                    value={docFee}
                    onChange={(e) => setDocFee(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Professional Biography</label>
                <textarea
                  rows={3}
                  required
                  value={docBio}
                  onChange={(e) => setDocBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Available Clinic Days</label>
                <div className="flex flex-wrap gap-2">
                  {WEEK_DAYS.map((day) => {
                    const active = docDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#1677D2] border-[#1677D2] text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  Available Daily Time Slots ({docSlots.length} selected)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {ALL_CLINIC_TIME_SLOTS.map((slot) => {
                    const active = docSlots.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleSlot(slot)}
                        className={`py-2 px-2 rounded-lg border text-xs font-mono tabular-nums transition-colors ${
                          active
                            ? 'bg-[#27AE75] border-[#27AE75] text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSchedule}
                className="px-6 py-2.5 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {savingSchedule ? 'Publishing Schedule...' : 'Save Doctor Profile & Availability'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Update Appointment Status Modal */}
      {editingAppt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleStatusSave}
            className="max-w-lg w-full rounded-2xl bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div>
              <div className="text-xs font-mono text-[#1677D2]">{editingAppt.referenceNumber}</div>
              <h3 className="text-lg font-bold text-[#17324D] dark:text-white">
                Update Visit Status — {editingAppt.patientName}
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                {editingAppt.appointmentDate} · {editingAppt.timeSlot}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Appointment Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as AppointmentStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled (Releases Slot)</option>
                <option value="Rejected">Rejected (Releases Slot)</option>
                <option value="No-show">No-show</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Clinical / Follow-Up Notes (Visible in Patient Portal)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                placeholder="Preparation guidance, post-visit summary, or lab instructions..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAppt(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingStatus}
                className="px-5 py-2 rounded-lg bg-[#1677D2] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {savingStatus ? 'Saving...' : 'Save Status Update'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
