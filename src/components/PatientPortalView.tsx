import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Clock,
  Download,
  FileText,
  KeyRound,
  LogOut,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  User,
  X,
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
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  cancelAppointmentAtomic,
  downloadAppointmentReceipt,
  markNotificationRead,
  rescheduleAppointmentAtomic,
  subscribeBookedSlots,
  subscribePatientAppointments,
  updateUserProfile,
} from '../services/clinicService';
import {
  patientProfileSchema,
  type Appointment,
  type Doctor,
} from '../types/clinic';
import type { AppRoute } from './Navbar';
import { StatusLabel } from './StatusBadge';

interface PatientPortalViewProps {
  doctors: Doctor[];
  onNavigate: (route: AppRoute) => void;
}

type PortalTab = 'overview' | 'appointments' | 'notifications' | 'profile';

export function PatientPortalView({ doctors, onNavigate }: PatientPortalViewProps) {
  const {
    user,
    profile,
    notifications,
    loading,
    isAdmin,
    signInWithGoogle,
    logout,
    refreshProfile,
    sendSecurityResetEmail,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [apptFilter, setApptFilter] = useState<'upcoming' | 'history' | 'all'>('upcoming');
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTimeSlot, setNewTimeSlot] = useState('');
  const [bookedSlotsForReschedule, setBookedSlotsForReschedule] = useState<Set<string>>(new Set());
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifySms, setNotifySms] = useState(false);
  const [notifyReminders, setNotifyReminders] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [securityMsg, setSecurityMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPhone(profile.phone || '');
      setDateOfBirth(profile.dateOfBirth || '');
      setBloodGroup(profile.bloodGroup || '');
      setEmergencyContact(profile.emergencyContact || '');
      setNotifyEmail(profile.notifyEmail);
      setNotifySms(profile.notifySms);
      setNotifyReminders(profile.notifyReminders);
    }
  }, [profile]);

  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setAppointments([]);
      return;
    }
    const unsub = subscribePatientAppointments(user.uid, (items) => {
      setAppointments(items);
    });
    return () => unsub();
  }, [user?.uid, user?.emailVerified]);

  // Live slot check when rescheduling
  useEffect(() => {
    if (!rescheduleTarget || !newDate) return;
    setNewTimeSlot('');
    const unsub = subscribeBookedSlots(rescheduleTarget.doctorId, newDate, (taken) => {
      setBookedSlotsForReschedule(taken);
    });
    return () => unsub();
  }, [rescheduleTarget, newDate]);

  const upcomingAppointments = useMemo(
    () => appointments.filter((a) => a.status === 'Pending' || a.status === 'Confirmed'),
    [appointments]
  );

  const historyAppointments = useMemo(
    () => appointments.filter((a) => a.status !== 'Pending' && a.status !== 'Confirmed'),
    [appointments]
  );

  const filteredAppointments = useMemo(() => {
    if (apptFilter === 'upcoming') return upcomingAppointments;
    if (apptFilter === 'history') return historyAppointments;
    return appointments;
  }, [apptFilter, upcomingAppointments, historyAppointments, appointments]);

  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};
    appointments.forEach((a) => {
      counts[a.departmentName] = (counts[a.departmentName] || 0) + 1;
    });
    const entries = Object.entries(counts).map(([department, visits]) => ({
      department: department.split(' ')[0],
      visits,
    }));
    return entries.length > 0
      ? entries
      : [
          { department: 'Upcoming', visits: upcomingAppointments.length },
          { department: 'Completed', visits: historyAppointments.length },
        ];
  }, [appointments, upcomingAppointments.length, historyAppointments.length]);

  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;

  const handleCancel = async (appt: Appointment) => {
    setBusyId(appt.id);
    setActionMsg(null);
    try {
      await cancelAppointmentAtomic(appt);
      setActionMsg({
        type: 'ok',
        text: `Appointment ${appt.referenceNumber} cancelled and slot released.`,
      });
      if (selectedAppt?.id === appt.id) setSelectedAppt(null);
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not cancel appointment.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !newDate || !newTimeSlot) {
      setActionMsg({ type: 'err', text: 'Select a new date and open time slot.' });
      return;
    }
    setBusyId(rescheduleTarget.id);
    setActionMsg(null);
    try {
      await rescheduleAppointmentAtomic(rescheduleTarget, newDate, newTimeSlot);
      setActionMsg({
        type: 'ok',
        text: `Appointment ${rescheduleTarget.referenceNumber} rescheduled to ${newDate} at ${newTimeSlot}.`,
      });
      setRescheduleTarget(null);
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to reschedule appointment.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const parsed = patientProfileSchema.safeParse({
      fullName,
      phone,
      dateOfBirth,
      bloodGroup,
      emergencyContact,
      notifyEmail,
      notifySms,
      notifyReminders,
    });
    if (!parsed.success) {
      setActionMsg({
        type: 'err',
        text: parsed.error.issues[0]?.message || 'Check your profile inputs.',
      });
      return;
    }

    setSavingProfile(true);
    setActionMsg(null);
    try {
      await updateUserProfile(user.uid, parsed.data);
      await refreshProfile();
      setActionMsg({ type: 'ok', text: 'Profile and notification preferences saved.' });
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSecurityAction = async () => {
    try {
      const msg = await sendSecurityResetEmail();
      setSecurityMsg(msg);
    } catch (err) {
      setSecurityMsg(err instanceof Error ? err.message : 'Unable to trigger security check.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Loading Patient Portal...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 py-20">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#F4F9FC] dark:bg-slate-800 text-[#1677D2] flex items-center justify-center mx-auto mb-5">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#17324D] dark:text-white mb-2">
            CarePlus Patient Portal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
            Sign in securely to view your upcoming consultations, download official appointment
            receipts, reschedule visits, and manage notification preferences. Your records are
            isolated strictly to your verified account.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold transition-colors"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const rescheduleDoctor = rescheduleTarget
    ? doctors.find((d) => d.id === rescheduleTarget.doctorId)
    : null;

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8">
      {/* Portal Mode Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#27AE75]">Patient Portal · Private Care Workspace</p>
          <h1 className="text-2xl font-bold text-[#17324D] dark:text-white">
            Welcome back, {profile?.fullName || user.displayName || 'Patient'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('doctor-portal')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#17324D] dark:text-slate-200 hover:border-[#1677D2] transition-colors whitespace-nowrap"
            >
              Switch to Doctor Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('booking')}
            className="px-4 py-2 rounded-lg bg-[#1677D2] hover:bg-[#1262AE] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Book New Appointment
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-[#F4F9FC] dark:hover:bg-slate-800"
            aria-label="Toggle color theme"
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

      {actionMsg && (
        <div
          className={`mb-6 rounded-xl border p-4 text-sm flex items-center justify-between gap-3 ${
            actionMsg.type === 'ok'
              ? 'bg-[#E8F8EF] dark:bg-emerald-950/40 border-[#27AE75]/30 text-[#17324D] dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span>{actionMsg.text}</span>
          <button type="button" onClick={() => setActionMsg(null)} aria-label="Dismiss message">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3 space-y-1.5">
          {[
            { id: 'overview' as PortalTab, label: 'Dashboard Overview', icon: Calendar },
            {
              id: 'appointments' as PortalTab,
              label: `Appointments (${appointments.length})`,
              icon: Clock,
            },
            {
              id: 'notifications' as PortalTab,
              label: `Notifications (${unreadNotifCount})`,
              icon: Bell,
            },
            { id: 'profile' as PortalTab, label: 'Profile & Preferences', icon: User },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#1677D2] text-white'
                    : 'bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 text-[#17324D] dark:text-slate-200 hover:bg-[#F4F9FC] dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Visits', val: appointments.length, accent: 'text-[#17324D] dark:text-white' },
                  { label: 'Upcoming', val: upcomingAppointments.length, accent: 'text-[#1677D2]' },
                  {
                    label: 'Completed',
                    val: appointments.filter((a) => a.status === 'Completed').length,
                    accent: 'text-[#27AE75]',
                  },
                  { label: 'Unread Alerts', val: unreadNotifCount, accent: 'text-amber-600' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-5"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {stat.label}
                    </div>
                    <div className={`text-2xl font-bold tabular-nums ${stat.accent}`}>
                      {stat.val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Analytics + Profile Card */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6">
                  <h2 className="text-base font-bold text-[#17324D] dark:text-white mb-4">
                    Visit Distribution by Department
                  </h2>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="visits" fill="#1677D2" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="md:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F4F9FC] dark:bg-[#111C2B] p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="text-base font-bold text-[#17324D] dark:text-white mb-3">
                      Patient Profile Summary
                    </h2>
                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Email</dt>
                        <dd className="font-medium text-[#17324D] dark:text-slate-200 truncate">
                          {profile?.email || user.email}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Phone</dt>
                        <dd className="font-medium text-[#17324D] dark:text-slate-200">
                          {profile?.phone || 'Not set'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Blood Group</dt>
                        <dd className="font-medium text-[#17324D] dark:text-slate-200">
                          {profile?.bloodGroup || 'Not set'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Reminders</dt>
                        <dd className="font-medium text-[#27AE75]">
                          {profile?.notifyReminders ? 'Enabled' : 'Paused'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="mt-5 w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B131E] text-xs font-semibold text-[#17324D] dark:text-white hover:border-[#1677D2]"
                  >
                    Edit Profile &amp; Preferences
                  </button>
                </div>
              </div>

              {/* Upcoming Preview */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h2 className="text-base font-bold text-[#17324D] dark:text-white">
                    Upcoming Appointments
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('appointments')}
                    className="text-xs font-semibold text-[#1677D2] hover:underline"
                  >
                    View All History
                  </button>
                </div>
                {upcomingAppointments.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                      You have no upcoming scheduled visits.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('booking')}
                      className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-xs font-semibold"
                    >
                      Book Your First Consultation
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {upcomingAppointments.slice(0, 3).map((appt) => (
                      <div
                        key={appt.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-xs font-mono text-slate-500 tabular-nums">
                            {appt.referenceNumber} · {appt.appointmentDate} · {appt.timeSlot}
                          </div>
                          <div className="text-sm font-bold text-[#17324D] dark:text-white mt-0.5">
                            {appt.doctorName} — {appt.departmentName}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusLabel status={appt.status} />
                          <button
                            type="button"
                            onClick={() => setSelectedAppt(appt)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-[#1677D2]"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'appointments' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
                  Appointment History &amp; Management
                </h2>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F9FC] dark:bg-[#0B131E]">
                  {(['upcoming', 'history', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setApptFilter(f)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                        apptFilter === f
                          ? 'bg-white dark:bg-[#111C2B] text-[#1677D2]'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredAppointments.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No appointments found in this view.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredAppointments.map((appt) => {
                    const canModify = appt.status === 'Pending' || appt.status === 'Confirmed';
                    return (
                      <div key={appt.id} className="py-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono font-semibold text-[#1677D2]">
                                {appt.referenceNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums font-medium">
                                {appt.appointmentDate} at {appt.timeSlot}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{appt.appointmentType}</span>
                            </div>
                            <h3 className="text-base font-bold text-[#17324D] dark:text-white mt-1">
                              {appt.doctorName} ({appt.departmentName})
                            </h3>
                          </div>
                          <StatusLabel status={appt.status} />
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setSelectedAppt(appt)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#17324D] dark:text-slate-200 hover:border-[#1677D2]"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadAppointmentReceipt(appt)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#17324D] dark:text-slate-200 hover:border-[#27AE75]"
                          >
                            <Download className="w-3.5 h-3.5 text-[#27AE75]" />
                            <span>Download Receipt</span>
                          </button>
                          {canModify && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === appt.id}
                                onClick={() => {
                                  setRescheduleTarget(appt);
                                  setNewDate(appt.appointmentDate);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1677D2]/40 text-xs font-semibold text-[#1677D2] hover:bg-[#F4F9FC] dark:hover:bg-slate-800"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Reschedule</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyId === appt.id}
                                onClick={() => void handleCancel(appt)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6">
              <h2 className="text-lg font-bold text-[#17324D] dark:text-white mb-4">
                Notifications &amp; Reminders
              </h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No appointment notifications yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`py-4 flex items-start justify-between gap-4 ${
                        n.isRead ? 'opacity-70' : ''
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[#17324D] dark:text-white">
                          {n.title}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                          {n.message}
                        </p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => void markNotificationRead(n.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F9FC] dark:bg-slate-800 text-xs font-semibold text-[#1677D2] shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark read</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveProfile}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 space-y-5"
              >
                <h2 className="text-lg font-bold text-[#17324D] dark:text-white">
                  Personal Medical Profile &amp; Notification Preferences
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 014-8820"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Blood Group
                    </label>
                    <input
                      type="text"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      placeholder="e.g. O+"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Emergency Contact
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Name & phone number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Notification Preferences
                  </div>
                  {[
                    {
                      label: 'Email confirmations & receipts',
                      checked: notifyEmail,
                      set: setNotifyEmail,
                    },
                    {
                      label: 'SMS urgent clinic alerts',
                      checked: notifySms,
                      set: setNotifySms,
                    },
                    {
                      label: '24-hour automated appointment reminders',
                      checked: notifyReminders,
                      set: setNotifyReminders,
                    },
                  ].map((pref) => (
                    <label key={pref.label} className="flex items-center gap-3 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pref.checked}
                        onChange={(e) => pref.set(e.target.checked)}
                        className="w-4 h-4 accent-[#1677D2]"
                      />
                      <span className="text-[#17324D] dark:text-slate-200">{pref.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile & Preferences'}
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6">
                <div className="flex items-center gap-2 text-sm font-bold text-[#17324D] dark:text-white mb-2">
                  <KeyRound className="w-4 h-4 text-[#1677D2]" />
                  <span>Account Security &amp; Password Management</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-4">
                  Your Patient Portal session is authenticated via verified Google Sign-In ({user.email}).
                </p>
                <button
                  type="button"
                  onClick={() => void handleSecurityAction()}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#17324D] dark:text-white hover:border-[#1677D2]"
                >
                  Change Password / Send Verification Email
                </button>
                {securityMsg && (
                  <p className="mt-3 text-xs text-[#27AE75] font-medium">{securityMsg}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Appointment Detail Modal */}
      {selectedAppt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#1677D2]">
                  {selectedAppt.referenceNumber}
                </div>
                <h3 className="text-lg font-bold text-[#17324D] dark:text-white">
                  {selectedAppt.doctorName}
                </h3>
                <p className="text-xs text-slate-500">{selectedAppt.departmentName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] p-4 text-xs">
              <div>
                <div className="text-slate-500">Date &amp; Time</div>
                <div className="font-mono font-semibold tabular-nums">
                  {selectedAppt.appointmentDate} · {selectedAppt.timeSlot}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Status</div>
                <div className="mt-0.5">
                  <StatusLabel status={selectedAppt.status} />
                </div>
              </div>
              <div>
                <div className="text-slate-500">Visit Type</div>
                <div className="font-semibold">{selectedAppt.appointmentType}</div>
              </div>
              <div>
                <div className="text-slate-500">Fee</div>
                <div className="font-semibold tabular-nums">${selectedAppt.consultationFee}</div>
              </div>
            </div>
            {selectedAppt.reason && (
              <div className="text-xs">
                <div className="font-semibold text-slate-500 mb-1">Reason for Visit</div>
                <p className="text-slate-700 dark:text-slate-200">{selectedAppt.reason}</p>
              </div>
            )}
            {selectedAppt.doctorNotes && (
              <div className="text-xs rounded-xl bg-[#E8F8EF] dark:bg-emerald-950/40 p-3">
                <div className="font-semibold text-[#27AE75] mb-1">Physician Notes</div>
                <p className="text-[#17324D] dark:text-slate-200">{selectedAppt.doctorNotes}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => downloadAppointmentReceipt(selectedAppt)}
                className="px-4 py-2 rounded-lg bg-[#1677D2] text-white text-xs font-semibold"
              >
                Download Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRescheduleSubmit}
            className="max-w-lg w-full rounded-2xl bg-white dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#17324D] dark:text-white">
                  Reschedule Appointment
                </h3>
                <p className="text-xs text-slate-500">
                  {rescheduleTarget.referenceNumber} · {rescheduleTarget.doctorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">New Date</label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F9FC] dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2">Open Time Slots</label>
              <div className="grid grid-cols-3 gap-2">
                {(rescheduleDoctor?.availableSlots || []).map((slot) => {
                  const taken = bookedSlotsForReschedule.has(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={taken}
                      onClick={() => setNewTimeSlot(slot)}
                      className={`py-2 px-2 rounded-lg border text-xs font-mono tabular-nums ${
                        taken
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 line-through cursor-not-allowed'
                          : newTimeSlot === slot
                            ? 'bg-[#1677D2] border-[#1677D2] text-white'
                            : 'border-slate-200 dark:border-slate-700 hover:border-[#1677D2]'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === rescheduleTarget.id || !newTimeSlot}
                className="px-5 py-2 rounded-lg bg-[#1677D2] disabled:opacity-60 text-white text-xs font-semibold"
              >
                Confirm New Slot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
