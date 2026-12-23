# Jezik — content pack spec (v1)

Jezik is a language-learning app (daily practice, spaced repetition, light gamification).
A **pack** = one language pair. First pack: `cs-sl` = a **Czech native speaker learning Slovenian**.
All explanations, instructions, hints and translations are in **Czech**; all target-language material is
in **standard Slovenian (knjižna slovenščina)**. Colloquial forms may appear only as clearly labelled notes.

Audience: an adult Czech native speaker living in Slovenia (Gorenjska). She wants practical, real-life
language, not Duolingo-style silly sentences. The two languages are close, so the most valuable content is:

- **false friends** (look alike, mean something different),
- **systematic sound correspondences** (CZ h ↔ SL g: hlava/glava, hora/gora; CZ ou/u ↔ SL u/o; CZ ř ↔ SL r …),
- **grammar that differs** from Czech: the **dual** (dvojina), past tense always with auxiliary
  (*on je bil* vs CZ *byl*), future *bom + deležnik na -l*, the question particle *ali*, negated *biti* (*nisem, ni*),
  genitive of negation, clitic word order, *rad* + verb, etc.

Each grammar note should explicitly compare with Czech where useful ("Na rozdíl od češtiny …").

## Accuracy rules (important)

- Every Slovenian form must be correct standard Slovenian. If you are not sure of a form, **leave the item out**.
- Do not invent false friends. Only include a `ff` entry if the Czech word really exists and really means
  something different. Typical genuine ones: *stol* (SL židle / CZ stůl = miza), *miza* (stůl / CZ mísa),
  *les* (dřevo / CZ les = gozd), *drevo* (strom / CZ dřevo = les), *leto* (rok / CZ léto = poletje),
  *obraz* (obličej / CZ obraz = slika), *otrok* (dítě / CZ otrok), *brati* (číst / CZ brát = jemati),
  *počasi* (pomalu / CZ počasí = vreme), *zahod* (západ / CZ záchod = stranišče), *hvala* (díky / CZ chvála),
  *starost* (věk / CZ starost = skrb), *grd* (ošklivý / CZ hrdý), *lepši* (krásnější / CZ lepší = boljši),
  *včasih* (někdy / CZ včas = pravočasno), *ali* (nebo; tázací částice / CZ ale = ampak),
  *že* (už / CZ že = da), *ja* (ano, hovorově / CZ já = jaz), *obrazec* (formulář / CZ obrázek), *kruh* (chléb / CZ kruh = krog), *oprostite* (promiňte / CZ oprostit = osvoboditi), *jutri* (zítra; vs *jutro* = ráno).
  Verify each one mentally before including it.
- Czech must also be natural, correct Czech with diacritics.
- Use UTF-8 with proper diacritics (č, š, ž; ě, ř, ů, ý …).

## File format

One JSON file per unit: `app/src/packs/cs-sl/units/<unitId>.json`. Must be valid JSON (no comments,
no trailing commas). Shape:

```json
{
  "id": "a1-01",
  "level": "A1",
  "order": 1,
  "title": { "t": "Pozdravi in predstavitev", "s": "Pozdravy a představení" },
  "intro": "Krátký úvod v češtině (1–3 věty): co se v lekci naučíš a proč.",
  "items": [ ITEM, ... ],
  "grammar": [ GRAMMAR, ... ],
  "reading": [ READING, ... ],
  "speaking": [ SPEAKING, ... ]
}
```

### ITEM (vocabulary / phrase card — these go into spaced repetition)

```json
{
  "id": "a1-01-001",
  "kind": "word",            // "word" | "phrase"
  "t": "dober dan",          // Slovenian (lemma; nouns nom. sg.; verbs infinitive; adjectives m. sg.)
  "s": "dobrý den",          // Czech meaning(s); several separated by ", "
  "pos": "phrase",           // noun | verb | adj | adv | pron | num | prep | conj | part | interj | phrase
  "g": "m",                  // nouns only: m | f | n  (pl. tantum: "pl")
  "forms": "brat, brata",    // optional: key forms. nouns: "nom, gen" when useful;
                             //   verbs: "delati, delam" (inf, 1sg present) ALWAYS for verbs;
                             //   adjectives: "lep, lepa, lepo"
  "alt": ["zdravo"],         // optional: other Slovenian answers accepted when typing
  "n": "Krátká poznámka v češtině (volitelné).",
  "ex": { "t": "Dober dan, gospa Novak!", "s": "Dobrý den, paní Nováková!" },
  "ff": { "cs": "stůl", "cs_means": "miza" },   // ONLY for real false friends: the similar-looking Czech word
                                               //   and the correct Slovenian word for what the Czech word means
  "tags": ["greeting"]
}
```

- `id`: `<unitId>-<3-digit number>`, unique.
- Every item should have an `ex` example sentence (short, natural, level-appropriate) unless it is itself a phrase.
- Mix: ~70 % words, ~30 % useful phrases/chunks. Prefer high-frequency, real-life vocabulary.

### GRAMMAR (short explanation + drills)

```json
{
  "id": "a1-01-g1",
  "title": "Sloveso biti (být)",
  "body": [
    { "p": "Odstavec v češtině. Lze použít **tučné** zvýraznění." },
    { "table": [["", "ednina", "dvojina", "množina"], ["1.", "sem", "sva", "smo"], ["2.", "si", "sta", "ste"], ["3.", "je", "sta", "so"]] },
    { "ex": [["Jaz sem Kaja.", "Já jsem Kaja."], ["Midva sva doma.", "My dva jsme doma."]] },
    { "tip": "Rozdíl oproti češtině: …" }
  ],
  "drills": [ DRILL, ... ]     // 6–8 drills
}
```

DRILL kinds:

```json
{ "id": "a1-01-g1-d1", "kind": "choice", "prompt": "Jaz ___ iz Češke.", "cs": "Já jsem z Česka.",
  "options": ["sem", "si", "je"], "answer": 0, "explain": "1. osoba jednotného čísla: sem." }

{ "id": "a1-01-g1-d2", "kind": "fill", "prompt": "Midva ___ doma.", "cs": "My dva jsme doma.",
  "answers": ["sva"], "explain": "Duál, 1. osoba: sva." }

{ "id": "a1-01-g1-d3", "kind": "order", "words": ["sem", "Jaz", "Kaja"], "answer": "Jaz sem Kaja",
  "cs": "Já jsem Kaja." }
```

- `prompt` uses exactly one `___` gap (choice/fill). `answers` lists all accepted strings (lower-case ok).
- `explain` (Czech) is shown after answering.

### READING (graded text with comprehension)

```json
{
  "id": "a1-01-r1",
  "title": "Nova soseda",
  "text": "Slovenian text. A1: 50–100 words. A2: 100–180 words. Natural, set in Slovenia (Radovljica, Bled, Kranj, Ljubljana …).",
  "glossary": [ { "t": "soseda", "s": "sousedka" } ],
  "questions": [ { "q": "Od kod je Petra?", "options": ["Iz Kranja", "Iz Prage", "Iz Bleda"], "answer": 1 } ],
  "translation": "Plný český překlad (zobrazí se na vyžádání)."
}
```

3–4 questions per text, questions in Slovenian.

### SPEAKING (production prompt — learner speaks/records or writes)

```json
{
  "id": "a1-01-s1",
  "task": "Představ se: jméno, odkud jsi, kde bydlíš a čím se živíš. (4–5 vět)",
  "useful": ["Ime mi je …", "Sem iz …", "Živim v …"],
  "model": "Dober dan! Ime mi je Kaja. Sem iz Češke, iz Brna. Živim v Radovljici. Sem …"
}
```

## Per-unit quantities

- items: 36–44 when written; 28–44 after removing words already taught in an earlier unit (`scripts/dedupe-pack.mjs`)
- grammar: exactly the 2 assigned topics, each 6–8 drills, mix of all three drill kinds
- reading: 2 texts (one may be a dialogue — then use "A: … \n B: …" lines with `\n`)
- speaking: 3 prompts

## Level guidance

- A1: present tense, very common words, short sentences. No past/future in A1 texts except fixed phrases.
- A2: past and future appear; texts about routines, travel, shopping, health, offices; slightly longer sentences.
