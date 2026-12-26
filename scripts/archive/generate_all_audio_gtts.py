#!/usr/bin/env python3
import os
import re
import json
import time
from gtts import gTTS

WORDS_FILE = "src/data/words.ts"
OUTPUT_DIR = "public/audio"

CHAR_MAP = {
    "ø": "oe",
    "å": "aa",
    "æ": "ae",
}

def to_filename(word: str) -> str:
    w = word.lower().strip()
    w = "".join(CHAR_MAP.get(c, c) for c in w)
    w = re.sub(r"[^a-z0-9]", "-", w)
    w = re.sub(r"-+", "-", w)
    return w.strip("-")

def main():
    if not os.path.exists(WORDS_FILE):
        print(f"Error: {WORDS_FILE} not found!")
        return

    print("Reading all regions from src/data/words.ts...")
    with open(WORDS_FILE, "r", encoding="utf-8") as f:
        content = f.read()

    # Dynamically parse every *Words array (all 6 regions: kanto..kalos)
    matches = re.findall(r"const (\w+Words)\s*=\s*(\[[^\n]+\]);", content)
    if not matches:
        print("Error: Could not parse any word lists from words.ts!")
        return

    all_words = set()
    for name, arr in matches:
        region_words = json.loads(arr)
        print(f"  - {name}: {len(region_words)} words")
        all_words.update(region_words)

    sorted_words = sorted(all_words)
    total = len(sorted_words)
    print(f"Total unique words across {len(matches)} regions: {total}")

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    success_count = 0

    for i, word in enumerate(sorted_words):
        filename = to_filename(word)
        outfile = os.path.join(OUTPUT_DIR, f"{filename}.mp3")

        if os.path.exists(outfile):
            success_count += 1
            continue

        print(f"[{i+1}/{total}] Genererer lyd for: '{word}' -> {outfile}")
        try:
            tts = gTTS(text=word, lang="da", slow=False)
            tts.save(outfile)
            success_count += 1
        except Exception as e:
            print(f"  ✗ FEJL ved '{word}': {e}")

        time.sleep(0.1)

    print(f"\nFærdig! Genererede {success_count} ud af {total} lydfiler succesfuldt.")

if __name__ == "__main__":
    main()
