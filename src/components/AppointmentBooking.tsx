import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coffee,
  FileText,
  History,
  Phone,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import { ActiveTab, Appointment, BookingValidationErrors, Doctor } from '../types/clinic';
import {
  AFTERNOON_SLOTS,
  CLINIC_SLOTS,
  findNextAvailableSlot,
  findPatientHistoryByPhone,
  findPatientTimeConflict,
  formatReadableDate,
  formatShortDate,
  getLocalDateString,
  getNextValidWorkingDate,
  getSlotLabel,
  getSlotVisualState,
  isDateInPast,
  isSunday,
  isValidPhone,
  MORNING_SLOTS,
  parseLocalDate,
  validateAppointmentInput,
} from '../utils/scheduling';
import { DoctorAvatar } from './DoctorAvatar';

interface AppointmentBookingProps {
  doctors: Doctor[];
  appointments: Appointment[];
  prefillDoctorId?: string;
  prefillDate?: string;
  prefillSlot?: string;
  onBook: (input: {
    patientName: string;
    phone: string;
    doctorId: string;
    date: string;
    slotTime: string;
    notes?: string;
  }) => { ok: true; appointment: Appointment } | { ok: false; errors: BookingValidationErrors };
  onNavigate: (tab: ActiveTab) => void;
  onOpenSchedule: (doctorId: string, date: string) => void;
  onViewSlip: (appointment: Appointment) => void;
}

export function AppointmentBooking({
  doctors,
  appointments,
  prefillDoctorId,
  prefillDate,
  prefillSlot,
  onBook,
  onNavigate,
  onOpenSchedule,
  onViewSlip,
}: AppointmentBookingProps) {
  const todayStr = getLocalDateString();
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [doctorId, setDoctorId] = useState(prefillDoctorId || doctors[0]?.id || '');
  const [date, setDate] = useState(prefillDate || getNextValidWorkingDate());
  const [slotTime, setSlotTime] = useState(prefillSlot || '');
  const [notes, setNotes] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<BookingValidationErrors>({});
  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);

  useEffect(() => {
    if (prefillDoctorId) setDoctorId(prefillDoctorId);
  }, [prefillDoctorId]);

  useEffect(() => {
    if (prefillDate) setDate(prefillDate);
  }, [prefillDate]);

  useEffect(() => {
    if (prefillSlot) setSlotTime(prefillSlot);
  }, [prefillSlot]);

  useEffect(() => {
    if (!slotTime || !doctorId || !date || !parseLocalDate(date)) return;
    const status = getSlotVisualState({
      date,
      slotTime,
      doctorId,
      appointments,
    });
    if (status.state === 'booked' || status.state === 'unavailable') {
      setSlotTime('');
    }
  }, [doctorId, date, appointments, slotTime]);

  const selectedDoctor = doctors.find((d) => d.id === doctorId) ?? doctors[0];
  const validParsedDate = Boolean(parseLocalDate(date));
  const dateIsSunday = validParsedDate && isSunday(date);
  const dateInPast = validParsedDate && isDateInPast(date);

  const liveValidation = useMemo(() => {
    return validateAppointmentInput({
      patientName,
      phone,
      doctorId,
      date,
      slotTime,
      doctors,
      appointments,
    });
  }, [patientName, phone, doctorId, date, slotTime, doctors, appointments]);

  const livePatientConflict = useMemo(() => {
    if (!isValidPhone(phone) || !validParsedDate || !slotTime) return undefined;
    return findPatientTimeConflict(appointments, phone, date, slotTime);
  }, [appointments, phone, date, validParsedDate, slotTime]);

  const returningHistory = useMemo(() => {
    return findPatientHistoryByPhone(appointments, phone);
  }, [appointments, phone]);

  const returningPatientName = returningHistory[0]?.patientName;

  const nextAvailableSuggestion = useMemo(() => {
    if (!doctorId) return null;
    return findNextAvailableSlot({
      doctorId,
      appointments,
      phone,
    });
  }, [doctorId, appointments, phone]);

  const remainingAvailableCount = useMemo(() => {
    if (!doctorId || !validParsedDate || dateIsSunday || dateInPast) return 0;
    return CLINIC_SLOTS.filter((slot) => {
      const { state } = getSlotVisualState({
        date,
        slotTime: slot.time,
        doctorId,
        appointments,
      });
      return state === 'available' || state === 'selected';
    }).length;
  }, [doctorId, date, validParsedDate, dateIsSunday, dateInPast, appointments]);

  const displayedError = (field: keyof BookingValidationErrors) => {
    if (serverErrors[field]) return serverErrors[field];
    if (submitAttempted || touched[field]) return liveValidation.errors[field];
    return undefined;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setConfirmedAppt(null);

    const result = onBook({
      patientName,
      phone,
      doctorId,
      date,
      slotTime,
      notes,
    });

    if (!result.ok) {
      setServerErrors(result.errors);
      return;
    }

    setServerErrors({});
    setConfirmedAppt(result.appointment);
    setPatientName('');
    setPhone('');
    setSlotTime('');
    setNotes('');
    setTouched({});
    setSubmitAttempted(false);
  };

  const handleSelectSlot = (time: string) => {
    setConfirmedAppt(null);
    setSlotTime(time);
    setTouched((prev) => ({ ...prev, slotTime: true }));
    setServerErrors({});
  };

  const handleApplyNextAvailable = () => {
    if (!nextAvailableSuggestion) return;
    setConfirmedAppt(null);
    setDate(nextAvailableSuggestion.date);
    setSlotTime(nextAvailableSuggestion.slotTime);
    setTouched((prev) => ({ ...prev, date: true, slotTime: true }));
    setServerErrors({});
  };

  const renderSlotTile = (slot: (typeof CLINIC_SLOTS)[number]) => {
    const { state, bookedAppointment, reason } = getSlotVisualState({
      date,
      slotTime: slot.time,
      doctorId,
      appointments,
      selectedSlot: slotTime,
    });

    const patientOverlap =
      state === 'available' && isValidPhone(phone)
        ? findPatientTimeConflict(appointments, phone, date, slot.time)
        : undefined;

    const stylesByState = {
      available:
        'bg-[#EEF6ED] border-[#B9D8B8] text-[#276B50] hover:bg-[#D9EAD8] hover:border-[#276B50]/60 cursor-pointer',
      selected:
        'bg-[#F4F0FC] border-[#B7A1E8] text-[#4E3782] ring-2 ring-[#B7A1E8]/45 cursor-pointer shadow-xs',
      booked: 'bg-[#FDF2F2] border-[#F3C5C5] text-[#A4373A] cursor-not-allowed opacity-95',
      unavailable: 'bg-[#F2EFE8] border-[#E4DEC9] text-[#8A928B] cursor-not-allowed',
    }[state];

    return (
      <button
        key={slot.time}
        type="button"
        disabled={state === 'booked' || state === 'unavailable'}
        onClick={() => handleSelectSlot(slot.time)}
        title={reason}
        className={`w-full text-left p-3 rounded-xl border transition-all duration-150 min-h-[54px] ${stylesByState}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold tabular-nums">{slot.label}</span>
          {state === 'available' && (
            <span className="text-[11px] font-semibold text-[#276B50]">Available</span>
          )}
          {state === 'selected' && (
            <span className="text-[11px] font-semibold text-[#4E3782]">Selected</span>
          )}
          {state === 'booked' && (
            <span className="text-[11px] font-semibold text-[#A4373A]">Booked</span>
          )}
          {state === 'unavailable' && (
            <span className="text-[11px] font-medium text-[#7A837B]">Unavailable</span>
          )}
        </div>

        {bookedAppointment && (
          <p className="mt-1 text-[11px] text-[#A4373A] truncate">
            {bookedAppointment.patientName}
          </p>
        )}
        {patientOverlap && (
          <p className="mt-1 text-[11px] text-[#8C4A22] font-medium truncate">
            Patient booked elsewhere
          </p>
        )}
      </button>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Patient & Appointment Form */}
      <section className="lg:col-span-5 luxury-card rounded-2xl p-6">
        <div className="border-b border-[#EFEAE0] pb-4">
          <h2 className="font-editorial text-xl font-medium text-[#343C35]">
            Schedule Consultation
          </h2>
          <p className="mt-0.5 text-xs text-[#636E65]">
            Real-time conflict detection prevents double-booking and overlapping patient visits.
          </p>
        </div>

        {confirmedAppt && (
          <div
            role="status"
            className="mt-5 p-4 rounded-xl bg-[#EEF6ED] border border-[#B9D8B8] text-[#276B50]"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#276B50] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Appointment Confirmed</p>
                <p className="mt-1 text-xs text-[#375F4D]">
                  {confirmedAppt.patientName} is booked with{' '}
                  {doctors.find((d) => d.id === confirmedAppt.doctorId)?.name} on{' '}
                  <span className="font-semibold tabular-nums">
                    {formatReadableDate(confirmedAppt.date)}
                  </span>{' '}
                  at{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {getSlotLabel(confirmedAppt.slotTime)}
                  </span>
                  .
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onViewSlip(confirmedAppt)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#276B50] hover:underline cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Confirmation Slip</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSchedule(confirmedAppt.doctorId, confirmedAppt.date)}
                    className="text-xs font-semibold text-[#276B50] hover:underline cursor-pointer"
                  >
                    View in Live Schedule
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('appointments')}
                    className="text-xs font-semibold text-[#276B50] hover:underline cursor-pointer"
                  >
                    Appointment List
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Phone Number */}
          <div>
            <label
              htmlFor="booking-phone"
              className="block text-xs font-semibold text-[#343C35] mb-1.5"
            >
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="booking-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setServerErrors((prev) => ({
                    ...prev,
                    phone: undefined,
                    conflict: undefined,
                  }));
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                placeholder="e.g. 9820144510"
                className={`w-full pl-9 pr-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl border bg-[#FAF8F2] focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
                  displayedError('phone') || livePatientConflict
                    ? 'border-[#E29A9A] focus:border-[#A4373A] focus:ring-[#A4373A]/15'
                    : 'border-[#E6E0D4] focus:border-[#276B50] focus:ring-[#276B50]/15'
                }`}
              />
            </div>
            {displayedError('phone') && (
              <p className="mt-1.5 text-xs text-[#A4373A] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{displayedError('phone')}</span>
              </p>
            )}

            {returningHistory.length > 0 && (
              <div className="mt-2 p-2.5 rounded-xl bg-[#F4F0FC] border border-[#D7C9F4] text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#4E3782] font-medium">
                    <History className="w-3.5 h-3.5 text-[#5B4099] shrink-0" />
                    <span>
                      Returning patient: <strong>{returningPatientName}</strong> (
                      {returningHistory.length}{' '}
                      {returningHistory.length === 1 ? 'visit' : 'visits'})
                    </span>
                  </span>
                  {returningPatientName &&
                    patientName.trim().toLowerCase() !== returningPatientName.toLowerCase() && (
                      <button
                        type="button"
                        onClick={() => {
                          setPatientName(returningPatientName);
                          setServerErrors((prev) => ({ ...prev, patientName: undefined }));
                        }}
                        className="text-[11px] font-semibold text-[#276B50] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Fill Name
                      </button>
                    )}
                </div>
                <p className="mt-1 text-[11px] text-[#5B4099] tabular-nums">
                  Latest: {formatShortDate(returningHistory[0].date)} ·{' '}
                  {getSlotLabel(returningHistory[0].slotTime)} (
                  {returningHistory[0].status})
                </p>
              </div>
            )}
          </div>

          {/* Patient Full Name */}
          <div>
            <label
              htmlFor="booking-patient-name"
              className="block text-xs font-semibold text-[#343C35] mb-1.5"
            >
              Patient Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="booking-patient-name"
                type="text"
                value={patientName}
                onChange={(e) => {
                  setPatientName(e.target.value);
                  setServerErrors((prev) => ({ ...prev, patientName: undefined }));
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, patientName: true }))}
                placeholder="e.g. Siddharth Kulkarni"
                className={`w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border bg-[#FAF8F2] focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
                  displayedError('patientName')
                    ? 'border-[#E29A9A] focus:border-[#A4373A] focus:ring-[#A4373A]/15'
                    : 'border-[#E6E0D4] focus:border-[#276B50] focus:ring-[#276B50]/15'
                }`}
              />
            </div>
            {displayedError('patientName') && (
              <p className="mt-1.5 text-xs text-[#A4373A] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{displayedError('patientName')}</span>
              </p>
            )}
          </div>

          {/* Doctor Selection */}
          <div>
            <label
              htmlFor="booking-doctor"
              className="block text-xs font-semibold text-[#343C35] mb-1.5"
            >
              Doctor &amp; Specialty
            </label>
            <select
              id="booking-doctor"
              value={doctorId}
              onChange={(e) => {
                setDoctorId(e.target.value);
                setServerErrors((prev) => ({ ...prev, doctorId: undefined, slotTime: undefined }));
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50] focus:ring-2 focus:ring-[#276B50]/15"
            >
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} — {doc.specialty}
                </option>
              ))}
            </select>
            {displayedError('doctorId') && (
              <p className="mt-1.5 text-xs text-[#A4373A] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{displayedError('doctorId')}</span>
              </p>
            )}
          </div>

          {/* Appointment Date */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="booking-date" className="block text-xs font-semibold text-[#343C35]">
                Appointment Date
              </label>
              {dateIsSunday && (
                <button
                  type="button"
                  onClick={() => setDate(getNextValidWorkingDate())}
                  className="text-[11px] font-semibold text-[#276B50] hover:underline cursor-pointer"
                >
                  Jump to next working day
                </button>
              )}
            </div>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="booking-date"
                type="date"
                min={todayStr}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTouched((prev) => ({ ...prev, date: true }));
                  setServerErrors((prev) => ({ ...prev, date: undefined, conflict: undefined }));
                }}
                className={`w-full pl-9 pr-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl border bg-[#FAF8F2] focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
                  displayedError('date') || dateIsSunday || dateInPast
                    ? 'border-[#E29A9A] focus:border-[#A4373A] focus:ring-[#A4373A]/15'
                    : 'border-[#E6E0D4] focus:border-[#276B50] focus:ring-[#276B50]/15'
                }`}
              />
            </div>
            {(dateIsSunday || dateInPast || displayedError('date')) && (
              <p className="mt-1.5 text-xs text-[#A4373A] flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {displayedError('date') ||
                    (dateIsSunday
                      ? 'Clinic is closed on Sundays. Choose Monday through Saturday.'
                      : 'Appointments cannot be booked in the past.')}
                </span>
              </p>
            )}
          </div>

          {/* Selected Slot Readout */}
          <div>
            <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
              Selected Time Slot
            </label>
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-sm flex items-center justify-between ${
                slotTime
                  ? 'bg-[#F4F0FC] border-[#B7A1E8] text-[#4E3782]'
                  : 'bg-[#FAF8F2] border-[#E6E0D4] text-[#636E65]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" />
                <span className={slotTime ? 'font-mono font-semibold tabular-nums' : ''}>
                  {slotTime ? getSlotLabel(slotTime) : 'Select an available slot on the right'}
                </span>
              </span>
              {slotTime && (
                <button
                  type="button"
                  onClick={() => setSlotTime('')}
                  className="text-xs font-semibold text-[#4E3782] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            {displayedError('slotTime') && (
              <p className="mt-1.5 text-xs text-[#A4373A] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{displayedError('slotTime')}</span>
              </p>
            )}
          </div>

          {/* Optional Visit Notes */}
          <div>
            <label
              htmlFor="booking-notes"
              className="block text-xs font-semibold text-[#343C35] mb-1.5"
            >
              Clinical Reason / Notes <span className="font-normal text-[#7A837B]">(optional)</span>
            </label>
            <input
              id="booking-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Follow-up blood pressure check"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50] focus:ring-2 focus:ring-[#276B50]/15"
            />
          </div>

          {(displayedError('conflict') || livePatientConflict) && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F3C5C5] text-[#A4373A] text-xs flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 text-[#A4373A] shrink-0 mt-0.5" />
              <span>
                {displayedError('conflict') ||
                  `Patient conflict: Phone ${phone} already has an appointment at ${getSlotLabel(
                    slotTime
                  )} on ${formatReadableDate(date)} with ${
                    doctors.find((d) => d.id === livePatientConflict?.doctorId)?.name ??
                    'another doctor'
                  }.`}
              </span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Confirm Appointment</span>
          </button>
        </form>
      </section>

      {/* Right Column: Live Slot Selector */}
      <section className="lg:col-span-7 luxury-card rounded-2xl p-6">
        {selectedDoctor && (
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EFEAE0]">
            <div className="flex items-center gap-3.5">
              <DoctorAvatar doctor={selectedDoctor} size="md" />
              <div>
                <h3 className="font-editorial text-lg font-medium text-[#343C35]">
                  {selectedDoctor.name}
                </h3>
                <p className="text-xs text-[#636E65]">
                  <span className="text-[#276B50] font-medium">{selectedDoctor.specialty}</span> ·{' '}
                  {selectedDoctor.room} ·{' '}
                  <span className="font-medium text-[#343C35]">
                    {validParsedDate ? formatReadableDate(date) : 'Invalid date'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {nextAvailableSuggestion && (
                <button
                  type="button"
                  onClick={handleApplyNextAvailable}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EADBB4] bg-[#FBF7EC] hover:bg-[#F6EED9] text-xs font-semibold text-[#7A5E21] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#9C7A2D]" />
                  <span>
                    Next Open: {formatShortDate(nextAvailableSuggestion.date)} ·{' '}
                    {getSlotLabel(nextAvailableSuggestion.slotTime)}
                  </span>
                </button>
              )}
              <div className="text-right">
                <p className="text-sm font-mono font-semibold text-[#276B50] tabular-nums">
                  {remainingAvailableCount} / {CLINIC_SLOTS.length} open
                </p>
                <p className="text-[11px] text-[#636E65]">30-minute intervals</p>
              </div>
            </div>
          </div>
        )}

        {/* Explicit State Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-[#636E65]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D9EAD8] border border-[#276B50]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#B7A1E8]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F3C5C5] border border-[#A4373A]" />
            Booked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E5DFD2]" />
            Unavailable
          </span>
        </div>

        {!validParsedDate ? (
          <div className="mt-6 p-8 rounded-2xl border border-[#E6E0D4] bg-[#FAF8F2] text-center">
            <Calendar className="w-7 h-7 text-[#8A928B] mx-auto" />
            <h4 className="mt-3 text-sm font-semibold text-[#343C35]">
              Select an Appointment Date
            </h4>
            <p className="mt-1 text-xs text-[#636E65]">
              Choose a valid Monday–Saturday date to inspect available 30-minute slots.
            </p>
            <button
              type="button"
              onClick={() => setDate(getNextValidWorkingDate())}
              className="mt-4 px-4 py-2 rounded-xl bg-[#276B50] text-white text-xs font-semibold hover:bg-[#1E553F] transition-colors cursor-pointer"
            >
              Use Next Working Day
            </button>
          </div>
        ) : dateIsSunday ? (
          <div className="mt-6 p-8 rounded-2xl border border-[#F3D2BA] bg-[#FDF3EC] text-center">
            <Ban className="w-7 h-7 text-[#A25326] mx-auto" />
            <h4 className="mt-3 text-sm font-semibold text-[#7D3E19]">
              Clinic Closed on Sundays
            </h4>
            <p className="mt-1 text-xs text-[#8C4A22] max-w-md mx-auto">
              Sunday appointments are disabled across all physicians. Select Monday through Saturday to view the 14 daily consultation slots.
            </p>
            <button
              type="button"
              onClick={() => setDate(getNextValidWorkingDate())}
              className="mt-4 px-4 py-2 rounded-xl bg-[#276B50] text-white text-xs font-semibold hover:bg-[#1E553F] transition-colors cursor-pointer"
            >
              Switch to Next Working Day
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-semibold text-[#343C35] uppercase tracking-wider">
                  Morning Session (09:00 AM – 01:00 PM)
                </h4>
                <span className="text-[11px] font-mono text-[#636E65] tabular-nums">8 slots</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {MORNING_SLOTS.map(renderSlotTile)}
              </div>
            </div>

            <div className="py-3 px-4 rounded-xl bg-[#EFECE4] border border-[#DED8CA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5448]">
              <div className="flex items-center gap-2 font-medium text-[#4A453B]">
                <Coffee className="w-4 h-4 text-[#8E6F2B] shrink-0" />
                <span>Clinic Lunch Break · 01:00 PM – 02:00 PM</span>
              </div>
              <span className="text-[11px] font-mono font-semibold text-[#6F685B]">
                UNAVAILABLE FOR BOOKING
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-semibold text-[#343C35] uppercase tracking-wider">
                  Afternoon Session (02:00 PM – 05:00 PM)
                </h4>
                <span className="text-[11px] font-mono text-[#636E65] tabular-nums">6 slots</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {AFTERNOON_SLOTS.map(renderSlotTile)}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
