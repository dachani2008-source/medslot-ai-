import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  Clock,
  FileText,
  RefreshCw,
  Stethoscope,
  Users,
  XCircle,
} from 'lucide-react';
import { ActiveTab, Appointment, Doctor } from '../types/clinic';
import {
  CLINIC_SLOTS,
  formatReadableDate,
  formatShortDate,
  getLocalDateString,
  getSlotLabel,
  getUpcomingWorkingDates,
  isSlotInPast,
  isSunday,
  isUpcomingAppointment,
} from '../utils/scheduling';
import { DoctorAvatar } from './DoctorAvatar';

interface CommandCenterProps {
  doctors: Doctor[];
  appointments: Appointment[];
  onNavigate: (tab: ActiveTab) => void;
  onQuickBookDoctor: (doctorId: string, date?: string, slotTime?: string) => void;
  onOpenScheduleForDoctor: (doctorId: string, date?: string) => void;
  onReschedule: (appointment: Appointment) => void;
  onCancel: (appointment: Appointment) => void;
  onViewSlip: (appointment: Appointment) => void;
}

export function CommandCenter({
  doctors,
  appointments,
  onNavigate,
  onQuickBookDoctor,
  onOpenScheduleForDoctor,
  onReschedule,
  onCancel,
  onViewSlip,
}: CommandCenterProps) {
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const todayStr = getLocalDateString(now);
  const todayIsSunday = isSunday(todayStr);

  const doctorMap = useMemo(() => {
    const map = new Map<string, Doctor>();
    doctors.forEach((d) => map.set(d.id, d));
    return map;
  }, [doctors]);

  const metrics = useMemo(() => {
    const scheduled = appointments.filter((a) => a.status === 'scheduled');
    const todayAppts = scheduled.filter((a) => a.date === todayStr);
    const upcomingAppts = scheduled.filter((a) => isUpcomingAppointment(a, now));

    let availableSlotsToday = 0;
    if (!todayIsSunday) {
      for (const doc of doctors) {
        for (const slot of CLINIC_SLOTS) {
          if (isSlotInPast(todayStr, slot.time, now)) continue;
          const isOccupied = todayAppts.some(
            (a) => a.doctorId === doc.id && a.slotTime === slot.time
          );
          if (!isOccupied) availableSlotsToday += 1;
        }
      }
    }

    const totalDailyCapacity = todayIsSunday ? 0 : doctors.length * CLINIC_SLOTS.length;

    return {
      todayCount: todayAppts.length,
      upcomingCount: upcomingAppts.length,
      availableTodayCount: availableSlotsToday,
      bookedTodayCount: todayAppts.length,
      doctorCount: doctors.length,
      totalDailyCapacity,
      todayAppts,
      upcomingAppts: upcomingAppts.sort((a, b) =>
        `${a.date}T${a.slotTime}`.localeCompare(`${b.date}T${b.slotTime}`)
      ),
    };
  }, [appointments, doctors, todayStr, todayIsSunday, now]);

  const slotActivity = useMemo(() => {
    return CLINIC_SLOTS.map((slot) => {
      const slotBookings = metrics.todayAppts.filter((a) => a.slotTime === slot.time);
      const isPast = todayIsSunday || isSlotInPast(todayStr, slot.time, now);
      return {
        ...slot,
        count: slotBookings.length,
        bookings: slotBookings,
        isPast,
      };
    });
  }, [metrics.todayAppts, todayStr, todayIsSunday, now]);

  const sixDayForecast = useMemo(() => {
    const workingDates = getUpcomingWorkingDates(6, now);
    const scheduled = appointments.filter((a) => a.status === 'scheduled');

    return workingDates.map((dateStr) => {
      const bookedCount = scheduled.filter((a) => a.date === dateStr).length;
      let openCount = 0;
      for (const doc of doctors) {
        for (const slot of CLINIC_SLOTS) {
          if (isSlotInPast(dateStr, slot.time, now)) continue;
          const occupied = scheduled.some(
            (a) => a.doctorId === doc.id && a.date === dateStr && a.slotTime === slot.time
          );
          if (!occupied) openCount += 1;
        }
      }
      return {
        date: dateStr,
        bookedCount,
        openCount,
        totalCap: doctors.length * CLINIC_SLOTS.length,
      };
    });
  }, [appointments, doctors, now]);

  const maxVal = Math.max(doctors.length, 4);
  const yAxisTicks = Array.from({ length: maxVal + 1 }, (_, i) => i);
  const hoveredSlotData = slotActivity.find((s) => s.time === hoveredSlot) ?? null;

  return (
    <div className="space-y-6">
      {/* Art-Directed Editorial Clinic Masthead — First Screen Focal Anchor */}
      <section className="luxury-card rounded-2xl overflow-hidden relative">
        <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-semibold tracking-wide text-[#276B50]">
                {formatReadableDate(todayStr)}
              </span>
              <span className="text-[#D4B46D]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#7A5E21] font-medium">
                {todayIsSunday ? 'Sunday Clinic Closed' : 'Mon–Sat Outpatient Hours · 9:00 AM – 5:00 PM'}
              </span>
            </div>

            <h2 className="mt-2 font-editorial text-2xl sm:text-[28px] font-medium tracking-tight text-[#343C35] leading-snug">
              Precision Clinical Scheduling &amp; Daily Capacity
            </h2>

            <p className="mt-2 text-sm text-[#5A645B] leading-relaxed">
              {todayIsSunday
                ? `Clinic consultations resume on the next working day. ${metrics.upcomingCount} upcoming appointments are confirmed across ${metrics.doctorCount} specialists.`
                : `${metrics.todayCount} consultations scheduled today across ${metrics.doctorCount} specialists, with ${metrics.availableTodayCount} open 30-minute windows remaining.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D4B46D]/60 bg-[#FBF7EC] hover:bg-[#F5EBD0] text-[#594316] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5 text-[#8E6F2B]" />
              <span>Inspect Live Board</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-all whitespace-nowrap cursor-pointer shadow-[0_8px_18px_-8px_rgba(39,107,80,0.65)]"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>Schedule Consultation</span>
            </button>
          </div>
        </div>

        {/* Subtle Architectural Geometric SVG Ornament (non-blocking decorative edge) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 160"
          className="hidden xl:block absolute right-0 top-0 h-full w-60 pointer-events-none opacity-45"
        >
          <circle cx="195" cy="80" r="88" fill="none" stroke="#D4B46D" strokeWidth="1" strokeDasharray="3 4" />
          <circle cx="195" cy="80" r="56" fill="#EEF6ED" fillOpacity="0.65" stroke="#B9D8B8" strokeWidth="1" />
          <path d="M135 20 L220 140" stroke="#E6DFD2" strokeWidth="1" />
        </svg>
      </section>

      {/* Layered Luxury KPI Strip */}
      <section aria-label="Clinic Key Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="luxury-card luxury-hover-lift rounded-2xl p-5 animate-fade-up stagger-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#636E65]">Appointments Today</p>
            <span className="w-8 h-8 rounded-xl bg-[#EEF6ED] border border-[#C6DEC5] text-[#276B50] flex items-center justify-center shrink-0">
              <CalendarCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold tracking-tight text-[#343C35] tabular-nums">
              {metrics.todayCount}
            </span>
            <span className="text-xs text-[#636E65] tabular-nums">
              {todayIsSunday ? 'Sunday closed' : `${metrics.totalDailyCapacity} daily cap`}
            </span>
          </div>
        </div>

        <div className="luxury-card luxury-hover-lift rounded-2xl p-5 animate-fade-up stagger-2 hover:border-[#B7A1E8]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#5B4099]">Upcoming Schedule</p>
            <span className="w-8 h-8 rounded-xl bg-[#F4F0FC] border border-[#D7C9F4] text-[#5B4099] flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold tracking-tight text-[#3B2667] tabular-nums">
              {metrics.upcomingCount}
            </span>
            <span className="text-xs text-[#6B54A4]">From now onward</span>
          </div>
        </div>

        <div className="bg-[#EEF6ED] border border-[#B9D8B8] rounded-2xl p-5 shadow-[0_1px_2px_rgba(39,107,80,0.06),0_10px_24px_-14px_rgba(39,107,80,0.18)] luxury-hover-lift animate-fade-up stagger-3 hover:border-[#276B50]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#276B50]">Available Slots Today</p>
            <span className="w-8 h-8 rounded-xl bg-white border border-[#B9D8B8] text-[#276B50] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold tracking-tight text-[#1E553F] tabular-nums">
              {metrics.availableTodayCount}
            </span>
            <span className="text-xs font-medium text-[#276B50]">Open bookable</span>
          </div>
        </div>

        <div className="luxury-card luxury-hover-lift rounded-2xl p-5 animate-fade-up stagger-4 hover:border-[#E9A77D]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#8C4A22]">Booked Slots Today</p>
            <span className="w-8 h-8 rounded-xl bg-[#FDF3EC] border border-[#F3D2BA] text-[#A25326] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold tracking-tight text-[#7D3E19] tabular-nums">
              {metrics.bookedTodayCount}
            </span>
            <span className="text-xs text-[#8C4A22] tabular-nums">
              {metrics.totalDailyCapacity > 0
                ? `${Math.round((metrics.bookedTodayCount / metrics.totalDailyCapacity) * 100)}% utilized`
                : '0% utilized'}
            </span>
          </div>
        </div>

        <div className="luxury-card luxury-hover-lift rounded-2xl p-5 animate-fade-up stagger-5 hover:border-[#D4B46D]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#7A5E21]">Registered Doctors</p>
            <span className="w-8 h-8 rounded-xl bg-[#FBF7EC] border border-[#EADBB4] text-[#8E6F2B] flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold tracking-tight text-[#594316] tabular-nums">
              {metrics.doctorCount}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="text-xs font-semibold text-[#276B50] hover:underline whitespace-nowrap cursor-pointer"
            >
              View roster →
            </button>
          </div>
        </div>
      </section>

      {/* Main Analytics + Doctor Capacity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Today's Appointment Activity SVG Chart */}
        <section className="lg:col-span-7 luxury-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-editorial text-lg font-medium text-[#343C35]">
                  Today&apos;s Appointment Activity
                </h2>
                <p className="mt-0.5 text-xs text-[#636E65]">
                  {formatReadableDate(todayStr)} · 14 clinical consultation windows (1:00 PM – 2:00 PM lunch excluded)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#276B50] hover:text-[#1E553F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Live Schedule</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Interactive SVG Slot Load Chart */}
            <div className="mt-6">
              <div className="relative w-full overflow-x-auto pb-2">
                <svg
                  viewBox="0 0 700 220"
                  className="w-full min-w-[540px] h-52 select-none"
                  role="img"
                  aria-label="Today's appointment load across 14 thirty-minute clinic slots"
                >
                  <defs>
                    <pattern
                      id="lunchHatch"
                      width="6"
                      height="6"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <line x1="0" y1="0" x2="0" y2="6" stroke="#D4B46D" strokeOpacity="0.35" strokeWidth="1.5" />
                    </pattern>
                  </defs>

                  {yAxisTicks.map((tick) => {
                    const y = 172 - (tick / maxVal) * 136;
                    return (
                      <g key={tick}>
                        <line
                          x1={38}
                          y1={y}
                          x2={690}
                          y2={y}
                          stroke="#EAE4D8"
                          strokeDasharray={tick === 0 ? undefined : '3 3'}
                          strokeWidth={1}
                        />
                        <text
                          x={28}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-[#7A837B] text-[10px] font-mono tabular-nums"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {/* Morning Slots */}
                  {slotActivity.slice(0, 8).map((slot, index) => {
                    const barWidth = 26;
                    const x = 48 + index * 41;
                    const barHeight = Math.max((slot.count / maxVal) * 136, slot.count > 0 ? 10 : 4);
                    const y = 172 - barHeight;
                    const isHovered = hoveredSlot === slot.time;

                    const fillColor =
                      slot.count > 0
                        ? isHovered
                          ? '#1E553F'
                          : '#276B50'
                        : slot.isPast
                        ? '#E5DFD2'
                        : '#D9EAD8';

                    return (
                      <g
                        key={slot.time}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredSlot(slot.time)}
                        onMouseLeave={() => setHoveredSlot(null)}
                        onClick={() => onNavigate('schedule')}
                      >
                        <rect
                          x={x}
                          y={36}
                          width={barWidth}
                          height={136}
                          rx={6}
                          fill="#FAF8F2"
                          stroke={isHovered ? '#276B50' : 'transparent'}
                          strokeWidth={1}
                        />
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          rx={6}
                          fill={fillColor}
                        />
                        {slot.count > 0 && (
                          <text
                            x={x + barWidth / 2}
                            y={y - 6}
                            textAnchor="middle"
                            className="fill-[#343C35] text-[10px] font-mono font-semibold tabular-nums"
                          >
                            {slot.count}
                          </text>
                        )}
                        <text
                          x={x + barWidth / 2}
                          y={192}
                          textAnchor="middle"
                          className="fill-[#636E65] text-[9.5px] font-mono tabular-nums"
                        >
                          {slot.time}
                        </text>
                      </g>
                    );
                  })}

                  {/* Lunch Break Marker */}
                  <g>
                    <rect
                      x={380}
                      y={36}
                      width={52}
                      height={136}
                      rx={6}
                      fill="#FBF7EC"
                    />
                    <rect
                      x={380}
                      y={36}
                      width={52}
                      height={136}
                      rx={6}
                      fill="url(#lunchHatch)"
                      stroke="#D4B46D"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={406}
                      y={104}
                      textAnchor="middle"
                      transform="rotate(-90 406 104)"
                      className="fill-[#7A5E21] text-[10px] font-semibold tracking-wider"
                    >
                      LUNCH BREAK
                    </text>
                    <text
                      x={406}
                      y={192}
                      textAnchor="middle"
                      className="fill-[#8E6F2B] text-[9.5px] font-mono tabular-nums"
                    >
                      13–14
                    </text>
                  </g>

                  {/* Afternoon Slots */}
                  {slotActivity.slice(8).map((slot, index) => {
                    const barWidth = 26;
                    const x = 446 + index * 41;
                    const barHeight = Math.max((slot.count / maxVal) * 136, slot.count > 0 ? 10 : 4);
                    const y = 172 - barHeight;
                    const isHovered = hoveredSlot === slot.time;

                    const fillColor =
                      slot.count > 0
                        ? isHovered
                          ? '#1E553F'
                          : '#276B50'
                        : slot.isPast
                        ? '#E5DFD2'
                        : '#D9EAD8';

                    return (
                      <g
                        key={slot.time}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredSlot(slot.time)}
                        onMouseLeave={() => setHoveredSlot(null)}
                        onClick={() => onNavigate('schedule')}
                      >
                        <rect
                          x={x}
                          y={36}
                          width={barWidth}
                          height={136}
                          rx={6}
                          fill="#FAF8F2"
                          stroke={isHovered ? '#276B50' : 'transparent'}
                          strokeWidth={1}
                        />
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          rx={6}
                          fill={fillColor}
                        />
                        {slot.count > 0 && (
                          <text
                            x={x + barWidth / 2}
                            y={y - 6}
                            textAnchor="middle"
                            className="fill-[#343C35] text-[10px] font-mono font-semibold tabular-nums"
                          >
                            {slot.count}
                          </text>
                        )}
                        <text
                          x={x + barWidth / 2}
                          y={192}
                          textAnchor="middle"
                          className="fill-[#636E65] text-[9.5px] font-mono tabular-nums"
                        >
                          {slot.time}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#636E65]">
            {hoveredSlotData ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-[#276B50] tabular-nums">
                  {hoveredSlotData.label}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {hoveredSlotData.count}{' '}
                  {hoveredSlotData.count === 1 ? 'patient booked' : 'patients booked'}
                </span>
                {hoveredSlotData.bookings.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#4F5850] truncate max-w-md">
                      {hoveredSlotData.bookings
                        .map(
                          (b) =>
                            `${b.patientName} (${doctorMap.get(b.doctorId)?.name ?? 'Doctor'})`
                        )
                        .join(', ')}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <span>
                Hover any 30-minute bar to inspect booked patients, or click to view the Live Schedule.
              </span>
            )}
            <div className="flex items-center gap-4 text-[11px] text-[#636E65] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#276B50]" />
                Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#FBF7EC] border border-[#D4B46D]" />
                Lunch (1–2 PM)
              </span>
            </div>
          </div>
        </section>

        {/* Right: Doctor Capacity Today */}
        <section className="lg:col-span-5 luxury-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-lg font-medium text-[#343C35]">
                  Physician Availability Today
                </h2>
                <p className="mt-0.5 text-xs text-[#636E65]">
                  Real-time slot capacity across {doctors.length} specialists
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF6ED] border border-[#C6DEC5] text-[#276B50] hover:bg-[#D9EAD8] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>Book</span>
              </button>
            </div>

            <div className="mt-5 divide-y divide-[#EFEAE0]">
              {doctors.map((doctor) => {
                const bookedToday = metrics.todayAppts.filter(
                  (a) => a.doctorId === doctor.id
                ).length;

                const openToday = todayIsSunday
                  ? 0
                  : CLINIC_SLOTS.filter(
                      (slot) =>
                        !isSlotInPast(todayStr, slot.time, now) &&
                        !metrics.todayAppts.some(
                          (a) => a.doctorId === doctor.id && a.slotTime === slot.time
                        )
                    ).length;

                const utilizationPct = todayIsSunday
                  ? 0
                  : Math.round((bookedToday / CLINIC_SLOTS.length) * 100);

                return (
                  <div key={doctor.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <DoctorAvatar doctor={doctor} size="sm" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenScheduleForDoctor(doctor.id)}
                            className="text-sm font-semibold text-[#343C35] hover:text-[#276B50] transition-colors truncate block text-left cursor-pointer"
                          >
                            {doctor.name}
                          </button>
                          <p className="text-xs text-[#636E65] truncate">
                            {doctor.specialty} · {doctor.room}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono font-semibold text-[#276B50] tabular-nums">
                          {openToday} open
                        </p>
                        <p className="text-[11px] text-[#636E65] tabular-nums">
                          {bookedToday} / {CLINIC_SLOTS.length} booked
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="flex-1 h-1.5 bg-[#F2EFE8] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#276B50] rounded-full transition-all duration-200"
                          style={{ width: `${utilizationPct}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickBookDoctor(doctor.id)}
                        className="text-[11px] font-semibold text-[#276B50] hover:underline transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Assign slot
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* 6-Working-Day Load Forecast Strip */}
      <section className="luxury-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-editorial text-lg font-medium text-[#343C35]">
              6-Day Working Schedule Forecast
            </h2>
            <p className="text-xs text-[#636E65]">
              Upcoming Mon–Sat clinic capacity · Click any day to open its Live Schedule
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {sixDayForecast.map((day) => {
            const pct = day.totalCap > 0 ? Math.round((day.bookedCount / day.totalCap) * 100) : 0;
            const isToday = day.date === todayStr;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => onOpenScheduleForDoctor(doctors[0]?.id ?? '', day.date)}
                className={`text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer ${
                  isToday
                    ? 'bg-[#EEF6ED]/80 border-[#B9D8B8] hover:border-[#276B50]'
                    : 'bg-[#FBF9F4] border-[#E6DFD2] hover:border-[#D4B46D] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#343C35] tabular-nums">
                    {formatShortDate(day.date)}
                  </span>
                  {isToday && (
                    <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#D9EAD8] text-[#276B50]">
                      TODAY
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs font-mono text-[#276B50] font-semibold tabular-nums">
                  {day.openCount} open
                </p>
                <p className="text-[11px] text-[#636E65] tabular-nums">
                  {day.bookedCount} booked
                </p>
                <div className="mt-2 h-1.5 bg-[#E9E3D7] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#276B50] rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upcoming Appointments Queue */}
      <section className="luxury-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEAE0] bg-[#FBF9F4] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-lg font-medium text-[#343C35]">
              Upcoming Appointment Queue
            </h2>
            <p className="mt-0.5 text-xs text-[#636E65]">
              Next scheduled consultations across all doctors · Reschedule or cancel with immediate slot release
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('appointments')}
            className="text-xs font-semibold text-[#276B50] hover:underline transition-colors whitespace-nowrap cursor-pointer"
          >
            Manage all appointments →
          </button>
        </div>

        {metrics.upcomingAppts.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EEF6ED] text-[#276B50] flex items-center justify-center border border-[#C6DEC5]">
              <CalendarClock className="w-5 h-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-[#343C35]">
              No upcoming appointments scheduled
            </h3>
            <p className="mt-1 text-xs text-[#636E65] max-w-sm mx-auto">
              All consultation slots are currently clear. Book a new appointment to populate the clinic queue.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#276B50] text-white text-xs font-semibold hover:bg-[#1E553F] transition-colors cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>Book First Appointment</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFEAE0] bg-[#FAF8F2] text-[11px] font-semibold text-[#636E65] uppercase tracking-wider">
                  <th className="py-3 px-6">Patient</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Physician</th>
                  <th className="py-3 px-4">Date &amp; Slot</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3] text-sm">
                {metrics.upcomingAppts.slice(0, 6).map((appt) => {
                  const doc = doctorMap.get(appt.doctorId);
                  return (
                    <tr key={appt.id} className="hover:bg-[#FAF8F2]/80 transition-colors">
                      <td className="py-3.5 px-6">
                        <p className="font-semibold text-[#343C35]">{appt.patientName}</p>
                        {appt.notes && (
                          <p className="text-xs text-[#636E65] truncate max-w-xs">{appt.notes}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#4F5850] tabular-nums whitespace-nowrap">
                        {appt.phone}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Stethoscope className="w-3.5 h-3.5 text-[#276B50] shrink-0" />
                          <div>
                            <p className="text-xs font-semibold text-[#343C35]">
                              {doc?.name ?? 'Unknown Doctor'}
                            </p>
                            <p className="text-[11px] text-[#636E65]">{doc?.specialty}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-lg bg-[#EEF6ED] border border-[#C6DEC5]">
                          <Clock className="w-3.5 h-3.5 text-[#276B50] shrink-0" />
                          <span className="font-medium text-[#343C35] tabular-nums">
                            {formatShortDate(appt.date)}
                          </span>
                          <span className="text-[#88A592]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono font-semibold text-[#276B50] tabular-nums">
                            {getSlotLabel(appt.slotTime)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onViewSlip(appt)}
                            title="View confirmation slip"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6DFD2] bg-white text-xs font-medium text-[#343C35] hover:bg-[#F8F5ED] transition-colors cursor-pointer"
                          >
                            <FileText className="w-3 h-3 text-[#7A5E21]" />
                            <span>Slip</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onReschedule(appt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D7C9F4] bg-[#F4F0FC] text-xs font-medium text-[#4E3782] hover:bg-[#EAE2FA] transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Reschedule</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancel(appt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#F3C5C5] bg-[#FDF2F2] text-xs font-medium text-[#A4373A] hover:bg-[#FAE3E3] transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
