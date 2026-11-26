export interface StoryQuestion {
  question: string;
  options: string[];
  answerIndex: number;
}

export interface Story {
  id: string;
  title: string;
  regionId: "kanto" | "johto" | "hoenn" | "sinnoh";
  pokemon: string;
  emoji: string;
  text: string;
  questions: StoryQuestion[];
}

export const stories: Story[] = [
  // ── LEVEL 1: KANTO ──
  {
    id: "kanto-1",
    title: "Pikachus nye bold",
    regionId: "kanto",
    pokemon: "Pikachu",
    emoji: "⚡",
    text: "En glad Pikachu har en rød bold. Pikachu kan godt lide at lege med den. Se, en lille kat vil også lege! Kan vi løbe og hoppe med bolden? Ja, vi kan! Det er en god leg.",
    questions: [
      {
        question: "Hvilken farve har Pikachus bold?",
        options: ["Blå", "Rød", "Grøn"],
        answerIndex: 1,
      },
      {
        question: "Hvem vil også gerne lege med bolden?",
        options: ["En lille kat", "En stor fisk", "En glad fugl"],
        answerIndex: 0,
      },
    ],
  },
  {
    id: "kanto-2",
    title: "Den trætte Bulbasaur",
    regionId: "kanto",
    pokemon: "Bulbasaur",
    emoji: "🌿",
    text: "Bulbasaur er træt efter en lang dag i skolen. Solen går ned, og det er tid til at sove. Bulbasaur går hen til sit træ. Min lille hund og min kat sover også. Godnat Bulbasaur, sov godt!",
    questions: [
      {
        question: "Hvorfor er Bulbasaur træt?",
        options: ["Efter en svømmetur", "Efter en lang dag i skolen", "Efter at have bagt brød"],
        answerIndex: 1,
      },
      {
        question: "Hvor går Bulbasaur hen for at sove?",
        options: ["Hen til sit træ", "Ind i en bil", "Op på en bold"],
        answerIndex: 0,
      },
    ],
  },
  {
    id: "kanto-3",
    title: "Ord-toget på tur",
    regionId: "kanto",
    pokemon: "Charmander",
    emoji: "🔥",
    text: "Vi skal køre med et tog i dag. Toget er stort og blåt. Kan du se, hvem der sidder i toget? Det er Charmander! Charmander vil gerne have mad og mælk. Vi spiser sammen og er glade.",
    questions: [
      {
        question: "Hvordan ser toget ud?",
        options: ["Lille og gult", "Stort og blåt", "Højt og lilla"],
        answerIndex: 1,
      },
      {
        question: "Hvad vil Charmander gerne have?",
        options: ["Is og kage", "Mad og mælk", "Sne og vand"],
        answerIndex: 1,
      },
    ],
  },

  // ── LEVEL 2: JOHTO ──
  {
    id: "johto-1",
    title: "En god sommerdag",
    regionId: "johto",
    pokemon: "Cyndaquil",
    emoji: "🔥",
    text: "Cyndaquil står ude i en stor have. Han vil gerne køre på sin cykel. Snart kommer lille Togepi med en chokolade og et lille æble. De spiser mad og leger. Det er en god sommerdag.",
    questions: [
      {
        question: "Hvad vil Cyndaquil gerne køre på?",
        options: ["Sin cykel", "En raket", "Et skib"],
        answerIndex: 0,
      },
      {
        question: "Hvad har Togepi med til Cyndaquil?",
        options: ["En banan og en pære", "En chokolade og et lille æble", "Et glas vand og brød"],
        answerIndex: 1,
      },
    ],
  },
  {
    id: "johto-2",
    title: "Bjørnen i skoven",
    regionId: "johto",
    pokemon: "Chikorita",
    emoji: "🍃",
    text: "Chikorita går en tur i en eventyrskov. Der er lidt mørkt, for det er nat. Nu ser Chikorita en bjørn! Men den lille bjørn er træt og vil sove. Så de siger pænt godnat.",
    questions: [
      {
        question: "Hvorfor er der lidt mørkt i skoven?",
        options: ["Fordi det sneer", "Fordi det er nat", "Fordi der er en mur"],
        answerIndex: 1,
      },
      {
        question: "Hvad vil den lille bjørn gerne?",
        options: ["Den vil sove", "Den vil cykle", "Den vil svømme"],
        answerIndex: 0,
      },
    ],
  },
  {
    id: "johto-3",
    title: "Mælk på trappen",
    regionId: "johto",
    pokemon: "Togepi",
    emoji: "🥚",
    text: "Togepi sidder stille på trappen. Togepi har en flot krystal i sin hånd. Den lyser pænt i den varme aften. Nu kommer mormor ud fra køkkenet. Hun har lidt varm mælk med til Togepi.",
    questions: [
      {
        question: "Hvad holder Togepi i sin hånd?",
        options: ["En flot krystal", "En gul stjerne", "En rød bold"],
        answerIndex: 0,
      },
      {
        question: "Hvem kommer ud fra køkkenet med varm mælk?",
        options: ["Farfar", "Mormor", "Onkel"],
        answerIndex: 1,
      },
    ],
  },

  // ── LEVEL 3: HOENN ──
  {
    id: "hoenn-1",
    title: "Mudkips flyverejse",
    regionId: "hoenn",
    pokemon: "Mudkip",
    emoji: "💧",
    text: "Mudkip skal ud at rejse med en stor flyvemaskine i januar. Mudkip er meget spændt, men også lidt bekymret. I lufthavnen kigger Mudkip på en flot regnbue på himlen. Det er en spændende historie!",
    questions: [
      {
        question: "Hvilken måned skal Mudkip ud at rejse?",
        options: ["I december", "I januar", "I februar"],
        answerIndex: 1,
      },
      {
        question: "Hvad ser Mudkip på himlen i lufthavnen?",
        options: ["En komet", "En flot regnbue", "Et tordenvejr"],
        answerIndex: 1,
      },
    ],
  },
  {
    id: "hoenn-2",
    title: "Den nysgerrige skildpadde",
    regionId: "hoenn",
    pokemon: "Squirtle",
    emoji: "🐢",
    text: "En nysgerrig skildpadde sidder på en sofa og ser fjernsyn. Pludselig ser den en flot sommerfugl flyve ind fra haven. Skildpadden er stolt, fordi den kan fange en chokolade fra køleskabet selv. Det var fantastisk!",
    questions: [
      {
        question: "Hvad flyver pludselig ind fra haven?",
        options: ["En flagermus", "En flot sommerfugl", "En kænguru"],
        answerIndex: 1,
      },
      {
        question: "Hvor henter skildpadden chokoladen?",
        options: ["Fra køleskabet", "Fra skrivebordet", "Fra sofaen"],
        answerIndex: 0,
      },
    ],
  },
  {
    id: "hoenn-3",
    title: "Astronauten Mudkip",
    regionId: "hoenn",
    pokemon: "Rayquaza",
    emoji: "🐉",
    text: "Om mandagen drømte Mudkip om at være astronaut på en ny planet. Mudkip vil gerne flyve op til stjernerne og mælkevejen. Det kræver stor koncentration at styre et rumskib, men Mudkip er lykkelig.",
    questions: [
      {
        question: "Hvilken ugedag drømte Mudkip om at være astronaut?",
        options: ["Om fredagen", "Om søndagen", "Om mandagen"],
        answerIndex: 2,
      },
      {
        question: "Hvad kræver det at styre et rumskib?",
        options: ["Stor koncentration", "En gummistøvle", "En traktor"],
        answerIndex: 0,
      },
    ],
  },

  // ── LEVEL 4: SINNOH ──
  {
    id: "sinnoh-1",
    title: "Piplups fødselsdag",
    regionId: "sinnoh",
    pokemon: "Piplup",
    emoji: "🐧",
    text: "I dag har Piplup fødselsdag! Der er stor spænding, og Piplup har pakket sin nye skoletaske og drikkedunk. Vennerne leger skattejagt på en legeplads. Pludselig begynder det at sne, og de bygger en snemand. Det var en vidunderlig dag!",
    questions: [
      {
        question: "Hvad leger vennerne på legepladsen?",
        options: ["Fodbold", "Skattejagt", "Gemmeleg"],
        answerIndex: 1,
      },
      {
        question: "Hvad bygger de, da det begynder at sne?",
        options: ["Et sandslot", "En snemand", "En slædebakke"],
        answerIndex: 1,
      },
    ],
  },
  {
    id: "sinnoh-2",
    title: "Det store mesterskab",
    regionId: "sinnoh",
    pokemon: "Lucario",
    emoji: "🐺",
    text: "Piplup deltager i et mesterskab i holdsport. Det er en stor udfordring, og Piplup skal løbe lynhurtigt. Piplup viser stor tålmodighed og stædighed. Efter en langvarig kamp vinder Piplup en flot guldmedalje og en stor pokal! Piplup er nu en ægte champion.",
    questions: [
      {
        question: "Hvilke to styrker viser Piplup under kampen?",
        options: ["Tålmodighed og stædighed", "Surhed og træthed", "Håbløshed og frygt"],
        answerIndex: 0,
      },
      {
        question: "Hvad vinder Piplup til sidst?",
        options: ["En sølvmedalje", "En guldmedalje og en stor pokal", "En strandbold"],
        answerIndex: 1,
      },
    ],
  },
  {
    id: "sinnoh-3",
    title: "Sommerferie i sandet",
    regionId: "sinnoh",
    pokemon: "Garchomp",
    emoji: "🦈",
    text: "Piplup holder sommerferie på stranden. Piplup har sin badedragt på og sidder i en strandstol. Med en vandslange bygger Piplup store sandslotte i sandet. Uheldigvis kom en krabbe og kiggede nysgerrigt. Piplup besluttede at dele sin madpakke med den.",
    questions: [
      {
        question: "Hvad bygger Piplup med vandslangen?",
        options: ["Store sandslotte", "En snemand", "Et skoleskema"],
        answerIndex: 0,
      },
      {
        question: "Hvad beslutter Piplup at gøre, da krabben kommer?",
        options: ["At løbe væk", "At dele sin madpakke med den", "At tage hjem"],
        answerIndex: 1,
      },
    ],
  },
];
