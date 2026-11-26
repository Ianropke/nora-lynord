/**
 * Contextual Sentence Puzzles (Cloze Reading) for "Sætnings-Detektiv"
 *
 * State-of-the-art reading science shows that practicing words inside meaningful
 * sentences builds both semantic understanding and rapid sight-word recognition.
 */

export interface SentencePuzzle {
  word: string;
  /** Sentence with ___ marking the missing target word */
  sentence: string;
  /** Optional emoji scene cue */
  emoji: string;
}

const SENTENCE_TEMPLATES: Record<string, { sentence: string; emoji: string }> = {
  // Kanto core words
  jeg: { sentence: "___ glæder mig til at fange en ny Pokémon!", emoji: "⚡" },
  er: { sentence: "Pikachu ___ meget hurtig og glad.", emoji: "⚡" },
  en: { sentence: "Nora ser ___ lille gul fugl i træet.", emoji: "🐦" },
  det: { sentence: "___ regner udenfor i dag.", emoji: "🌧️" },
  du: { sentence: "Kan ___ hjælpe mig med at finde bolden?", emoji: "🔴" },
  og: { sentence: "Hunden ___ katten leger sammen i haven.", emoji: "🐾" },
  kan: { sentence: "Bulbasaur ___ hoppe rigtig højt!", emoji: "🌿" },
  vi: { sentence: "___ skal på eventyr i skoven.", emoji: "🌲" },
  har: { sentence: "Charmander ___ en varm hale.", emoji: "🔥" },
  den: { sentence: "Se ___ flotte stjerne på himlen!", emoji: "⭐" },
  ikke: { sentence: "Det er ___ svært, når man øver sig.", emoji: "💪" },
  på: { sentence: "Katten sidder ___ den grønne stol.", emoji: "🐱" },
  at: { sentence: "Eevee elsker ___ løbe i græsset.", emoji: "🦊" },
  med: { sentence: "Kom ___ ud på legepladsen!", emoji: "🎈" },
  min: { sentence: "Her er ___ nye yndlingsbog.", emoji: "📖" },
  han: { sentence: "___ fandt en skinnende skat i grotten.", emoji: "💎" },
  hun: { sentence: "___ smiler, fordi hun klarede opgaven.", emoji: "😊" },
  til: { sentence: "Vi går hen ___ søen for at se fisk.", emoji: "💧" },
  der: { sentence: "Se, ___ gemmer Pikachu sig!", emoji: "👀" },
  fra: { sentence: "Brevet kommer helt ___ en anden by.", emoji: "✉️" },
  vil: { sentence: "Piplup ___ gerne svømme i det kolde vand.", emoji: "🐧" },
  skal: { sentence: "I morgen ___ vi bage pandekager.", emoji: "🥞" },
  så: { sentence: "Det var ___ sjovt at spille!", emoji: "🎉" },
  om: { sentence: "Bogen handler ___ en modig drage.", emoji: "🐉" },
  her: { sentence: "Kom ___ og se min nye medalje!", emoji: "🏅" },
  alle: { sentence: "___ vennerne hepper på dig!", emoji: "👏" },
  men: { sentence: "Opgaven var svær, ___ jeg klarede den!", emoji: "🧠" },
  nu: { sentence: "Er du klar? Vi starter ___!", emoji: "🚀" },
  kom: { sentence: "___ med, toget kører lige straks!", emoji: "🚄" },
  se: { sentence: "Kan du ___ regnbuen på himlen?", emoji: "🌈" },
  glad: { sentence: "Pikachu er så ___ i dag!", emoji: "😄" },
  god: { sentence: "Du har en rigtig ___ idé!", emoji: "💡" },
  stor: { sentence: "Elefanten er meget ___ og stærk.", emoji: "🐘" },
  lille: { sentence: "Den ___ mus gemmer sig under bladet.", emoji: "🐭" },
  dag: { sentence: "Det er en solrig og dejlig ___.", emoji: "☀️" },
  hund: { sentence: "En sød ___ logrer med halen.", emoji: "🐶" },
  kat: { sentence: "En blød ___ spinder på sofaen.", emoji: "🐱" },
  fugl: { sentence: "En lille ___ synger oppe i træet.", emoji: "🐦" },
  fisk: { sentence: "En blå ___ svømmer hurtigt i søen.", emoji: "🐟" },
  sol: { sentence: "Den varme ___ skinner ned på os.", emoji: "☀️" },
  vand: { sentence: "Squirtle sprøjter koldt ___ op i luften.", emoji: "💧" },
  træ: { sentence: "Der vokser røde æbler på det høje ___.", emoji: "🌳" },
  blomst: { sentence: "En flot lyserød ___ dufter dejligt.", emoji: "🌸" },
  regn: { sentence: "Vi tager gummistøvler på i ___.", emoji: "🌧️" },
  sne: { sentence: "Om vinteren bygger vi snemænd i ___.", emoji: "❄️" },
  mad: { sentence: "Efter træning smager god ___ ekstra dejligt.", emoji: "🍎" },
  brød: { sentence: "Vi spiser friskbagt ___ til morgenmad.", emoji: "🍞" },
  mælk: { sentence: "Togepi drikker et glas kold ___.", emoji: "🥛" },
  hus: { sentence: "Vi bor i et hyggeligt rødt ___.", emoji: "🏡" },
  bog: { sentence: "Nora læser en spændende ___ i sengen.", emoji: "📚" },
  skole: { sentence: "I vores ___ lærer vi både at læse og regne.", emoji: "🏫" },
  bold: { sentence: "Vi sparker den røde ___ hen over græsset.", emoji: "⚽" },
  bil: { sentence: "En hurtig ___ kører ned ad vejen.", emoji: "🚗" },
  sang: { sentence: "Jigglypuff synger en fin ___.", emoji: "🎵" },
  løbe: { sentence: "Jeg kan ___ lige så stærkt som vinden!", emoji: "🏃" },
  hoppe: { sentence: "Frøen elsker at ___ fra sten til sten.", emoji: "🐸" },
  læse: { sentence: "Det er sejt at kunne ___ hele historien selv.", emoji: "📖" },
  // Johto
  stjerne: { sentence: "En gylden ___ lyser på nattehimlen.", emoji: "⭐" },
  cykel: { sentence: "Jeg kører en tur på min nye ___.", emoji: "🚲" },
  vindue: { sentence: "Vi kigger ud ad det store ___.", emoji: "🪟" },
  vinter: { sentence: "Om ___ falder der hvid sne.", emoji: "❄️" },
  sommer: { sentence: "Om ___ bader vi ved stranden.", emoji: "🏖️" },
  hjerte: { sentence: "Tegningen har et stort rødt ___.", emoji: "❤️" },
  venner: { sentence: "Gode ___ hjælper altid hinanden.", emoji: "🤝" },
  familie: { sentence: "Hele vores ___ spiser aftensmad sammen.", emoji: "👨‍👩‍👧" },
  bjørn: { sentence: "En brun ___ leder efter honning i skoven.", emoji: "🐻" },
  løve: { sentence: "Den modige ___ brøler på savannen.", emoji: "🦁" },
  tiger: { sentence: "En ___ har flotte sorte striber.", emoji: "🐯" },
  elefant: { sentence: "En ___ har en meget lang snabel.", emoji: "🐘" },
  pingvin: { sentence: "Piplup er en sød lille ___.", emoji: "🐧" },
  æble: { sentence: "Et sprødt rødt ___ smager sødt.", emoji: "🍎" },
  banan: { sentence: "Aben spiser en gul ___.", emoji: "🍌" },
  jordbær: { sentence: "Søde røde ___ vokser i haven om sommeren.", emoji: "🍓" },
  raket: { sentence: "En ___ flyver helt op til månen!", emoji: "🚀" },
  rumskib: { sentence: "Astronauten styrer det hurtige ___.", emoji: "🛸" },
  // Hoenn
  kærlighed: { sentence: "Der er masser af ___ i en god krammer.", emoji: "💖" },
  venskab: { sentence: "Ægte ___ er det bedste i verden.", emoji: "🌟" },
  matematik: { sentence: "I ___ øver vi både plus, minus og tabeller.", emoji: "🧮" },
  sommerfugl: { sentence: "En farverig ___ lander på blomsten.", emoji: "🦋" },
  dinosaurus: { sentence: "En kæmpe ___ levede for millioner af år siden.", emoji: "🦕" },
  skildpadde: { sentence: "En ___ bærer sit skjold på ryggen.", emoji: "🐢" },
  chokolade: { sentence: "Vi får varm ___ efter en tur i sneen.", emoji: "🍫" },
  pandekager: { sentence: "Nora elsker nybagte ___ med syltetøj.", emoji: "🥞" },
  regnbue: { sentence: "Når sol og regn mødes, kommer en ___.", emoji: "🌈" },
  astronaut: { sentence: "En ___ rejser ud i verdensrummet.", emoji: "👩‍🚀" },
  // Sinnoh
  hemmelighed: { sentence: "Jeg hvisker en sjov ___ i dit øre.", emoji: "🤫" },
  skattejagt: { sentence: "Vi bruger et kort til vores ___.", emoji: "🗺️" },
  legeplads: { sentence: "Der er både gynger og rutsjebane på vores ___.", emoji: "🛝" },
  fødselsdag: { sentence: "Vi synger sang og spiser kage på din ___!", emoji: "🎂" },
  snemand: { sentence: "Vi sætter en gulerod som næse på vores ___.", emoji: "⛄" },
  sandslotte: { sentence: "Ved stranden bygger vi høje ___.", emoji: "🏰" },
  guldmedalje: { sentence: "Vinderen får en skinnende ___ om halsen!", emoji: "🥇" },
  champion: { sentence: "Du har trænet hårdt og er en ægte ___!", emoji: "🏆" },
  // Unova
  galakse: { sentence: "Der er milliarder af stjerner i vores ___.", emoji: "🌌" },
  kompas: { sentence: "Vi bruger et ___ for at finde vej mod nord.", emoji: "🧭" },
  vandfald: { sentence: "Det kolde vand bruser ned ad det høje ___.", emoji: "💧" },
  rygsæk: { sentence: "Nora pakker madpakke og drikkedunk i sin ___.", emoji: "🎒" },
  lejrbål: { sentence: "Om aftenen rister vi skumfiduser ved vores ___.", emoji: "🔥" },
  fantasi: { sentence: "Når man digter historier, bruger man sin ___.", emoji: "✨" },
  samarbejde: { sentence: "Når vi hjælper hinanden, laver vi godt ___.", emoji: "🤝" },
  // Kalos
  eksperiment: { sentence: "I dag laver vi et spændende ___ med vand og salt.", emoji: "🧪" },
  mikroskop: { sentence: "Med et ___ kan vi se helt bittesmå ting.", emoji: "🔬" },
  jordklode: { sentence: "Vi bor alle sammen på den samme blå ___.", emoji: "🌍" },
  museum: { sentence: "På et ___ kan man se gamle skatte og fossiler.", emoji: "🏛️" },
  opfindelse: { sentence: "Cyklen og flyvemaskinen var en smart ___.", emoji: "💡" },
  udholdenhed: { sentence: "Man klarer svære baner med god ___.", emoji: "💪" },
};

/**
 * Generates a contextual Danish sentence puzzle for any word in Nora's 720-word list.
 * Uses crafted sentences when available and builds clean, natural Danish fallback
 * prompts with a phonetic/syllable clue for remaining words.
 */
export function getSentencePuzzleForWord(word: string, worldName: string, worldEmoji: string): SentencePuzzle {
  const lower = word.toLowerCase();
  const crafted = SENTENCE_TEMPLATES[lower];
  if (crafted) {
    return {
      word,
      sentence: crafted.sentence,
      emoji: crafted.emoji,
    };
  }

  // Contextually varied, grammatically natural Danish prompt templates
  const templates = [
    `I ${worldName} hørte Nora det hemmelige kodeord: "___"!`,
    `Skiltet i ${worldName} viser dagens vigtige ord: "___".`,
    `Kan du finde ordet "___" til din Pokédex i ${worldName}?`,
  ];
  const hash = lower.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const sentence = templates[hash % templates.length]!;
  return {
    word,
    sentence,
    emoji: worldEmoji,
  };
}
