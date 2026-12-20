/**
 * Client-side Web Speech API wrapper for:
 * - en-US TTS (single phrases and chunked paragraph reading with progress)
 * - en-US SpeechRecognition with word-level matching score
 */

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  length: number;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

function pickEnUsVoice(): SpeechSynthesisVoice | null {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const enUs = voices.find((v) => v.lang === 'en-US');
  if (enUs) return enUs;
  const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return anyEn ?? null;
}

let activeSessionToken = 0;

export function stopSpeaking(): void {
  activeSessionToken++;
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  rate: number = 1.0,
  onEnd?: () => void
): void {
  if (!isTtsSupported() || !text.trim()) {
    onEnd?.();
    return;
  }
  stopSpeaking();
  const token = activeSessionToken;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = rate;
  const voice = pickEnUsVoice();
  if (voice) utter.voice = voice;
  utter.onend = () => {
    if (token === activeSessionToken) onEnd?.();
  };
  utter.onerror = () => {
    if (token === activeSessionToken) onEnd?.();
  };
  window.speechSynthesis.speak(utter);
}

export function speakChunks(
  chunks: string[],
  rate: number = 1.0,
  onChunkStart?: (index: number, total: number) => void,
  onDone?: () => void
): void {
  if (!isTtsSupported() || chunks.length === 0) {
    onDone?.();
    return;
  }
  stopSpeaking();
  const token = activeSessionToken;
  const voice = pickEnUsVoice();

  const runNext = (idx: number) => {
    if (token !== activeSessionToken) return;
    if (idx >= chunks.length) {
      onDone?.();
      return;
    }
    onChunkStart?.(idx, chunks.length);
    const utter = new SpeechSynthesisUtterance(chunks[idx]);
    utter.lang = 'en-US';
    utter.rate = rate;
    if (voice) utter.voice = voice;
    utter.onend = () => {
      if (token !== activeSessionToken) return;
      runNext(idx + 1);
    };
    utter.onerror = () => {
      if (token !== activeSessionToken) return;
      runNext(idx + 1);
    };
    window.speechSynthesis.speak(utter);
  };

  runNext(0);
}

export interface WordMatchResult {
  word: string;
  matched: boolean;
}

export interface PronunciationCheckResult {
  transcript: string;
  score: number; // 0..100
  words: WordMatchResult[];
}

function normalizeWords(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[.,!?;:'"()[\]{}\u2212\-/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

export function scorePronunciation(expected: string, actual: string): PronunciationCheckResult {
  const expWords = normalizeWords(expected);
  const actWords = normalizeWords(actual);
  const actCounts = new Map<string, number>();
  for (const w of actWords) {
    actCounts.set(w, (actCounts.get(w) ?? 0) + 1);
  }

  let matchedCount = 0;
  const words: WordMatchResult[] = expWords.map((w) => {
    const count = actCounts.get(w) ?? 0;
    if (count > 0) {
      actCounts.set(w, count - 1);
      matchedCount++;
      return { word: w, matched: true };
    }
    return { word: w, matched: false };
  });

  const score = expWords.length === 0 ? 0 : Math.round((matchedCount / expWords.length) * 100);
  return {
    transcript: actual.trim(),
    score,
    words,
  };
}

let activeRec: SpeechRecognitionLike | null = null;

export function startPronunciationCheck(
  expected: string,
  callbacks: {
    onResult: (res: PronunciationCheckResult) => void;
    onError: (message: string) => void;
    onEnd: () => void;
  }
): () => void {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('unsupported');
    callbacks.onEnd();
    return () => {};
  }

  stopSpeaking();
  if (activeRec) {
    try {
      activeRec.abort();
    } catch {
      // ignore
    }
  }

  const rec = new Ctor();
  activeRec = rec;
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  rec.onresult = (e) => {
    const transcript = e.results?.[0]?.[0]?.transcript ?? '';
    callbacks.onResult(scorePronunciation(expected, transcript));
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'permission-denied') {
      callbacks.onError('permission-denied');
    } else if (e.error === 'no-speech') {
      callbacks.onError('no-speech');
    } else {
      callbacks.onError(e.error || 'error');
    }
  };
  rec.onend = () => {
    if (activeRec === rec) activeRec = null;
    callbacks.onEnd();
  };

  try {
    rec.start();
  } catch {
    callbacks.onError('error');
    callbacks.onEnd();
  }

  return () => {
    try {
      rec.stop();
    } catch {
      // ignore
    }
  };
}
