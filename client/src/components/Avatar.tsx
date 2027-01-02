import { useState } from 'react';

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: number;
  alt?: string;
  className?: string;
}

const FALLBACK = 'https://upload.wikimedia.org/wikipedia/commons/a/ac/Default_pfp.jpg';

/**
 * Profile image that always renders at the requested size.
 * Falls back to the default picture, then to initials, if loading fails —
 * a broken/empty imageUrl must never leave an empty circle.
 */
export const Avatar = ({ src, name, size = 36, alt = '', className = '' }: AvatarProps) => {
  const [stage, setStage] = useState<'src' | 'fallback' | 'initials'>('src');
  const url = stage === 'src' ? (src || FALLBACK) : FALLBACK;

  if (stage === 'initials' || (stage === 'src' && !src && !name)) {
    return (
      <div
        aria-label={alt || name}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full bg-emerald-700 flex items-center justify-center text-white font-bold ${className}`}
      >
        {(name || '?').trim().charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt || name || ''}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full object-cover ${className}`}
      onError={() => setStage((s) => (s === 'src' ? 'fallback' : 'initials'))}
    />
  );
};
