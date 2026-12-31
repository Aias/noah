# Changelog

These are the changes to Noah since the website became public. The website publishes each change as soon as it is merged, and changes that are not in a version yet are listed under "Unreleased". The README explains [what the version numbers mean](README.md#releases). Some versions have the Mac dictionary, the entries and the database as [downloads](https://github.com/Aias/noah/releases).

## Unreleased

### Added

- Press R to open a random entry. Among your bookmarks, the illustrations, the quotations of an author or the words of one field or usage, it opens another one of those. In the thesaurus, it stays there ([#183](https://github.com/Aias/noah/pull/183)).
- Turn on Purist mode in the account menu to read only the text of 1913. It hides every word, phrase and entry that was added later, on the pages, in the thesaurus, in the lists and in every search, so _Stooge_ is gone and _Adipsia_ is _Adipsy_ again. The thesaurus of this mode leaves out the words under "Nearest" and "Cf.", which we added ([#184](https://github.com/Aias/noah/pull/184)).
- Click the small A or the large A beside the slider for the size of the text to make the text one size smaller or larger ([#182](https://github.com/Aias/noah/pull/182)).
- See the part of speech of every headword. The book prints none at 5,294 of them, mostly names of two or more words such as _Daddy longlegs_ and words that begin with _Un-_. The ones that we added are between small corner marks, like other text from after 1913, and Purist mode hides them. The API and the downloads have them too ([#185](https://github.com/Aias/noah/pull/185)).

### Fixed

- 102 entries of the 1913 Supplement have their printed words again, such as _Radium_, _Limousine_ and _Morse code_. What was added to the Supplement later, such as the sentence about 1998 under _Martian_, is now between the corner marks like other later text ([#184](https://github.com/Aias/noah/pull/184)).
- _Crêpe_, _Pygargus_, _Dahoon_, _Demountable_ and _Carborundum_ have the part of speech that the book prints for them. Word forms such as _Forgot_ have theirs in the lists of words too ([#185](https://github.com/Aias/noah/pull/185)).
- A label in parentheses no longer has a space before it, as in "( Fig.)" ([#185](https://github.com/Aias/noah/pull/185)).
- The menu with this slider no longer moves while you change the size of the text, and its double border no longer turns into a single line ([#182](https://github.com/Aias/noah/pull/182)).

## 1.8.0 (2026-12-30)

### Added

- Point at the abbreviation in a label, such as _(Naut.)_ or _[Obs.]_, to see the whole word. Click it for its row in the list of abbreviations that the book prints before A. Some labels used to lead to an unrelated word, such as "Obs." to _Obe_ ([#173](https://github.com/Aias/noah/pull/173)).
- See only the words of one field or usage, such as the 1,449 nautical ones or the 389 of heraldry. In the list of abbreviations, a number shows how many headwords have each label, and a click on the row shows their meanings, with a list of the other labels beside them ([#173](https://github.com/Aias/noah/pull/173)).
- Do the same for the fields and usages that the book prints in full, which its list of abbreviations leaves out, such as the 2,017 words of law, the 391 of mining and the 506 of slang. Click the label in an entry, or choose it in the list of labels ([#174](https://github.com/Aias/noah/pull/174)).
- Put words in quotation marks to find them only as you type them, in every search. In the full text, `"flies"` finds the 116 headwords with that word and leaves out those with only "fly", and `"to be or not to be"` finds the quotation from Hamlet under _Be_. When you look up a word, `"horse"` lists the headwords with the word in them, such as _Sea horse_. The API and the MCP server can do this too ([#178](https://github.com/Aias/noah/pull/178)).

### Changed

- Every search now has the same idea of what counts as one word. "Bricks" and "brick" show the same 29 illustrations, "bees" starts with _Bee_ when you look it up, and "wolves" and "geese" find _Wolf_ and _Goose_. Spaces, hyphens and accents make no difference either, so "fire fly" and "fire-fly" find _Firefly_, and "seahorse" finds _Sea horse_ ([#178](https://github.com/Aias/noah/pull/178), from [#170](https://github.com/Aias/noah/pull/170) by [lihua2223](https://github.com/lihua2223)).
- When you look up a word, the ones that are only spelled like it are below a heading, "Similar spelling". "Wolves" lists _Wolves_ and _Wolf_ above it, and _Wives_ and _Wolverine_ below it ([#178](https://github.com/Aias/noah/pull/178)).
- The illustrations that fit your search best come first, and a short caption with your word comes before a long one. "Cat" used to start with a white whale, because its Latin name begins with those letters ([#178](https://github.com/Aias/noah/pull/178)).
- When the words that you search for with ⌘F are next to each other, they share one mark, and one outline on the page. They used to have one each, with thin gaps between them, and the marks on bold words overlapped those in the next line ([#178](https://github.com/Aias/noah/pull/178)).
- In the thesaurus, the number of a meaning in another entry is small, gray and in parentheses, such as "decoct (2)" under _Digest_. It used to look like the number of one of the entry's own meanings, as in "decoct, 2. **3.** comprehend" ([#172](https://github.com/Aias/noah/pull/172)).
- In the list of authors beside the page, a row of dots leads from each name to its number, as in the lists of bookmarks and subjects. The numbers in all of these lists are smaller, so that they don't stand out more than the names ([#173](https://github.com/Aias/noah/pull/173)).
- Among the quotations of an author, or the words of one field or usage, a click on a headword selects it, and a second click bookmarks it, as among your bookmarks. It used to take you to the word in the whole dictionary, as a click on any other word still does ([#181](https://github.com/Aias/noah/pull/181)).
- The icon in a browser tab and on the home screen of a phone is the whole seal on a square, with amber leaves. In the tab, it is cream or dark to match your browser. Safari always shows the cream one ([#179](https://github.com/Aias/noah/pull/179)).

### Fixed

- The search of the full text finds "fly" when you look for "flies", and "sky" for "skies", "tie" for "ties" and "employ" for "employment". It used to treat them as different words ([#178](https://github.com/Aias/noah/pull/178)).
- When you click a plural in the text, you get to its word. "Eyes" used to open _Ey_, "uses" opened _Us_, "animals" opened _Anime_, and "illustrations" did nothing ([#178](https://github.com/Aias/noah/pull/178)).
- When you ask the API or the MCP server for an author's quotations, an exact name comes before a longer one. "King" used to give you Charles Kingsley, and is now William King ([#178](https://github.com/Aias/noah/pull/178)).
- On a tablet or in a narrow window, the list of subjects stays beside the first illustrations while you scroll. It used to disappear until you lifted your finger, and the sidebar marked "Ze" as if you were still among the words ([#171](https://github.com/Aias/noah/pull/171)).
- In the list of bookmarks, only the part of speech that you are reading is red. The one after it used to be red too ([#173](https://github.com/Aias/noah/pull/173)).
- The words at the top of a page, such as the first and last headwords, have as much space below them as above ([#173](https://github.com/Aias/noah/pull/173)).
- In the dark theme, the scale printed beside an illustration, such as "1/40", no longer shows as a dark mark on the result that you select ([#178](https://github.com/Aias/noah/pull/178)).
- In a word that you copy as a picture, the words "Webster’s 1913 Dictionary" are level with the middle of the seal beside them. They used to be slightly too high ([#179](https://github.com/Aias/noah/pull/179)).

### Development

- `bun run release` takes about half as long. It only computes the nearest meanings for the definitions that changed since the last release, and it builds the Mac dictionary at the same time ([#169](https://github.com/Aias/noah/pull/169)).
- GitHub runs the checks and the tests on every pull request ([#177](https://github.com/Aias/noah/pull/177)).

## 1.7.0 (2026-12-29)

### Added

- Press C to copy the word in view as Markdown, or Shift+C to copy it as a picture. The picture looks like the page, with its engravings, and in your theme and size of text. In the thesaurus, the keys copy the synonyms ([#160](https://github.com/Aias/noah/pull/160)).
- Press Shift+B to bookmark the word in view, or to remove its bookmark. B still shows your bookmarks ([#161](https://github.com/Aias/noah/pull/161)).
- Press ⌘F, or Ctrl+F, to search the full text of the entries, so that you can find the words that come from Icelandic or those that mention weaving. The results show the part of each entry that contains your words, and the dictionary marks them on the page behind the panel. You can narrow the results to the definitions, the etymologies or the quotations, and to a letter. Press ⌘F again for the search of your browser. On a phone, look up a word and then choose "Search full text" below the results ([#164](https://github.com/Aias/noah/pull/164)).
- When no entry contains a word, the search of the full text suggests some that are spelled like it. If the nearest one is only about one mistake away, you see its results right away ([#164](https://github.com/Aias/noah/pull/164)).
- The API and the MCP server can search the full text too, with `/api/text` and `search_text` ([#164](https://github.com/Aias/noah/pull/164)).
- When few entries contain what you search for with ⌘F, the words that fit its meaning are below them, with the best ones first, so you can find a word by describing it. "Someone who talks too much" starts with _Chatterbox_, and "beekeeping", which no entry contains, lists _Apiary_ and _Beemaster_. When no word fits, the list says so and shows the closest three. The API and the MCP server can do this too, with `/api/meanings` and `search_meanings`, and `fits` tells you whether the words fit ([#165](https://github.com/Aias/noah/pull/165), [#167](https://github.com/Aias/noah/pull/167)).
- Click a picture in an entry to see it among the illustrations of the same subject ([#166](https://github.com/Aias/noah/pull/166)).

### Changed

- Clicking a headword selects it, which turns it red. Click it again to bookmark it. The first click used to bookmark it, and nothing on the page became selected, so the keys that use the word in view could use a different one ([#161](https://github.com/Aias/noah/pull/161)).
- When you look up a word, more kinds of spelling mistakes find it, and common words come before rare ones. The list of words is also a third smaller to download ([#164](https://github.com/Aias/noah/pull/164)).

### Fixed

- The bookmarks show every engraving. Those near the end of the list used to be missing, such as the one of a sextant when _Sextant_ was your only bookmark ([#160](https://github.com/Aias/noah/pull/160)).
- In the text that the API and the MCP server return, the list that explains the letters in a picture starts on a line of its own, as under _Bird_. It used to start with a character that can't be displayed ([#160](https://github.com/Aias/noah/pull/160)).
- In 21 quotations, such as the last one of _Ghost_, the period is where the book has it. It used to be on a line of its own after the quotation. _Make_, _Despitous_, _Distasteful_ and _Jejune_ also lose a stray hyphen ([#160](https://github.com/Aias/noah/pull/160)).
- An author's quotations include 108 more, such as "Thou haven of refut" from Chaucer under _Refut_ and "Hence, horrible shadow!" from Shakespeare under _Shadow_. They used to be missing when a label such as _[Obs.]_ or an explanation stood before the name, or when the quotation was part of the definition ([#166](https://github.com/Aias/noah/pull/166)).
- The references to _Coriolanus_ under _Daw_ and _Conspectuity_ lead to Shakespeare. They used to lead to the Bible, as did the one to Pliny under _Bustard_ ([#166](https://github.com/Aias/noah/pull/166)).
- Under _Rejoindure_, "(i.e., kisses)" is on the line of its quotation, as in the book ([#166](https://github.com/Aias/noah/pull/166)).
- Nine pictures among the illustrations, such as _Gocart_, _Dumb-bell_ and _Armyworm_, open their entries. They used to lead to the title page ([#166](https://github.com/Aias/noah/pull/166)).
- When you open a picture among the illustrations, the address stays the one of that picture. It used to change to the one of a picture beside it ([#166](https://github.com/Aias/noah/pull/166)).

### Development

- `scripts/parse-entry.ts` and `scripts/parse-content.ts` parse the dictionary, and `scripts/build-db.ts` only writes the database. The code of the website and the scripts is in files of under 400 lines ([#162](https://github.com/Aias/noah/pull/162)).

## 1.6.0 (2026-12-29)

### Added

- You can change the size of the text with a slider in the menu at the bottom of the sidebar, under the themes. There are six sizes, from 85% to 160%. The lines also move slightly further apart as the text gets larger. Your browser remembers the size ([#154](https://github.com/Aias/noah/pull/154)).
- Press F to open the word in view in the floating window, in browsers that have one ([#155](https://github.com/Aias/noah/pull/155)).

### Changed

- The pages of pictures after Z are called the illustrations, as in the book. Press I to go there instead of P. Their address is `#/illustrations`, so links to `#/pictures` no longer open them ([#157](https://github.com/Aias/noah/pull/157)).
- The API and the MCP server say "illustrations" too: `/api/illustrations`, `include=illustrations` and `search_illustrations`. The names with "pictures" no longer work ([#157](https://github.com/Aias/noah/pull/157)).

### Fixed

- On a phone, a link to _Type_ opens at the headword. It used to open far below it ([#154](https://github.com/Aias/noah/pull/154)).
- _Type_, _Jewish calendar_ and _Perpetual calendar_ are red when you open them, like any other word ([#154](https://github.com/Aias/noah/pull/154)).
- After a link such as "_Naut._ bottom, 8" in the thesaurus, switching to the dictionary opens _Bottom_ with the 8 in red. The dictionary also marks the same meaning again when you switch to the thesaurus and back ([#153](https://github.com/Aias/noah/pull/153)).
- In the floating window, a link to a meaning, such as "_Naut._ bottom, 8" under _Ship_, opens the entry at that meaning. It used to show nothing. The window also opens at the word in view when that is a later entry for the same word, such as `#ship/2`, or when only your bookmarks are shown ([#153](https://github.com/Aias/noah/pull/153)).
- The names of the buttons in the sidebar are in front of the lists of subjects, bookmarks and quotations. The lists used to cover them. The name of the button for the pictures is also shorter: "Illustrations" ([#156](https://github.com/Aias/noah/pull/156)).

## 1.5.0 (2026-12-28)

### Added

- The pictures that the book prints only in its Appendix, such as the frost crystals of _Hoarfrost_, are also in their entries, as tall as a line of text. Point at one or tap it to see it at full size. On the picture pages, their captions end in "[App.]" ([#145](https://github.com/Aias/noah/pull/145), [#149](https://github.com/Aias/noah/pull/149)).
- When a synonym comes from a later meaning of another entry, you can see which one, such as "_Naut._ bottom, 8" under _Ship_, and the link opens that meaning. The API returns this as `subject` and `meaning` ([#141](https://github.com/Aias/noah/pull/141)).
- The API and the MCP server can look up as many as 100 words at once. You choose what you get for each word: the text, the pictures, the synonyms, a short definition, or any combination ([#148](https://github.com/Aias/noah/pull/148)).
- The API and the MCP server can search the pictures, and find the definitions that quote an author ([#148](https://github.com/Aias/noah/pull/148)).
- The API and the MCP server can give a short definition with each of your bookmarks ([#148](https://github.com/Aias/noah/pull/148)).

### Changed

- Pressing Bookmarks shows only your bookmarked words right away, and the letters in the sidebar lead to them. A word that you open from the list appears among your other bookmarks ([#144](https://github.com/Aias/noah/pull/144), [#149](https://github.com/Aias/noah/pull/149)).
- When there is only room for one column, such as on a phone, the text scrolls smoothly instead of stopping at every page. The pictures after Z scroll the same way on every screen ([#144](https://github.com/Aias/noah/pull/144)).
- When you open an author's quotations, they are marked in pale red, so you can find them among the definitions ([#143](https://github.com/Aias/noah/pull/143), [#146](https://github.com/Aias/noah/pull/146)).
- The list that explains the letters and numbers in a picture is a paragraph of its own after the picture, in the order of the book. _Ship_, _Aorta_, _Castle_, _Lung_ and _Spicule_ had them out of place ([#140](https://github.com/Aias/noah/pull/140)).
- The search in the floating window has more room, and `⌘F`, `⌘K`, `⌘/` and `/` go to it while the window is open ([#151](https://github.com/Aias/noah/pull/151)).
- The MCP tool `look_up_word` is called `look_up_words` and takes a list. Apps ask for the list of tools when they connect, so you don't have to change anything ([#148](https://github.com/Aias/noah/pull/148)).

### Fixed

- _Bird_ gets back the names of the 22 parts in its picture ([#140](https://github.com/Aias/noah/pull/140)).
- A picture that is taller than its column always appears. At some window heights it was left out, together with every picture after it ([#140](https://github.com/Aias/noah/pull/140)).
- The lines between columns fade out when the next page has them in other places. For half a second you used to see both sets ([#143](https://github.com/Aias/noah/pull/143)).
- The account menu closes when you tap its button a second time ([#144](https://github.com/Aias/noah/pull/144)).
- The API accepts the ids that it returns, such as `strand/3`, and it includes the pictures of entries like _Hoarfrost_ that only have small ones from the Appendix. Two pictures that are made of letters no longer come with the address of the home page ([#148](https://github.com/Aias/noah/pull/148)).
- When you switch to the thesaurus with your bookmarks on, the sidebar marks the word at the top of the page and not one further down ([#149](https://github.com/Aias/noah/pull/149)).
- In the floating window, "No entries found" no longer appears on top of the entry ([#151](https://github.com/Aias/noah/pull/151)).

### Development

- The Worker reads the list of words at the first lookup, because Cloudflare refuses a script that takes more than a second to start ([#151](https://github.com/Aias/noah/pull/151)).

## 1.4.0 (2026-12-27)

### Added

- Every word has a page of its own that search engines can find, such as [_Isobar_](https://noah.barnsworthburning.net/entry/isobar). A shared link to it shows a picture with the word, its pronunciation, the start of its definition and its engraving. The words on these pages open the dictionary ([#122](https://github.com/Aias/noah/pull/122), [#125](https://github.com/Aias/noah/pull/125)).
- You can read everything that the book prints before A, on the website and in the Mac dictionary: the prefaces, the memoir of Noah Webster, the history of the English language, the authors quoted, the spelling rules, the abbreviations and the list of 313 roots. A number such as √36 in an etymology opens its root ([#123](https://github.com/Aias/noah/pull/123), [#126](https://github.com/Aias/noah/pull/126)).
- After Z, you can browse the pictures by subject, as in the back of the book, or press P to go there. They include 239 pictures that the book prints only on those pages. Searching from there finds pictures by their captions and descriptions. The Mac dictionary doesn't include these pages ([#136](https://github.com/Aias/noah/pull/136), [#139](https://github.com/Aias/noah/pull/139)).
- Click the name of an author to see all the definitions that quote them, with the number of quotations from each author beside the page ([#137](https://github.com/Aias/noah/pull/137)).
- Your bookmarks are listed beside the page, so you can look through them and still read the dictionary. A link can open a later entry for the same word, such as `#bat/4` ([#129](https://github.com/Aias/noah/pull/129)).
- In Chrome, Edge and Firefox on a computer, you can open a word in a small window that floats over your other windows ([#132](https://github.com/Aias/noah/pull/132)).
- You can sign in with GitHub as well as Google ([#121](https://github.com/Aias/noah/pull/121)).
- `T` switches between the dictionary and the thesaurus, `B` shows your bookmarks, and `⌘Enter` in the search opens the word in the thesaurus. On Windows and Linux it is `Ctrl+Enter` ([#119](https://github.com/Aias/noah/pull/119)).
- The buttons in the sidebar show their names and their keys when you point at them ([#116](https://github.com/Aias/noah/pull/116), [#119](https://github.com/Aias/noah/pull/119), [#120](https://github.com/Aias/noah/pull/120)).

### Changed

- In the dark theme, the pictures are filled with amber and drawn in dark ink, so they look like the engravings and not like negatives ([#128](https://github.com/Aias/noah/pull/128)).
- The samples of type under _Type_, _Script_, _Minion_ and other entries are text in modern versions of their typefaces. They used to be small pictures of the page ([#124](https://github.com/Aias/noah/pull/124)).
- The list of authors gives their full names, and 139 authors and publications that were missing from it are added ([#130](https://github.com/Aias/noah/pull/130)).
- Headwords start with a capital, as in the book. This changes 408 headings ([#135](https://github.com/Aias/noah/pull/135)).
- Labels and pronunciations are small and gray wherever they appear, including between the two names of a phrase ([#133](https://github.com/Aias/noah/pull/133)).
- The synonyms of a headword open to its left when there is a column there, so they are closer to your pointer ([#134](https://github.com/Aias/noah/pull/134)).
- The letters in the sidebar open and close smoothly, and the lines between columns fade when the title page comes or goes ([#115](https://github.com/Aias/noah/pull/115), [#120](https://github.com/Aias/noah/pull/120)).
- The menus, the search and the buttons use your system's font ([#116](https://github.com/Aias/noah/pull/116)).
- The database download also contains the text of the word pages, so it is 436 MB when you open it. It was 264 MB ([#122](https://github.com/Aias/noah/pull/122)).

### Fixed

- In about 1,200 headings with two names, such as _Oboe d'amore_ and _Oboe di caccia_, only the names are bold, and not the words between them ([#131](https://github.com/Aias/noah/pull/131)).
- For 81 words, including _Bat_, bookmarking one entry in the thesaurus could save a different entry for the same word ([#129](https://github.com/Aias/noah/pull/129)).
- The columns of a table line up even when a few of its rows are too long ([#126](https://github.com/Aias/noah/pull/126)).
- In the Mac dictionary, a line no longer ends between the hyphen and the letters of a suffix such as _-ed_ ([#123](https://github.com/Aias/noah/pull/123)).
- `⌘F`, `⌘K` and `⌘/` no longer close the "API and apps" window while you are typing in it ([#120](https://github.com/Aias/noah/pull/120)).

### Development

- The Cloudflare settings are in `cloudflare.config.ts` ([#117](https://github.com/Aias/noah/pull/117)).
- `bun run deploy` publishes a preview when the branch is not `main`, and leaves the readers' database alone ([#115](https://github.com/Aias/noah/pull/115)).
- `next build` reads the database with Node's own SQLite, so `better-sqlite3` is no longer installed ([#118](https://github.com/Aias/noah/pull/118)).

## 1.3.0 (2026-12-26)

### Added

- You can sign in with Google to see the same bookmarks in every browser. The ones you already have are added to your account. Without an account, they are still saved in your browser ([#113](https://github.com/Aias/noah/pull/113)).
- With a key from "API and apps...", your own programs can change your bookmarks, search the headwords and look up entries through an [API](README.md#api) ([#113](https://github.com/Aias/noah/pull/113)).
- AI apps such as Claude Code can do the same through an [MCP server](README.md#mcp) ([#113](https://github.com/Aias/noah/pull/113)).

### Changed

- The sources of the synonyms, such as "Soule", are in small gray capitals, so they no longer look like headwords. The synonyms that come from Webster's itself start with "Syn." ([#114](https://github.com/Aias/noah/pull/114)).
- The boxes that open over the page have a double border and no shadow ([#113](https://github.com/Aias/noah/pull/113)).

### Fixed

- The synonyms for each meaning are in order. _Farmer_ listed (b) before (a) ([#114](https://github.com/Aias/noah/pull/114)).
- About 300 entries, such as _Evade_, showed two periods after the number of a meaning ([#114](https://github.com/Aias/noah/pull/114)).

## 1.2.0 (2026-12-26)

### Added

- About 110,000 of the 117,000 headwords have synonyms or opposites. Rest the pointer on a headword to see them in a box ([#112](https://github.com/Aias/noah/pull/112)).
- The ≈ button turns the whole book into a thesaurus and back, at the word you were reading ([#112](https://github.com/Aias/noah/pull/112)).
- The synonyms come from the dictionary itself, from Richard Soule's _Dictionary of English Synonymes_ (1871) and from Edith B. Ordway's _Synonyms and Antonyms_ (1913). When these have too few, we add the nearest headwords in meaning, which a model chose. The README describes [how we put them together](README.md#synonyms) ([#112](https://github.com/Aias/noah/pull/112)).

## 1.1.0 (2026-12-26)

### Added

- Click a headword to bookmark it, and use the bookmark button to see only the words you marked. The bookmarks are saved in your browser. When an entry has several headwords, such as the two verbs at _Dissemble_, each has its own bookmark ([#106](https://github.com/Aias/noah/pull/106), [#109](https://github.com/Aias/noah/pull/109)).
- `⌘F`, `⌘K` and `⌘/` open the search, as `/` does. On Windows and Linux they use `Ctrl`. Press `⌘F` again for your browser's own search ([#106](https://github.com/Aias/noah/pull/106)).
- A shared link to the website shows a picture and a description ([#98](https://github.com/Aias/noah/pull/98)).

### Changed

- Arrangements that had become strings of loose characters are set as the book prints them, such as the triangle at _Abracadabra_, the word square at _Word_, the determinant, Morse code, the calendars and the chart of rock layers at _Geology_ ([#99](https://github.com/Aias/noah/pull/99), [#100](https://github.com/Aias/noah/pull/100)).
- The pictures that stand inside a line, such as the samples of type at _Pica_ and the signs at _Ampersand_, appear on the website ([#99](https://github.com/Aias/noah/pull/99)).
- 1,071 phrases that were added after 1913 are back in the sentences they belong to, still marked as added ([#100](https://github.com/Aias/noah/pull/100)).
- The marks around words added after 1913 no longer leave gaps in the line ([#110](https://github.com/Aias/noah/pull/110)).
- The ‖ of a foreign word is small and raised after the word. In the Mac dictionary it is still before the word, as in the book ([#107](https://github.com/Aias/noah/pull/107)).

### Fixed

- The dictionary appears even when a font can't load. On Android, this left most of the window blank ([#101](https://github.com/Aias/noah/pull/101)).
- We corrected 121 slips in words and sentences, such as "the ill or may do" for "the ill I may do" at _Stunt_ ([#100](https://github.com/Aias/noah/pull/100)), 318 marks and capitals ([#108](https://github.com/Aias/noah/pull/108)) and 12 ellipses ([#105](https://github.com/Aias/noah/pull/105)) against the printed page or, for the Supplement, the publisher's dictionary of 1915.
- Notes that the editors of the electronic text wrote to themselves, such as "same fish or different?" at _Amber fish_, are gone from 12 entries ([#100](https://github.com/Aias/noah/pull/100)).
- An ellipsis no longer breaks across two lines in the Mac dictionary and the guide to pronunciation ([#105](https://github.com/Aias/noah/pull/105)).
- `dict.jsonl` has the spaces that were missing at 157 places, mostly between the part of speech and the etymology ([#108](https://github.com/Aias/noah/pull/108)).

### Development

- `bun run build` leaves out the Mac dictionary and takes about half as long. `bun run build:macos` builds it ([#102](https://github.com/Aias/noah/pull/102)).
- The database is in `.next/cache/`, and it is rebuilt when the dictionary or the code that parses it changes ([#103](https://github.com/Aias/noah/pull/103)).
- Next.js, TypeScript, oxlint and oxfmt are updated ([#111](https://github.com/Aias/noah/pull/111)).

## 1.0.0 (2026-12-25)

This is the first public version of the website, at [noah.barnsworthburning.net](https://noah.barnsworthburning.net). An earlier set of downloads, [0.9.0](https://github.com/Aias/noah/releases/tag/v0.9.0), came out the day before.

### The website

- The whole dictionary is one book that you can page through from A to Z. It is set in columns like the printed page, in as many as fit in your window ([#85](https://github.com/Aias/noah/pull/85), [#86](https://github.com/Aias/noah/pull/86), [#87](https://github.com/Aias/noah/pull/87)).
- Click any word to open its entry on the same page ([#85](https://github.com/Aias/noah/pull/85)).
- The search finds headwords as you type, and close spellings when there are few exact matches. It runs in your browser, so you don't wait for a server ([#30](https://github.com/Aias/noah/pull/30), [#86](https://github.com/Aias/noah/pull/86), [#93](https://github.com/Aias/noah/pull/93)).
- The letters beside the page lead to each part of the alphabet. On a phone, you can slide a finger over them ([#91](https://github.com/Aias/noah/pull/91), [#94](https://github.com/Aias/noah/pull/94)).
- The guide to pronunciation from the front of the book is included. A number in a pronunciation, such as the 277 at _Sacrifice_, opens its section in a box ([#92](https://github.com/Aias/noah/pull/92)).
- A title page comes before A, with the wreath and monogram of the 1907 printing ([#94](https://github.com/Aias/noah/pull/94)).
- The website follows the light or dark theme of your device, or you can choose one ([#91](https://github.com/Aias/noah/pull/91)).

### The text

- There are about 101,000 entries. We compared the main vocabulary with every one of its printed pages, 1 to 1681, and corrected it where the readings of the page agreed ([#41](https://github.com/Aias/noah/pull/41), [#44](https://github.com/Aias/noah/pull/44), [#45](https://github.com/Aias/noah/pull/45), [#46](https://github.com/Aias/noah/pull/46), [#51](https://github.com/Aias/noah/pull/51), [#78](https://github.com/Aias/noah/pull/78)).
- Thousands of Greek words, accents and other characters that the electronic copies had lost are back ([#24](https://github.com/Aias/noah/pull/24), [#25](https://github.com/Aias/noah/pull/25), [#26](https://github.com/Aias/noah/pull/26), [#29](https://github.com/Aias/noah/pull/29), [#54](https://github.com/Aias/noah/pull/54)).
- The printed pronunciations are included and checked, apart from a list of open questions ([#43](https://github.com/Aias/noah/pull/43), [#46](https://github.com/Aias/noah/pull/46), [#50](https://github.com/Aias/noah/pull/50), [#76](https://github.com/Aias/noah/pull/76)).
- About 3,600 engravings and diagrams are in the entries they illustrate, with their printed captions and a description for screen readers ([#56](https://github.com/Aias/noah/pull/56), [#64](https://github.com/Aias/noah/pull/64), [#67](https://github.com/Aias/noah/pull/67), [#68](https://github.com/Aias/noah/pull/68), [#69](https://github.com/Aias/noah/pull/69), [#70](https://github.com/Aias/noah/pull/70), [#71](https://github.com/Aias/noah/pull/71)).
- Words that were added after 1913 are between small corner marks ([#47](https://github.com/Aias/noah/pull/47), [#48](https://github.com/Aias/noah/pull/48), [#86](https://github.com/Aias/noah/pull/86)).
- The entries of the 1913 Supplement are separate from the main ones. They are typed text that we haven't been able to check against the page ([#49](https://github.com/Aias/noah/pull/49)).
- Every cross-reference opens an entry or is plain text ([#79](https://github.com/Aias/noah/pull/79)).
- We corrected 40 typing slips, most of which we found by comparing our text with a newer version of GCIDE, the electronic copy that it started from ([#96](https://github.com/Aias/noah/pull/96)).

### The downloads

- The dictionary for the Mac works in the Dictionary app and in Look Up, with the same text, pictures and guide to pronunciation as the website ([#40](https://github.com/Aias/noah/pull/40), [#42](https://github.com/Aias/noah/pull/42), [#56](https://github.com/Aias/noah/pull/56), [#87](https://github.com/Aias/noah/pull/87), [#92](https://github.com/Aias/noah/pull/92)).
- `dict.jsonl` contains every entry, and `dictionary.db` is a database that the website is built from ([#18](https://github.com/Aias/noah/pull/18), [#66](https://github.com/Aias/noah/pull/66)).
- [`sources.jsonl`](src/sources.jsonl) says which printing and page each entry comes from ([#75](https://github.com/Aias/noah/pull/75)).
- The code and the dictionary are under the GNU General Public License, version 3 or later, and the pictures are under CC0 ([#60](https://github.com/Aias/noah/pull/60)).
