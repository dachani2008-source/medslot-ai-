import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  FileText,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { Appointment, AppointmentStatus, Doctor } from '../types/clinic';
import { formatReadableDate, getLocalDateString, getSlotLabel } from '../utils/scheduling';

interface AppointmentsTableProps {
  doctors: Doctor[];
  appointments: Appointment[];
  onReschedule: (appointment: Appointment) => void;
  onCancel: (appointment: Appointment) => void;
  onViewSlip: (appointment: Appointment) => void;
  onNavigateBook: () => void;
}

function escapeCsvField(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function AppointmentsTable({
  doctors,
  appointments,
  onReschedule,
  onCancel,
  onViewSlip,
  onNavigateBook,
}: AppointmentsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const doctorMap = useMemo(() => {
    const map = new Map<string, Doctor>();
    doctors.forEach((d) => map.set(d.id, d));
    return map;
  }, [doctors]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments
      .filter((appt) => {
        if (doctorFilter !== 'all' && appt.doctorId !== doctorFilter) return false;
        if (dateFilter && appt.date !== dateFilter) return false;
        if (statusFilter !== 'all' && appt.status !== statusFilter) return false;
        if (q) {
          const doc = doctorMap.get(appt.doctorId);
          const haystack = [
            appt.patientName,
            appt.phone,
            appt.notes ?? '',
            doc?.name ?? '',
            doc?.specialty ?? '',
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'scheduled' ? -1 : 1;
        return `${a.date}T${a.slotTime}`.localeCompare(`${b.date}T${b.slotTime}`);
      });
  }, [appointments, doctorFilter, dateFilter, statusFilter, searchQuery, doctorMap]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    doctorFilter !== 'all' ||
    dateFilter !== '' ||
    statusFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setDoctorFilter('all');
    setDateFilter('');
    setStatusFilter('all');
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Patient Name', 'Phone', 'Doctor', 'Specialty', 'Date', 'Slot', 'Status', 'Notes'];
    const rows = filteredAppointments.map((appt) => {
      const doc = doctorMap.get(appt.doctorId);
      return [
        appt.id,
        appt.patientName,
        appt.phone,
        doc?.name ?? 'Unknown',
        doc?.specialty ?? '',
        appt.date,
        getSlotLabel(appt.slotTime),
        appt.status,
        appt.notes ?? '',
      ]
        .map(escapeCsvField)
        .join(',');
    });

    const csvContent = [headers.map(escapeCsvField).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `medslot-appointments-${getLocalDateString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Filter & Search Toolbar */}
      <section className="luxury-card rounded-2xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient, phone, or doctor (press /)"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              aria-label="Filter by doctor"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
            >
              <option value="all">All Physicians ({doctors.length})</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} · {doc.specialty}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 relative">
            <Calendar className="w-3.5 h-3.5 text-[#7A837B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
              className="w-full pl-8 pr-2.5 py-2 text-xs font-mono tabular-nums rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] focus:bg-white focus:outline-none focus:border-[#276B50]"
            />
          </div>

          <div className="md:col-span-3 flex items-center justify-between gap-2">
            <div className="flex items-center p-1 bg-[#F2EFE7] rounded-xl flex-1 border border-[#E6E0D4]">
              {(['all', 'scheduled', 'cancelled'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-[#276B50] text-white shadow-2xs'
                      : 'text-[#636E65] hover:text-[#343C35]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                title="Clear all filters"
                className="p-2 rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] text-[#636E65] hover:text-[#343C35] hover:bg-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Appointments Table */}
      <section className="luxury-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEAE0] bg-[#FBF9F4] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-lg font-medium text-[#343C35]">
              Appointment Records
            </h2>
            <p className="text-xs text-[#636E65] tabular-nums">
              Showing {filteredAppointments.length} of {appointments.length} total records
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {filteredAppointments.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EADBB4] bg-[#FBF7EC] hover:bg-[#F6EED9] text-[#7A5E21] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateBook}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>New Booking</span>
            </button>
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-[#343C35]">
              No appointments match your current filters
            </p>
            <p className="mt-1 text-xs text-[#636E65]">
              {hasActiveFilters
                ? 'Try clearing the search query, doctor filter, or date selection.'
                : 'Book a consultation to start populating the clinic registry.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 rounded-xl border border-[#E6E0D4] bg-[#FAF8F2] text-xs font-semibold text-[#343C35] hover:bg-white cursor-pointer"
                >
                  Reset Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateBook}
                  className="px-4 py-2 rounded-xl bg-[#276B50] text-white text-xs font-semibold hover:bg-[#1E553F] cursor-pointer"
                >
                  Book Appointment
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFEAE0] bg-[#FAF8F2] text-[11px] font-semibold text-[#636E65] uppercase tracking-wider">
                  <th className="py-3 px-6">Patient</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Doctor &amp; Specialty</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Time Slot</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3] text-sm">
                {filteredAppointments.map((appt) => {
                  const doc = doctorMap.get(appt.doctorId);
                  const isScheduled = appt.status === 'scheduled';
                  return (
                    <tr
                      key={appt.id}
                      className={`transition-colors ${
                        isScheduled ? 'hover:bg-[#FAF8F2]/80' : 'bg-[#FAF8F2]/60 text-[#7A837B]'
                      }`}
                    >
                      <td className="py-3.5 px-6">
                        <p
                          className={`font-semibold ${
                            isScheduled ? 'text-[#343C35]' : 'text-[#7A837B] line-through'
                          }`}
                        >
                          {appt.patientName}
                        </p>
                        {appt.notes && (
                          <p className="text-xs text-[#636E65] truncate max-w-xs">{appt.notes}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums whitespace-nowrap text-[#4F5850]">
                        {appt.phone}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-[#343C35]">
                          {doc?.name ?? 'Unknown Doctor'}
                        </p>
                        <p className="text-[11px] text-[#276B50] font-medium">
                          {doc?.specialty ?? '—'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4F5850] tabular-nums whitespace-nowrap">
                        {formatReadableDate(appt.date)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#343C35] tabular-nums whitespace-nowrap">
                        {getSlotLabel(appt.slotTime)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isScheduled ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF6ED] border border-[#B9D8B8] text-xs font-semibold text-[#276B50]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Scheduled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FDF2F2] border border-[#F3C5C5] text-xs font-medium text-[#A4373A]">
                            <XCircle className="w-3.5 h-3.5" />
                            Cancelled
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        {isScheduled ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onViewSlip(appt)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E0D4] bg-white text-xs font-medium text-[#343C35] hover:bg-[#F8F5ED] transition-colors cursor-pointer"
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
                        ) : (
                          <button
                            type="button"
                            onClick={() => onReschedule(appt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D7C9F4] bg-[#F4F0FC] text-xs font-medium text-[#4E3782] hover:bg-[#EAE2FA] transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Rebook</span>
                          </button>
                        )}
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
