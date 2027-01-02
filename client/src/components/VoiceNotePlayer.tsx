import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { useApiToken } from '../hooks/useCurrentUser';
import { useTranslation } from 'react-i18next';

interface Props {
  voiceId: string;
  duration?: number; // seconds, from history details
}

const BACKEND_API = import.meta.env.VITE_BACKEND_API;

const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const VoiceNotePlayer: React.FC<Props> = ({ voiceId, duration = 0 }) => {
  const getToken = useApiToken();
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1
  const [failed, setFailed] = useState(false);

  useEffect(() => () => {
    audioRef.current?.pause();
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  const ensureAudio = async (): Promise<HTMLAudioElement | null> => {
    if (audioRef.current) return audioRef.current;
    setIsLoading(true);
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_API}/api/voice/${voiceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      const audio = new Audio(url);
      audio.onended = () => { setIsPlaying(false); setProgress(0); };
      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setProgress(audio.currentTime / audio.duration);
        } else if (duration > 0) {
          setProgress(Math.min(1, audio.currentTime / duration));
        }
      };
      audioRef.current = audio;
      return audio;
    } catch (err) {
      console.error('Voice note load failed:', err);
      setFailed(true);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const toggle = async () => {
    const audio = await ensureAudio();
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      await audio.play();
      setIsPlaying(true);
    }
  };

  if (failed) {
    return <span className="italic opacity-70">{t('chat.voiceExpired')}</span>;
  }

  return (
    <span className="flex items-center gap-2 min-w-44 px-2 py-1.5" dir="ltr">
      <button
        type="button"
        onClick={toggle}
        disabled={isLoading}
        aria-label={isPlaying ? t('chat.pauseVoice') : t('chat.playVoice')}
        className="flex items-center justify-center w-8 h-8 shrink-0 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-50 transition-colors"
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} className="translate-x-px" />}
      </button>
      <span className="flex-1 h-1 rounded-full bg-white/20 overflow-hidden">
        <span
          className="block h-full bg-white/80 rounded-full transition-[width] duration-150"
          style={{ width: `${progress * 100}%` }}
        />
      </span>
      <span className="text-[11px] tabular-nums opacity-80">{formatTime(duration)}</span>
    </span>
  );
};
