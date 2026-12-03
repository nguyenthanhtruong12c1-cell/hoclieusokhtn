import { FlaskConical, Globe2, Leaf, Microscope, Zap } from 'lucide-react';
import { useState } from 'react';
import { SUBJECT_META, Subject } from '../../types';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  subject?: Subject;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  subject,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const gradient = subject
      ? SUBJECT_META[subject].gradient
      : 'from-sky-50 via-white to-emerald-50 text-sky-700';

    const Icon =
      subject === 'matter'
        ? FlaskConical
        : subject === 'living'
          ? Leaf
          : subject === 'energy'
            ? Zap
            : subject === 'earth'
              ? Globe2
              : Microscope;

    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br p-6 text-center ${gradient} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="h-9 w-9 opacity-80" strokeWidth={1.75} />
        {fallbackTitle && (
          <span className="max-w-[220px] text-xs font-medium text-slate-600">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
