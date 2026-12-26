import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

// Danish character transliteration map
const charMap: Record<string, string> = {
  ø: "oe",
  å: "aa",
  æ: "ae",
};

function toAudioFilename(word: string): string {
  if (!word) return "";
  return word
    .toLowerCase()
    .trim()
    .split("")
    .map((c) => charMap[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-");
}

async function validate() {
  console.log("🔍 Starting Data & Asset Validation for Noras Lynord...\n");

  // Dynamically import data files
  const wordsModule = await import("../src/data/words.ts");
  const mathModule = await import("../src/data/math.ts");
  const storiesModule = await import("../src/data/stories.ts");

  const { regions, worlds, MAX_WORLD_ID } = wordsModule;
  const { mathQuizzes, mathRegions } = mathModule;
  const { stories } = storiesModule;

  let errorsCount = 0;
  const warningsCount = 0;

  // 1. Validate Regions and World count
  console.log(`📦 Checking Regions and Worlds (Target: 72 worlds, 6 regions)...`);
  if (regions.length !== 6) {
    console.error(`❌ ERROR: Expected 6 regions, found ${regions.length}`);
    errorsCount++;
  } else {
    console.log(`  ✓ Found 6 regions (${regions.map((r: { id: string }) => r.id).join(", ")})`);
  }

  if (worlds.length !== 72) {
    console.error(`❌ ERROR: Expected 72 worlds, found ${worlds.length}`);
    errorsCount++;
  } else {
    console.log(`  ✓ Found 72 worlds (MAX_WORLD_ID = ${MAX_WORLD_ID})`);
  }

  // 2. Validate Word Count and Uniqueness
  const allWordTexts: string[] = [];
  const wordIdsSet = new Set<number>();
  const worldIdsSet = new Set<number>();

  worlds.forEach((world: { id: number; name: string; words?: { id: number; text: string }[] }, idx: number) => {
    if (worldIdsSet.has(world.id)) {
      console.error(`❌ ERROR: Duplicate World ID ${world.id} found at index ${idx}`);
      errorsCount++;
    }
    worldIdsSet.add(world.id);

    if (!Array.isArray(world.words) || world.words.length !== 10) {
      console.error(`❌ ERROR: World ${world.id} (${world.name}) has ${world.words?.length} words instead of 10`);
      errorsCount++;
    }

    world.words?.forEach((w: { id: number; text: string }) => {
      if (wordIdsSet.has(w.id)) {
        console.error(`❌ ERROR: Duplicate Word ID ${w.id} (${w.text})`);
        errorsCount++;
      }
      wordIdsSet.add(w.id);

      if (!w.text || typeof w.text !== "string" || w.text.trim().length === 0) {
        console.error(`❌ ERROR: Empty or invalid word text in world ${world.id}`);
        errorsCount++;
      } else {
        allWordTexts.push(w.text.trim().toLowerCase());
      }
    });
  });

  // Check unique words
  const uniqueWordsSet = new Set(allWordTexts);
  if (uniqueWordsSet.size !== allWordTexts.length) {
    const duplicates = allWordTexts.filter((item, index) => allWordTexts.indexOf(item) !== index);
    console.error(`❌ ERROR: Found ${allWordTexts.length - uniqueWordsSet.size} duplicate words:`, duplicates);
    errorsCount++;
  } else {
    console.log(`  ✓ All ${allWordTexts.length} words across ${worlds.length} worlds are 100% unique!`);
  }

  // 3. Validate Audio Files in public/audio/
  console.log(`\n🔊 Checking Audio Assets in public/audio/...`);
  const audioDir = path.join(projectRoot, "public", "audio");
  if (!fs.existsSync(audioDir)) {
    console.error(`❌ ERROR: Directory public/audio/ does not exist!`);
    errorsCount++;
  } else {
    const existingAudioFiles = new Set(fs.readdirSync(audioDir));
    console.log(`  ✓ Directory public/audio/ contains ${existingAudioFiles.size} files`);

    const expectedAudioFilenames = new Set(
      allWordTexts.map((w) => `${toAudioFilename(w)}.mp3`)
    );

    let missingAudioCount = 0;
    const missingWords: string[] = [];
    allWordTexts.forEach((word) => {
      const filename = `${toAudioFilename(word)}.mp3`;
      if (!existingAudioFiles.has(filename)) {
        missingAudioCount++;
        missingWords.push(word);
        errorsCount++;
      }
    });

    for (const sfx of ["correct.mp3", "wrong.mp3"]) {
      if (!existingAudioFiles.has(sfx)) {
        console.error(`❌ ERROR: Missing sound effect file public/audio/${sfx}`);
        errorsCount++;
      }
    }

    const orphanFiles = Array.from(existingAudioFiles).filter(
      (file) => file.endsWith(".mp3") && !["correct.mp3", "wrong.mp3"].includes(file) && !expectedAudioFilenames.has(file)
    );

    if (missingAudioCount > 0) {
      console.error(
        `  ❌ ERROR: ${missingAudioCount} words are missing .mp3 files in public/audio/: ${missingWords.slice(0, 15).join(", ")}${missingWords.length > 15 ? "..." : ""}`
      );
    } else {
      console.log(`  ✓ 100% of all ${allWordTexts.length} words and SFX have corresponding .mp3 audio files!`);
    }

    if (orphanFiles.length > 0) {
      console.log(`  ℹ️ INFO: ${orphanFiles.length} orphan audio files found in public/audio/ (not in current word list).`);
    }
  }

  // 4. Validate Math Data
  console.log(`\n🔢 Checking Math Quizzes & Regions...`);
  if (!Array.isArray(mathRegions) || mathRegions.length !== 8) {
    console.error(`❌ ERROR: Expected 8 math regions, found ${mathRegions?.length}`);
    errorsCount++;
  } else {
    console.log(`  ✓ Found 8 math regions (${mathRegions.map((r: { name: string }) => r.name).join(", ")})`);
  }

  if (!Array.isArray(mathQuizzes) || mathQuizzes.length !== 24) {
    console.error(`❌ ERROR: Expected 24 math quizzes, found ${mathQuizzes?.length}`);
    errorsCount++;
  } else {
    console.log(`  ✓ Found 24 math quizzes`);
  }

  // 5. Validate Stories Data
  console.log(`\n📚 Checking Stories...`);
  if (!Array.isArray(stories) || stories.length === 0) {
    console.error(`❌ ERROR: No stories found in stories.ts`);
    errorsCount++;
  } else {
    console.log(`  ✓ Found ${stories.length} interactive stories`);
  }

  console.log("\n==========================================");
  if (errorsCount > 0) {
    console.error(`❌ DATA VALIDATION FAILED with ${errorsCount} errors and ${warningsCount} warnings.`);
    process.exit(1);
  } else {
    console.log(`🟢 DATA VALIDATION PASSED SUCCESSFULLY! (${warningsCount} warnings)`);
    process.exit(0);
  }
}

validate().catch((err) => {
  console.error("Fatal validation error:", err);
  process.exit(1);
});
