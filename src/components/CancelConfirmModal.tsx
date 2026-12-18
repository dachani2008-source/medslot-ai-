import { AlertTriangle, X } from 'lucide-react';
import { Appointment, Doctor } from '../types/clinic';
import { formatReadableDate, getSlotLabel } from '../utils/scheduling';

interface CancelConfirmModalProps {
  appointment: Appointment | null;
  doctor?: Doctor;
  onClose: () => void;
  onConfirmCancel: (appointmentId: string) => void;
}

export function CancelConfirmModal({
  appointment,
  doctor,
  onClose,
  onConfirmCancel,
}: CancelConfirmModalProps) {
  if (!appointment) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#343C35]/25 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-title"
    >
      <div className="bg-white border border-[#E6E0D4] rounded-2xl w-full max-w-md p-6 shadow-xl animate-scale-in">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDF2F2] text-[#A4373A] border border-[#F3C5C5] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 id="cancel-title" className="text-base font-display font-semibold text-[#343C35]">
                Cancel Appointment
              </h3>
              <p className="text-xs text-[#636E65]">
                This slot will become available immediately.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#636E65] hover:text-[#343C35] hover:bg-[#F8F5ED] transition-colors"
            aria-label="Close confirmation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 p-4 rounded-xl bg-[#FAF8F2] border border-[#E6E0D4] space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-[#636E65]">Patient</span>
            <span className="font-semibold text-[#343C35]">{appointment.patientName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#636E65]">Phone</span>
            <span className="font-mono text-[#4F5850] tabular-nums">{appointment.phone}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#636E65]">Physician</span>
            <span className="font-medium text-[#343C35]">{doctor?.name ?? 'Doctor'}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#636E65]">Date &amp; Time</span>
            <span className="font-mono font-semibold text-[#276B50] tabular-nums">
              {formatReadableDate(appointment.date)} · {getSlotLabel(appointment.slotTime)}
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#E6E0D4] text-xs font-semibold text-[#343C35] hover:bg-[#F8F5ED] cursor-pointer"
          >
            Keep Appointment
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmCancel(appointment.id);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[#B84145] hover:bg-[#9C3236] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Confirm Cancellation
          </button>
        </div>
      </div>
    </div>
  );
}
