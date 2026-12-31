# Noah

Noah is a digitization of _Webster's Revised Unabridged Dictionary_ in its 1913 printing. The dictionary is stored as one JSON record per entry in [`src/dict.jsonl`](src/dict.jsonl), about 101,000 entries in all. From that file we build [a website](https://noah.barnsworthburning.net) and a native dictionary for macOS.

Free electronic copies of this dictionary have circulated since the 1990s. Volunteers typed them by hand, and they left out most pronunciations and nearly all of the pictures. They also contain typing errors, damaged characters, and later rewrites mixed in with the printed text. Noah starts from those copies and corrects them against scans of the printed pages.

Every word also has a page of its own, such as [_Isobar_](https://noah.barnsworthburning.net/entry/isobar), which search engines can find and a shared link can show with a picture. In Chrome, Edge, and Firefox on a computer, a button in the sidebar opens the word in view in a small window that floats over your other windows. Press / or ⌘K to look up a word, even if you aren't sure how to spell it, and ⌘F to search the full text of the entries (Ctrl instead of ⌘ outside of macOS). When few entries contain what you type, ⌘F also lists the words nearest in meaning, so that "beekeeping" finds _Apiary_ and "someone who walks in their sleep" finds _Somnambulist_. Every search finds the other forms of a word too, such as _Wolf_ for "wolves". Put words in quotation marks to find them only as you type them, and in that order. Press C to copy the word in view as Markdown, or Shift+C to copy it as a picture. Press Shift+B to bookmark it. Press R to open a random entry, or a random one of your bookmarks, the illustrations or any other list that you are looking at.

The [releases](https://github.com/Aias/noah/releases) have the macOS dictionary, the entries, and the database as downloads. The [changelog](CHANGELOG.md) says what is new in each version.

## Sources

The dictionary was printed for more than twenty years from largely the same plates. No open scan of the 1913 printing is known, so we read the closest printings that are open and compare them with the typed text of 1913.

| Source                                                                                                                              | Use                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1913 text, typed by volunteers for [Project Gutenberg](https://www.gutenberg.org/ebooks/660) and [GCIDE](https://gcide.gnu.org.ua/) | The starting text of every entry                                    |
| [1907 printing](https://archive.org/details/webstersinternat01webs), A to Myzostomata                                               | Page reading for the first half                                     |
| [1895 printing](https://archive.org/details/webstersinternat02websuoft), N to Z                                                     | Page reading for the second half                                    |
| [1898 printing](https://archive.org/details/webstersinternat00port), complete                                                       | Second witness for the whole alphabet, enlarged crops, and pictures |
| [_New International_, 1915](https://archive.org/details/bwb_O8-DDQ-914), a different edition                                        | A few Greek words and entries from the 1913 Supplement              |

When the printings differ, we follow the 1913 wording if the typed text establishes it. Otherwise we follow the 1907 printing where we have it. [`dictionary-printing-variants.jsonl`](reports/dictionary-printing-variants.jsonl) lists the differences we have settled this way.

## Method

AI models read the pages, scripts compare their readings with the dictionary, and a person decides the editorial questions.

1. **Read the page.** Two models each transcribe a page image without seeing our text or each other's reading.
2. **Compare.** A script lines up the readings with the entry word by word and lists the differences.
3. **Settle each difference.** We correct the entry when the readings agree and a second printing confirms them. For a doubtful letter or accent, other models read an enlarged crop. If the page is still unclear, the entry stays as it is and the question goes to the [list of open questions](reports/dictionary-audit-holds.jsonl).
4. **Record the evidence.** Each batch adds a ledger to [`reports/`](reports) with its corrections, and usually the readings and the page behind them.

Pronunciations are read separately, because their small marks are easy to confuse. The stress marks and vowel marks follow the page.

Pictures are cut from the 1898 scan, or from the 1907 or 1895 scan where the 1898 page is worn or clogged with ink. An image model marks which parts of the page belong to the drawing, and we keep only the dots of the scan. Nothing is redrawn or sharpened. A second model compares each picture with its page, checks its caption and entry, and writes a description for screen readers. [`dictionary-pictures.jsonl`](reports/dictionary-pictures.jsonl) gives the page and position of every picture.

### Sources of one entry

[`src/sources.jsonl`](src/sources.jsonl) says where each entry comes from. This is the line for _Isobar_, spread out to be easier to read:

```json
{
  "key": "Isobar",
  "text": ["1913 text"],
  "readIn": { "1907": [791] },
  "pronunciations": [
    {
      "readIn": { "1898": [791], "1907": [791] },
      "rows": ["pronunciation-10/Isobar#1", "pronunciation-third-reading/Isobar#1"]
    }
  ],
  "corrections": [
    {
      "readIn": { "1898": [791], "1907": [791] },
      "rows": ["page-reading-10/Isobar-9c96057de8"]
    }
  ]
}
```

- **`text`** names the electronic text: the 1913 text, the 1913 Supplement text, GCIDE for words added later, or Noah for a part of speech that we added.
- **`readIn`** gives each printing that we read and the printed pages in it. An entry without it is one we did not find on any page we have. Besides the printings above, a few rows name the 1890 printing, the 1900 Supplement, the 1914 London printing, or Liddell and Scott's Greek lexicon. An empty list means that we have no page number for that source, and `null` means that we cannot trace the correction to a source, usually because it follows a general rule.
- **`rows`** names the ledger in [`reports/`](reports) and the row in it. `page-reading-10/Isobar-9c96057de8` is that row of `dictionary-audit-page-reading-10.jsonl`, with the old and new text.
- **`pictures`** lists the pictures of the entry, each with its printing and page.

`bun run build:sources` writes the file again from the dictionary and the ledgers, and a test fails when they disagree.

### Text from after 1913

GCIDE added definitions, notes, and examples after 1913. We keep them in place. The website and the macOS dictionary put them between small corner marks. [`dictionary-later-additions.jsonl`](reports/dictionary-later-additions.jsonl) lists each addition with its origin, so the printed text can be separated from the rest. The same list covers the 1913 Supplement.

The book prints no part of speech at most headings of two or more words, such as _Daddy longlegs_, and at most prefixes and suffixes. We add one, between the same corner marks. Its category in the list is `noah-editor`.

Readers who want only the printed text can turn on Purist mode in the account menu. `bun run build:db` leaves out the marked additions, and the entries and spellings that contain nothing else, and writes what is left to a second database, `dictionary-1913.db`. The thesaurus of this mode is also without the words under "Nearest" and "Cf.", which [a model chose](#synonyms). The API and the pages for search engines always have the whole text.

### Synonyms

The thesaurus gathers synonyms and opposites for each headword. `bun run build:db` puts them together from these sources, in this order:

1. **The dictionary.** We take the words in its lists of synonyms, such as "Syn. — Lucky; fortunate", and the words that a definition gives as its meaning, such as "bold; courageous; daring". Each link also works in the other direction, so _halcyon_ is listed under _Happy_ because one of the meanings of _Halcyon_ is "happy". Such a word stands with the subject of that meaning, and with its number unless it is the first: _Ship_ lists "_Naut._ bottom (8)", and the link opens there. About 61,000 headwords have synonyms from the dictionary.
2. **Two books of the same period.** [`src/soule.jsonl`](src/soule.jsonl) is Richard Soule's [_Dictionary of English Synonymes_](https://www.gutenberg.org/ebooks/38390) of 1871, and [`src/ordway.jsonl`](src/ordway.jsonl) is Edith B. Ordway's [_Synonyms and Antonyms_](https://www.gutenberg.org/ebooks/73237) of 1913, which gives most of the opposites. Both are in the public domain. The words that only they give follow the author's name.
3. **The nearest words in meaning.** When a headword has fewer than three synonyms from the books, we add other headwords under "Nearest". When it still has none, we list related words under "Cf.", such as other fishes under _Hapuku_.

A model chose the words in the last group, and they are all headwords of the dictionary. We compared the definitions with an embedding model (`bge-base-en-v1.5`), and a second model (Jev) judged whether each of the closest twelve could replace the headword or was only related to it. It also found words that a definition mentions without meaning the same, which we leave out. [`src/judged.jsonl`](src/judged.jsonl) has its answers, so building the thesaurus doesn't run a model.

### Missing text

A few places cannot be read in any page we have. We mark them with `data-missing` in the entry instead of guessing.

The full editorial rules are in the [audit guide](.agents/skills/dictionary-audit/SKILL.md) and its [source rules](.agents/skills/dictionary-audit/references/sources-and-lexical-behavior.md).

## Status

The [roadmap](ROADMAP.md) lists what we plan to do next.

- **Main vocabulary:** every printed page, 1 to 1681, has been read and compared.
- **Pronunciations:** the printed pronunciations have been added and checked, apart from the open questions.
- **Pictures:** the engravings and diagrams of the main vocabulary are in their entries, about 3,600 of them. After Z, or with a click on any of them, you can browse them by subject, together with the 239 that only the picture pages at the back of the book print. An entry shows those as tall as a line of its text, after “See _Illust._ in Appendix,” and the picture pages mark them _[App.]_
- **1913 Supplement:** present as typed text. Checking it waits for a readable scan.
- **Front and back matter:** everything that the book prints before A is in [`src/front-matter.jsonl`](src/front-matter.jsonl), from the prefaces and the list of authors to the history of English, the roots and the rules of spelling, and you read it before A. A name in the list of authors, or after a quotation in an entry, opens the definitions that quote that author. An abbreviation in a label, such as _(Naut.)_, links to its row in the list of abbreviations. There, each abbreviation that the entries use as a label has the number of headwords with that label, and opens only their meanings. A label in full, such as _(Law)_, opens them right away. The guide to pronunciation is in [`src/pronunciation-guide.jsonl`](src/pronunciation-guide.jsonl) and has a page of its own. The numbers inside pronunciations link to the guide, and a number such as √36 in an etymology links to that root. Of the appendix, the pages of pictures are done. The lists, the gazetteer and the biographical dictionary are not started.

## API

You can bookmark words on the website without an account, and the bookmarks stay in your browser. If you sign in with Google or GitHub, from the menu at the bottom of the sidebar, we save them in your account so that you see the same ones in every browser. You can then use them from your own programs and from AI apps too.

To call the API, create a key under "API and apps..." in the same menu and send it with each request:

```sh
curl https://noah.barnsworthburning.net/api/bookmarks -H "Authorization: Bearer $NOAH_KEY"
```

| Request                       | Answer                                                                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/bookmarks`          | Your bookmarks. With `Accept: text/plain` you get just the words, with one on each line, and with `?include=definition` a short definition of each |
| `PATCH /api/bookmarks`        | How many bookmarks were added and removed, and the words that the dictionary doesn't have                                                          |
| `GET /api/entries/{word}`     | The headwords of an entry, such as the noun and the verb, with their text, illustrations and synonyms                                              |
| `GET /api/entries?words=`     | The headwords of up to 100 words with commas between them, and the words that the dictionary doesn't have                                          |
| `GET /api/search?q=`          | The word that the text is a form of, and those that start with it or are spelled nearly like it                                                    |
| `GET /api/text?q=`            | The headwords whose entries contain all of these words, with the best ones first                                                                   |
| `GET /api/meanings?q=`        | The headwords that fit a description, such as "beekeeping", with the best ones first. If none fits, the closest three, with `fits` as `false`      |
| `GET /api/illustrations?q=`   | The illustrations with these words, in any form, in the headword, the caption, the description or the subject, the best first                      |
| `GET /api/quotations?author=` | The definitions that quote an author, and with `&q=` only those that contain some words                                                            |

You can add and remove any number of words in one request. A plural or a tense finds its entry, so "flies" bookmarks _Fly_:

```sh
curl -X PATCH https://noah.barnsworthburning.net/api/bookmarks \
  -H "Authorization: Bearer $NOAH_KEY" -H "Content-Type: application/json" \
  -d '{ "add": ["flies", "azure"], "remove": ["fool"] }'
```

```json
{ "added": 2, "removed": 1, "unknown": [] }
```

Some entries have several headwords, and each has its own bookmark. A word alone means the first one, so "dissemble" bookmarks the transitive verb at _Dissemble_ and "dissemble/2" bookmarks the intransitive verb. The `id` in the answers has this form, and you can look up a single headword by it.

For entries, `include` chooses the parts that you get, in any combination: `text`, `illustrations`, `synonyms`, and `definition`, which is the start of the meaning, in about 200 characters. Without it you get the first three. This gets only the short definitions and the synonyms, for all of _Azure_ and for the shore meaning of _Strand_:

```sh
curl "https://noah.barnsworthburning.net/api/entries?words=azure,strand/3&include=definition,synonyms" \
  -H "Authorization: Bearer $NOAH_KEY"
```

A search of the text finds a word in any of its forms, and in the abbreviations of the book, so "icelandic" finds "Icel." too. Words in quotation marks are only found as they are and in their order, here and in the other searches: `q="sea horse"` leaves out the entries where "sea" and "horse" are apart. Add `&part=` with `definition`, `etymology` or `quotation` to search only that part of the entries, and `&include=definition` to get a short definition of each headword. If no entry contains one of your words, it is in `missing`, and `similar` lists words that are spelled like it. When the nearest of those is only about one mistake away, you get the headwords for it, and `shown` says which word that is.

The nearest meanings come with the best one first, and at most one headword from each entry. There is always an answer, even when no word fits, so read the `definition` that comes with each. The words that you typed yourself are left out. You get 10 unless you set another `limit`, up to 50. The website asks this for every reader, so it is the only request that works without a key.

The text, the illustrations and the quotations come with their `total`, and you get the first 50 unless you set another `limit`. When several authors have the name that you ask for, you get the one who is quoted most, and `others` lists the rest. An exact name comes before a longer one, so "King" is William King and not Charles Kingsley.

Each headword of an entry comes with its `synonyms`, its `opposites`, and `related` words for a headword that has no synonyms. This is one of the synonyms of the noun _Fool_:

```json
{
  "id": "simpleton",
  "word": "simpleton",
  "sources": ["definition", "soule", "ordway"],
  "sense": "2"
}
```

The `sense` is the number of the meaning that the word stands for, and a `label` such as "Obs." limits its use. When only the entry of the synonym connects the two words, `subject` is the subject of the meaning that does, such as "Naut.", and `meaning` is its address unless it is the first: "bottom/1/8" is the eighth meaning of the first headword at _Bottom_. The `sources` are the dictionary's own `list`, the `definition` of the headword, the `entry` of the synonym, the books of `soule` and `ordway`, and `nearest` for a word that [a model chose](#synonyms). A word that was added after 1913 has `"later": true`, and a word without an entry has no `id`.

When a request fails, the answer is `{ "error": "..." }` with the reason.

### MCP

AI apps can do all of this too, from looking up lists of words and searching the text, the nearest meanings and the illustrations to changing your bookmarks, through the MCP server at `https://noah.barnsworthburning.net/mcp`. You don't need a key for it. The app opens a page of ours where you sign in and allow it. This works in apps that identify themselves with a [client ID metadata document](https://modelcontextprotocol.io/specification/draft/basic/authorization), such as Claude Code:

```sh
claude mcp add --transport http websters https://noah.barnsworthburning.net/mcp
```

You can disconnect an app under "API and apps...", and it loses access right away.

## License

Anyone may use, change, and share this work.

- **Code and dictionary:** the [GNU General Public License](LICENSE), version 3 or later. The 1913 text is in the public domain in the United States, but our file grew out of GCIDE, which is under the same license. If you distribute a changed version, you share it under this license too.
- **Pictures and their descriptions:** [CC0](public/illustrations/LICENSE), with no conditions.
- **Our records in [`reports/`](reports):** CC0 as well, except for passages quoted from GCIDE.
- **Fonts:** the SIL Open Font License. The license files are in [`app/fonts/`](app/fonts).

## Stack

- Next.js 16 (App Router, Turbopack default)
- React 19
- Tailwind CSS v4
- Node.js 26 runs the Next.js build (`bun run` honors the `next` binary's `node` shebang)
- Cloudflare Workers hosts the finished files and runs the API and the word pages ([`worker/`](worker)) with Hono
- Cloudflare R2 stores the file for the nearest meanings, and Workers AI runs the model that reads what someone types
- [Jev](https://docs.typesafe.ai) by TypeSafe decides which of the nearest meanings fit, and in what order
- Takumi draws the picture for a shared link to a word
- Better Auth signs readers in, and Cloudflare D1 stores their accounts and bookmarks
- Bun for package management, `build:db`, and tests
- TypeScript 7 + `oxlint` + `oxfmt`

## Setup

Requires Node.js 26 (`.node-version`) and Bun.

```sh
bun install
```

The API reads its secrets from a file called `.dev.vars`, which Git ignores:

```sh
ORIGIN=http://localhost:3000
TYPESAFE_API_KEY=
BETTER_AUTH_SECRET=   # openssl rand -base64 32
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

The Google values come from an [OAuth client](https://console.cloud.google.com/auth/clients) of the type "Web application", and the GitHub values come from an [OAuth app](https://github.com/settings/developers). Give them the redirect addresses `http://localhost:3000/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/github`, and the same paths on the website for production. You only need the values to test signing in, so any text will do otherwise. The TypeSafe key comes from their [console](https://console.typesafe.ai), and `bun run dev` doesn't use it.

## Development

```sh
bun run dev
```

`dev` creates or updates a local copy of the readers' database, then runs the website on port 3000 and the API on port 8787. The website passes requests for the API and the word pages on to it, and those read the text from the last `bun run build`. The API checks for a new build every five seconds, because watching each of the more than 10,000 files of the website would stop it from starting on a Mac.

## Build

```sh
bun run build
```

`build` refreshes the SQLite dictionary, checks that the fonts have every character in it, then runs `next build`, which writes the website to `out/`.

```sh
bun run build:db:force
```

Use `build:db:force` to rebuild the database when neither the dictionary nor its parser has changed.

## macOS Dictionary

The macOS build uses the same parsed entries and resolved lookup aliases as the website. The authoritative editable source is [`src/dict.jsonl`](src/dict.jsonl). After correcting an entry there, regenerate the export from source:

```sh
bun run build:macos:source
```

This rebuilds the database when the dictionary or its parser has changed, and writes XML, CSS, and a property list to `build/macos/`. It runs on Linux or macOS. The [Apple Dictionary Development Kit](https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/DictionaryServicesProgGuide/prepare/prepare.html) is needed to compile the XML into a `.dictionary` bundle, which requires macOS. Set `DICTIONARY_DEVELOPMENT_KIT` to the kit's directory and run:

```sh
DICTIONARY_DEVELOPMENT_KIT="/path/to/Dictionary Development Kit" bun run build:macos
```

References between entries open the target entry. Sense-specific deep links are not supported by the native export.

The compiled bundle is `build/macos/objects/Webster1913.dictionary`. Copy it to `~/Library/Dictionaries/`, then enable it in Dictionary > Settings. Replace that bundle and reopen Dictionary after each source correction to update system Look Up results. The generated files and compiled bundle are ignored by Git; commit source corrections to `src/dict.jsonl`.

## Releases

[`CHANGELOG.md`](CHANGELOG.md) lists what changed in each version, and the current version is in `package.json`. We follow [semantic versioning](https://semver.org):

- **Major** (2.0.0): something that other people's programs or links depend on stops working. For example, an API request is removed or answers in another format, an address no longer opens, or code that reads `dict.jsonl` or the database has to change.
- **Minor** (1.6.0): there is something new to read or do.
- **Patch** (1.5.1): only corrections to the text and other fixes.

To make a version, replace "Unreleased" in the changelog with the next number and the date, and set the same number in `package.json`. After that is merged, run:

```sh
DICTIONARY_DEVELOPMENT_KIT="/path/to/Dictionary Development Kit" bun run release
```

`release` runs the checks and tests on the published `main` branch, updates the [nearest meanings](#production), builds the macOS dictionary, and drafts a GitHub release with a tag such as `v1.5.0`. It attaches the dictionary, the entries, and the database. The notes are the version's section of the changelog, followed by [`release-notes.md`](scripts/release-notes.md). Publish the draft on GitHub after trying the download. The command needs macOS and the [`gh`](https://cli.github.com) CLI.

## Quality

```sh
bun check
```

`check` runs lint + type-check + format with auto-fixes (`oxlint`, `tsc`, `oxfmt`).

```sh
bun run lint:check
bun run type-check
bun run format:check
```

GitHub runs these three and the tests (`bun test`) on every pull request, and again after each merge.

## Production

The dictionary and the guide are finished files, and one Worker answers the requests for the API and fills in the page of each word. The words are too many for files of their own, because Cloudflare publishes at most 100,000 files. After a build, this command updates the readers' database and publishes both to [noah.barnsworthburning.net](https://noah.barnsworthburning.net):

```sh
bun run deploy
```

Cloudflare runs the same command after each push. On a branch other than `main`, it only publishes a preview, which has the pages without the readers' database, so you can't sign in there.

`bun run dev:api` serves the built pages on your computer.

To find the nearest meanings, we compare what a reader types with every definition, as an embedding model (`bge-base-en-v1.5`) understands them. This command computes a file with 768 bits for each of the 188,000 definitions and uploads it to Cloudflare R2, where the Worker reads it:

```sh
bun run deploy:meanings
```

It runs the model on your computer and needs [`uv`](https://docs.astral.sh/uv/). It only computes the definitions that are not in the uploaded file yet. After a change to `meanings.py`, it computes all of them again, in about five minutes on a Mac. A definition that changes afterward is still found by what it said before, so we only run it again for each release. The model that reads what someone types runs only on Cloudflare, so `bun run dev` leaves these results out, but a preview has them.

A second model, Jev, then compares what the reader typed with the 50 nearest definitions. It gives each a score from 0 to 1, which puts them in order, and we leave out those under 0.5. We send TypeSafe what the reader typed, but nothing about the reader. If Jev takes more than two seconds or doesn't answer, the reader gets the nearest definitions in their first order. A preview doesn't have the key for Jev, so it shows that order too.

The database needs a new file in [`migrations/`](migrations) for each change. Set each secret once with `bunx cf workers secrets update <NAME> --worker noah`, under the same names as in `.dev.vars`.

## Data Notes

- `next build` reads the database with Node's built-in `node:sqlite`.
- The browser loads the text in pieces as the reader moves through the book. It looks up words in a list of all of them (`scripts/word-list.ts`) in a worker.
- `scripts/text-index.ts` lists the headwords that contain each word, and its places, in about 520 files. A search of the full text loads only the files with the words that the reader looks for, which are about 26 KB each to download.
- Database generation (`build:db`) uses Bun's built-in SQLite API.
- The database is in `.next/cache/`, which Cloudflare's build cache saves between builds. It contains a fingerprint of the dictionary and of the code that parses it, and `build:db` skips the rebuild while both are the same.
