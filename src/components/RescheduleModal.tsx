import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, Ban, Calendar, Coffee, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { Appointment, BookingValidationErrors, Doctor } from '../types/clinic';
import {
  AFTERNOON_SLOTS,
  CLINIC_SLOTS,
  findPatientTimeConflict,
  formatReadableDate,
  getLocalDateString,
  getNextValidWorkingDate,
  getSlotLabel,
  getSlotVisualState,
  isDateInPast,
  isSunday,
  MORNING_SLOTS,
} from '../utils/scheduling';

interface RescheduleModalProps {
  appointment: Appointment | null;
  doctors: Doctor[];
  appointments: Appointment[];
  onClose: () => void;
  onConfirmReschedule: (params: {
    appointmentId: string;
    doctorId: string;
    date: string;
    slotTime: string;
  }) => { ok: true; appointment: Appointment } | { ok: false; errors: BookingValidationErrors };
}

export function RescheduleModal({
  appointment,
  doctors,
  appointments,
  onClose,
  onConfirmReschedule,
}: RescheduleModalProps) {
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [slotTime, setSlotTime] = useState('');
  const [errors, setErrors] = useState<BookingValidationErrors>({});

  useEffect(() => {
    if (!appointment) return;
    const initialDate =
      isDateInPast(appointment.date) || isSunday(appointment.date)
        ? getNextValidWorkingDate()
        : appointment.date;
    setDoctorId(appointment.doctorId);
    setDate(initialDate);

    const slotCheck = getSlotVisualState({
      date: initialDate,
      slotTime: appointment.slotTime,
      doctorId: appointment.doctorId,
      appointments,
      excludeAppointmentId: appointment.id,
    });
    setSlotTime(slotCheck.state === 'available' ? appointment.slotTime : '');
    setErrors({});
  }, [appointment, appointments]);

  if (!appointment) return null;

  const todayStr = getLocalDateString();
  const dateIsSunday = isSunday(date);
  const dateInPast = isDateInPast(date);
  const currentDoctor = doctors.find((d) => d.id === appointment.doctorId);

  const patientConflict =
    slotTime && date
      ? findPatientTimeConflict(
          appointments,
          appointment.phone,
          date,
          slotTime,
          appointment.id
        )
      : undefined;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onConfirmReschedule({
      appointmentId: appointment.id,
      doctorId,
      date,
      slotTime,
    });
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    onClose();
  };

  const renderSlotBtn = (slot: (typeof CLINIC_SLOTS)[number]) => {
    const { state, bookedAppointment } = getSlotVisualState({
      date,
      slotTime: slot.time,
      doctorId,
      appointments,
      selectedSlot: slotTime,
      excludeAppointmentId: appointment.id,
    });

    const styles = {
      available:
        'bg-[#EEF6ED] border-[#B9D8B8] text-[#276B50] hover:bg-[#D9EAD8] cursor-pointer',
      selected:
        'bg-[#F4F0FC] border-[#B7A1E8] text-[#4E3782] ring-2 ring-[#B7A1E8]/35 cursor-pointer',
      booked: 'bg-[#FDF2F2] border-[#F3C5C5] text-[#A4373A] cursor-not-allowed opacity-90',
      unavailable: 'bg-[#F2EFE8] border-[#E4DEC9] text-[#8A928B] cursor-not-allowed',
    }[state];

    return (
      <button
        key={slot.time}
        type="button"
        disabled={state === 'booked' || state === 'unavailable'}
        onClick={() => {
          setSlotTime(slot.time);
          setErrors({});
        }}
        className={`p-2.5 rounded-xl border text-left transition-colors ${styles}`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="font-mono text-xs font-semibold tabular-nums">{slot.label}</span>
          <span className="text-[10px] font-semibold capitalize">{state}</span>
        </div>
        {bookedAppointment && (
          <p className="mt-0.5 text-[10px] truncate">{bookedAppointment.patientName}</p>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#343C35]/25 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-title"
    >
      <div className="bg-white border border-[#E6E0D4] rounded-2xl w-full max-w-2xl p-6 my-8 shadow-xl animate-scale-in">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFEAE0]">
          <div>
            <h3 id="reschedule-title" className="text-base font-display font-semibold text-[#343C35]">
              Reschedule Appointment
            </h3>
            <p className="mt-0.5 text-xs text-[#636E65]">
              {appointment.patientName} ({appointment.phone}) · Currently{' '}
              {formatReadableDate(appointment.date)} at {getSlotLabel(appointment.slotTime)} with{' '}
              {currentDoctor?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#636E65] hover:text-[#343C35] hover:bg-[#F8F5ED] transition-colors"
            aria-label="Close reschedule modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                Target Physician
              </label>
              <select
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value);
                  setSlotTime('');
                  setErrors({});
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} — {doc.specialty}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                Target Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  min={todayStr}
                  value={date}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setDate(e.target.value);
                    setSlotTime('');
                    setErrors({});
                  }}
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
                />
              </div>
              {(dateIsSunday || dateInPast || errors.date) && (
                <p className="mt-1 text-xs text-[#A4373A] flex items-center gap-1">
                  <Ban className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {errors.date ||
                      (dateIsSunday
                        ? 'Sundays are closed.'
                        : 'Cannot reschedule into the past.')}
                  </span>
                </p>
              )}
            </div>
          </div>

          {dateIsSunday ? (
            <div className="p-6 rounded-xl bg-[#FDF3EC] border border-[#F3D2BA] text-center">
              <p className="text-xs font-semibold text-[#8C4A22]">
                Clinic is closed on Sundays. Choose Monday through Saturday to view open slots.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {MORNING_SLOTS.map(renderSlotBtn)}
              </div>

              <div className="py-2 px-3 rounded-xl bg-[#EFECE4] border border-[#DED8CA] flex items-center justify-between text-[11px] text-[#5A5448]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Coffee className="w-3.5 h-3.5 text-[#8E6F2B]" />
                  Lunch Break (01:00 PM – 02:00 PM)
                </span>
                <span className="font-mono font-semibold">UNAVAILABLE</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AFTERNOON_SLOTS.map(renderSlotBtn)}
              </div>
            </div>
          )}

          {(errors.slotTime || errors.conflict || patientConflict) && (
            <div className="p-3 rounded-xl bg-[#FDF2F2] border border-[#F3C5C5] text-xs text-[#A4373A] flex items-start gap-2">
              {errors.conflict || patientConflict ? (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>
                {errors.conflict ||
                  errors.slotTime ||
                  `Patient phone ${appointment.phone} already has another appointment at ${getSlotLabel(
                    slotTime
                  )} on ${formatReadableDate(date)}.`}
              </span>
            </div>
          )}

          <div className="pt-3 border-t border-[#EFEAE0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E6E0D4] text-xs font-semibold text-[#343C35] hover:bg-[#F8F5ED] cursor-pointer"
            >
              Keep Original
            </button>
            <button
              type="submit"
              disabled={!slotTime || dateIsSunday || dateInPast}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] disabled:bg-[#C8CEC8] disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Save New Slot</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
