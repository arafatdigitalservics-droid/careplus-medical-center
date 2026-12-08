import { useState } from 'react';
import { Stethoscope } from 'lucide-react';

interface DoctorAvatarProps {
  name: string;
  avatarUrl: string;
  specialty: string;
  sizeClass?: string;
}

export function DoctorAvatar({
  name,
  avatarUrl,
  specialty,
  sizeClass = 'w-20 h-20',
}: DoctorAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const initials = name
    .replace(/^Dr\.\s*/i, '')
    .split(',')[0]
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (avatarUrl && !imgError) {
    return (
      <div
        className={`${sizeClass} rounded-xl overflow-hidden bg-[#F4F9FC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0`}
      >
        <img
          src={avatarUrl}
          alt={`${name} — ${specialty}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl bg-[#F4F9FC] dark:bg-[#142336] border border-[#1677D2]/20 dark:border-slate-700 flex flex-col items-center justify-center shrink-0 select-none`}
      aria-label={`${name} avatar`}
    >
      <span className="text-lg font-bold tracking-tight text-[#1677D2] dark:text-sky-400">
        {initials || 'MD'}
      </span>
      <Stethoscope className="w-3.5 h-3.5 text-[#27AE75] mt-0.5" />
    </div>
  );
}
