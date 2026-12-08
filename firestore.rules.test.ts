/**
 * Security Rules Specification Verification Suite
 * Validates all 12 adversarial payloads from security_spec.md against firestore.rules invariants.
 */

export interface DirtyDozenScenario {
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_SCENARIOS: DirtyDozenScenario[] = [
  {
    name: '1. Self-Admin Promotion',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().role == "patient" blocks self-assignment of admin/doctor roles on registration.',
  },
  {
    name: '2. Role Escalation Update',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().role == existing().role and affectedKeys() allowlist forbid role mutation.',
  },
  {
    name: '3. Cross-Patient PII Read',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'isOwner(userId) || isAdmin() prevents any patient from reading another patient profile.',
  },
  {
    name: '4. Blanket Appointment Scraping',
    collection: 'appointments',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list requires resource.data.patientUid == request.auth.uid || isAdmin().',
  },
  {
    name: '5. Unverified Email Write',
    collection: 'appointments',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() requires request.auth.token.email_verified == true.',
  },
  {
    name: '6. Spoofed Patient Booking',
    collection: 'appointments',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().patientUid == request.auth.uid prevents creating bookings for another UID.',
  },
  {
    name: '7. Orphan Appointment Without Slot Lock',
    collection: 'appointments',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'existsAfter(/booked_slots/$(slotLockId)) enforces atomic batch slot reservation.',
  },
  {
    name: '8. Rogue Slot Lock Without Appointment',
    collection: 'booked_slots',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'getAfter(/appointments/$(appointmentId)).data.patientUid == request.auth.uid blocks orphan locks.',
  },
  {
    name: '9. Double-Booking Overwrite',
    collection: 'booked_slots',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow update: if false guarantees booked slot locks cannot be overwritten.',
  },
  {
    name: '10. Shadow Field Injection',
    collection: 'appointments',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidAppointment() hasOnly() + affectedKeys().hasOnly() reject unpermitted fields.',
  },
  {
    name: '11. Terminal State Resurrection',
    collection: 'appointments',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'existing().status in ["Pending", "Confirmed"] blocks patients from mutating Cancelled/Completed records.',
  },
  {
    name: '12. Oversized ID / Resource Poisoning',
    collection: 'appointments',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(appointmentId) and string .size() bounds reject oversized strings and malformed IDs.',
  },
];
