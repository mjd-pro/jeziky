# Jeziky courses, v0.2 curriculum

Three courses share one theme order, so a family learning different pairs talks about the same things in the same
week. Format: `docs/CONTENT-SPEC.md`. Check every unit with `node scripts/validate-pack.mjs <pack>`.

| Pack | Learner | Explanations in | Target | Texts set in |
|---|---|---|---|---|
| `cs-sl` | Czech speaker | Czech | standard Slovenian | Slovenia |
| `cs-en` | Czech speaker | Czech | English (British spelling and usage) | England, Scotland, Ireland, or Czechs abroad |
| `en-cs` | English speaker | English | standard Czech (spisovná čeština; common colloquial forms only as notes) | Czech Republic |

Field names in the JSON stay as in cs-sl: `t` = target language, `s` = learner's language, drill `cs` = the
sentence in the learner's language, `ff.cs` = the look-alike word in the learner's language, `ff.cs_means` = the
target-language word for what that look-alike really means. `translation` is in the learner's language.

## Themes and grammar, A1–A2

| Unit | Theme | cs-en grammar (English for Czechs) | en-cs grammar (Czech for English speakers) |
|---|---|---|---|
| a1-01 | Greetings, introductions | to be (am/is/are), negatives, questions · subject pronouns, a/an | Czech sounds and spelling (háček, čárka, ě, ř, ů) · být in the present, ne- |
| a1-02 | Numbers, time, calendar | plurals (-s, irregular) · question words; at/on/in with time | numbers and noun forms (1 koruna, 2 koruny, 5 korun) · question words, yes/no questions |
| a1-03 | Family, people | possessive adjectives, 's · have got / has got | gender (m. animate / inanimate, f, n) · possessives můj, tvůj, náš, váš |
| a1-04 | Food, drink | present simple (I/you/we/they) · countable/uncountable, some/any | present tense classes (-á-, -í-, -e-) · accusative singular |
| a1-05 | Home | there is / there are · prepositions of place | locative with v / na (Kde?) · mít / nemít |
| a1-06 | Town, directions | imperative · object pronouns (me, him, her, us, them) | kde × kam (locative × accusative) · imperative basics |
| a1-07 | My day | present simple he/she/it, do/does · adverbs of frequency | reflexive se / si, clitics in second position · modals muset, moct, chtít, smět, umět |
| a1-08 | Clothes, colours | present continuous · this/that/these/those | adjective agreement (hard / soft) · ten, ta, to |
| a1-09 | Weather, seasons | it + weather, impersonal it · like/love/hate + -ing | impersonal sentences (Prší. Je zima.) · time phrases (v pondělí, v zimě, v pět hodin) |
| a1-10 | Body, how you feel | can / can't · feel + adjective, have got a cold / a headache | short pronouns (bolí mě, je mi zima) · rád + verb, líbí se mi |
| a2-01 | Yesterday | past simple of be (was/were) · past simple regular / irregular | past tense (byl jsem, dělal) · negation and questions in the past |
| a2-02 | Plans, future | going to · will × going to | future (budu + infinitive, perfective present) · aspect (psát / napsat) |
| a2-03 | Travel | past simple questions, did / didn't · by bus, on foot, in / on (transport) | instrumental (s, autem, vlakem) · genitive prepositions z, do, od, bez, u, vedle |
| a2-04 | Work, school | present perfect with ever / never · articles a / the / zero | genitive singular and plural · professions and feminine forms |
| a2-05 | Free time | like × would like · verb + -ing × to-infinitive | dative (komu? čemu?) · líbit se, chutnat, hodit se |
| a2-06 | Shops, market | comparatives, superlatives · much / many / a lot of, how much / how many | comparative, superlative · quantities with the genitive (kilo jablek) |
| a2-07 | At the doctor | should / shouldn't · must × have to | conditional (bych, bys …) · ať and mám …? |
| a2-08 | Nature, the country | present perfect × past simple · past continuous | plural of nouns in the main cases · jít / chodit, jet / jezdit |
| a2-09 | Feelings, opinions | because, so, when, if (first conditional) · who / which / that | že, protože, když, jestli · který |
| a2-10 | Offices, forms | polite requests (Could you …, Would you mind …) · some- / any- / no- / every- | vykání and politeness · někdo / nikdo / nic, double negation |

cs-en may reuse the Czech side of the matching cs-sl unit (`s`, `ex.s`) as a starting word list, but every English
item, example and note must be natural English and fit the learner. Czech–English false friends that really exist
(e.g. aktuální / actual, eventuálně / eventually, sympatický / sympathetic, kontrola / control, fabrika / fabric,
gymnázium / gymnasium, prezervativ / preservative, citlivý / sensible, chef / šéf) go in `ff`.
Verify each one; leave out what is uncertain.

## B1 (all three packs)

Themes: b1-01 Stories and memories · b1-02 Media and news · b1-03 Work and job hunting · b1-04 Health and
lifestyle · b1-05 Housing and neighbours · b1-06 Environment · b1-07 Culture and traditions · b1-08 Relationships ·
b1-09 Money and services (bank, insurance, complaints) · b1-10 Learning and the future.

Grammar, two topics per unit, in this order:

- **cs-sl:** aspect in depth · passive (je bil zgrajen, se gradi) · indirect speech · past conditional (bi bil
  naredil) · deležniki (-joč, -ši) and verbal nouns · supine (grem spat) · motion verbs iti / hoditi, peljati /
  voziti · declension of numerals · the dual in all cases · svoj · ki × kateri · čeprav, zato, tako da, ko bi ·
  word formation (-ost, -nik, -ica) · genitive plural specials (ljudi, oči, ušes) · nikoli ne, nihče ne (double
  negation) · the future perfect-ish bom + -l in time clauses · polite and formal registers in writing ·
  reported questions with ali / če · adverbs from adjectives · prepositions with three cases (za, pred, med, nad, pod).
- **cs-en:** past perfect · used to · second conditional · present perfect continuous · passive (present, past) ·
  reported speech (statements) · reported questions · relative clauses (defining / non-defining) · modals of
  deduction (must, might, can't) · will / might for predictions · verb + preposition · phrasal verbs (everyday) ·
  so / such, too / enough · gerunds and infinitives (advanced) · question tags · third conditional (intro) ·
  wish / if only (intro) · articles with places and institutions · get (meanings) · linking words (although,
  however, despite).
- **en-cs:** aspect in depth · motion verbs with prefixes (přijít, odejít, vejít) · passive (je postaven, staví se)
  · indirect speech · past conditional (byl bych udělal, intro) · all seven cases review: vocative · instrumental
  plural · locative plural · dative plural · declension of numerals · svůj · který / jenž (recognition only) ·
  aby clauses · čím … tím · word formation (-ost, -ník, -ka) · double negation (nikdy nic) · verbs with the genitive
  (bát se, zeptat se) · colloquial Czech for recognition (-ej-, -ý > -ej, plural -ma) · reported questions with
  jestli / zda · adverbs from adjectives.

B1 texts: 180–260 words; past, future, conditional all allowed; one text per unit may be an e-mail, a notice or a
short article.
