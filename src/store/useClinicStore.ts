import { useCallback, useEffect, useState } from 'react';
import { createInitialSeedAppointments, DEFAULT_DOCTORS } from '../data/seedData';
import { Appointment, Doctor } from '../types/clinic';
import { validateAppointmentInput } from '../utils/scheduling';

const STORAGE_KEYS = {
  DOCTORS: 'medslot_doctors_v1',
  APPOINTMENTS: 'medslot_appointments_v1',
  INITIALIZED: 'medslot_initialized_v1',
};

function loadInitialDoctors(): Doctor[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DOCTORS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 3) {
        return parsed;
      }
    }
  } catch {
    // Fallback to defaults if storage is malformed
  }
  return DEFAULT_DOCTORS;
}

function loadInitialAppointments(): Appointment[] {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    const raw = localStorage.getItem(STORAGE_KEYS.APPOINTMENTS);
    if (initialized === 'true' && raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  const seeded = createInitialSeedAppointments();
  try {
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seeded));
    localStorage.setItem(STORAGE_KEYS.DOCTORS, JSON.stringify(DEFAULT_DOCTORS));
  } catch {
    // Ignore storage quota errors
  }
  return seeded;
}

export function useClinicStore() {
  const [doctors, setDoctors] = useState<Doctor[]>(loadInitialDoctors);
  const [appointments, setAppointments] = useState<Appointment[]>(loadInitialAppointments);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DOCTORS, JSON.stringify(doctors));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    } catch {
      // Ignore storage quota errors
    }
  }, [doctors]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(appointments));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    } catch {
      // Ignore storage quota errors
    }
  }, [appointments]);

  const bookAppointment = useCallback(
    (input: {
      patientName: string;
      phone: string;
      doctorId: string;
      date: string;
      slotTime: string;
      notes?: string;
    }) => {
      const validation = validateAppointmentInput({
        patientName: input.patientName,
        phone: input.phone,
        doctorId: input.doctorId,
        date: input.date,
        slotTime: input.slotTime,
        doctors,
        appointments,
      });

      if (!validation.isValid) {
        return { ok: false as const, errors: validation.errors };
      }

      const nowIso = new Date().toISOString();
      const created: Appointment = {
        id: `apt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        patientName: input.patientName.trim(),
        phone: input.phone.trim(),
        doctorId: input.doctorId,
        date: input.date,
        slotTime: input.slotTime,
        status: 'scheduled',
        notes: input.notes?.trim() || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setAppointments((prev) => [created, ...prev]);
      return { ok: true as const, appointment: created };
    },
    [appointments, doctors]
  );

  const cancelAppointment = useCallback((appointmentId: string) => {
    const nowIso = new Date().toISOString();
    setAppointments((prev) =>
      prev.map((appt) =>
        appt.id === appointmentId
          ? { ...appt, status: 'cancelled', updatedAt: nowIso }
          : appt
      )
    );
  }, []);

  const rescheduleAppointment = useCallback(
    (params: {
      appointmentId: string;
      doctorId: string;
      date: string;
      slotTime: string;
    }) => {
      const target = appointments.find((a) => a.id === params.appointmentId);
      if (!target) {
        return {
          ok: false as const,
          errors: { conflict: 'Appointment record could not be found.' },
        };
      }

      const validation = validateAppointmentInput({
        patientName: target.patientName,
        phone: target.phone,
        doctorId: params.doctorId,
        date: params.date,
        slotTime: params.slotTime,
        doctors,
        appointments,
        excludeAppointmentId: target.id,
      });

      if (!validation.isValid) {
        return { ok: false as const, errors: validation.errors };
      }

      const nowIso = new Date().toISOString();
      const updated: Appointment = {
        ...target,
        doctorId: params.doctorId,
        date: params.date,
        slotTime: params.slotTime,
        status: 'scheduled',
        updatedAt: nowIso,
      };

      setAppointments((prev) =>
        prev.map((a) => (a.id === target.id ? updated : a))
      );

      return { ok: true as const, appointment: updated };
    },
    [appointments, doctors]
  );

  const addDoctor = useCallback(
    (input: { name: string; specialty: string; room?: string; experienceYears?: number }) => {
      const cleanName = input.name.trim();
      const cleanSpecialty = input.specialty.trim();
      if (cleanName.length < 3 || cleanSpecialty.length < 2) {
        return { ok: false as const, error: 'Enter a valid physician name and specialty.' };
      }
      const prefixedName = cleanName.toLowerCase().startsWith('dr.')
        ? cleanName
        : `Dr. ${cleanName}`;

      const newDoctor: Doctor = {
        id: `doc-${Date.now().toString(36)}`,
        name: prefixedName,
        specialty: cleanSpecialty,
        room: input.room?.trim() || `Suite ${205 + doctors.length}`,
        experienceYears: input.experienceYears || 8,
      };
      setDoctors((prev) => [...prev, newDoctor]);
      return { ok: true as const, doctor: newDoctor };
    },
    [doctors.length]
  );

  const resetDemoData = useCallback(() => {
    const seeded = createInitialSeedAppointments();
    setDoctors(DEFAULT_DOCTORS);
    setAppointments(seeded);
  }, []);

  return {
    doctors,
    appointments,
    bookAppointment,
    cancelAppointment,
    rescheduleAppointment,
    addDoctor,
    resetDemoData,
  };
}
