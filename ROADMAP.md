# Roadmap

This is the work we still plan to do, roughly in order. The [README](README.md#status) says how far each part has come.

## Waiting for a better scan

If you know of a readable scan of either of these, please open an issue.

- **The 1913 Supplement.** Its entries are here as typed text, but we have not been able to check them against the page. Most of our [open questions](reports/dictionary-audit-holds.jsonl) and most of the places marked as missing are waiting for it. Many of its entries also lack their pronunciation.
- **N to Z in a printing from 1907 or later.** For this half we read the 1895 and 1898 printings, so we can miss changes the publisher made afterward.

## Later

- **The rest of the front and back matter.** Each part becomes a section of the scrolling book with a line on its contents page, before A or after Z as in print. We plan to add the prefaces, the memoir of Noah Webster, the history of the English language, the rules of spelling and the list of authors first (48 pages). Then come the pages of pictures arranged by subject (83 pages), the shorter lists of the appendix (91 pages), and the gazetteer and the biographical dictionary (156 pages).
- **A gallery of the pictures.** We would like a page for browsing the engravings on their own, by subject such as birds, ships, or heraldry, and by searching their captions and descriptions. Each picture would lead to its entry. The book sorts some portraits under the heading "Races of Men", and we would present that as its wording from 1890, apart from our own subjects.
- **Credits for the engravers.** The preface of 1864, which the book reprints, credits the wood engravings to John Andrew of Boston, and the toboggan slide under _Toboggan_ is signed by W. Hopson. We will credit both in the README, look for more signatures along the edges of the pictures, and credit a single picture wherever we find one.
- **Search by meaning.** The search looks only at headwords for now. We would like a reader to find a word by describing it, such as "fear of heights". [PR #6](https://github.com/Aias/noah/pull/6) has an early version that runs a small model on the server.
