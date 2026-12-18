import { useEffect, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coffee,
  Pause,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ActiveTab, Doctor } from '../types/clinic';

interface AnimatedWorkflowReelProps {
  doctors: Doctor[];
  onEnterWorkspace: (tab: ActiveTab) => void;
}

const SCENES = [
  {
    id: 'slot-cadence',
    step: '01',
    title: 'Interactive 14-Slot Selection',
    subtitle: 'Hover and claim sage openings; lunch break (1–2 PM) stays protected.',
  },
  {
    id: 'conflict-shield',
    step: '02',
    title: 'Cross-Doctor Patient Guard',
    subtitle: 'Detects overlapping bookings by phone number across every specialist.',
  },
  {
    id: 'pass-release',
    step: '03',
    title: 'Instant Clinical Pass & Release',
    subtitle: 'Generate printable passes or cancel/reschedule with zero slot lag.',
  },
] as const;

export function AnimatedWorkflowReel({
  doctors,
  onEnterWorkspace,
}: AnimatedWorkflowReelProps) {
  const [activeScene, setActiveScene] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveScene((prev) => (prev + 1) % SCENES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const leadDoctor = doctors[0];
  const secondDoctor = doctors[1] ?? doctors[0];

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-12 border-t border-[#E6DFD2]">
      <div className="luxury-card rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#EFEAE0] bg-[#FBF9F4] flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#276B50]">
              <Sparkles className="w-3.5 h-3.5 text-[#D4B46D]" />
              Live Product Motion Reel
            </span>
            <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-medium text-[#343C35]">
              Watch how MEDSLOT prevents every clinic scheduling conflict
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6DFD2] bg-white hover:border-[#276B50]/50 text-xs font-semibold text-[#343C35] transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#276B50]" />
                  <span>Pause Reel</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-[#276B50]" />
                  <span>Play Reel</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onEnterWorkspace('book')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#276B50] hover:bg-[#1E553F] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>Try It Live</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Interactive Chapter Selector */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#EFEAE0] divide-y divide-[#EFEAE0] bg-[#FCFBF7]">
            {SCENES.map((scene, idx) => {
              const isActive = activeScene === idx;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setActiveScene(idx);
                    setIsPlaying(false);
                  }}
                  className={`w-full text-left p-5 transition-colors cursor-pointer relative overflow-hidden ${
                    isActive ? 'bg-white' : 'hover:bg-[#F8F5ED]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-7 h-7 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#276B50] text-white'
                          : 'bg-[#F2EFE7] text-[#636E65]'
                      }`}
                    >
                      {scene.step}
                    </span>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          isActive ? 'text-[#276B50]' : 'text-[#343C35]'
                        }`}
                      >
                        {scene.title}
                      </p>
                      <p className="mt-1 text-xs text-[#636E65] leading-relaxed">
                        {scene.subtitle}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Animated Stage */}
          <div className="lg:col-span-8 p-6 sm:p-8 bg-[#F8F5ED]/60 flex items-center justify-center min-h-[300px] relative overflow-hidden">
            {/* Scene 1: Animated Slot Grid */}
            {activeScene === 0 && (
              <div key="scene-0" className="w-full max-w-xl space-y-4 animate-fade-up">
                <div className="flex items-center justify-between text-xs text-[#636E65]">
                  <span className="font-semibold text-[#343C35]">
                    {leadDoctor?.name ?? 'Attending Physician'} · Daily Board
                  </span>
                  <span className="font-mono text-[#276B50] font-semibold">14 Slots Active</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: '09:00 AM', state: 'booked', patient: 'Rohan K.' },
                    { label: '09:30 AM', state: 'available' },
                    { label: '10:00 AM', state: 'selected' },
                    { label: '10:30 AM', state: 'available' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`p-3 rounded-xl border transition-all relative ${
                        item.state === 'booked'
                          ? 'bg-[#FDF2F2] border-[#F3C5C5] text-[#A4373A]'
                          : item.state === 'selected'
                          ? 'bg-[#F4F0FC] border-[#B7A1E8] text-[#4E3782] ring-2 ring-[#B7A1E8]/35'
                          : 'bg-[#EEF6ED] border-[#B9D8B8] text-[#276B50]'
                      }`}
                    >
                      {item.state === 'selected' && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-0.5 rounded-xl border-2 border-[#B7A1E8] animate-pulse-ring pointer-events-none"
                        />
                      )}
                      <p className="font-mono text-xs font-semibold tabular-nums">{item.label}</p>
                      <p className="mt-1 text-[11px] font-medium capitalize">
                        {item.patient ? item.patient : item.state}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="py-2.5 px-4 rounded-xl bg-[#EFECE4] border border-[#DED8CA] flex items-center justify-between text-xs text-[#5A5448]">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Coffee className="w-4 h-4 text-[#8E6F2B]" />
                    <span>01:00 PM – 02:00 PM · Lunch Break</span>
                  </span>
                  <span className="font-mono font-semibold text-[11px]">UNAVAILABLE</span>
                </div>
              </div>
            )}

            {/* Scene 2: Cross-Doctor Patient Conflict Guard */}
            {activeScene === 1 && (
              <div key="scene-1" className="w-full max-w-xl space-y-4 animate-fade-up">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-white border border-[#B9D8B8] shadow-xs">
                    <p className="text-[11px] font-mono font-semibold text-[#276B50]">
                      EXISTING BOOKING
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#343C35]">
                      {leadDoctor?.name ?? 'Doctor 1'}
                    </p>
                    <p className="text-xs text-[#636E65] font-mono tabular-nums mt-1">
                      Phone: 9820144510 · 10:00 AM
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FDF2F2] border border-[#F3C5C5] shadow-xs">
                    <p className="text-[11px] font-mono font-semibold text-[#A4373A]">
                      DUPLICATE ATTEMPT BLOCKED
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#343C35]">
                      {secondDoctor?.name ?? 'Doctor 2'}
                    </p>
                    <p className="text-xs text-[#A4373A] font-mono tabular-nums mt-1">
                      Phone: +91 98201-44510 · 10:00 AM
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-[#F3C5C5] flex items-center gap-3 text-xs text-[#A4373A] shadow-xs">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <span>
                    Double-booking prevented automatically: normalized phone number matches an active appointment at the exact same date &amp; time.
                  </span>
                </div>
              </div>
            )}

            {/* Scene 3: Confirmation Pass with Shimmer */}
            {activeScene === 2 && (
              <div key="scene-2" className="w-full max-w-md animate-fade-up">
                <div className="relative overflow-hidden rounded-2xl bg-white border border-[#B9D8B8] p-5 shadow-md">
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-[#D9EAD8]/45 to-transparent animate-shimmer-sweep pointer-events-none"
                  />
                  <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#276B50]" />
                      <span className="font-display font-semibold text-sm text-[#343C35]">
                        Consultation Pass Confirmed
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#7A5E21] font-semibold">
                      MEDSLOT
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#636E65]">Specialist</span>
                      <span className="font-semibold text-[#343C35]">
                        {leadDoctor?.name ?? 'Physician'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#636E65]">Department</span>
                      <span className="text-[#276B50] font-medium">
                        {leadDoctor?.specialty ?? 'Clinic'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#636E65]">Time Window</span>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#276B50] tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        10:00 AM – 10:30 AM
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
