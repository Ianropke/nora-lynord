# 🧪 TEST_PLAN.md — Noras Lynord Quality Assurance & Test Architecture

> **Applikation:** Noras Lynord & Læringsunivers  
> **Målgruppe:** Nora (2. klasse / 7–8 år)  
> **Status:** 🟢 Hardened & Production Verified  
> **Test Frameworks:** Vitest 4.x, React Testing Library, Playwright E2E, TSX Data Validator CLI.

---

## 📑 Test-Oversigt & Status-Matrix

| Testområde | Dækning & Mønstre | Automatiseret | Status |
| :--- | :--- | :---: | :---: |
| **Persistens & Schema Validation** | Versioneret payload (`version: 1`), `validateProgress()`, `parseProgress()`, legacy payload migrering, sanity af stjerner (>= 0), bounding af rute-ID'er (`1..MAX_WORLD_ID`), deduplikering, fallback ved korrupt JSON, storage quota resilience. | ✅ Vitest | 🟢 IMPLEMENTERET |
| **Belønnings-Idempotens** | Idempotente kald for ruter, historier, matematik-quizzes, gangetabeller og hop-tælling (10x gentagede kald bekræftet). Gentagne kald giver ikke stjerner to gange. Max world ID låser ikke ueksisterende ruter op. | ✅ Vitest | 🟢 IMPLEMENTERET |
| **Audio-infrastruktur & Fallbacks** | Centraliseret `useAudio.ts` med `unlockAudio()`, generation-token (`playbackId`), dansk translitteration (`æ->ae`, `ø->oe`, `å->aa`), TTS fallback via Web Speech API, stop & oprydning. | ✅ Vitest | 🟢 IMPLEMENTERET |
| **Spil-logik & Børne-UX** | Interaktiv samling, bogstavbygning i `SpellWordGame`, rystefeedback ved fejl, guard mod dobbeltkomplettering (`completionHandledRef`), injicerbar `shuffle()` RNG. | ✅ Vitest | 🟢 IMPLEMENTERET |
| **Datavalidering & Audio-Asset Tjek** | CLI-script `npm run validate:data`: 480 unikke ord, 48 ruter, 8 matematik-regioner, 24 quizzes, 12 historier, krydsrefereret med `public/audio/*.mp3` samt forældreløse lydfiler. | ✅ TSX CLI | 🟢 IMPLEMENTERET |
| **PWA & Offline Support** | Service Worker (`public/sw.js`) oprettet og registreret i `main.tsx`. Cache-first for statiske aktiver og lydfiler. | ✅ Service Worker | 🟢 IMPLEMENTERET |
| **Tilgængelighed & Reduced Motion** | Touch targets >= 52px, højkontrast farver, `@media (prefers-reduced-motion: reduce)` til dæmpning af animationer for følsomme brugere. | ✅ CSS | 🟢 IMPLEMENTERET |
| **End-to-End Smoke Suite** | Playwright E2E rute-gennemgang og visual QA audit script (`e2e/smoke.spec.ts`). | ✅ Playwright | 🟢 IMPLEMENTERET |

---

## 🛠️ Kvalitetsporte & Kommandokørsel

Alle fire kvalitetsporte kan afvikles fra kommandolinjen:

```bash
# 1. Byg TypeScript & Vite bundlertjek
npm run build

# 2. Afvikl alle Vitest enheds- og integrationstests
npm run test:run

# 3. Kør datamodel- og audio-asset validering
npm run validate:data

# 4. Generer dækningsrapport
npm run test:coverage
```

---

## 🔬 Testkatalog & Automatiserede Scenarier

### 1. `useProgress.test.ts` (19 Scenarier)
- `initializes with default state`: Verificerer at første kørsel giver `unlockedWorlds: [1]` og `stars: 0`.
- `handles legacy un-wrapped flat JSON storage structures`: Migrerer ældre u-versionerede JSON-payloads uden tab.
- `is idempotent when completing the same world 10 times repeatedly`: Gentagne `completeWorld(1)` (op til 10 gange) giver kun stjerner én gang.
- `does not unlock World 49 when World 48 is completed`: Grænseværdi `MAX_WORLD_ID` håndteres uden overflow.
- `is idempotent for stories, math quizzes, and multiplication tables`: Verificeret at alle rewards er 100% idempotente.
- `sanitizes corrupted JSON and negative/non-finite stars`: Gendanner sikker tilstand uden app-crash.
- `resets progress cleanly`: Nulstiller stjerner og gennemførte opgaver.

### 2. `useAudio.test.ts` (8 Scenarier)
- `transliterates Danish characters æ, ø, å correctly`: Modtager `træ` ➔ `trae`, `øje` ➔ `oeje`, `hår` ➔ `haar`.
- `lowercases and replaces special characters`: `Pallet Town!` ➔ `pallet-town`.
- `plays audio safely & falls back to TTS`: Afbryder forældede generationstokens ved ny afspilning.
- `suppresses stale callbacks when new playback or stopAudio is triggered`: Forhindrer forældede callbacks fra uafmonterede komponenter.

### 3. `dataValidation.test.ts` (6 Scenarier)
- Beviser at alle 480 ord på tværs af de 48 ruter er 100% unikke uden dubletter.
- Beviser at alle 8 matematikniveauer og 24 quizzes opfylder datastrukturkontrakten.

---

*Dette dokument beskriver den NUVÆRENDE implementerede testarkitektur og er 100% i overensstemmelse med koden.*
