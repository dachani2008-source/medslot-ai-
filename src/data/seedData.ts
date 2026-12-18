import { Appointment, Doctor } from '../types/clinic';
import {
  addWorkingDays,
  CLINIC_SLOTS,
  getLocalDateString,
  getNextValidWorkingDate,
  isSlotInPast,
  isSunday,
} from '../utils/scheduling';

export const DEFAULT_DOCTORS: Doctor[] = [
  {
    id: 'doc-mehta',
    name: 'Dr. Aarav Mehta',
    specialty: 'Interventional Cardiology',
    room: 'Suite 201',
    avatar: './src/assets/images/doctor_aarav_mehta_1797574156753.jpg',
    experienceYears: 14,
  },
  {
    id: 'doc-jenkins',
    name: 'Dr. Sarah Jenkins',
    specialty: 'Neurology & Headache Medicine',
    room: 'Suite 204',
    avatar: './src/assets/images/doctor_elena_vance_1797574160462.jpg',
    experienceYears: 11,
  },
  {
    id: 'doc-sharma',
    name: 'Dr. Priya Sharma',
    specialty: 'Pediatrics & Adolescent Care',
    room: 'Suite 108',
    avatar: './src/assets/images/doctor_priya_nair_1797574162193.jpg',
    experienceYears: 9,
  },
  {
    id: 'doc-chen',
    name: 'Dr. David Chen',
    specialty: 'Orthopedic Surgery',
    room: 'Suite 302',
    avatar: './src/assets/images/doctor_marcus_chen_1797574162121.jpg',
    experienceYears: 16,
  },
];

export function createInitialSeedAppointments(now: Date = new Date()): Appointment[] {
  const todayStr = getLocalDateString(now);
  const workingDay = getNextValidWorkingDate(now);
  const dayAfter = addWorkingDays(workingDay, 1);
  const twoDaysAfter = addWorkingDays(workingDay, 2);

  const primaryDate = !isSunday(todayStr) ? todayStr : workingDay;
  // Pick future slots for today when possible, otherwise populate upcoming slots
  const availableSlotsToday = CLINIC_SLOTS.filter(
    (s) => !isSlotInPast(primaryDate, s.time, now)
  ).map((s) => s.time);

  const fallbackSlots = ['09:30', '10:30', '11:30', '14:00', '15:00', '16:00'];
  const pickSlot = (idx: number) =>
    availableSlotsToday[idx] ?? fallbackSlots[idx % fallbackSlots.length];

  const useTodayForSeed = availableSlotsToday.length >= 4 && primaryDate === todayStr;
  const targetDay1 = useTodayForSeed ? todayStr : workingDay;
  const targetDay2 = useTodayForSeed ? addWorkingDays(todayStr, 1) : dayAfter;
  const targetDay3 = useTodayForSeed ? addWorkingDays(todayStr, 2) : twoDaysAfter;

  const isoNow = now.toISOString();

  const raw: Omit<Appointment, 'createdAt' | 'updatedAt'>[] = [
    {
      id: 'apt-1001',
      patientName: 'Rohan Kulkarni',
      phone: '9820144510',
      doctorId: 'doc-mehta',
      date: targetDay1,
      slotTime: useTodayForSeed ? pickSlot(0) : '09:30',
      status: 'scheduled',
      notes: 'Annual cardiac lipid & ECG review',
    },
    {
      id: 'apt-1002',
      patientName: 'Ananya Deshmukh',
      phone: '9819277421',
      doctorId: 'doc-jenkins',
      date: targetDay1,
      slotTime: useTodayForSeed ? pickSlot(1) : '10:00',
      status: 'scheduled',
      notes: 'Migraine prophylaxis follow-up',
    },
    {
      id: 'apt-1003',
      patientName: 'Kabir Malhotra',
      phone: '9930511890',
      doctorId: 'doc-sharma',
      date: targetDay1,
      slotTime: useTodayForSeed ? pickSlot(2) : '11:00',
      status: 'scheduled',
      notes: 'Pediatric immunization schedule',
    },
    {
      id: 'apt-1004',
      patientName: 'Meera Iyer',
      phone: '9769033214',
      doctorId: 'doc-chen',
      date: targetDay1,
      slotTime: useTodayForSeed ? pickSlot(3) : '14:30',
      status: 'scheduled',
      notes: 'Post-arthroscopy knee mobility check',
    },
    {
      id: 'apt-1005',
      patientName: 'Vikramaditya Rao',
      phone: '9821488320',
      doctorId: 'doc-mehta',
      date: targetDay2,
      slotTime: '10:00',
      status: 'scheduled',
      notes: 'Hypertension medication titration',
    },
    {
      id: 'apt-1006',
      patientName: 'Neha Kapoor',
      phone: '9845099123',
      doctorId: 'doc-jenkins',
      date: targetDay2,
      slotTime: '14:00',
      status: 'scheduled',
      notes: 'Vestibular evaluation',
    },
    {
      id: 'apt-1007',
      patientName: 'Siddharth Joshi',
      phone: '9867244108',
      doctorId: 'doc-chen',
      date: targetDay3,
      slotTime: '11:30',
      status: 'scheduled',
      notes: 'Shoulder impingement physiotherapy review',
    },
    {
      id: 'apt-1008',
      patientName: 'Ishita Sen',
      phone: '9831066542',
      doctorId: 'doc-sharma',
      date: targetDay2,
      slotTime: '16:00',
      status: 'scheduled',
      notes: 'Adolescent wellness consultation',
    },
  ];

  // Deduplicate accidental identical (doctorId, date, slotTime) or (phone, date, slotTime)
  const seenDoctorSlot = new Set<string>();
  const seenPatientSlot = new Set<string>();

  return raw
    .filter((item) => {
      const docKey = `${item.doctorId}|${item.date}|${item.slotTime}`;
      const patKey = `${item.phone}|${item.date}|${item.slotTime}`;
      if (seenDoctorSlot.has(docKey) || seenPatientSlot.has(patKey)) return false;
      seenDoctorSlot.add(docKey);
      seenPatientSlot.add(patKey);
      return true;
    })
    .map((item) => ({
      ...item,
      createdAt: isoNow,
      updatedAt: isoNow,
    }));
}
