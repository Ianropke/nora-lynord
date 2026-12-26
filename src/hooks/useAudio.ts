/**
 * Centralized Audio Service for Noras Lynord.
 * Provides safe Danish character transliteration, race-condition generation tokens,
 * audio preloading, Web Speech API fallback, and clean unmount cancellation.
 */

const charMap: Record<string, string> = {
  ø: "oe",
  å: "aa",
  æ: "ae",
};

/**
 * Converts a Danish word into a safe audio filename.
 * - Transliterates æ->ae, ø->oe, å->aa
 * - Converts to lowercase
 * - Replaces spaces and special characters with hyphens
 */
export function toAudioFilename(word: string): string {
  if (!word) return "";
  return word
    .toLowerCase()
    .trim()
    .split("")
    .map((c) => charMap[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Global state for generation tokens and audio element cache
let currentPlaybackId = 0;
const audioCache = new Map<string, HTMLAudioElement>();
let audioContextInitialized = false;

export function unlockAudio(): void {
  if (audioContextInitialized) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      audioContextInitialized = true;
    }
  } catch {
    // Silently continue if Web Audio API is unavailable
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // Ignore SpeechSynthesis initialization errors
    }
  }
}

/**
 * Stop any active audio playback (both HTMLAudioElement and SpeechSynthesis)
 * and invalidate all pending completion callbacks.
 */
export function stopAudio(): void {
  currentPlaybackId++; // Invalidate active generation token
  audioCache.forEach((audio) => {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Ignore audio element errors during pause
    }
  });
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore TTS errors during cancel
    }
  }
}

/**
 * Shared Danish Web Speech API helper for non-word prompts
 * (math questions, times tables, and detective sentences).
 */
export function speakDanishText(
  text: string,
  options?: { rate?: number; pitch?: number }
): void {
  if (!text || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "da-DK";
    utterance.rate = options?.rate ?? 0.85;
    utterance.pitch = options?.pitch ?? 1.0;

    const voices = window.speechSynthesis.getVoices();
    const danishVoice = voices.find((v) => v.lang.startsWith("da"));
    if (danishVoice) utterance.voice = danishVoice;

    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore SpeechSynthesis errors
  }
}

/**
 * Fallback: Use browser SpeechSynthesis API with Danish voice
 */
function speakFallback(text: string, playbackId: number, onEnd?: () => void): void {
  if (!("speechSynthesis" in window)) {
    if (playbackId === currentPlaybackId) onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "da-DK";
    utterance.rate = 0.85;
    utterance.pitch = 1.1;

    const voices = window.speechSynthesis.getVoices();
    const danishVoice = voices.find((v) => v.lang.startsWith("da"));
    if (danishVoice) utterance.voice = danishVoice;

    utterance.onend = () => {
      if (playbackId === currentPlaybackId) onEnd?.();
    };
    utterance.onerror = () => {
      if (playbackId === currentPlaybackId) onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    if (playbackId === currentPlaybackId) onEnd?.();
  }
}

/**
 * Play a pre-generated audio file for a word.
 * Automatically handles transliteration, fallback to TTS, and generation-token cancellation.
 */
export function playWord(word: string, onEnd?: () => void): void {
  if (!word) {
    onEnd?.();
    return;
  }

  // Stop current audio and issue new generation token
  stopAudio();
  const playbackId = ++currentPlaybackId;

  unlockAudio();

  const filename = toAudioFilename(word);
  const url = `/audio/${filename}.mp3`;

  let audio = audioCache.get(word);
  if (!audio) {
    audio = new Audio(url);
    audio.preload = "auto";
    audioCache.set(word, audio);
  }

  try {
    audio.currentTime = 0;
  } catch {
    // Ignore time reset error
  }

  const cleanupListeners = () => {
    audio?.removeEventListener("ended", handleEnd);
    audio?.removeEventListener("error", handleError);
  };

  const handleEnd = () => {
    cleanupListeners();
    if (playbackId === currentPlaybackId) {
      onEnd?.();
    }
  };

  const handleError = () => {
    cleanupListeners();
    if (playbackId === currentPlaybackId) {
      speakFallback(word, playbackId, onEnd);
    }
  };

  audio.addEventListener("ended", handleEnd);
  audio.addEventListener("error", handleError);

  audio.play().catch(() => {
    cleanupListeners();
    if (playbackId === currentPlaybackId) {
      speakFallback(word, playbackId, onEnd);
    }
  });
}

const SFX_MUTE_KEY = "nora-lynord-sfx-muted";

export function isSfxMuted(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(SFX_MUTE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setSfxMuted(muted: boolean): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SFX_MUTE_KEY, muted ? "true" : "false");
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Sound effect helpers routed through central audio service.
 * Respects the SFX mute toggle without silencing word pronunciation.
 */
export function playCorrectSound(): void {
  if (isSfxMuted()) return;
  try {
    const audio = new Audio("/audio/correct.mp3");
    audio.play().catch(() => {});
  } catch {
    // Ignore audio playback error
  }
}

export function playWrongSound(): void {
  if (isSfxMuted()) return;
  try {
    const audio = new Audio("/audio/wrong.mp3");
    audio.play().catch(() => {});
  } catch {
    // Ignore audio playback error
  }
}

/**
 * Preload audio files for a list of words safely.
 */
export function preloadWords(words: string[]): void {
  if (!Array.isArray(words)) return;
  words.forEach((word) => {
    if (word && !audioCache.has(word)) {
      const filename = toAudioFilename(word);
      const audio = new Audio(`/audio/${filename}.mp3`);
      audio.preload = "auto";
      audioCache.set(word, audio);
    }
  });
}

/**
 * React hook exposing audio utility functions.
 */
export function useAudio() {
  return {
    playWord,
    stopAudio,
    preloadWords,
    toAudioFilename,
    playCorrectSound,
    playWrongSound,
  };
}
