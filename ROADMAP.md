# Roadmap

This is the work we still plan to do, roughly in order. The [README](README.md#status) says how far each part has come.

## In progress

- **Pictures.** We are setting every engraving in the entry it illustrates, a few hundred at a time. Each one is compared with its page before it goes in.

## Next

- **Releases.** We will publish the macOS dictionary, the entries, and the database as downloads, each release named by its date.
- **Sources for every entry.** We will generate a file that gives the source of each entry's text, pronunciations, corrections, and pictures, down to the printing and page. The evidence is already in [`reports/`](reports), spread over many ledgers.
- **Missed pronunciations.** We will compare the entries that have no pronunciation with the page readings once more, because a few printed ones have turned up.

## Waiting for a better scan

If you know of a readable scan of either of these, please open an issue.

- **The 1913 Supplement.** Its entries are here as typed text, but we have not been able to check them against the page. Most of our [open questions](reports/dictionary-audit-holds.jsonl) and most of the places marked as missing are waiting for it. Many of its entries also lack their pronunciation.
- **N to Z in a printing from 1907 or later.** For this half we read the 1895 and 1898 printings, so we can miss changes the publisher made afterward.

## Later

- **Front and back matter.** This includes the guide to pronunciation, the explanatory notes, and the lists at the end of the book.
- **A gallery of the pictures.** We would like a page for browsing the engravings on their own, by subject such as birds, ships, or heraldry, and by searching their captions and descriptions. Each picture would lead to its entry. We would show them on a light background in both themes, because a negative turns the engraver's highlights into shadows. The book sorts some portraits under the heading "Races of Men", and we would present that as its wording from 1890, apart from our own subjects.
- **Credits for the engravers.** The preface of 1864, which the book reprints, credits the wood engravings to John Andrew of Boston, and the toboggan slide under _Toboggan_ is signed by W. Hopson. We will credit both in the README, look for more signatures along the edges of the pictures, and credit a single picture wherever we find one.
- **Pictures in the dark theme.** They are shown as plain negatives for now. We would like a version that keeps the light and shade of the engraving.
- **Type samples.** The entries that show typefaces use crops of the page. We may set them in the original typefaces instead, if we can identify them.
- **Search by meaning.** The search looks only at headwords for now. We would like a reader to find a word by describing it, such as "fear of heights", and to see related words beside an entry. [PR #6](https://github.com/Aias/noah/pull/6) has an early version that runs a small model on the server.
- **A fuller API.** The website can search and look up a word, but it does not yet return the entry itself as data.
