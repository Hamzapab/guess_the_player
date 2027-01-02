import { useState } from 'react';
import { User } from 'lucide-react';

interface PlayerImageProps {
  src?: string | null;
  name: string;
  className?: string;
}

/**
 * Footballer card photo. The dataset has empty/broken imageUrls, so any
 * missing or failed image becomes a clean placeholder with initials —
 * never broken-image alt text.
 */
export const PlayerImage = ({ src, name, className = '' }: PlayerImageProps) => {
  const [failed, setFailed] = useState(false);
  const usable = !!src && /^https?:\/\//.test(src) && !failed;

  if (!usable) {
    const initials = name.trim().split(/\s+/).slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase()).join('');
    return (
      <div
        aria-label={name}
        className={`flex flex-col items-center justify-center gap-1 bg-gradient-to-b from-white/10 to-transparent text-white/40 ${className}`}
      >
        <User className="w-16 h-16" strokeWidth={1} aria-hidden="true" />
        <span className="text-2xl font-black tracking-widest text-white/25">{initials}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      className={className}
      onError={() => setFailed(true)}
    />
  );
};
