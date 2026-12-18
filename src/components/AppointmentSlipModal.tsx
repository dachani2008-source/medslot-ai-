import { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import { Appointment, Doctor } from '../types/clinic';
import { formatReadableDate, getSlotRangeLabel } from '../utils/scheduling';

interface AppointmentSlipModalProps {
  appointment: Appointment | null;
  doctor?: Doctor;
  onClose: () => void;
}

export function AppointmentSlipModal({
  appointment,
  doctor,
  onClose,
}: AppointmentSlipModalProps) {
  const [copied, setCopied] = useState(false);

  if (!appointment) return null;

  const summaryText = [
    `MEDSLOT Appointment Confirmation`,
    `Reference: ${appointment.id}`,
    `Patient: ${appointment.patientName} (${appointment.phone})`,
    `Physician: ${doctor?.name ?? 'Assigned Doctor'} — ${doctor?.specialty ?? ''}`,
    `Suite: ${doctor?.room ?? 'Main Clinic'}`,
    `Date: ${formatReadableDate(appointment.date)}`,
    `Time Window: ${getSlotRangeLabel(appointment.slotTime)}`,
    appointment.notes ? `Notes: ${appointment.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#343C35]/25 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slip-title"
    >
      <div className="bg-white border border-[#E6E0D4] rounded-2xl w-full max-w-md p-6 shadow-xl animate-scale-in">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFEAE0]">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#8E6F2B] font-semibold">
              MEDSLOT Clinical Pass
            </p>
            <h3 id="slip-title" className="mt-0.5 text-base font-display font-semibold text-[#343C35]">
              Appointment Confirmation Slip
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#636E65] hover:text-[#343C35] hover:bg-[#F8F5ED] transition-colors print:hidden"
            aria-label="Close confirmation slip"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#FAF8F2] border border-[#E6E0D4] space-y-2">
            <div className="flex justify-between gap-3">
              <span className="text-[#636E65]">Booking ID</span>
              <span className="font-mono font-semibold text-[#343C35] tabular-nums">
                {appointment.id}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#636E65]">Patient Name</span>
              <span className="font-semibold text-[#343C35]">{appointment.patientName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#636E65]">Contact Phone</span>
              <span className="font-mono text-[#4F5850] tabular-nums">{appointment.phone}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#EEF6ED]/70 border border-[#C6DEC5] space-y-2">
            <div className="flex justify-between gap-3">
              <span className="text-[#4F5850]">Physician</span>
              <span className="font-semibold text-[#343C35]">{doctor?.name ?? 'Physician'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#4F5850]">Department</span>
              <span className="text-[#276B50] font-medium">{doctor?.specialty ?? 'General Clinic'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#4F5850]">Consultation Suite</span>
              <span className="font-medium text-[#343C35]">{doctor?.room ?? 'Main Wing'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#4F5850]">Date</span>
              <span className="font-medium text-[#343C35] tabular-nums">
                {formatReadableDate(appointment.date)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#4F5850]">Time Window</span>
              <span className="font-mono font-semibold text-[#276B50] tabular-nums">
                {getSlotRangeLabel(appointment.slotTime)}
              </span>
            </div>
            {appointment.notes && (
              <div className="pt-1.5 border-t border-[#C6DEC5] flex justify-between gap-3">
                <span className="text-[#4F5850] shrink-0">Notes</span>
                <span className="text-[#343C35] text-right">{appointment.notes}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 print:hidden">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EADBB4] bg-[#FBF7EC] text-xs font-semibold text-[#7A5E21] hover:bg-[#F6EED9] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#276B50]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Pass</span>
          </button>
        </div>
      </div>
    </div>
  );
}
