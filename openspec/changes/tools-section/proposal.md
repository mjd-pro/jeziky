## Why

Learners already use outside reference tools: Fran (fran.si) for Slovenian, the Internetová jazyková příručka for
Czech, learner's dictionaries for English. Matic wants a Tools section that lists them, lets people add their own,
and later brings their data into the app where licences allow.

## What Changes

- New **Tools** section (in Library): reference tools for the course's target and source languages, grouped by
  language, each with a short description.
- **Look up**: on a word card (after the answer) and in the Library, a "Look up" button opens the chosen tool with
  that word, in the system browser.
- **Own tools**: a person can add a tool with a name, a language and an address containing `{q}` for the word.
  Own tools sync like other person data.
- **Privacy**: before the first look-up in a tool, the app says that the word is sent to that site and the page opens
  in the browser. No tool is contacted in the background.
- **Later (not in this change)**: use open data offline where the licence allows, e.g. Sloleks (Slovenian word forms,
  CC BY-SA) to fill `forms`, Wiktionary-based data for English. Live data from sites is not fetched without a licence
  and a disclosure.

## Built-in tools (addresses to verify while building)

| Language | Tool | Look-up address |
|---|---|---|
| sl | Fran (ZRC SAZU dictionaries, SSKJ, Pravopis) | https://fran.si/iskanje?View=1&Query={q} |
| sl | Termania | to verify |
| cs | Internetová jazyková příručka (ÚJČ AV ČR) | https://prirucka.ujc.cas.cz/?slovo={q} |
| cs | Slovník současné češtiny / ASSČ | to verify |
| cs ↔ en | Seznam Slovník | https://slovnik.seznam.cz/preklad/cesky_anglicky/{q} |
| en | Cambridge Dictionary | https://dictionary.cambridge.org/dictionary/english/{q} |
| en | Oxford Learner's Dictionaries | https://www.oxfordlearnersdictionaries.com/search/english/?q={q} |
| all | Forvo (pronunciation) | https://forvo.com/word/{q}/ |

## Impact

New `src/tools/` (registry, URL building), Library and Cards UI, i18n strings in cs/sl/en, a `tool:<id>` doc type
in sync. No change to progress data.
