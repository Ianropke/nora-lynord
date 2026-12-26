import { worlds } from "../data/words";
import { toAudioFilename } from "../hooks/useAudio";

export interface OfflineAudioDownloadResult {
  total: number;
  cached: number;
  failed: number;
}

/**
 * Downloads all 720 Danish word audio files + sound effects into Cache Storage
 * so Nora can practice completely offline (e.g. flights or car rides).
 */
export async function downloadAllAudioForOffline(
  onProgress?: (done: number, total: number) => void
): Promise<OfflineAudioDownloadResult> {
  if (typeof window === "undefined" || !("caches" in window)) {
    throw new Error("Cache Storage er ikke tilgængelig i denne browser.");
  }

  const urls = Array.from(
    new Set([
      "/audio/correct.mp3",
      "/audio/wrong.mp3",
      ...worlds.flatMap((w) =>
        w.words.map((word) => `/audio/${toAudioFilename(word.text)}.mp3`)
      ),
    ])
  );

  // Reuse active cache if present, otherwise create a dedicated audio cache
  const keys = await window.caches.keys();
  const activeKey =
    keys.find((k) => k.startsWith("nora-lynord-cache-")) ?? "nora-lynord-audio-v1";
  const cache = await window.caches.open(activeKey);

  const total = urls.length;
  let cached = 0;
  let failed = 0;
  let done = 0;

  const batchSize = 8;
  for (let i = 0; i < urls.length; i += batchSize) {
    const batch = urls.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (url) => {
        try {
          const existing = await cache.match(url);
          if (existing) {
            cached++;
          } else {
            const response = await fetch(url);
            if (response.ok) {
              await cache.put(url, response.clone());
              cached++;
            } else {
              failed++;
            }
          }
        } catch {
          failed++;
        } finally {
          done++;
          onProgress?.(done, total);
        }
      })
    );
  }

  return { total, cached, failed };
}
