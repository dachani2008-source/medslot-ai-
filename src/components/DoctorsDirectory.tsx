import { FormEvent, useState } from 'react';
import { Calendar, CalendarPlus, Clock, MapPin, Plus, X } from 'lucide-react';
import { Appointment, Doctor } from '../types/clinic';
import { getSlotInPastSafeCount } from '../utils/doctorMetrics';
import {
  CLINIC_SLOTS,
  findNextAvailableSlot,
  formatShortDate,
  getLocalDateString,
  getSlotLabel,
  isUpcomingAppointment,
} from '../utils/scheduling';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorsDirectoryProps {
  doctors: Doctor[];
  appointments: Appointment[];
  onViewSchedule: (doctorId: string) => void;
  onBookWithDoctor: (doctorId: string, date?: string, slotTime?: string) => void;
  onAddDoctor: (input: {
    name: string;
    specialty: string;
    room?: string;
    experienceYears?: number;
  }) => { ok: true; doctor: Doctor } | { ok: false; error: string };
}

const CARD_PASTEL_ACCENTS = [
  {
    headerBg: 'bg-[#EEF6ED]/75',
    badgeBg: 'bg-[#D9EAD8] text-[#276B50] border-[#B9D8B8]',
  },
  {
    headerBg: 'bg-[#F4F0FC]/75',
    badgeBg: 'bg-[#EAE2FA] text-[#4E3782] border-[#D7C9F4]',
  },
  {
    headerBg: 'bg-[#FDF3EC]/75',
    badgeBg: 'bg-[#FCE6D7] text-[#8C4A22] border-[#F3D2BA]',
  },
  {
    headerBg: 'bg-[#FBF7EC]/80',
    badgeBg: 'bg-[#F5EBD0] text-[#7A5E21] border-[#EADBB4]',
  },
];

export function DoctorsDirectory({
  doctors,
  appointments,
  onViewSchedule,
  onBookWithDoctor,
  onAddDoctor,
}: DoctorsDirectoryProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [room, setRoom] = useState('');
  const [experienceYears, setExperienceYears] = useState('10');
  const [formError, setFormError] = useState<string | null>(null);

  const todayStr = getLocalDateString();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddDoctor({
      name,
      specialty,
      room,
      experienceYears: Number(experienceYears) || 8,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    setName('');
    setSpecialty('');
    setRoom('');
    setExperienceYears('10');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-xl font-medium text-[#343C35]">
            Medical Roster &amp; Specialties
          </h2>
          <p className="text-xs text-[#636E65]">
            {doctors.length} registered physicians · Select any specialist to inspect live availability or book immediately
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Physician</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {doctors.map((doctor, index) => {
          const stats = getSlotInPastSafeCount(doctor.id, todayStr, appointments);
          const totalUpcoming = appointments.filter(
            (a) => a.doctorId === doctor.id && isUpcomingAppointment(a)
          ).length;
          const nextSlot = findNextAvailableSlot({
            doctorId: doctor.id,
            appointments,
          });
          const accent = CARD_PASTEL_ACCENTS[index % CARD_PASTEL_ACCENTS.length];

          return (
            <article
              key={doctor.id}
              className="luxury-card rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#D4B46D] transition-colors"
            >
              {/* Soft Pastel Header Band */}
              <div className={`p-6 pb-5 border-b border-[#EFEAE0] ${accent.headerBg}`}>
                <div className="flex items-start gap-4">
                  <DoctorAvatar doctor={doctor} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-display font-semibold text-[#343C35]">
                          {doctor.name}
                        </h3>
                        <span
                          className={`mt-1 inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${accent.badgeBg}`}
                        >
                          {doctor.specialty}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#7A837B] tabular-nums shrink-0">
                        {doctor.id}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#636E65]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#276B50]" />
                        {doctor.room}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {doctor.experienceYears ?? 8}+ yrs clinical practice
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 pt-4 space-y-4">
                <div className="grid grid-cols-3 divide-x divide-[#EFEAE0] pb-3 border-b border-[#EFEAE0]">
                  <div className="pr-3">
                    <p className="text-[11px] text-[#636E65]">Open Today</p>
                    <p className="mt-0.5 text-base font-mono font-semibold text-[#276B50] tabular-nums">
                      {stats.openToday} / {CLINIC_SLOTS.length}
                    </p>
                  </div>
                  <div className="px-3">
                    <p className="text-[11px] text-[#636E65]">Booked Today</p>
                    <p className="mt-0.5 text-base font-mono font-semibold text-[#343C35] tabular-nums">
                      {stats.bookedToday}
                    </p>
                  </div>
                  <div className="pl-3">
                    <p className="text-[11px] text-[#636E65]">Upcoming</p>
                    <p className="mt-0.5 text-base font-mono font-semibold text-[#4E3782] tabular-nums">
                      {totalUpcoming}
                    </p>
                  </div>
                </div>

                {nextSlot && (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#4F5850] bg-[#FAF8F2] border border-[#E6E0D4] rounded-xl px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#276B50] shrink-0" />
                      <span>Earliest open slot:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onBookWithDoctor(doctor.id, nextSlot.date, nextSlot.slotTime)}
                      className="font-mono font-semibold text-[#276B50] hover:underline tabular-nums cursor-pointer"
                    >
                      {formatShortDate(nextSlot.date)} · {getSlotLabel(nextSlot.slotTime)}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onViewSchedule(doctor.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] text-xs font-semibold text-[#343C35] hover:bg-white hover:border-[#276B50] transition-colors cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#276B50]" />
                    <span>Live Schedule</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBookWithDoctor(doctor.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Book Appointment</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add Physician Modal — Bright Luxury Surface */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#343C35]/25 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-doctor-title"
        >
          <div className="bg-white border border-[#E6E0D4] rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFEAE0]">
              <h3 id="add-doctor-title" className="text-base font-display font-semibold text-[#343C35]">
                Register New Physician
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#636E65] hover:text-[#343C35] hover:bg-[#F8F5ED] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                  Physician Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Vikram Malhotra"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                  Clinical Specialty
                </label>
                <input
                  type="text"
                  required
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="e.g. Dermatology & Laser Medicine"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                    Consultation Suite
                  </label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="Suite 210"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#343C35] mb-1.5">
                    Years Experience
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
                  />
                </div>
              </div>

              {formError && <p className="text-xs text-[#A4373A]">{formError}</p>}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E6E0D4] text-xs font-semibold text-[#343C35] hover:bg-[#F8F5ED] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold cursor-pointer"
                >
                  Add to Clinic Roster
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
