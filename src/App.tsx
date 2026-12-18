import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Home,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Stethoscope,
  X,
} from 'lucide-react';
import { AppointmentBooking } from './components/AppointmentBooking';
import { AppointmentSlipModal } from './components/AppointmentSlipModal';
import { AppointmentsTable } from './components/AppointmentsTable';
import { CancelConfirmModal } from './components/CancelConfirmModal';
import { CommandCenter } from './components/CommandCenter';
import { DoctorsDirectory } from './components/DoctorsDirectory';
import { LandingPage } from './components/LandingPage';
import { LiveSchedule } from './components/LiveSchedule';
import { RescheduleModal } from './components/RescheduleModal';
import { useClinicStore } from './store/useClinicStore';
import { ActiveTab, Appointment } from './types/clinic';
import {
  formatReadableDate,
  getLocalDateString,
  getNextValidWorkingDate,
  getSlotLabel,
  isSunday,
} from './utils/scheduling';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
  { id: 'book', label: 'Book Appointment', icon: CalendarPlus },
  { id: 'schedule', label: 'Live Schedule', icon: CalendarClock },
  { id: 'doctors', label: 'Physicians', icon: Stethoscope },
  { id: 'appointments', label: 'Appointments', icon: ClipboardList },
];

const VIEW_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Command Center',
    subtitle: 'Clinic-wide throughput, real-time slot capacity, and active consultation queue',
  },
  book: {
    title: 'Appointment Booking',
    subtitle: 'Schedule a 30-minute consultation with automated conflict and duplicate-patient protection',
  },
  schedule: {
    title: 'Live Schedule Board',
    subtitle: 'Inspect all 14 daily consultation windows and select free slots to book',
  },
  doctors: {
    title: 'Physicians & Specialties',
    subtitle: 'Manage clinic specialists and inspect real-time daily room availability',
  },
  appointments: {
    title: 'Appointment Management',
    subtitle: 'Search, filter, export, reschedule, and cancel clinical bookings across all doctors',
  },
};

function MedslotCrest() {
  return (
    <svg
      viewBox="0 0 36 36"
      className="w-9 h-9 shrink-0"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="11" fill="#276B50" />
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10"
        fill="none"
        stroke="#D4B46D"
        strokeOpacity="0.65"
        strokeWidth="1.25"
      />
      <path
        d="M18 9.5V26.5M9.5 18H26.5"
        stroke="#F8F5ED"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="2.6" fill="#D4B46D" />
    </svg>
  );
}

export default function App() {
  const {
    doctors,
    appointments,
    bookAppointment,
    cancelAppointment,
    rescheduleAppointment,
    addDoctor,
    resetDemoData,
  } = useClinicStore();

  const todayStr = getLocalDateString();
  const initialScheduleDate = isSunday(todayStr) ? getNextValidWorkingDate() : todayStr;

  const [showLanding, setShowLanding] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [scheduleDoctorId, setScheduleDoctorId] = useState<string>(doctors[0]?.id ?? '');
  const [scheduleDate, setScheduleDate] = useState<string>(initialScheduleDate);
  const [bookingPrefill, setBookingPrefill] = useState<{
    doctorId?: string;
    date?: string;
    slotTime?: string;
  }>({});

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [slipTarget, setSlipTarget] = useState<Appointment | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const activeCounts = useMemo(() => {
    const scheduledToday = appointments.filter(
      (a) => a.status === 'scheduled' && a.date === todayStr
    ).length;
    const totalScheduled = appointments.filter((a) => a.status === 'scheduled').length;
    return { scheduledToday, totalScheduled };
  }, [appointments, todayStr]);

  const handleNavigate = (tab: ActiveTab) => {
    setShowLanding(false);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleQuickBookDoctor = (doctorId: string, date?: string, slotTime?: string) => {
    setBookingPrefill({
      doctorId,
      date: date ?? getNextValidWorkingDate(),
      slotTime: slotTime ?? '',
    });
    setShowLanding(false);
    setActiveTab('book');
    setMobileMenuOpen(false);
  };

  const handleOpenSchedule = (doctorId: string, date?: string) => {
    if (doctorId) setScheduleDoctorId(doctorId);
    if (date) setScheduleDate(date);
    setShowLanding(false);
    setActiveTab('schedule');
    setMobileMenuOpen(false);
  };

  const handleBook = (input: Parameters<typeof bookAppointment>[0]) => {
    const res = bookAppointment(input);
    if (res.ok) {
      const docName = doctors.find((d) => d.id === res.appointment.doctorId)?.name ?? 'Doctor';
      showToast(
        `Booked ${res.appointment.patientName} with ${docName} on ${formatReadableDate(
          res.appointment.date
        )} at ${getSlotLabel(res.appointment.slotTime)}.`
      );
    }
    return res;
  };

  const handleConfirmReschedule = (params: Parameters<typeof rescheduleAppointment>[0]) => {
    const res = rescheduleAppointment(params);
    if (res.ok) {
      const docName = doctors.find((d) => d.id === res.appointment.doctorId)?.name ?? 'Doctor';
      showToast(
        `Rescheduled ${res.appointment.patientName} to ${formatReadableDate(
          res.appointment.date
        )} at ${getSlotLabel(res.appointment.slotTime)} with ${docName}.`
      );
    }
    return res;
  };

  const handleConfirmCancel = (appointmentId: string) => {
    const target = appointments.find((a) => a.id === appointmentId);
    cancelAppointment(appointmentId);
    if (target) {
      showToast(
        `Cancelled appointment for ${target.patientName}. The ${getSlotLabel(
          target.slotTime
        )} slot is now open.`
      );
    }
  };

  const handleAddDoctor = (input: Parameters<typeof addDoctor>[0]) => {
    const res = addDoctor(input);
    if (res.ok) {
      showToast(`Registered ${res.doctor.name} (${res.doctor.specialty}).`);
    }
    return res;
  };

  const currentViewMeta = VIEW_TITLES[activeTab];

  if (showLanding) {
    return (
      <LandingPage
        doctors={doctors}
        appointments={appointments}
        onEnterWorkspace={handleNavigate}
        onQuickBook={handleQuickBookDoctor}
        onOpenSchedule={handleOpenSchedule}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F5ED] text-[#343C35] flex animate-fade-in">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#FCFBF7] border-r border-[#E6DFD2] z-30 print:hidden">
        <button
          type="button"
          onClick={() => setShowLanding(true)}
          className="h-[72px] px-6 flex items-center gap-3.5 border-b border-[#EDE7DA] text-left hover:bg-[#F3EFE4]/60 transition-colors cursor-pointer"
          title="Return to MEDSLOT Welcome Page"
        >
          <MedslotCrest />
          <div className="min-w-0">
            <span className="font-display font-bold text-base tracking-tight text-[#276B50] block leading-none">
              MEDSLOT
            </span>
            <span className="text-[11px] text-[#7A6A47] font-medium block mt-1 truncate">
              Clinical Luxury Suite
            </span>
          </div>
        </button>

        <nav aria-label="Primary Sidebar Navigation" className="flex-1 px-3.5 py-6 space-y-1.5">
          <button
            type="button"
            onClick={() => setShowLanding(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#5A645B] hover:bg-[#F3EFE4] hover:text-[#276B50] transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0 text-[#6A756B]" />
            <span>Landing Showcase</span>
          </button>
          <div className="my-2 border-t border-[#EDE7DA]" />
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#276B50] text-white shadow-[0_6px_16px_-6px_rgba(39,107,80,0.55)]'
                    : 'text-[#343C35] hover:bg-[#F3EFE4] hover:text-[#276B50]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#D9EAD8]' : 'text-[#6A756B]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'appointments' && (
                  <span
                    className={`text-xs font-mono tabular-nums px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#D9EAD8] text-[#276B50] font-semibold'
                    }`}
                  >
                    {activeCounts.totalScheduled}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EDE7DA] space-y-3">
          <div className="p-3.5 rounded-xl bg-white border border-[#E6DFD2] text-xs space-y-1.5 shadow-[0_2px_8px_-4px_rgba(52,60,53,0.06)]">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[#276B50]">Clinic Hours</p>
              <span className="w-2 h-2 rounded-full bg-[#D4B46D]" />
            </div>
            <p className="text-[#4F5850] tabular-nums">Mon–Sat · 09:00 AM – 05:00 PM</p>
            <p className="text-[#4F5850] tabular-nums">Lunch · 01:00 PM – 02:00 PM</p>
            <p className="text-[#788279]">Closed Sundays · 30-min slots</p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              showToast('Restored default physicians and sample clinic schedule.');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#E6DFD2] bg-white text-xs font-medium text-[#5A645B] hover:text-[#276B50] hover:border-[#276B50]/40 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-[#343C35]/25 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FCFBF7] text-[#343C35] border-r border-[#E6DFD2] flex flex-col h-full z-10 shadow-xl">
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#EDE7DA]">
              <div className="flex items-center gap-3">
                <MedslotCrest />
                <span className="font-display font-bold text-base text-[#276B50]">MEDSLOT</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-[#636E65] hover:bg-[#F3EFE4] hover:text-[#343C35]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3.5 space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowLanding(true);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#5A645B] hover:bg-[#F3EFE4] hover:text-[#276B50]"
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>Landing Showcase</span>
              </button>
              <div className="my-2 border-t border-[#EDE7DA]" />
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      isActive
                        ? 'bg-[#276B50] text-white'
                        : 'text-[#343C35] hover:bg-[#F3EFE4] hover:text-[#276B50]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'appointments' && (
                      <span
                        className={`text-xs font-mono tabular-nums px-2 py-0.5 rounded-full ${
                          isActive ? 'bg-white/20 text-white' : 'bg-[#D9EAD8] text-[#276B50]'
                        }`}
                      >
                        {activeCounts.totalScheduled}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#EDE7DA] space-y-3">
              <div className="p-3 rounded-xl bg-white border border-[#E6DFD2] text-xs space-y-1">
                <p className="font-semibold text-[#276B50]">Clinic Hours</p>
                <p className="text-[#4F5850] tabular-nums">Mon–Sat · 09:00 AM – 05:00 PM</p>
                <p className="text-[#4F5850] tabular-nums">Lunch · 01:00 PM – 02:00 PM</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setMobileMenuOpen(false);
                  showToast('Restored default physicians and sample clinic schedule.');
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#E6DFD2] bg-white text-xs font-medium text-[#5A645B] hover:bg-[#F3EFE4]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Sample Data</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-[72px] bg-[#FCFBF7]/95 backdrop-blur-xs border-b border-[#E6DFD2] px-4 sm:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-[#343C35] hover:bg-[#F3EFE4]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[#7A6A47] font-medium hidden sm:inline whitespace-nowrap">
                  MEDSLOT
                </span>
                <span className="text-[#D4B46D] hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <h1 className="font-display font-semibold text-[#343C35] truncate">
                  {currentViewMeta.title}
                </h1>
              </div>
              <p className="text-xs text-[#636E65] hidden md:block truncate">
                {currentViewMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E6DFD2] text-xs text-[#4F5850] tabular-nums whitespace-nowrap shadow-[0_1px_2px_rgba(52,60,53,0.03)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#276B50]" />
              {formatReadableDate(todayStr)} · {activeCounts.scheduledToday} today
            </span>
            <button
              type="button"
              onClick={() => {
                setBookingPrefill({});
                handleNavigate('book');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_16px_-6px_rgba(39,107,80,0.55)]"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>New Appointment</span>
            </button>
          </div>
        </header>

        {toastMessage && (
          <div className="px-4 sm:px-8 pt-4 print:hidden">
            <div
              role="status"
              className="max-w-[1320px] mx-auto px-4 py-3 rounded-xl bg-[#EEF6ED] border border-[#B9D8B8] text-[#276B50] text-xs font-medium flex items-center justify-between gap-3 shadow-xs"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#276B50] shrink-0" />
                <span>{toastMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="p-1 text-[#5A7B68] hover:text-[#276B50] transition-colors shrink-0 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 py-7">
          <div key={activeTab} className="max-w-[1320px] mx-auto animate-fade-up">
            {activeTab === 'overview' && (
              <CommandCenter
                doctors={doctors}
                appointments={appointments}
                onNavigate={handleNavigate}
                onQuickBookDoctor={handleQuickBookDoctor}
                onOpenScheduleForDoctor={handleOpenSchedule}
                onReschedule={(appt) => setRescheduleTarget(appt)}
                onCancel={(appt) => setCancelTarget(appt)}
                onViewSlip={(appt) => setSlipTarget(appt)}
              />
            )}

            {activeTab === 'book' && (
              <AppointmentBooking
                doctors={doctors}
                appointments={appointments}
                prefillDoctorId={bookingPrefill.doctorId}
                prefillDate={bookingPrefill.date}
                prefillSlot={bookingPrefill.slotTime}
                onBook={handleBook}
                onNavigate={handleNavigate}
                onOpenSchedule={handleOpenSchedule}
                onViewSlip={(appt) => setSlipTarget(appt)}
              />
            )}

            {activeTab === 'schedule' && (
              <LiveSchedule
                doctors={doctors}
                appointments={appointments}
                selectedDoctorId={scheduleDoctorId}
                selectedDate={scheduleDate}
                onSelectDoctor={setScheduleDoctorId}
                onSelectDate={setScheduleDate}
                onBookSlot={(docId, date, slot) => handleQuickBookDoctor(docId, date, slot)}
                onReschedule={(appt) => setRescheduleTarget(appt)}
                onCancel={(appt) => setCancelTarget(appt)}
              />
            )}

            {activeTab === 'doctors' && (
              <DoctorsDirectory
                doctors={doctors}
                appointments={appointments}
                onViewSchedule={(id) => handleOpenSchedule(id)}
                onBookWithDoctor={handleQuickBookDoctor}
                onAddDoctor={handleAddDoctor}
              />
            )}

            {activeTab === 'appointments' && (
              <AppointmentsTable
                doctors={doctors}
                appointments={appointments}
                onReschedule={(appt) => setRescheduleTarget(appt)}
                onCancel={(appt) => setCancelTarget(appt)}
                onViewSlip={(appt) => setSlipTarget(appt)}
                onNavigateBook={() => handleNavigate('book')}
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <RescheduleModal
        appointment={rescheduleTarget}
        doctors={doctors}
        appointments={appointments}
        onClose={() => setRescheduleTarget(null)}
        onConfirmReschedule={handleConfirmReschedule}
      />

      <CancelConfirmModal
        appointment={cancelTarget}
        doctor={doctors.find((d) => d.id === cancelTarget?.doctorId)}
        onClose={() => setCancelTarget(null)}
        onConfirmCancel={handleConfirmCancel}
      />

      <AppointmentSlipModal
        appointment={slipTarget}
        doctor={doctors.find((d) => d.id === slipTarget?.doctorId)}
        onClose={() => setSlipTarget(null)}
      />
    </div>
  );
}
