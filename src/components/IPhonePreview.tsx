import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Smartphone,
  Stethoscope,
} from 'lucide-react';
import { ActiveTab, Appointment, Doctor } from '../types/clinic';
import {
  CLINIC_SLOTS,
  formatShortDate,
  getLocalDateString,
  getNextValidWorkingDate,
  getSlotLabel,
  getSlotVisualState,
  isSlotInPast,
  isSunday,
  isUpcomingAppointment,
} from '../utils/scheduling';
import { DoctorAvatar } from './DoctorAvatar';

interface IPhonePreviewProps {
  doctors: Doctor[];
  appointments: Appointment[];
  onEnterWorkspace: (tab: ActiveTab) => void;
  onQuickBook: (doctorId: string, date?: string, slotTime?: string) => void;
  onOpenSchedule: (doctorId: string, date?: string) => void;
}

type PhoneTab = 'today' | 'book' | 'doctors';

export function IPhonePreview({
  doctors,
  appointments,
  onEnterWorkspace,
  onQuickBook,
  onOpenSchedule,
}: IPhonePreviewProps) {
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('book');
  const [selectedDoctorId, setSelectedDoctorId] = useState(doctors[0]?.id ?? '');
  const [selectedSlot, setSelectedSlot] = useState<string>('');

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const workingDate = getNextValidWorkingDate(now);
  const todayIsSunday = isSunday(todayStr);

  const activeDoctor = doctors.find((d) => d.id === selectedDoctorId) ?? doctors[0];

  const mobileMetrics = useMemo(() => {
    const scheduled = appointments.filter((a) => a.status === 'scheduled');
    const upcoming = scheduled
      .filter((a) => isUpcomingAppointment(a, now))
      .sort((a, b) => `${a.date}T${a.slotTime}`.localeCompare(`${b.date}T${b.slotTime}`));

    let openToday = 0;
    if (!todayIsSunday) {
      for (const doc of doctors) {
        for (const slot of CLINIC_SLOTS) {
          if (isSlotInPast(todayStr, slot.time, now)) continue;
          const occupied = scheduled.some(
            (a) => a.date === todayStr && a.doctorId === doc.id && a.slotTime === slot.time
          );
          if (!occupied) openToday += 1;
        }
      }
    }

    return {
      openToday,
      upcoming,
    };
  }, [appointments, doctors, todayStr, todayIsSunday]);

  const phoneSlots = useMemo(() => {
    if (!activeDoctor) return [];
    return CLINIC_SLOTS.slice(0, 8).map((slot) => {
      const status = getSlotVisualState({
        date: workingDate,
        slotTime: slot.time,
        doctorId: activeDoctor.id,
        appointments,
        selectedSlot,
      });
      return {
        ...slot,
        ...status,
      };
    });
  }, [activeDoctor, workingDate, appointments, selectedSlot]);

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-14 border-t border-[#E6DFD2]">
      <div className="luxury-card rounded-3xl p-6 sm:p-10 lg:p-12 bg-[#FCFBF7] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#276B50]">
                <Smartphone className="w-4 h-4 text-[#D4B46D]" />
                Interactive iOS Experience
              </span>

              <h2 className="mt-3 font-editorial text-2xl sm:text-4xl font-medium text-[#343C35] leading-tight">
                Pocket-ready clinic scheduling, matched to your desktop suite
              </h2>

              <p className="mt-4 text-sm sm:text-base text-[#5A645B] leading-relaxed">
                Try the live interactive MEDSLOT mobile interface inside the iPhone preview on the right. Every slot, specialist count, and upcoming booking stays synced with your real clinic schedule.
              </p>
            </div>

            <div className="space-y-3 border-y border-[#EFEAE0] py-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-[#276B50] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#343C35]">
                    Tap-ready 30-minute consultation tiles
                  </p>
                  <p className="text-xs text-[#636E65]">
                    Switch specialists and tap any sage slot inside the phone to test mobile selection.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-[#276B50] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#343C35]">
                    Unified Warm Ivory &amp; Emerald identity
                  </p>
                  <p className="text-xs text-[#636E65]">
                    Same sage availability, lavender selection state, and champagne gold accents on every viewport.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterWorkspace('overview')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-all cursor-pointer shadow-[0_10px_24px_-10px_rgba(39,107,80,0.65)]"
              >
                <span>Open Full Scheduler</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onEnterWorkspace('book')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#E6DFD2] bg-white hover:border-[#276B50]/50 text-xs font-semibold text-[#343C35] transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4 text-[#276B50]" />
                <span>Start Booking Flow</span>
              </button>
            </div>
          </div>

          {/* Right Interactive Apple iPhone Preview (Light Champagne-Titanium Finish — NO Black Slab) */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="relative w-full max-w-[330px] animate-float-gentle">
              {/* Side Hardware Buttons (Volume & Power) */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -left-[5px] top-28 w-[3px] h-9 rounded-l bg-[#C9BFA9]"
              />
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -left-[5px] top-40 w-[3px] h-12 rounded-l bg-[#C9BFA9]"
              />
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -right-[5px] top-36 w-[3px] h-14 rounded-r bg-[#C9BFA9]"
              />

              {/* Outer Apple Champagne-Titanium Chassis */}
              <div className="rounded-[48px] p-[11px] bg-gradient-to-b from-[#EDE6D8] via-[#DFD5C2] to-[#CFC3AC] border border-[#C6B89D] shadow-[0_28px_60px_-22px_rgba(52,60,53,0.28),inset_0_1px_2px_rgba(255,255,255,0.85)]">
                {/* Inner Bezel Frame (Warm Slate-Sage Titanium Trim) */}
                <div className="rounded-[38px] bg-[#F8F5ED] border-[3px] border-[#DDD4C4] overflow-hidden flex flex-col h-[620px]">
                  {/* iOS Status Bar + Dynamic Island */}
                  <div className="px-6 pt-3 pb-2 bg-[#FCFBF7] flex items-center justify-between text-[11px] font-semibold text-[#343C35] shrink-0">
                    <span className="font-mono tabular-nums">9:41</span>

                    {/* Apple Dynamic Island Capsule (Warm Charcoal-Titanium, not harsh #000) */}
                    <div
                      aria-hidden="true"
                      className="w-24 h-5 rounded-full bg-[#2E352F] flex items-center justify-end px-2 shadow-inner"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#4D5A50]" />
                    </div>

                    {/* Signal & Battery Icons */}
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <svg viewBox="0 0 16 12" className="w-3.5 h-2.5 fill-[#343C35]">
                        <rect x="0" y="7" width="2.5" height="5" rx="0.8" />
                        <rect x="4" y="5" width="2.5" height="7" rx="0.8" />
                        <rect x="8" y="3" width="2.5" height="9" rx="0.8" />
                        <rect x="12" y="0" width="2.5" height="12" rx="0.8" />
                      </svg>
                      <svg viewBox="0 0 22 12" className="w-5 h-2.5">
                        <rect
                          x="0.75"
                          y="0.75"
                          width="18"
                          height="10.5"
                          rx="2.5"
                          fill="none"
                          stroke="#343C35"
                          strokeWidth="1.2"
                        />
                        <rect x="2.5" y="2.5" width="13.5" height="7" rx="1.2" fill="#276B50" />
                        <rect x="19.5" y="4" width="1.8" height="4" rx="0.8" fill="#343C35" />
                      </svg>
                    </div>
                  </div>

                  {/* Mobile App Header */}
                  <div className="px-4 py-3 bg-[#FCFBF7] border-b border-[#E6DFD2] flex items-center justify-between shrink-0">
                    <div>
                      <span className="font-display font-bold text-sm text-[#276B50] tracking-tight">
                        MEDSLOT
                      </span>
                      <p className="text-[10px] text-[#7A6A47] font-medium">
                        {formatShortDate(workingDate)} · Live Mobile
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#EEF6ED] border border-[#B9D8B8] text-[10px] font-mono font-semibold text-[#276B50] tabular-nums">
                      {mobileMetrics.openToday} open
                    </span>
                  </div>

                  {/* Interactive Mobile Screen Body */}
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                    {phoneTab === 'today' && (
                      <div className="space-y-3 animate-fade-in">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-3 rounded-2xl bg-[#EEF6ED] border border-[#B9D8B8]">
                            <p className="text-[10px] font-semibold text-[#276B50]">Open Today</p>
                            <p className="mt-1 text-xl font-display font-bold text-[#1E553F] tabular-nums">
                              {mobileMetrics.openToday}
                            </p>
                          </div>
                          <div className="p-3 rounded-2xl bg-[#F4F0FC] border border-[#D7C9F4]">
                            <p className="text-[10px] font-semibold text-[#4E3782]">Upcoming</p>
                            <p className="mt-1 text-xl font-display font-bold text-[#3B2667] tabular-nums">
                              {mobileMetrics.upcoming.length}
                            </p>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-white border border-[#E6DFD2] space-y-2.5">
                          <p className="text-[11px] font-semibold text-[#343C35]">
                            Next Confirmed Visits
                          </p>
                          {mobileMetrics.upcoming.slice(0, 3).map((appt) => {
                            const doc = doctors.find((d) => d.id === appt.doctorId);
                            return (
                              <div
                                key={appt.id}
                                className="p-2.5 rounded-xl bg-[#FAF8F2] border border-[#EFEAE0] flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#343C35] truncate">
                                    {appt.patientName}
                                  </p>
                                  <p className="text-[10px] text-[#636E65] truncate">
                                    {doc?.name}
                                  </p>
                                </div>
                                <span className="font-mono text-[10px] font-semibold text-[#276B50] tabular-nums shrink-0">
                                  {getSlotLabel(appt.slotTime)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {phoneTab === 'book' && (
                      <div className="space-y-3 animate-fade-in">
                        {/* Mini Doctor Selector Chips */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                          {doctors.map((doc) => {
                            const isSelected = doc.id === activeDoctor?.id;
                            return (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => {
                                  setSelectedDoctorId(doc.id);
                                  setSelectedSlot('');
                                }}
                                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#276B50] border-[#276B50] text-white'
                                    : 'bg-white border-[#E6DFD2] text-[#343C35]'
                                }`}
                              >
                                {doc.name}
                              </button>
                            );
                          })}
                        </div>

                        {activeDoctor && (
                          <div className="p-3 rounded-2xl bg-white border border-[#E6DFD2] flex items-center gap-2.5">
                            <DoctorAvatar doctor={activeDoctor} size="sm" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#343C35] truncate">
                                {activeDoctor.name}
                              </p>
                              <p className="text-[10px] text-[#276B50] font-medium truncate">
                                {activeDoctor.specialty}
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          {phoneSlots.map((slot) => {
                            const disabled =
                              slot.state === 'booked' || slot.state === 'unavailable';
                            const isSel = slot.state === 'selected';
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  setSelectedSlot(isSel ? '' : slot.time)
                                }
                                className={`p-2.5 rounded-xl border text-left transition-all ${
                                  isSel
                                    ? 'bg-[#F4F0FC] border-[#B7A1E8] text-[#4E3782] ring-1 ring-[#B7A1E8]'
                                    : slot.state === 'booked'
                                    ? 'bg-[#FDF2F2] border-[#F3C5C5] text-[#A4373A] opacity-85 cursor-not-allowed'
                                    : slot.state === 'unavailable'
                                    ? 'bg-[#F2EFE8] border-[#E4DEC9] text-[#8A928B] cursor-not-allowed'
                                    : 'bg-[#EEF6ED] border-[#B9D8B8] text-[#276B50] cursor-pointer hover:bg-[#D9EAD8]'
                                }`}
                              >
                                <span className="font-mono text-[11px] font-semibold tabular-nums block">
                                  {slot.label}
                                </span>
                                <span className="text-[10px] capitalize">
                                  {slot.state}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {selectedSlot && activeDoctor && (
                          <button
                            type="button"
                            onClick={() =>
                              onQuickBook(activeDoctor.id, workingDate, selectedSlot)
                            }
                            className="w-full py-2.5 px-3 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            <span>Book {getSlotLabel(selectedSlot)} →</span>
                          </button>
                        )}
                      </div>
                    )}

                    {phoneTab === 'doctors' && (
                      <div className="space-y-2.5 animate-fade-in">
                        {doctors.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => onOpenSchedule(doc.id)}
                            className="w-full text-left p-3 rounded-2xl bg-white border border-[#E6DFD2] hover:border-[#276B50] flex items-center gap-3 transition-colors cursor-pointer"
                          >
                            <DoctorAvatar doctor={doc} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#343C35] truncate">
                                {doc.name}
                              </p>
                              <p className="text-[10px] text-[#276B50] font-medium truncate">
                                {doc.specialty}
                              </p>
                              <p className="text-[10px] text-[#636E65]">{doc.room}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mobile Bottom Tab Bar + iOS Home Indicator */}
                  <div className="bg-[#FCFBF7] border-t border-[#E6DFD2] px-4 pt-2 pb-2 shrink-0">
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'today', label: 'Today', icon: Clock },
                          { id: 'book', label: 'Slots', icon: Calendar },
                          { id: 'doctors', label: 'Doctors', icon: Stethoscope },
                        ] as const
                      ).map((tab) => {
                        const Icon = tab.icon;
                        const active = phoneTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setPhoneTab(tab.id)}
                            className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#EEF6ED] text-[#276B50]'
                                : 'text-[#636E65] hover:text-[#343C35]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Home Indicator Bar */}
                    <div className="mt-2 flex justify-center" aria-hidden="true">
                      <span className="w-24 h-1 rounded-full bg-[#B9B19F]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
