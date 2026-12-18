import {
  Appointment,
  BookingValidationErrors,
  Doctor,
  SlotVisualState,
  TimeSlotDefinition,
} from '../types/clinic';

export const CLINIC_SLOTS: TimeSlotDefinition[] = [
  { time: '09:00', label: '09:00 AM', endLabel: '09:30 AM', period: 'morning' },
  { time: '09:30', label: '09:30 AM', endLabel: '10:00 AM', period: 'morning' },
  { time: '10:00', label: '10:00 AM', endLabel: '10:30 AM', period: 'morning' },
  { time: '10:30', label: '10:30 AM', endLabel: '11:00 AM', period: 'morning' },
  { time: '11:00', label: '11:00 AM', endLabel: '11:30 AM', period: 'morning' },
  { time: '11:30', label: '11:30 AM', endLabel: '12:00 PM', period: 'morning' },
  { time: '12:00', label: '12:00 PM', endLabel: '12:30 PM', period: 'morning' },
  { time: '12:30', label: '12:30 PM', endLabel: '01:00 PM', period: 'morning' },
  // Lunch break 01:00 PM - 02:00 PM is intentionally excluded from bookable slots
  { time: '14:00', label: '02:00 PM', endLabel: '02:30 PM', period: 'afternoon' },
  { time: '14:30', label: '02:30 PM', endLabel: '03:00 PM', period: 'afternoon' },
  { time: '15:00', label: '03:00 PM', endLabel: '03:30 PM', period: 'afternoon' },
  { time: '15:30', label: '03:30 PM', endLabel: '04:00 PM', period: 'afternoon' },
  { time: '16:00', label: '04:00 PM', endLabel: '04:30 PM', period: 'afternoon' },
  { time: '16:30', label: '04:30 PM', endLabel: '05:00 PM', period: 'afternoon' },
];

export const MORNING_SLOTS = CLINIC_SLOTS.filter((s) => s.period === 'morning');
export const AFTERNOON_SLOTS = CLINIC_SLOTS.filter((s) => s.period === 'afternoon');
export const VALID_SLOT_SET = new Set(CLINIC_SLOTS.map((s) => s.time));

export function getSlotLabel(slotTime: string): string {
  const found = CLINIC_SLOTS.find((s) => s.time === slotTime);
  return found ? found.label : slotTime;
}

export function getSlotRangeLabel(slotTime: string): string {
  const found = CLINIC_SLOTS.find((s) => s.time === slotTime);
  return found ? `${found.label} – ${found.endLabel}` : slotTime;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

export function isSunday(dateStr: string): boolean {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return false;
  return parsed.getDay() === 0;
}

export function isDateInPast(dateStr: string, referenceNow: Date = new Date()): boolean {
  if (!parseLocalDate(dateStr)) return false;
  const todayStr = getLocalDateString(referenceNow);
  return dateStr < todayStr;
}

export function isSlotInPast(
  dateStr: string,
  slotTime: string,
  referenceNow: Date = new Date()
): boolean {
  if (!parseLocalDate(dateStr)) return true;
  const todayStr = getLocalDateString(referenceNow);
  if (dateStr < todayStr) return true;
  if (dateStr > todayStr) return false;

  const [hoursStr, minutesStr] = slotTime.split(':');
  const slotMinutes = Number(hoursStr) * 60 + Number(minutesStr);
  const nowMinutes = referenceNow.getHours() * 60 + referenceNow.getMinutes();
  return slotMinutes <= nowMinutes;
}

export function getNextValidWorkingDate(startDate: Date = new Date()): string {
  const candidate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const todayStr = getLocalDateString(candidate);
  const hasRemainingSlotToday =
    !isSunday(todayStr) &&
    CLINIC_SLOTS.some((slot) => !isSlotInPast(todayStr, slot.time, startDate));

  if (!hasRemainingSlotToday) {
    candidate.setDate(candidate.getDate() + 1);
  }
  while (candidate.getDay() === 0) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return getLocalDateString(candidate);
}

export function getUpcomingWorkingDates(count: number, startDate: Date = new Date()): string[] {
  const dates: string[] = [];
  const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  while (dates.length < count) {
    if (cursor.getDay() !== 0) {
      dates.push(getLocalDateString(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function addWorkingDays(dateStr: string, delta: number): string {
  const parsed = parseLocalDate(dateStr) ?? new Date();
  const step = delta >= 0 ? 1 : -1;
  let remaining = Math.abs(delta);
  const cursor = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  while (remaining > 0) {
    cursor.setDate(cursor.getDate() + step);
    if (cursor.getDay() !== 0) {
      remaining -= 1;
    }
  }
  return getLocalDateString(cursor);
}

export function formatReadableDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return false;
  if (/^0+$/.test(digits)) return false;
  return true;
}

export function findDoctorConflict(
  appointments: Appointment[],
  doctorId: string,
  date: string,
  slotTime: string,
  excludeAppointmentId?: string
): Appointment | undefined {
  return appointments.find(
    (appt) =>
      appt.status === 'scheduled' &&
      appt.id !== excludeAppointmentId &&
      appt.doctorId === doctorId &&
      appt.date === date &&
      appt.slotTime === slotTime
  );
}

export function findPatientTimeConflict(
  appointments: Appointment[],
  phone: string,
  date: string,
  slotTime: string,
  excludeAppointmentId?: string
): Appointment | undefined {
  const normalized = normalizePhone(phone);
  if (normalized.length < 10) return undefined;
  return appointments.find(
    (appt) =>
      appt.status === 'scheduled' &&
      appt.id !== excludeAppointmentId &&
      appt.date === date &&
      appt.slotTime === slotTime &&
      normalizePhone(appt.phone) === normalized
  );
}

export function findPatientHistoryByPhone(
  appointments: Appointment[],
  phone: string
): Appointment[] {
  const normalized = normalizePhone(phone);
  if (normalized.length < 10) return [];
  return appointments
    .filter((appt) => normalizePhone(appt.phone) === normalized)
    .sort((a, b) => `${b.date}T${b.slotTime}`.localeCompare(`${a.date}T${a.slotTime}`));
}

export function findNextAvailableSlot(params: {
  doctorId: string;
  appointments: Appointment[];
  phone?: string;
  startDate?: Date;
  maxDaysToScan?: number;
}): { date: string; slotTime: string } | null {
  const {
    doctorId,
    appointments,
    phone = '',
    startDate = new Date(),
    maxDaysToScan = 21,
  } = params;

  const workingDates = getUpcomingWorkingDates(maxDaysToScan, startDate);
  const checkPhone = isValidPhone(phone);

  for (const dateStr of workingDates) {
    for (const slot of CLINIC_SLOTS) {
      if (isSlotInPast(dateStr, slot.time, startDate)) continue;
      if (findDoctorConflict(appointments, doctorId, dateStr, slot.time)) continue;
      if (checkPhone && findPatientTimeConflict(appointments, phone, dateStr, slot.time)) {
        continue;
      }
      return { date: dateStr, slotTime: slot.time };
    }
  }
  return null;
}

export function getSlotVisualState(params: {
  date: string;
  slotTime: string;
  doctorId: string;
  appointments: Appointment[];
  selectedSlot?: string | null;
  excludeAppointmentId?: string;
  referenceNow?: Date;
}): {
  state: SlotVisualState;
  bookedAppointment?: Appointment;
  reason?: string;
} {
  const {
    date,
    slotTime,
    doctorId,
    appointments,
    selectedSlot,
    excludeAppointmentId,
    referenceNow = new Date(),
  } = params;

  if (!parseLocalDate(date)) {
    return {
      state: 'unavailable',
      reason: 'Select a valid date',
    };
  }

  const booked = findDoctorConflict(
    appointments,
    doctorId,
    date,
    slotTime,
    excludeAppointmentId
  );

  if (booked) {
    return {
      state: 'booked',
      bookedAppointment: booked,
      reason: `Booked by ${booked.patientName}`,
    };
  }

  if (isSunday(date)) {
    return {
      state: 'unavailable',
      reason: 'Clinic closed on Sundays',
    };
  }

  if (isSlotInPast(date, slotTime, referenceNow)) {
    return {
      state: 'unavailable',
      reason: 'Slot time has passed',
    };
  }

  if (selectedSlot === slotTime) {
    return {
      state: 'selected',
      reason: 'Selected for booking',
    };
  }

  return {
    state: 'available',
    reason: 'Available for booking',
  };
}

export function validateAppointmentInput(params: {
  patientName: string;
  phone: string;
  doctorId: string;
  date: string;
  slotTime: string;
  doctors: Doctor[];
  appointments: Appointment[];
  excludeAppointmentId?: string;
  referenceNow?: Date;
}): { isValid: boolean; errors: BookingValidationErrors } {
  const {
    patientName,
    phone,
    doctorId,
    date,
    slotTime,
    doctors,
    appointments,
    excludeAppointmentId,
    referenceNow = new Date(),
  } = params;

  const errors: BookingValidationErrors = {};
  const trimmedName = patientName.trim();

  if (!trimmedName) {
    errors.patientName = 'Patient full name is required.';
  } else if (trimmedName.length < 2) {
    errors.patientName = 'Enter at least 2 characters for the patient name.';
  } else if (!/[a-zA-Z\u00C0-\u024F]{2,}/.test(trimmedName)) {
    errors.patientName = 'Patient name must include alphabetic characters.';
  }

  if (!phone.trim()) {
    errors.phone = 'Phone number is required.';
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Enter a valid 10 to 15 digit phone number.';
  }

  const doctorExists = doctors.some((d) => d.id === doctorId);
  if (!doctorId || !doctorExists) {
    errors.doctorId = 'Select an active physician.';
  }

  if (!date || !parseLocalDate(date)) {
    errors.date = 'Choose a valid appointment date.';
  } else if (isDateInPast(date, referenceNow)) {
    errors.date = 'Appointments cannot be scheduled in the past.';
  } else if (isSunday(date)) {
    errors.date = 'Clinic is closed on Sundays. Please select Monday through Saturday.';
  }

  if (!slotTime || !VALID_SLOT_SET.has(slotTime)) {
    errors.slotTime = 'Select one of the 14 valid 30-minute consultation slots.';
  } else if (date && parseLocalDate(date) && !errors.date) {
    if (isSlotInPast(date, slotTime, referenceNow)) {
      errors.slotTime = 'This time slot has already passed today.';
    }
  }

  if (!errors.doctorId && !errors.date && !errors.slotTime) {
    const doctorConflict = findDoctorConflict(
      appointments,
      doctorId,
      date,
      slotTime,
      excludeAppointmentId
    );
    if (doctorConflict) {
      errors.slotTime = `Already occupied by ${doctorConflict.patientName}. Select another slot.`;
    }
  }

  if (!errors.phone && !errors.date && !errors.slotTime) {
    const patientConflict = findPatientTimeConflict(
      appointments,
      phone,
      date,
      slotTime,
      excludeAppointmentId
    );
    if (patientConflict) {
      const conflictDoctor = doctors.find((d) => d.id === patientConflict.doctorId);
      errors.conflict = `Double-booking prevented: This phone number already has an appointment at ${getSlotLabel(
        slotTime
      )} on ${formatShortDate(date)} with ${conflictDoctor?.name ?? 'another doctor'}.`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function isUpcomingAppointment(
  appt: Appointment,
  referenceNow: Date = new Date()
): boolean {
  if (appt.status !== 'scheduled') return false;
  const todayStr = getLocalDateString(referenceNow);
  if (appt.date > todayStr) return true;
  if (appt.date < todayStr) return false;
  const [h, m] = appt.slotTime.split(':').map(Number);
  const slotMin = h * 60 + m;
  const nowMin = referenceNow.getHours() * 60 + referenceNow.getMinutes();
  return slotMin > nowMin;
}
