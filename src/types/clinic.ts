import { z } from 'zod';

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled'
  | 'Rejected'
  | 'No-show';

export type AppointmentType =
  | 'In-Person Consultation'
  | 'Follow-Up Visit'
  | 'Telehealth Video'
  | 'Diagnostic Review';

export type UserRole = 'patient' | 'doctor' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  role: UserRole;
  notifyEmail: boolean;
  notifySms: boolean;
  notifyReminders: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  departmentId: string;
  qualifications: string;
  experienceYears: number;
  bio: string;
  availableDays: string[];
  availableSlots: string[];
  consultationFee: number;
  avatarUrl: string;
  officeSuite: string;
  rating: number;
  reviewCount: number;
  featured: boolean;
  ownerUid?: string;
  languages?: string[];
  updatedAt?: unknown;
}

export interface MedicalService {
  id: string;
  name: string;
  tagline: string;
  description: string;
  benefits: string[];
  prepInstructions: string;
  durationMinutes: number;
  baseFee: number;
  leadDoctorId: string;
  equipmentHighlights?: string[];
  updatedAt?: unknown;
}

export interface Appointment {
  id: string;
  referenceNumber: string;
  patientUid: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  patientDob?: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  doctorOwnerUid: string;
  appointmentDate: string;
  timeSlot: string;
  appointmentType: AppointmentType;
  reason?: string;
  status: AppointmentStatus;
  doctorNotes?: string;
  consultationFee: number;
  slotLockId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookedSlot {
  doctorId: string;
  appointmentDate: string;
  timeSlot: string;
  appointmentId: string;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | 'appointment_confirmed'
    | 'appointment_cancelled'
    | 'appointment_rescheduled'
    | 'appointment_reminder'
    | 'status_update';
  appointmentId?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface Article {
  id: string;
  title: string;
  category: string;
  authorName: string;
  publishedDate: string;
  readTime: string;
  excerpt: string;
  content: string;
}

export const bookingFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter a valid phone number')
    .max(30)
    .regex(/^[+\d\s\-()]+$/, 'Phone number contains invalid characters'),
  email: z.string().trim().email('Enter a valid email address').max(160),
  dateOfBirth: z.string().max(20).optional().or(z.literal('')),
  departmentId: z.string().min(2, 'Select a medical department'),
  doctorId: z.string().min(2, 'Select a specialist'),
  appointmentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid appointment date'),
  timeSlot: z.string().min(4, 'Select an available time slot').max(20),
  appointmentType: z.enum([
    'In-Person Consultation',
    'Follow-Up Visit',
    'Telehealth Video',
    'Diagnostic Review',
  ]),
  reason: z.string().max(600, 'Reason must be under 600 characters').optional().or(z.literal('')),
});

export type BookingFormValues = z.infer<typeof bookingFormSchema>;

export const patientProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Name is required').max(120),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  dateOfBirth: z.string().max(20).optional().or(z.literal('')),
  bloodGroup: z.string().max(16).optional().or(z.literal('')),
  emergencyContact: z.string().max(160).optional().or(z.literal('')),
  notifyEmail: z.boolean(),
  notifySms: z.boolean(),
  notifyReminders: z.boolean(),
});

export type PatientProfileFormValues = z.infer<typeof patientProfileSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
});

export const doctorScheduleSchema = z.object({
  bio: z.string().trim().min(10, 'Bio must be at least 10 characters').max(1500),
  officeSuite: z.string().trim().min(2, 'Office suite required').max(80),
  consultationFee: z.number().min(0).max(5000),
  availableDays: z.array(z.string()).min(1, 'Select at least one clinic day').max(7),
  availableSlots: z.array(z.string()).min(1, 'Select at least one time slot').max(24),
});
