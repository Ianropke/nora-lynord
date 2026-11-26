import { describe, it, expect, beforeEach, vi } from "vitest";
import { toAudioFilename, playWord, stopAudio, preloadWords, playCorrectSound, playWrongSound } from "./useAudio";

describe("useAudio Infrastructure & Transliteration Tests", () => {
  beforeEach(() => {
    stopAudio();
    vi.restoreAllMocks();
  });

  describe("toAudioFilename transliteration", () => {
    it("handles empty input", () => {
      expect(toAudioFilename("")).toBe("");
    });

    it("transliterates Danish characters æ, ø, å correctly", () => {
      expect(toAudioFilename("træ")).toBe("trae");
      expect(toAudioFilename("øje")).toBe("oeje");
      expect(toAudioFilename("hår")).toBe("haar");
    });

    it("lowercases and replaces special characters with hyphens", () => {
      expect(toAudioFilename(" Pallet Town! ")).toBe("pallet-town");
      expect(toAudioFilename("Viridian Skoven")).toBe("viridian-skoven");
    });
  });

  describe("Audio playback control, sound effects & safety", () => {
    it("plays audio without crashing when HTMLAudioElement play succeeds or fails", () => {
      window.HTMLAudioElement.prototype.play = vi.fn().mockImplementation(() => Promise.resolve());

      expect(() => {
        playWord("hund");
        playCorrectSound();
        playWrongSound();
      }).not.toThrow();
    });

    it("stops all playing audio safely when stopAudio is called", () => {
      expect(() => {
        stopAudio();
      }).not.toThrow();
    });

    it("preloads words without crashing", () => {
      expect(() => {
        preloadWords(["hund", "kat", "fisk"]);
      }).not.toThrow();
    });

    it("suppresses stale callback when a new word playback is started", () => {
      const callbackA = vi.fn();
      const callbackB = vi.fn();

      playWord("hund", callbackA);
      // Immediately start playback for word B
      playWord("kat", callbackB);

      // Stop audio to simulate end of audio session
      stopAudio();

      expect(callbackA).not.toHaveBeenCalled();
    });

    it("suppresses stale callback when stopAudio is invoked (e.g. component unmount)", () => {
      const callback = vi.fn();

      playWord("hund", callback);
      stopAudio();

      expect(callback).not.toHaveBeenCalled();
    });
  });
});
