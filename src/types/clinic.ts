export type AppointmentStatus = 'scheduled' | 'cancelled';

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  room: string;
  avatar?: string;
  experienceYears?: number;
}

export interface Appointment {
  id: string;
  patientName: string;
  phone: string;
  doctorId: string;
  date: string; // YYYY-MM-DD local date
  slotTime: string; // HH:MM 24h canonical format (e.g. "09:00", "14:30")
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type SlotPeriod = 'morning' | 'afternoon';

export interface TimeSlotDefinition {
  time: string; // Canonical 24h HH:MM
  label: string; // Display e.g. "09:00 AM"
  endLabel: string; // Display e.g. "09:30 AM"
  period: SlotPeriod;
}

export type SlotVisualState = 'available' | 'booked' | 'unavailable' | 'selected';

export interface BookingValidationErrors {
  patientName?: string;
  phone?: string;
  doctorId?: string;
  date?: string;
  slotTime?: string;
  conflict?: string;
}

export type ActiveTab = 'overview' | 'book' | 'schedule' | 'doctors' | 'appointments';
