## About Noah

Noah is a digitization of _Webster's Revised Unabridged Dictionary_ in its 1913 printing, corrected against scans of the printed pages.

## Downloads

- **`Webster1913.dictionary.zip`** is the dictionary for the Dictionary app and Look Up on a Mac.
- **`dict.jsonl.gz`** holds every entry, with one JSON record per line.
- **`dictionary.db.gz`** is an SQLite database of the entries, which the website is built from.

## Install on a Mac

1. Open the zip file. You get `Webster1913.dictionary`.
2. In the Dictionary app, choose File > Open Dictionaries Folder and move `Webster1913.dictionary` into that folder.
3. Quit and reopen Dictionary, then turn on Webster's 1913 Dictionary in its settings.

To update, replace the file in the same folder.

## Still incomplete

The 1913 Supplement has not been checked against the page. Everything that the book prints before A is included, and of the appendix only the pages of pictures, which are on the website. The [roadmap](https://github.com/Aias/noah/blob/main/ROADMAP.md) lists what is planned.

## Sources and license

The text started from GCIDE, a free electronic copy, and was corrected against the 1895, 1898, and 1907 printings. The [README](https://github.com/Aias/noah#sources) names every source.

The entries, the database, and the Mac dictionary are under the [GNU General Public License](https://github.com/Aias/noah/blob/main/LICENSE), version 3 or later. The pictures and their descriptions are under [CC0](https://github.com/Aias/noah/blob/main/public/illustrations/LICENSE).
