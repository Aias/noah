# Roadmap

This is the work we still plan to do, roughly in order. The [README](README.md#status) says how far each part has come.

## Waiting for a better scan

If you know of a readable scan of either of these, please open an issue.

- **The 1913 Supplement.** Its entries are here as typed text, but we have not been able to check them against the page. Most of our [open questions](reports/dictionary-audit-holds.jsonl) and most of the places marked as missing are waiting for it. Many of its entries also lack their pronunciation.
- **N to Z in a printing from 1907 or later.** For this half we read the 1895 and 1898 printings, so we can miss changes the publisher made afterward.

## Later

- **The back matter.** Each part becomes a section of the scrolling book with a line on its contents page, before A or after Z as in print. The shorter lists of the appendix come first (91 pages), with the list of heraldic roundels and the essay on the English alphabet from the picture pages, then the gazetteer and the biographical dictionary (156 pages).
- **Credits for the engravers.** The preface of 1864, which the book reprints, credits the wood engravings to John Andrew of Boston, and the toboggan slide under _Toboggan_ is signed by W. Hopson. We will credit both in the README, look for more signatures along the edges of the pictures, and credit a single picture wherever we find one.
- **Notes on bookmarks.** A reader could write down why they like a word or where they found it, and see the note beside the bookmark. The API and the MCP server would show and change the notes too, so an AI app could add one when it bookmarks a word.
- **Releases that make themselves.** The website changes after every merge, but someone has to make each new version of the downloads by hand. GitHub would build and publish one every week if anything has changed, or whenever we ask for it ([#176](https://github.com/Aias/noah/issues/176)).
