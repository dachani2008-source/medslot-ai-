import { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Phone,
  RefreshCw,
  User,
  XCircle,
} from 'lucide-react';
import { Appointment, Doctor } from '../types/clinic';
import {
  addWorkingDays,
  AFTERNOON_SLOTS,
  CLINIC_SLOTS,
  formatReadableDate,
  getLocalDateString,
  getNextValidWorkingDate,
  getSlotLabel,
  getSlotVisualState,
  isSunday,
  MORNING_SLOTS,
} from '../utils/scheduling';
import { DoctorAvatar } from './DoctorAvatar';

interface LiveScheduleProps {
  doctors: Doctor[];
  appointments: Appointment[];
  selectedDoctorId: string;
  selectedDate: string;
  onSelectDoctor: (doctorId: string) => void;
  onSelectDate: (date: string) => void;
  onBookSlot: (doctorId: string, date: string, slotTime: string) => void;
  onReschedule: (appointment: Appointment) => void;
  onCancel: (appointment: Appointment) => void;
}

export function LiveSchedule({
  doctors,
  appointments,
  selectedDoctorId,
  selectedDate,
  onSelectDoctor,
  onSelectDate,
  onBookSlot,
  onReschedule,
  onCancel,
}: LiveScheduleProps) {
  const [selectedFreeSlot, setSelectedFreeSlot] = useState<string | null>(null);

  const activeDoctor = doctors.find((d) => d.id === selectedDoctorId) ?? doctors[0];
  const todayStr = getLocalDateString();
  const dateIsSunday = isSunday(selectedDate);

  const summary = useMemo(() => {
    if (!activeDoctor) return { available: 0, booked: 0, unavailable: 0 };
    let available = 0;
    let booked = 0;
    let unavailable = 0;

    for (const slot of CLINIC_SLOTS) {
      const { state } = getSlotVisualState({
        date: selectedDate,
        slotTime: slot.time,
        doctorId: activeDoctor.id,
        appointments,
      });
      if (state === 'available') available += 1;
      else if (state === 'booked') booked += 1;
      else unavailable += 1;
    }

    return { available, booked, unavailable };
  }, [activeDoctor, selectedDate, appointments]);

  const handleDoctorChange = (id: string) => {
    setSelectedFreeSlot(null);
    onSelectDoctor(id);
  };

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) return;
    setSelectedFreeSlot(null);
    onSelectDate(nextDate);
  };

  const renderSlotCard = (slot: (typeof CLINIC_SLOTS)[number]) => {
    if (!activeDoctor) return null;
    const { state, bookedAppointment, reason } = getSlotVisualState({
      date: selectedDate,
      slotTime: slot.time,
      doctorId: activeDoctor.id,
      appointments,
      selectedSlot: selectedFreeSlot,
    });

    if (state === 'booked' && bookedAppointment) {
      return (
        <div
          key={slot.time}
          className="p-4 rounded-2xl border border-[#F3C5C5] bg-[#FDF2F2] flex flex-col justify-between gap-3"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-[#7A2326] tabular-nums">
                {slot.label}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/80 text-[#A4373A] border border-[#F3C5C5]">
                <XCircle className="w-3 h-3" />
                Booked
              </span>
            </div>

            <div className="mt-2.5 space-y-1">
              <p className="text-sm font-semibold text-[#343C35] flex items-center gap-1.5 truncate">
                <User className="w-3.5 h-3.5 text-[#A4373A] shrink-0" />
                <span className="truncate">{bookedAppointment.patientName}</span>
              </p>
              <p className="text-xs font-mono text-[#636E65] flex items-center gap-1.5 tabular-nums">
                <Phone className="w-3 h-3 text-[#8A928B] shrink-0" />
                <span>{bookedAppointment.phone}</span>
              </p>
              {bookedAppointment.notes && (
                <p className="text-[11px] text-[#636E65] truncate">{bookedAppointment.notes}</p>
              )}
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#F3C5C5]/80 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onReschedule(bookedAppointment)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D7C9F4] text-xs font-semibold text-[#4E3782] hover:bg-[#F4F0FC] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reschedule</span>
            </button>
            <button
              type="button"
              onClick={() => onCancel(bookedAppointment)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#B84145] text-xs font-semibold text-white hover:bg-[#9C3236] transition-colors cursor-pointer"
            >
              <XCircle className="w-3 h-3" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      );
    }

    if (state === 'unavailable') {
      return (
        <div
          key={slot.time}
          className="p-4 rounded-2xl border border-[#E4DEC9] bg-[#F2EFE8] flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-semibold text-[#7A837B] tabular-nums">
              {slot.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A837B]">
              <Ban className="w-3.5 h-3.5" />
              Unavailable
            </span>
          </div>
          <p className="text-xs text-[#7A837B]">{reason}</p>
        </div>
      );
    }

    const isSelected = state === 'selected';

    return (
      <button
        key={slot.time}
        type="button"
        onClick={() => setSelectedFreeSlot(isSelected ? null : slot.time)}
        className={`text-left p-4 rounded-2xl border transition-all duration-150 flex flex-col justify-between gap-2 cursor-pointer ${
          isSelected
            ? 'bg-[#F4F0FC] border-[#B7A1E8] ring-2 ring-[#B7A1E8]/40 text-[#4E3782] shadow-xs'
            : 'bg-[#EEF6ED] border-[#B9D8B8] hover:bg-[#D9EAD8] hover:border-[#276B50]/60 text-[#276B50]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 w-full">
          <span className="font-mono text-sm font-semibold tabular-nums">{slot.label}</span>
          {isSelected ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#4E3782] border border-[#D7C9F4]">
              <Clock className="w-3 h-3" />
              Selected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#276B50]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Available
            </span>
          )}
        </div>

        <p className={`text-xs ${isSelected ? 'text-[#5B4099] font-medium' : 'text-[#376E55]'}`}>
          {isSelected ? 'Ready to book · Click action bar below' : `${slot.label} – ${slot.endLabel}`}
        </p>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Doctor Switcher & Date Navigation Bar */}
      <section className="luxury-card rounded-2xl p-5 space-y-5">
        <div>
          <p className="text-xs font-semibold text-[#636E65] uppercase tracking-wider mb-3">
            Select Physician
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {doctors.map((doc) => {
              const isActive = doc.id === activeDoctor?.id;
              const openCount = dateIsSunday
                ? 0
                : CLINIC_SLOTS.filter(
                    (s) =>
                      getSlotVisualState({
                        date: selectedDate,
                        slotTime: s.time,
                        doctorId: doc.id,
                        appointments,
                      }).state === 'available'
                  ).length;

              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => handleDoctorChange(doc.id)}
                  className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF6ED] border-[#276B50] ring-2 ring-[#276B50]/20 text-[#343C35] shadow-xs'
                      : 'bg-[#FAF8F2] border-[#E6E0D4] hover:border-[#D4B46D] hover:bg-white text-[#343C35]'
                  }`}
                >
                  <DoctorAvatar doctor={doc} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold truncate ${
                        isActive ? 'text-[#276B50]' : 'text-[#343C35]'
                      }`}
                    >
                      {doc.name}
                    </p>
                    <p className="text-xs text-[#636E65] truncate">{doc.specialty}</p>
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums shrink-0 px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-[#276B50] text-white'
                        : 'bg-[#D9EAD8] text-[#276B50]'
                    }`}
                  >
                    {openCount}/14
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Controls & Legend */}
        <div className="pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDateChange(addWorkingDays(selectedDate, -1))}
              className="p-2 rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] text-[#343C35] hover:bg-white hover:border-[#276B50] transition-colors cursor-pointer"
              aria-label="Previous working day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative">
              <Calendar className="w-4 h-4 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                aria-label="Schedule date"
                className="pl-9 pr-3 py-2 text-xs font-mono font-medium tabular-nums rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
              />
            </div>

            <button
              type="button"
              onClick={() => handleDateChange(addWorkingDays(selectedDate, 1))}
              className="p-2 rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] text-[#343C35] hover:bg-white hover:border-[#276B50] transition-colors cursor-pointer"
              aria-label="Next working day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleDateChange(isSunday(todayStr) ? getNextValidWorkingDate() : todayStr)}
              className="px-3.5 py-2 rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] text-xs font-semibold text-[#276B50] hover:bg-[#EEF6ED] transition-colors cursor-pointer"
            >
              Today
            </button>

            <span className="ml-1 text-sm font-medium text-[#343C35]">
              {formatReadableDate(selectedDate)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#276B50] font-semibold tabular-nums">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D9EAD8] border border-[#276B50]" />
              Available ({summary.available})
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#A4373A] font-semibold tabular-nums">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#F3C5C5] border border-[#A4373A]" />
              Booked ({summary.booked})
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#7A837B] font-medium tabular-nums">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#E5DFD2]" />
              Unavailable ({summary.unavailable})
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#4E3782] font-semibold">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#B7A1E8]" />
              Selected
            </span>
          </div>
        </div>
      </section>

      {/* Selected Free Slot Action Bar — Lavender Luxury Highlight */}
      {selectedFreeSlot && activeDoctor && !dateIsSunday && (
        <div className="bg-[#F4F0FC] border border-[#B7A1E8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#4E3782] border border-[#D7C9F4] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#3B2667]">
                Selected {getSlotLabel(selectedFreeSlot)} with {activeDoctor.name}
              </p>
              <p className="text-xs text-[#5B4099]">
                {formatReadableDate(selectedDate)} · {activeDoctor.specialty} · {activeDoctor.room}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedFreeSlot(null)}
              className="px-3 py-2 rounded-xl border border-[#D7C9F4] bg-white text-xs font-semibold text-[#4E3782] hover:bg-[#FAF8FE] transition-colors cursor-pointer"
            >
              Clear Selection
            </button>
            <button
              type="button"
              onClick={() => onBookSlot(activeDoctor.id, selectedDate, selectedFreeSlot)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>Book Selected Slot</span>
            </button>
          </div>
        </div>
      )}

      {/* Chronological 14-Slot Daily Board */}
      <section className="luxury-card rounded-2xl p-6 space-y-6">
        {dateIsSunday ? (
          <div className="py-12 text-center bg-[#FDF3EC] border border-[#F3D2BA] rounded-2xl">
            <Ban className="w-8 h-8 text-[#A25326] mx-auto" />
            <h3 className="mt-3 text-base font-display font-semibold text-[#7D3E19]">
              Sunday — Clinic Closed
            </h3>
            <p className="mt-1 text-xs text-[#8C4A22] max-w-md mx-auto">
              All 14 appointment windows are unavailable on Sundays. Use the date navigation above to inspect Monday through Saturday schedules.
            </p>
            <button
              type="button"
              onClick={() => handleDateChange(getNextValidWorkingDate())}
              className="mt-4 px-4 py-2 rounded-xl bg-[#276B50] text-white text-xs font-semibold hover:bg-[#1E553F] transition-colors cursor-pointer"
            >
              Go to Next Working Day
            </button>
          </div>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-editorial text-lg font-medium text-[#343C35]">
                    Morning Session · 09:00 AM – 01:00 PM
                  </h3>
                  <p className="text-xs text-[#636E65]">
                    Click any sage slot to select it for immediate booking
                  </p>
                </div>
                <span className="text-xs font-mono text-[#636E65] tabular-nums">8 slots</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {MORNING_SLOTS.map(renderSlotCard)}
              </div>
            </div>

            <div className="py-3.5 px-5 rounded-2xl bg-[#EFECE4] border border-[#DED8CA] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#FBF7EC] border border-[#EADBB4] text-[#8E6F2B] flex items-center justify-center shrink-0">
                  <Coffee className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#4A453B]">
                    Midday Lunch Break · 01:00 PM – 02:00 PM
                  </p>
                  <p className="text-[11px] text-[#6F685B]">
                    Protected non-clinical window across all physicians
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-[#6F685B]">UNAVAILABLE</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-editorial text-lg font-medium text-[#343C35]">
                    Afternoon Session · 02:00 PM – 05:00 PM
                  </h3>
                  <p className="text-xs text-[#636E65]">
                    Last 30-minute consultation begins at 04:30 PM
                  </p>
                </div>
                <span className="text-xs font-mono text-[#636E65] tabular-nums">6 slots</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {AFTERNOON_SLOTS.map(renderSlotCard)}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
