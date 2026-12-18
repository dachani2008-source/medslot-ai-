import { useState } from 'react';
import { Doctor } from '../types/clinic';

interface DoctorAvatarProps {
  doctor: Doctor;
  size?: 'sm' | 'md' | 'lg';
}

export function DoctorAvatar({ doctor, size = 'md' }: DoctorAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClasses = {
    sm: 'w-10 h-10 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-16 h-16 text-lg',
  }[size];

  const initials = doctor.name
    .replace(/^Dr\.\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const resolvedAvatar = doctor.avatar?.startsWith('/src/assets/')
    ? `.${doctor.avatar}`
    : doctor.avatar;

  if (resolvedAvatar && !imgFailed) {
    return (
      <img
        src={resolvedAvatar}
        alt={`${doctor.name}, ${doctor.specialty}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClasses} rounded-full object-cover object-top ring-2 ring-[#D4B46D]/55 border-2 border-white shrink-0 bg-[#F8F5ED] shadow-xs`}
      />
    );
  }

  return (
    <div
      aria-label={doctor.name}
      className={`${sizeClasses} rounded-full bg-[#D9EAD8] text-[#276B50] font-display font-bold flex items-center justify-center shrink-0 ring-2 ring-[#D4B46D]/50 border-2 border-white`}
    >
      {initials || 'DR'}
    </div>
  );
}
