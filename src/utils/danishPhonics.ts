/**
 * Danish Phonics & Orthographic Mapping Utility (Science of Reading)
 *
 * Supports:
 * - Syllable segmentation (stavelsesdeling) for Danish words
 * - Vowel & tricky Danish grapheme pattern detection (æ/ø/å, hv-, hj-, sj-, ng, stumt d/g)
 * - Orthographically close distractor selection for higher cognitive challenge
 */

const DANISH_VOWELS = new Set(["a", "e", "i", "o", "u", "y", "æ", "ø", "å"]);

// Exact overrides for common/tricky Danish words in Nora's 480-word curriculum
// so syllable division is 100% pedagogically authentic
const SYLLABLE_OVERRIDES: Record<string, string[]> = {
  ikke: ["ik", "ke"],
  alle: ["al", "le"],
  igen: ["i", "gen"],
  lille: ["lil", "le"],
  blomst: ["blomst"],
  skole: ["sko", "le"],
  tegne: ["teg", "ne"],
  farve: ["far", "ve"],
  øje: ["ø", "je"],
  hoved: ["ho", "ved"],
  næse: ["næ", "se"],
  øre: ["ø", "re"],
  fire: ["fi", "re"],
  over: ["o", "ver"],
  løbe: ["lø", "be"],
  spise: ["spi", "se"],
  sove: ["so", "ve"],
  lege: ["le", "ge"],
  læse: ["læ", "se"],
  skrive: ["skri", "ve"],
  synge: ["syn", "ge"],
  hoppe: ["hop", "pe"],
  sidde: ["sid", "de"],
  fordi: ["for", "di"],
  også: ["og", "så"],
  mange: ["man", "ge"],
  nogen: ["no", "gen"],
  mellem: ["mel", "lem"],
  efter: ["ef", "ter"],
  under: ["un", "der"],
  hele: ["he", "le"],
  sammen: ["sam", "men"],
  aldrig: ["al", "drig"],
  stjerne: ["stjer", "ne"],
  cykel: ["cy", "kel"],
  vindue: ["vin", "du", "e"],
  vinter: ["vin", "ter"],
  sommer: ["som", "mer"],
  hjerte: ["hjer", "te"],
  stykke: ["styk", "ke"],
  venner: ["ven", "ner"],
  tænke: ["tæn", "ke"],
  hjælpe: ["hjæl", "pe"],
  familie: ["fa", "mi", "li", "e"],
  bedste: ["bed", "ste"],
  første: ["før", "ste"],
  sidste: ["sid", "ste"],
  bliver: ["bli", "ver"],
  gjorde: ["gjor", "de"],
  havde: ["hav", "de"],
  kunne: ["kun", "ne"],
  skulle: ["skul", "le"],
  ville: ["vil", "le"],
  faktisk: ["fak", "tisk"],
  allerede: ["al", "le", "re", "de"],
  alligevel: ["al", "li", "ge", "vel"],
  sulten: ["sul", "ten"],
  tørstig: ["tør", "stig"],
  vigtig: ["vig", "tig"],
  farlig: ["far", "lig"],
  krokodille: ["kro", "ko", "dil", "le"],
  pingvin: ["ping", "vin"],
  næsehorn: ["næ", "se", "horn"],
  appelsin: ["ap", "pel", "sin"],
  jordbær: ["jord", "bær"],
  hinanden: ["hin", "an", "den"],
  spændende: ["spæn", "den", "de"],
  fantastisk: ["fan", "ta", "stisk"],
  badeværelse: ["ba", "de", "væ", "rel", "se"],
  soveværelse: ["so", "ve", "væ", "rel", "se"],
  flyvemaskine: ["fly", "ve", "ma", "ski", "ne"],
  helikopter: ["he", "li", "kop", "ter"],
  rumskib: ["rum", "skib"],
  sommerfugl: ["som", "mer", "fugl"],
  dinosaurus: ["di", "no", "sau", "rus"],
  skildpadde: ["skild", "pad", "de"],
  flagermus: ["fla", "ger", "mus"],
  frikadeller: ["fri", "ka", "del", "ler"],
  spaghetti: ["spa", "ghet", "ti"],
  pandekager: ["pan", "de", "ka", "ger"],
  chokolade: ["cho", "ko", "la", "de"],
  vandmelon: ["vand", "me", "lon"],
  gravemaskine: ["gra", "ve", "ma", "ski", "ne"],
  opvaskemaskine: ["op", "va", "ske", "ma", "ski", "ne"],
  vaskemaskine: ["va", "ske", "ma", "ski", "ne"],
  mikrobølgeovn: ["mi", "kro", "bøl", "ge", "ovn"],
  gummistøvler: ["gum", "mi", "støv", "ler"],
  strømpebukser: ["strøm", "pe", "buk", "ser"],
  solsystem: ["sol", "sy", "stem"],
  mælkevejen: ["mæl", "ke", "vej", "en"],
  astronaut: ["a", "stro", "naut"],
  selvfølgelig: ["selv", "føl", "ge", "lig"],
  koncentration: ["kon", "cen", "tra", "tion"],
  kommunikation: ["kom", "mu", "ni", "ka", "tion"],
  hemmelighed: ["hem", "me", "lig", "hed"],
  nysgerrighed: ["nys", "ger", "rig", "hed"],
  blyantspidser: ["bly", "ant", "spid", "ser"],
  fodboldbane: ["fod", "bold", "ba", "ne"],
  fødselsdag: ["fød", "sels", "dag"],
  skattejagt: ["skat", "te", "jagt"],
  legeplads: ["le", "ge", "plads"],
};

export function isDanishVowel(char: string): boolean {
  return DANISH_VOWELS.has(char.toLowerCase());
}

/**
 * Splits a Danish word into pedagogically helpful syllables.
 * Uses exact dictionary overrides first, then Danish VCV / VCCV syllable rules.
 */
export function splitIntoSyllables(word: string): string[] {
  const clean = word.trim();
  if (!clean) return [];
  const lower = clean.toLowerCase();

  const override = SYLLABLE_OVERRIDES[lower];
  if (override) {
    // Preserve original capitalization on first syllable
    if (clean[0] && clean[0] === clean[0].toUpperCase() && clean[0] !== clean[0].toLowerCase()) {
      return [
        override[0]!.charAt(0).toUpperCase() + override[0]!.slice(1),
        ...override.slice(1),
      ];
    }
    return [...override];
  }

  // Short words (<= 3 chars) or single-vowel words stay whole
  const vowelIndices: number[] = [];
  for (let i = 0; i < lower.length; i++) {
    if (isDanishVowel(lower[i]!)) {
      // Group diphthongs/digraph vowels like 'au', 'ei', 'ej', 'eu'
      if (
        vowelIndices.length > 0 &&
        vowelIndices[vowelIndices.length - 1] === i - 1 &&
        (lower.slice(i - 1, i + 1) === "au" ||
          lower.slice(i - 1, i + 1) === "eu" ||
          lower.slice(i - 1, i + 1) === "ei")
      ) {
        continue;
      }
      vowelIndices.push(i);
    }
  }

  if (vowelIndices.length <= 1 || clean.length <= 3) {
    return [clean];
  }

  const syllables: string[] = [];
  let start = 0;

  for (let v = 0; v < vowelIndices.length - 1; v++) {
    const v1 = vowelIndices[v]!;
    const v2 = vowelIndices[v + 1]!;
    const consonantsBetween = v2 - v1 - 1;

    let splitAt: number;
    if (consonantsBetween <= 1) {
      // V-CV rule (e.g. "ba-nan", "le-ge")
      splitAt = v1 + 1;
    } else if (consonantsBetween === 2) {
      const pair = lower.slice(v1 + 1, v2);
      // Keep inseparable Danish onset clusters together (sp, st, sk, tr, pr, br, dr, gr, kr, fr, pl, bl, kl, fl, sj, hj, hv)
      const keepTogether = new Set([
        "st", "sp", "sk", "tr", "pr", "br", "dr", "gr", "kr", "fr",
        "pl", "bl", "kl", "fl", "gl", "sl", "sj", "hj", "hv", "ch",
      ]);
      splitAt = keepTogether.has(pair) ? v1 + 1 : v1 + 2;
    } else {
      // 3+ consonants: split before last 2 if cluster, else before last 1
      splitAt = v2 - 1;
    }

    if (splitAt > start && splitAt < clean.length) {
      syllables.push(clean.slice(start, splitAt));
      start = splitAt;
    }
  }

  if (start < clean.length) {
    syllables.push(clean.slice(start));
  }

  return syllables.length > 0 ? syllables : [clean];
}

export interface PhonicsTip {
  label: string;
  explanation: string;
  highlight: string;
}

/**
 * Identifies useful Danish orthographic / phonics patterns in a word
 * so Nora learns *why* a word is spelled the way it is (orthographic mapping).
 */
export function getPhonicsTip(word: string): PhonicsTip | null {
  const lower = word.toLowerCase();

  if (lower.startsWith("hv")) {
    return {
      label: "Stumt H (hv-)",
      explanation: "H'et i 'hv' siger ikke noget — vi hører kun v-lyden!",
      highlight: "hv",
    };
  }
  if (lower.startsWith("hj")) {
    return {
      label: "Stumt H (hj-)",
      explanation: "H'et i 'hj' er stumt — det lyder som 'j'!",
      highlight: "hj",
    };
  }
  if (lower.includes("ng")) {
    return {
      label: "NG-lyd",
      explanation: "'n' og 'g' smelter sammen til én blød næselyd.",
      highlight: "ng",
    };
  }
  if (lower.includes("sj") || lower.includes("ch")) {
    const match = lower.includes("sj") ? "sj" : "ch";
    return {
      label: `${match.toUpperCase()}-lyd`,
      explanation: `'${match}' lyder som en blød hvisle-lyd (shhh)!`,
      highlight: match,
    };
  }
  if (/(.)\1/.test(lower)) {
    const m = lower.match(/(.)\1/);
    const dbl = m?.[0] ?? "";
    return {
      label: `Dobbelt ${dbl[0]?.toUpperCase()}`,
      explanation: `To ens konsonanter ('${dbl}') gør vokalen foran kort!`,
      highlight: dbl,
    };
  }
  if (lower.includes("æ") || lower.includes("ø") || lower.includes("å")) {
    const special = lower.includes("æ") ? "æ" : lower.includes("ø") ? "ø" : "å";
    return {
      label: `Dansk special-vokal (${special.toUpperCase()})`,
      explanation: `Læg godt mærke til '${special}' i ordet!`,
      highlight: special,
    };
  }
  if (lower.endsWith("d") && lower.length >= 3 && !["and", "ind", "ud"].includes(lower)) {
    return {
      label: "Blødt D",
      explanation: "D'et til sidst er blødt på dansk.",
      highlight: "d",
    };
  }
  if (lower.endsWith("ig") || lower.endsWith("lig")) {
    return {
      label: "Endelsen -ig",
      explanation: "G'et til sidst i '-ig' er næsten stumt — man hører bare 'i'!",
      highlight: "ig",
    };
  }
  return null;
}

/**
 * Selects orthographically challenging distractors for a target word.
 * Level 1 (easier): random words with moderate similarity.
 * Higher difficulty: words sharing starting letter, length, or ending so
 * Nora must attend to the full letter sequence (orthographic precision).
 */
export function selectSmartDistractors(
  targetWord: string,
  candidatePool: string[],
  count: number,
  difficulty: "gentle" | "challenge" = "challenge",
  rng: () => number = Math.random
): string[] {
  const target = targetWord.toLowerCase();
  const uniqueOthers = Array.from(
    new Set(candidatePool.filter((w) => w.toLowerCase() !== target))
  );

  if (uniqueOthers.length <= count) return uniqueOthers;

  const scored = uniqueOthers.map((word) => {
    const w = word.toLowerCase();
    let score = 0;
    if (w[0] === target[0]) score += 3;
    if (w[w.length - 1] === target[target.length - 1]) score += 2;
    const lenDiff = Math.abs(w.length - target.length);
    if (lenDiff === 0) score += 3;
    else if (lenDiff === 1) score += 2;
    else if (lenDiff === 2) score += 1;

    // Shared bigrams
    for (let i = 0; i < target.length - 1; i++) {
      if (w.includes(target.slice(i, i + 2))) score += 1.5;
    }

    // Add controlled noise so rounds stay fresh
    const noise = rng() * (difficulty === "challenge" ? 2.5 : 8);
    return { word, sortKey: difficulty === "challenge" ? score + noise : noise };
  });

  scored.sort((a, b) => b.sortKey - a.sortKey);
  return scored.slice(0, count).map((s) => s.word);
}

/**
 * Returns 1-2 plausible Danish distractor letters for harder spelling rounds
 * (letters not in the word, weighted toward commonly confused Danish letters).
 */
export function getSpellingDistractorLetters(
  word: string,
  count: number,
  rng: () => number = Math.random
): string[] {
  if (count <= 0) return [];
  const existing = new Set(word.toLowerCase().split(""));
  const confusablePool = ["e", "r", "n", "t", "s", "d", "l", "a", "i", "o", "g", "k", "m", "æ", "ø", "å"];
  const candidates = confusablePool.filter((ch) => !existing.has(ch));
  const picked: string[] = [];
  const pool = [...candidates];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const ch = pool.splice(idx, 1)[0];
    if (ch) picked.push(ch);
  }
  return picked;
}
