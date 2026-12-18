import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coffee,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { ActiveTab, Appointment, Doctor } from '../types/clinic';
import {
  CLINIC_SLOTS,
  findNextAvailableSlot,
  formatReadableDate,
  formatShortDate,
  getLocalDateString,
  getNextValidWorkingDate,
  getSlotLabel,
  isSlotInPast,
  isSunday,
  isUpcomingAppointment,
} from '../utils/scheduling';
import { DoctorAvatar } from './DoctorAvatar';
import { AnimatedWorkflowReel } from './AnimatedWorkflowReel';
import { IPhonePreview } from './IPhonePreview';

interface LandingPageProps {
  doctors: Doctor[];
  appointments: Appointment[];
  onEnterWorkspace: (tab: ActiveTab) => void;
  onQuickBook: (doctorId: string, date?: string, slotTime?: string) => void;
  onOpenSchedule: (doctorId: string, date?: string) => void;
}

export function LandingPage({
  doctors,
  appointments,
  onEnterWorkspace,
  onQuickBook,
  onOpenSchedule,
}: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [quickDoctorId, setQuickDoctorId] = useState(doctors[0]?.id ?? '');
  const [quickDate, setQuickDate] = useState(getNextValidWorkingDate());

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const todayIsSunday = isSunday(todayStr);

  const liveStats = useMemo(() => {
    const scheduled = appointments.filter((a) => a.status === 'scheduled');
    const todayCount = scheduled.filter((a) => a.date === todayStr).length;
    const upcomingCount = scheduled.filter((a) => isUpcomingAppointment(a, now)).length;

    let openToday = 0;
    if (!todayIsSunday) {
      for (const doc of doctors) {
        for (const slot of CLINIC_SLOTS) {
          if (isSlotInPast(todayStr, slot.time, now)) continue;
          const taken = scheduled.some(
            (a) => a.date === todayStr && a.doctorId === doc.id && a.slotTime === slot.time
          );
          if (!taken) openToday += 1;
        }
      }
    }

    return {
      todayCount,
      upcomingCount,
      openToday,
      doctorCount: doctors.length,
    };
  }, [appointments, doctors, todayStr, todayIsSunday]);

  const quickNextSlot = useMemo(() => {
    if (!quickDoctorId) return null;
    return findNextAvailableSlot({
      doctorId: quickDoctorId,
      appointments,
    });
  }, [quickDoctorId, appointments]);

  const quickDateIsSunday = isSunday(quickDate);

  return (
    <div className="min-h-screen bg-[#F8F5ED] text-[#343C35] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FCFBF7]/95 backdrop-blur-xs border-b border-[#E6DFD2]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-display font-bold text-lg tracking-tight text-[#276B50] whitespace-nowrap shrink-0"
          >
            MEDSLOT
          </a>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Landing Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4F5850]"
          >
            <a
              href="#capabilities"
              className="hover:text-[#276B50] transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#specialists"
              className="hover:text-[#276B50] transition-colors whitespace-nowrap shrink-0"
            >
              Specialists
            </a>
            <a
              href="#mobile-preview"
              className="hover:text-[#276B50] transition-colors whitespace-nowrap shrink-0"
            >
              Mobile App
            </a>
            <button
              type="button"
              onClick={() => onEnterWorkspace('overview')}
              className="hover:text-[#276B50] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Command Center
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onEnterWorkspace('book')}
              className="px-4 py-2.5 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_16px_-6px_rgba(39,107,80,0.55)]"
            >
              Book Consultation
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-[1320px] mx-auto px-4 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Hero Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-between py-2 animate-fade-up">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#276B50]">
                  Outpatient Clinic Scheduling · Monday – Saturday
                </p>

                <h1
                  className="mt-4 font-editorial font-medium tracking-tight text-[#343C35] leading-[1.08]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
                >
                  Precision clinical scheduling for modern outpatient care.
                </h1>

                <p className="mt-5 text-base text-[#5A645B] leading-relaxed max-w-xl">
                  Coordinate multi-specialist 30-minute consultation windows from 9:00 AM to 5:00 PM with automatic lunch-break protection, cross-doctor patient conflict detection, and instant rescheduling.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('overview')}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-sm font-semibold transition-all cursor-pointer shadow-[0_10px_24px_-10px_rgba(39,107,80,0.7)]"
                  >
                    <span>Open Command Center</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('schedule')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[#E6DFD2] bg-white hover:border-[#276B50]/50 hover:bg-[#FCFBF7] text-sm font-semibold text-[#343C35] transition-colors cursor-pointer"
                  >
                    <CalendarClock className="w-4 h-4 text-[#276B50]" />
                    <span>Inspect Live Slots</span>
                  </button>
                </div>
              </div>

              {/* Clinical Proof Metadata Strip */}
              <div className="mt-10 pt-6 border-t border-[#E6DFD2] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#636E65]">
                <span className="font-semibold text-[#343C35]">14 Daily 30-Min Slots</span>
                <span className="text-[#D4B46D]" aria-hidden="true">·</span>
                <span>Protected 1:00–2:00 PM Lunch</span>
                <span className="text-[#D4B46D]" aria-hidden="true">·</span>
                <span>Zero Double-Booking</span>
              </div>
            </div>

            {/* Hero Right 16:9 Architectural Luxury Pavilion Visual */}
            <div className="lg:col-span-6 animate-fade-up stagger-2 relative">
              {/* Ambient Champagne & Sage Architectural Orbit Accent */}
              <div
                aria-hidden="true"
                className="hidden lg:block absolute -top-5 -right-5 w-28 h-28 rounded-full border border-dashed border-[#D4B46D]/60 animate-orbit-slow pointer-events-none"
              />
              <div className="relative h-full min-h-[340px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E6DFD2] shadow-[0_18px_42px_-20px_rgba(52,60,53,0.22)] bg-[#EFECE4]">
                {!heroImgError ? (
                  <img
                    src="./src/assets/images/clinic_luxury_atrium_1797575659342.jpg"
                    alt="Sunlit MEDSLOT private outpatient clinic reception atrium with travertine stone walls and sage armchairs"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full lg:h-full object-cover transition-transform duration-700 hover:scale-[1.02]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#EEF6ED] text-[#276B50]">
                    <Building2 className="w-10 h-10 mb-3" />
                    <p className="font-editorial text-xl">MEDSLOT Outpatient Pavilion</p>
                  </div>
                )}

                {/* Measured Contrast Scrim */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#242B25]/75 via-[#242B25]/15 to-transparent pointer-events-none"
                />

                {/* Live Clinic Snapshot Overlay */}
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 bg-[#FCFBF7]/95 backdrop-blur-xs border border-[#E6DFD2] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 animate-float-gentle">
                  <div>
                    <p className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold text-[#7A5E21] uppercase tracking-wider">
                      <span className="relative flex h-2 w-2" aria-hidden="true">
                        <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#276B50] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#276B50]" />
                      </span>
                      Live Clinic Ledger · {formatShortDate(todayStr)}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#343C35] tabular-nums">
                      {todayIsSunday
                        ? 'Closed Sundays · Next working day open'
                        : `${liveStats.openToday} open windows across ${liveStats.doctorCount} specialists`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('book')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Reserve Slot</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column KPI Strip Directly Below Hero Split */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up stagger-3">
            <div className="luxury-card luxury-hover-lift rounded-2xl p-5">
              <p className="text-xs font-medium text-[#636E65]">Available Slots Today</p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-3xl font-display font-bold text-[#276B50] tabular-nums">
                  {liveStats.openToday}
                </span>
                <span className="text-xs text-[#636E65]">30-min clinical windows</span>
              </div>
            </div>

            <div className="luxury-card luxury-hover-lift rounded-2xl p-5">
              <p className="text-xs font-medium text-[#636E65]">Upcoming Consultations</p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-3xl font-display font-bold text-[#4E3782] tabular-nums">
                  {liveStats.upcomingCount}
                </span>
                <span className="text-xs text-[#636E65]">Confirmed in ledger</span>
              </div>
            </div>

            <div className="luxury-card luxury-hover-lift rounded-2xl p-5">
              <p className="text-xs font-medium text-[#636E65]">Specialist Physicians</p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-3xl font-display font-bold text-[#7A5E21] tabular-nums">
                  {liveStats.doctorCount}
                </span>
                <span className="text-xs text-[#636E65]">Active departments</span>
              </div>
            </div>

            <div className="luxury-card luxury-hover-lift rounded-2xl p-5">
              <p className="text-xs font-medium text-[#636E65]">Daily Doctor Capacity</p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-3xl font-display font-bold text-[#343C35] tabular-nums">
                  {CLINIC_SLOTS.length}
                </span>
                <span className="text-xs text-[#636E65]">Excludes 1–2 PM lunch</span>
              </div>
            </div>
          </div>
        </section>

        {/* Animated Interactive Product Motion Reel */}
        <AnimatedWorkflowReel doctors={doctors} onEnterWorkspace={onEnterWorkspace} />

        {/* Asymmetric Bento Capabilities Section */}
        <section
          id="capabilities"
          className="max-w-[1320px] mx-auto px-4 sm:px-8 py-12 border-t border-[#E6DFD2]"
        >
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold text-[#276B50]">Clinical Architecture</p>
            <h2 className="mt-2 font-editorial text-2xl sm:text-3xl font-medium text-[#343C35]">
              Built around zero-conflict outpatient operations
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Bento Card 01 (col-span-2) */}
            <article className="lg:col-span-2 luxury-card luxury-hover-lift rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-mono font-semibold text-[#276B50]">
                    01. Exact 14-Slot Cadence
                  </span>
                  <span className="text-xs font-mono text-[#636E65] tabular-nums">
                    09:00 AM – 05:00 PM
                  </span>
                </div>
                <h3 className="mt-2 font-editorial text-xl font-medium text-[#343C35]">
                  Structured morning &amp; afternoon sessions with protected midday break
                </h3>
                <p className="mt-2 text-sm text-[#5A645B] max-w-2xl">
                  Eight morning slots from 09:00 AM to 12:30 PM and six afternoon slots from 02:00 PM to 04:30 PM per physician. Lunch hours (01:00 PM – 02:00 PM) and Sundays are blocked automatically.
                </p>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {['09:00 AM', '10:30 AM', '01:00 PM Lunch', '02:00 PM', '04:30 PM'].map((label, idx) => (
                  <div
                    key={label}
                    className={`px-3 py-2.5 rounded-xl border text-center text-xs font-mono tabular-nums ${
                      idx === 2
                        ? 'bg-[#EFECE4] border-[#DED8CA] text-[#6F685B]'
                        : idx === 1
                        ? 'bg-[#F4F0FC] border-[#B7A1E8] text-[#4E3782] font-semibold'
                        : 'bg-[#EEF6ED] border-[#B9D8B8] text-[#276B50] font-medium'
                    }`}
                  >
                    {idx === 2 ? (
                      <span className="inline-flex items-center justify-center gap-1">
                        <Coffee className="w-3 h-3" />
                        Lunch
                      </span>
                    ) : (
                      label
                    )}
                  </div>
                ))}
              </div>
            </article>

            {/* Bento Card 02 (col-span-1) */}
            <article className="luxury-card luxury-hover-lift rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5 bg-[#F4F0FC]/45">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#F4F0FC] border border-[#D7C9F4] text-[#4E3782] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <p className="mt-4 text-xs font-mono font-semibold text-[#4E3782]">
                  02. Conflict Guard
                </p>
                <h3 className="mt-1.5 font-editorial text-xl font-medium text-[#343C35]">
                  Cross-doctor patient deduplication
                </h3>
                <p className="mt-2 text-sm text-[#5A645B]">
                  Normalizes phone numbers in real time so the same patient cannot hold overlapping appointments at the same date and time with any physician.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEnterWorkspace('book')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#276B50] hover:underline cursor-pointer w-fit"
              >
                <span>Test booking validation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>

            {/* Bento Card 03 (col-span-1) */}
            <article className="luxury-card luxury-hover-lift rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#FDF3EC] border border-[#F3D2BA] text-[#8C4A22] flex items-center justify-center">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <p className="mt-4 text-xs font-mono font-semibold text-[#8C4A22]">
                  03. Instant Release
                </p>
                <h3 className="mt-1.5 font-editorial text-xl font-medium text-[#343C35]">
                  Safe rescheduling &amp; cancellation
                </h3>
                <p className="mt-2 text-sm text-[#5A645B]">
                  Cancelling frees the slot immediately across every view. Rescheduling validates target dates, doctors, and patient conflicts before saving.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEnterWorkspace('appointments')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#276B50] hover:underline cursor-pointer w-fit"
              >
                <span>Manage appointments</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>

            {/* Bento Card 04 (col-span-2) */}
            <article className="lg:col-span-2 luxury-card luxury-hover-lift rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5 bg-[#EEF6ED]/40">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-xl">
                  <p className="text-xs font-mono font-semibold text-[#276B50]">
                    04. Live Daily Command &amp; Persistent Ledger
                  </p>
                  <h3 className="mt-2 font-editorial text-xl font-medium text-[#343C35]">
                    Real-time utilization analytics, printable confirmation passes &amp; browser persistence
                  </h3>
                  <p className="mt-2 text-sm text-[#5A645B]">
                    Every appointment count, 6-day forecast, CSV export, and returning-patient lookup is computed directly from stored clinic records and survives browser reloads.
                  </p>
                </div>

                <div className="w-10 h-10 rounded-xl bg-[#EEF6ED] border border-[#B9D8B8] text-[#276B50] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('overview')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Launch Command Center</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('doctors')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E6DFD2] bg-white hover:border-[#276B50]/50 text-xs font-semibold text-[#343C35] transition-colors cursor-pointer"
                >
                  <Stethoscope className="w-3.5 h-3.5 text-[#276B50]" />
                  <span>Browse Medical Roster</span>
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Specialist Roster Preview */}
        <section
          id="specialists"
          className="max-w-[1320px] mx-auto px-4 sm:px-8 py-12 border-t border-[#E6DFD2]"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#276B50]">Medical Team</p>
              <h2 className="mt-2 font-editorial text-2xl sm:text-3xl font-medium text-[#343C35]">
                Attending Physicians &amp; Live Availability
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorkspace('doctors')}
              className="text-xs font-semibold text-[#276B50] hover:underline cursor-pointer"
            >
              Manage all {doctors.length} physicians →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {doctors.map((doctor) => {
              const openToday = todayIsSunday
                ? 0
                : CLINIC_SLOTS.filter(
                    (slot) =>
                      !isSlotInPast(todayStr, slot.time, now) &&
                      !appointments.some(
                        (a) =>
                          a.status === 'scheduled' &&
                          a.doctorId === doctor.id &&
                          a.date === todayStr &&
                          a.slotTime === slot.time
                      )
                  ).length;

              return (
                <article
                  key={doctor.id}
                  className="luxury-card luxury-hover-lift rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <DoctorAvatar doctor={doctor} size="md" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#343C35] truncate">
                        {doctor.name}
                      </h3>
                      <p className="text-xs text-[#276B50] font-medium truncate">
                        {doctor.specialty}
                      </p>
                      <p className="text-[11px] text-[#636E65] mt-0.5">{doctor.room}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFEAE0] flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#276B50] tabular-nums">
                      {openToday} / 14 open today
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSchedule(doctor.id)}
                      className="font-semibold text-[#343C35] hover:text-[#276B50] transition-colors cursor-pointer"
                    >
                      Schedule →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Interactive Quick-Booking Launcher */}
        <section className="max-w-[1320px] mx-auto px-4 sm:px-8 pb-16">
          <div className="luxury-card rounded-2xl p-6 sm:p-8 bg-[#FCFBF7]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5E21]">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4B46D]" />
                  Instant Slot Lookup
                </span>
                <h2 className="mt-2 font-editorial text-2xl font-medium text-[#343C35]">
                  Jump straight into a free consultation slot
                </h2>
                <p className="mt-2 text-sm text-[#5A645B]">
                  Choose your specialist and preferred date to inspect live 30-minute availability or claim the next open slot.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                    Physician
                  </label>
                  <select
                    value={quickDoctorId}
                    onChange={(e) => setQuickDoctorId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-[#E6DFD2] bg-white focus:outline-none focus:border-[#276B50]"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                    Preferred Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      min={todayStr}
                      value={quickDate}
                      onChange={(e) => {
                        if (e.target.value) setQuickDate(e.target.value);
                      }}
                      className="w-full pl-8 pr-2.5 py-2.5 text-xs font-mono tabular-nums rounded-xl border border-[#E6DFD2] bg-white focus:outline-none focus:border-[#276B50]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (quickDateIsSunday && quickNextSlot) {
                      onQuickBook(quickDoctorId, quickNextSlot.date, quickNextSlot.slotTime);
                    } else {
                      onOpenSchedule(quickDoctorId, quickDate);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  <span>
                    {quickDateIsSunday ? 'Go to Next Working Day' : 'View Open Slots'}
                  </span>
                </button>
              </div>
            </div>

            {quickNextSlot && (
              <div className="mt-4 pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#636E65]">
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#276B50]" />
                  <span>
                    Earliest opening for{' '}
                    <strong className="text-[#343C35]">
                      {doctors.find((d) => d.id === quickDoctorId)?.name}
                    </strong>
                    :{' '}
                    <span className="font-mono font-semibold text-[#276B50] tabular-nums">
                      {formatReadableDate(quickNextSlot.date)} ·{' '}
                      {getSlotLabel(quickNextSlot.slotTime)}
                    </span>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onQuickBook(quickDoctorId, quickNextSlot.date, quickNextSlot.slotTime)
                  }
                  className="font-semibold text-[#276B50] hover:underline cursor-pointer"
                >
                  Pre-fill this slot →
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Interactive Apple iPhone Mobile App Preview */}
        <div id="mobile-preview">
          <IPhonePreview
            doctors={doctors}
            appointments={appointments}
            onEnterWorkspace={onEnterWorkspace}
            onQuickBook={onQuickBook}
            onOpenSchedule={onOpenSchedule}
          />
        </div>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E6DFD2] bg-[#FCFBF7]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#636E65]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display font-bold text-sm text-[#276B50]">MEDSLOT</span>
            <span className="text-[#D4B46D]" aria-hidden="true">·</span>
            <span>Outpatient Clinical Scheduling · Mon–Sat 9:00 AM – 5:00 PM</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onEnterWorkspace('overview')}
              className="hover:text-[#276B50] transition-colors cursor-pointer"
            >
              Command Center
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('book')}
              className="hover:text-[#276B50] transition-colors cursor-pointer"
            >
              Book Appointment
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('schedule')}
              className="hover:text-[#276B50] transition-colors cursor-pointer"
            >
              Live Schedule
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('appointments')}
              className="hover:text-[#276B50] transition-colors cursor-pointer"
            >
              Records
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
