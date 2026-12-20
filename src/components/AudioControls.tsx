import React, { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { UI_STRINGS } from '../data/lessonData';
import { richTextToSpeechChunks } from '../utils/latexToSpeech';
import { isTtsSupported, speakChunks, stopSpeaking } from '../utils/speech';

interface AudioListenButtonProps {
  id: string;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  text: string;
  overrideSpeech?: string;
  labelKey: 'listenProblem' | 'listenSolution' | 'listen';
  rate: number;
  onActiveChunkChange?: (index: number | null) => void;
  compact?: boolean;
}

export const AudioListenButton: React.FC<AudioListenButtonProps> = ({
  id,
  activeId,
  setActiveId,
  text,
  overrideSpeech,
  labelKey,
  rate,
  onActiveChunkChange,
  compact = false,
}) => {
  const isPlaying = activeId === id;

  if (!isTtsSupported()) return null;

  const handleToggle = () => {
    if (isPlaying) {
      stopSpeaking();
      setActiveId(null);
      onActiveChunkChange?.(null);
      return;
    }
    const chunks = richTextToSpeechChunks(text, overrideSpeech);
    if (chunks.length === 0) return;
    setActiveId(id);
    speakChunks(
      chunks,
      rate,
      (idx) => onActiveChunkChange?.(idx),
      () => {
        setActiveId(null);
        onActiveChunkChange?.(null);
      }
    );
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isPlaying ? UI_STRINGS.stop.en : UI_STRINGS[labelKey].en}
      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500 ${
        isPlaying
          ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
      } ${compact ? 'min-h-[32px] px-2.5 py-1' : ''}`}
    >
      {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
      <span>{isPlaying ? UI_STRINGS.stop.en : UI_STRINGS[labelKey].en}</span>
    </button>
  );
};

interface SpeedSelectorProps {
  rate: number;
  onChange: (r: number) => void;
}

export const SpeedSelector: React.FC<SpeedSelectorProps> = ({ rate, onChange }) => {
  const speeds = [0.8, 1.0, 1.2];
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80">
      {speeds.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            rate === s
              ? 'bg-sky-600 text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          {s}×
        </button>
      ))}
    </div>
  );
};

/**
 * Simple hook to track active chunk index safely on unmount
 */
export function useAudioPlayerState() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeChunk, setActiveChunk] = useState<number | null>(null);
  const [rate, setRate] = useState<number>(1.0);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  return { activeId, setActiveId, activeChunk, setActiveChunk, rate, setRate };
}
