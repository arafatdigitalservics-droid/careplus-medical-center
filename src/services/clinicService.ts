import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { DOCTORS_CATALOG, HEALTHCARE_ARTICLES, MEDICAL_SERVICES } from '../data/clinicCatalog';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  Appointment,
  AppointmentStatus,
  AppNotification,
  BookingFormValues,
  Doctor,
  PatientProfileFormValues,
  UserProfile,
} from '../types/clinic';

export function makeSlotLockId(doctorId: string, appointmentDate: string, timeSlot: string): string {
  const cleanSlot = timeSlot.replace(/[^a-zA-Z0-9]/g, '');
  return `${doctorId}_${appointmentDate}_${cleanSlot}`;
}

export function generateReferenceNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `CP-${y}${m}${d}-${suffix}`;
}

export function generateSafeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

export async function seedClinicCatalogIfAdmin(isAdmin: boolean): Promise<void> {
  if (!isAdmin) return;
  try {
    const firstDoc = await getDoc(doc(db, 'doctors', DOCTORS_CATALOG[0].id));
    if (!firstDoc.exists()) {
      const batch = writeBatch(db);
      for (const d of DOCTORS_CATALOG) {
        batch.set(doc(db, 'doctors', d.id), {
          id: d.id,
          name: d.name,
          specialty: d.specialty,
          departmentId: d.departmentId,
          qualifications: d.qualifications,
          experienceYears: d.experienceYears,
          bio: d.bio,
          availableDays: d.availableDays,
          availableSlots: d.availableSlots,
          consultationFee: d.consultationFee,
          avatarUrl: d.avatarUrl,
          officeSuite: d.officeSuite,
          rating: d.rating,
          reviewCount: d.reviewCount,
          featured: d.featured,
          ownerUid: d.ownerUid || '',
          updatedAt: serverTimestamp(),
        });
      }
      for (const s of MEDICAL_SERVICES) {
        batch.set(doc(db, 'services', s.id), {
          id: s.id,
          name: s.name,
          tagline: s.tagline,
          description: s.description,
          benefits: s.benefits,
          prepInstructions: s.prepInstructions,
          durationMinutes: s.durationMinutes,
          baseFee: s.baseFee,
          leadDoctorId: s.leadDoctorId,
          updatedAt: serverTimestamp(),
        });
      }
      for (const a of HEALTHCARE_ARTICLES) {
        batch.set(doc(db, 'articles', a.id), {
          id: a.id,
          title: a.title,
          category: a.category,
          authorName: a.authorName,
          publishedDate: a.publishedDate,
          readTime: a.readTime,
          excerpt: a.excerpt,
          content: a.content,
        });
      }
      await batch.commit();
    }
  } catch (error) {
    console.warn('Clinic catalog sync skipped:', error);
  }
}

export function subscribeDoctors(callback: (doctors: Doctor[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'doctors'),
    (snapshot) => {
      if (snapshot.empty) {
        callback(DOCTORS_CATALOG);
        return;
      }
      const remoteMap = new Map<string, Doctor>();
      snapshot.forEach((docSnap) => {
        remoteMap.set(docSnap.id, docSnap.data() as Doctor);
      });
      const merged = DOCTORS_CATALOG.map((localDoc) => {
        const remote = remoteMap.get(localDoc.id);
        return remote ? { ...localDoc, ...remote } : localDoc;
      });
      callback(merged);
    },
    (error) => {
      console.warn('Doctors subscription fallback to catalog:', error.message);
      callback(DOCTORS_CATALOG);
    }
  );
}

export function subscribeBookedSlots(
  doctorId: string,
  appointmentDate: string,
  callback: (bookedTimeSlots: Set<string>) => void
): Unsubscribe {
  const q = query(
    collection(db, 'booked_slots'),
    where('doctorId', '==', doctorId),
    where('appointmentDate', '==', appointmentDate)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const taken = new Set<string>();
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (typeof data.timeSlot === 'string') {
          taken.add(data.timeSlot);
        }
      });
      callback(taken);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'booked_slots');
    }
  );
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  isAdmin: boolean
): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile: UserProfile = {
      uid,
      fullName: displayName || email.split('@')[0] || 'Patient',
      email,
      phone: '',
      dateOfBirth: '',
      bloodGroup: '',
      emergencyContact: '',
      role: 'patient',
      notifyEmail: true,
      notifySms: false,
      notifyReminders: true,
    };
    await setDoc(userRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...newProfile,
      role: isAdmin ? 'admin' : 'patient',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  values: PatientProfileFormValues
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: values.fullName.trim(),
      phone: (values.phone || '').trim(),
      dateOfBirth: (values.dateOfBirth || '').trim(),
      bloodGroup: (values.bloodGroup || '').trim(),
      emergencyContact: (values.emergencyContact || '').trim(),
      notifyEmail: values.notifyEmail,
      notifySms: values.notifySms,
      notifyReminders: values.notifyReminders,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function bookAppointmentAtomic(params: {
  values: BookingFormValues;
  doctor: Doctor;
  departmentName: string;
  patientUid: string;
}): Promise<Appointment> {
  const { values, doctor, departmentName, patientUid } = params;
  const appointmentId = generateSafeId('appt');
  const referenceNumber = generateReferenceNumber();
  const slotLockId = makeSlotLockId(doctor.id, values.appointmentDate, values.timeSlot);
  const notificationId = generateSafeId('notif');

  // Check duplicate booking by the same patient on same doctor & date
  try {
    const existingMine = await getDocs(
      query(
        collection(db, 'appointments'),
        where('patientUid', '==', patientUid),
        where('doctorId', '==', doctor.id),
        where('appointmentDate', '==', values.appointmentDate)
      )
    );
    const hasActiveDuplicate = existingMine.docs.some((d) => {
      const status = d.data().status as AppointmentStatus;
      return status === 'Pending' || status === 'Confirmed';
    });
    if (hasActiveDuplicate) {
      throw new Error(
        `You already have an active appointment with ${doctor.name} on ${values.appointmentDate}. Please reschedule or cancel your existing visit instead.`
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('already have an active appointment')) {
      throw err;
    }
    // If query fails due to rules/network, continue to atomic slot check or surface permission error
    if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.LIST, 'appointments');
    }
  }

  // Check real-time slot lock availability
  const slotRef = doc(db, 'booked_slots', slotLockId);
  try {
    const slotSnap = await getDoc(slotRef);
    if (slotSnap.exists()) {
      throw new Error(
        'This time slot was just reserved by another patient. Please select another available slot.'
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('just reserved')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `booked_slots/${slotLockId}`);
  }

  const appointmentPayload: Appointment = {
    id: appointmentId,
    referenceNumber,
    patientUid,
    patientName: values.fullName.trim(),
    patientPhone: values.phone.trim(),
    patientEmail: values.email.trim(),
    patientDob: (values.dateOfBirth || '').trim(),
    departmentId: values.departmentId,
    departmentName,
    doctorId: doctor.id,
    doctorName: doctor.name,
    doctorOwnerUid: doctor.ownerUid || '',
    appointmentDate: values.appointmentDate,
    timeSlot: values.timeSlot,
    appointmentType: values.appointmentType,
    reason: (values.reason || '').trim(),
    status: 'Pending',
    doctorNotes: '',
    consultationFee: doctor.consultationFee,
    slotLockId,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'appointments', appointmentId), {
      ...appointmentPayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(slotRef, {
      doctorId: doctor.id,
      appointmentDate: values.appointmentDate,
      timeSlot: values.timeSlot,
      appointmentId,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'notifications', notificationId), {
      id: notificationId,
      userId: patientUid,
      title: 'Appointment Request Received',
      message: `Booking ${referenceNumber} with ${doctor.name} on ${values.appointmentDate} at ${values.timeSlot} is Pending confirmation.`,
      type: 'appointment_confirmed',
      appointmentId,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `appointments/${appointmentId}`);
  }

  // Trigger optional backend email/SMS confirmation notification dispatch
  try {
    const token = await auth.currentUser?.getIdToken();
    await fetch('/api/notifications/dispatch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        event: 'booking_created',
        referenceNumber,
        patientEmail: values.email,
        patientName: values.fullName,
        doctorName: doctor.name,
        appointmentDate: values.appointmentDate,
        timeSlot: values.timeSlot,
      }),
    });
  } catch {
    // Non-blocking notification dispatch
  }

  return appointmentPayload;
}

export async function cancelAppointmentAtomic(appointment: Appointment): Promise<void> {
  const notifId = generateSafeId('notif');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    if (appointment.slotLockId) {
      batch.delete(doc(db, 'booked_slots', appointment.slotLockId));
    }
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: appointment.patientUid,
      title: 'Appointment Cancelled',
      message: `Your appointment ${appointment.referenceNumber} with ${appointment.doctorName} on ${appointment.appointmentDate} at ${appointment.timeSlot} has been cancelled.`,
      type: 'appointment_cancelled',
      appointmentId: appointment.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function rescheduleAppointmentAtomic(
  appointment: Appointment,
  newDate: string,
  newTimeSlot: string
): Promise<void> {
  const newSlotLockId = makeSlotLockId(appointment.doctorId, newDate, newTimeSlot);
  if (newSlotLockId === appointment.slotLockId) {
    throw new Error('Select a different date or time slot to reschedule.');
  }

  const newSlotRef = doc(db, 'booked_slots', newSlotLockId);
  const existingSlot = await getDoc(newSlotRef);
  if (existingSlot.exists()) {
    throw new Error('The selected new time slot is already booked. Please choose another slot.');
  }

  const notifId = generateSafeId('notif');
  try {
    const batch = writeBatch(db);
    if (appointment.slotLockId) {
      batch.delete(doc(db, 'booked_slots', appointment.slotLockId));
    }
    batch.set(newSlotRef, {
      doctorId: appointment.doctorId,
      appointmentDate: newDate,
      timeSlot: newTimeSlot,
      appointmentId: appointment.id,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'appointments', appointment.id), {
      appointmentDate: newDate,
      timeSlot: newTimeSlot,
      slotLockId: newSlotLockId,
      status: 'Pending',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: appointment.patientUid,
      title: 'Appointment Rescheduled',
      message: `Booking ${appointment.referenceNumber} moved to ${newDate} at ${newTimeSlot} with ${appointment.doctorName}.`,
      type: 'appointment_rescheduled',
      appointmentId: appointment.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function updateAppointmentStatusByStaff(
  appointment: Appointment,
  newStatus: AppointmentStatus,
  doctorNotes: string
): Promise<void> {
  const notifId = generateSafeId('notif');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), {
      status: newStatus,
      doctorNotes: doctorNotes.trim(),
      updatedAt: serverTimestamp(),
    });
    if ((newStatus === 'Cancelled' || newStatus === 'Rejected') && appointment.slotLockId) {
      batch.delete(doc(db, 'booked_slots', appointment.slotLockId));
    }
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: appointment.patientUid,
      title: `Appointment ${newStatus}`,
      message: `Your visit ${appointment.referenceNumber} (${appointment.doctorName}, ${appointment.appointmentDate} ${appointment.timeSlot}) is now ${newStatus}.`,
      type: 'status_update',
      appointmentId: appointment.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function updateDoctorSchedule(
  doctor: Doctor,
  updates: {
    bio: string;
    officeSuite: string;
    consultationFee: number;
    availableDays: string[];
    availableSlots: string[];
  }
): Promise<void> {
  try {
    const docRef = doc(db, 'doctors', doctor.id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await setDoc(docRef, {
        id: doctor.id,
        name: doctor.name,
        specialty: doctor.specialty,
        departmentId: doctor.departmentId,
        qualifications: doctor.qualifications,
        experienceYears: doctor.experienceYears,
        bio: updates.bio.trim(),
        availableDays: updates.availableDays,
        availableSlots: updates.availableSlots,
        consultationFee: updates.consultationFee,
        avatarUrl: doctor.avatarUrl,
        officeSuite: updates.officeSuite.trim(),
        rating: doctor.rating,
        reviewCount: doctor.reviewCount,
        featured: doctor.featured,
        ownerUid: doctor.ownerUid || '',
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await updateDoc(docRef, {
      bio: updates.bio.trim(),
      officeSuite: updates.officeSuite.trim(),
      consultationFee: updates.consultationFee,
      availableDays: updates.availableDays,
      availableSlots: updates.availableSlots,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `doctors/${doctor.id}`);
  }
}

export function subscribePatientAppointments(
  patientUid: string,
  callback: (appointments: Appointment[]) => void
): Unsubscribe {
  const q = query(collection(db, 'appointments'), where('patientUid', '==', patientUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Appointment);
      items.sort((a, b) =>
        `${b.appointmentDate} ${b.timeSlot}`.localeCompare(`${a.appointmentDate} ${a.timeSlot}`)
      );
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'appointments');
    }
  );
}

export function subscribeAllAppointmentsAdmin(
  callback: (appointments: Appointment[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'appointments'),
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Appointment);
      items.sort((a, b) =>
        `${b.appointmentDate} ${b.timeSlot}`.localeCompare(`${a.appointmentDate} ${a.timeSlot}`)
      );
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'appointments');
    }
  );
}

export function subscribeNotifications(
  userId: string,
  callback: (notifications: AppNotification[]) => void
): Unsubscribe {
  const q = query(collection(db, 'notifications'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as AppNotification);
      callback(items.reverse());
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadAppointmentReceipt(appointment: Appointment): void {
  const safeRef = escapeHtml(appointment.referenceNumber);
  const safeStatus = escapeHtml(appointment.status);
  const safeName = escapeHtml(appointment.patientName);
  const safePhone = escapeHtml(appointment.patientPhone);
  const safeEmail = escapeHtml(appointment.patientEmail);
  const safeDept = escapeHtml(appointment.departmentName);
  const safeDoctor = escapeHtml(appointment.doctorName);
  const safeDate = escapeHtml(appointment.appointmentDate);
  const safeSlot = escapeHtml(appointment.timeSlot);
  const safeType = escapeHtml(appointment.appointmentType);
  const safeReason = escapeHtml(appointment.reason || 'Routine consultation');
  const safeNotes = appointment.doctorNotes ? escapeHtml(appointment.doctorNotes) : '';

  const receiptHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>CarePlus Medical Center — Receipt ${safeRef}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #17324D; padding: 40px; max-width: 720px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #1677D2; padding-bottom: 16px; margin-bottom: 24px; }
  .brand { font-size: 22px; font-weight: 700; color: #1677D2; }
  .ref { font-family: monospace; font-size: 14px; color: #17324D; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
  .box { border: 1px solid #DCE7F2; border-radius: 8px; padding: 14px; background: #F4F9FC; }
  .label { font-size: 11px; color: #526B84; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
  .val { font-size: 15px; font-weight: 600; }
  .footer { border-top: 1px solid #DCE7F2; padding-top: 16px; font-size: 12px; color: #526B84; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">CarePlus Medical Center</div>
      <div style="font-size:13px;color:#526B84;margin-top:4px;">450 Medical Plaza Way · Accredited Outpatient &amp; Diagnostic Center</div>
    </div>
    <div style="text-align:right;">
      <div class="ref">REF: ${safeRef}</div>
      <div style="font-size:13px;margin-top:4px;">Status: <strong>${safeStatus}</strong></div>
    </div>
  </div>
  <h2 style="margin-bottom:16px;">Official Appointment Receipt</h2>
  <div class="grid">
    <div class="box"><div class="label">Patient Name</div><div class="val">${safeName}</div></div>
    <div class="box"><div class="label">Contact</div><div class="val">${safePhone} · ${safeEmail}</div></div>
    <div class="box"><div class="label">Department</div><div class="val">${safeDept}</div></div>
    <div class="box"><div class="label">Attending Specialist</div><div class="val">${safeDoctor}</div></div>
    <div class="box"><div class="label">Scheduled Date &amp; Time</div><div class="val">${safeDate} at ${safeSlot}</div></div>
    <div class="box"><div class="label">Visit Type</div><div class="val">${safeType}</div></div>
    <div class="box"><div class="label">Consultation Fee</div><div class="val">$${appointment.consultationFee.toFixed(2)} USD</div></div>
    <div class="box"><div class="label">Clinical Reason</div><div class="val">${safeReason}</div></div>
  </div>
  ${safeNotes ? `<div class="box" style="margin-bottom:24px;"><div class="label">Physician Notes</div><div class="val">${safeNotes}</div></div>` : ''}
  <div class="footer">
    Please arrive 15 minutes prior to your scheduled visit with photo ID. For rescheduling or 24/7 clinical triage, call (555) 234-8900.
  </div>
</body>
</html>`;

  const blob = new Blob([receiptHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CarePlus-Receipt-${appointment.referenceNumber}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
