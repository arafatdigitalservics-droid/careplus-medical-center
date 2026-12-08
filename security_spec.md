# CarePlus Medical Center Security Specification

## 1. Data Invariants
1. **Identity & Role Integrity**: Every user document in `/users/{userId}` must have `uid == userId == request.auth.uid`. On self-registration, `role` is strictly locked to `'patient'`; users cannot self-promote to `'doctor'` or `'admin'`.
2. **PII Isolation**: Patient contact details (`patientPhone`, `patientEmail`, `patientDob`, `reason`, `doctorNotes`) exist only in `/users/{userId}` and `/appointments/{appointmentId}`. Neither collection permits unauthenticated reads or cross-patient reads.
3. **Atomic Slot Locking (Anti-Double-Booking)**: An appointment document in `/appointments/{appointmentId}` can only be created in an atomic WriteBatch alongside its deterministic `/booked_slots/{slotLockId}` document (`existsAfter` / `getAfter` enforced in rules). `/booked_slots` contains zero PII.
4. **Terminal State Locking**: Appointments in terminal states (`Completed`, `Cancelled`, `Rejected`, `No-show`) cannot be mutated by patients. Only an admin or assigned doctor can amend status if needed.
5. **Temporal Integrity**: `createdAt` and `updatedAt` are strictly validated against `request.time`. `createdAt` and `patientUid` are immutable after creation.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Promotion**: Creating `/users/u1` with `{ uid: "u1", role: "admin", ... }` as non-admin.
2. **Role Escalation Update**: Updating `/users/u1` with `{ role: "doctor" }` via `affectedKeys` bypass.
3. **Cross-Patient PII Read**: Reading `/users/u2` or `/appointments/appt2` while authenticated as `u1`.
4. **Blanket Appointment Scraping**: Listing `/appointments` without `where("patientUid", "==", uid)` as a patient.
5. **Unverified Email Write**: Creating an appointment when `request.auth.token.email_verified == false`.
6. **Spoofed Patient Booking**: Creating `/appointments/a1` with `patientUid: "victim_uid"` while signed in as `attacker_uid`.
7. **Orphan Appointment Without Slot Lock**: Creating `/appointments/a1` without atomically creating `/booked_slots/{slotLockId}`.
8. **Rogue Slot Lock Without Appointment**: Creating `/booked_slots/lock1` pointing to a non-existent or someone else's `appointmentId`.
9. **Double-Booking Overwrite**: Attempting to overwrite an existing `/booked_slots/{slotLockId}` (`allow update: if false`).
10. **Shadow Field Injection**: Updating `/appointments/a1` with an unpermitted field `{ isPaidOverride: true }`.
11. **Terminal State Resurrection**: Patient attempting to reschedule or confirm an appointment whose `status` is already `'Cancelled'` or `'Completed'`.
12. **Resource Poisoning / Oversized ID**: Writing to `/appointments/<200-char-junk-id>` or injecting a 10KB string into `patientName` or `reason`.
