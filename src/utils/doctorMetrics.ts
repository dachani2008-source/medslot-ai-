import { Appointment } from '../types/clinic';
import { CLINIC_SLOTS, getLocalDateString, isSlotInPast, isSunday } from '../utils/scheduling';

export { CLINIC_SLOTS, getLocalDateString };

export function getSlotInPastSafeCount(
  doctorId: string,
  dateStr: string,
  appointments: Appointment[]
) {
  const now = new Date();
  const todayAppts = appointments.filter(
    (a) => a.status === 'scheduled' && a.doctorId === doctorId && a.date === dateStr
  );

  if (isSunday(dateStr)) {
    return { openToday: 0, bookedToday: 0 };
  }

  const openToday = CLINIC_SLOTS.filter(
    (slot) =>
      !isSlotInPast(dateStr, slot.time, now) &&
      !todayAppts.some((a) => a.slotTime === slot.time)
  ).length;

  return {
    openToday,
    bookedToday: todayAppts.length,
  };
}
