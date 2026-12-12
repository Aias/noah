# Type styles

The print sets its text in four styles: roman, italic, bold and small capitals. This pass compares the style of each word in the record with the print and corrects the record where they differ. It applies 3,761 corrections to 3,011 entries. The [ledger](dictionary-audit-type-styles.jsonl) has a row for each, with the page, the column and the text before and after.

| Style in the record | Style in print | Corrections |
| ------------------- | -------------- | ----------: |
| Italic              | Roman          |       1,908 |
| Roman               | Italic         |       1,333 |
| Roman               | Small capitals |         138 |
| Small capitals      | Roman          |          95 |
| Small capitals      | Italic         |          86 |
| Italic              | Small capitals |          48 |
| Bold                | Italic         |          46 |
| Bold                | Roman          |          39 |
| Roman               | Bold           |          37 |
| Mixed               | Mixed          |          16 |
| Mixed               | Italic         |           5 |
| Small capitals      | Bold           |           4 |
| Roman               | Roman          |           3 |
| Mixed               | Roman          |           2 |
| Italic              | Bold           |           1 |

## What was wrong

- **Labels in running words.** The record set a whole bracketed label in italic. The print sets only the label proper in italic, as in "[_Obs._ except in the phrase]". The "or" of "[_Obs._ or _Prov. Eng._]" is usually roman.
- **Names tagged as italic.** GCIDE's tags for an alternate name, a kind, a genus, an order or a product bring italic type with them, and the print often sets the name in roman.
- **References set as plain words.** About 170 words that the print sets in small capitals, most of them after "See" or "Cf.", are now cross-references. Seven inflected forms that were plain text now carry the tag for an inflected form, so a search for "Gelt" or "Neuroses" finds them.
- **Examples and quoted words cut short or run on.** An example's italic covered one word too few or too many.
- **Compound headings split from their last word**, as in "**Succulent** plants".
- **Formulas.** The record set the variables of 45 entries' formulas in roman. The print sets them in italic. Digits, operators and function names stay roman.

## Method

1. Each word of the record was tied to its box on the scans of the 1907 printing (A to M) and the 1895 printing (N to Z) through the first blind page reading. 3,449,836 words have a box, and 221,401 more have a box interpolated from their neighbours on the line. Pronunciations, headwords and part-of-speech labels are left out, because the site sets their style by design.
2. A small image classifier learned the four styles from the record's own tags on half the pages and judged the other half, both ways round. No word was judged by a model that had trained on it. It agrees with the record on 99.8% of the words.
3. The lines where it disagrees or is unsure went to blind readers: 4,339 lines in the first round and 48,948 in two later ones. Opus read every line. GPT-6.3-Astra, a model of another family, read every line of the first round and the 1,098 lines of the later rounds and the random samples where Opus contradicted the record. No reader saw the record.
4. A correction needs two readers to give the same style, and the words beside it on the line to match the record, so that a word is not compared with the same word elsewhere on the line. Fable read the 72 lines where the first two readers differ, and two of the three decide.
5. Heavy inking can look like bold, and light bold can look like roman, so each reading that adds or takes away bold was also checked by eye. A letter named for its shape, as in "the letter U", keeps the sans-serif letter the print gives it.
6. A word made only of a capital and the letters c, o, s, v, w, x and z looks the same in small capitals and in roman. 55 such readings were set aside, and the record keeps its style unless the context makes the word a reference.

The words of an entry do not change, with one exception: Morphogeny's etymology regains its lost Greek word, "μορφή". The parser gives the same structure before and after for every entry except 20. Those are Morphogeny, nine entries where a word joined its heading, seven where an inflected form gained its tag, Cruelty and Falsify, whose author lines had stood as quotations of their own, and Nailery, whose "n." is now a part of speech. Every search name still works except three that were cut short: "To beat out of", "To walk" and "shearer" are now "To beat out of a thing", "To walk in" and "Cloth shearer".

## What the print's style does not decide

The site styles some elements by design, and this pass leaves them: part-of-speech labels, subsense letters, authors and citations, inflected forms, and quotations. A cross-reference keeps its link and shows the printed style inside it. The stylesheet had no rule for the source's `plain` tag, which marks roman type inside an italic or bold element, and now has one.

## What is left

- A correction whose words all matched their neighbours on the line was right in every one of 127 drawn at random and checked by eye. The less certain kinds were all checked by eye: 324 placed by the rest of the line, of which 9 were rejected, and 179 that take away bold or come from the last round, of which 30 were rejected.
- A second look at 4,000 lines drawn at random, read by Opus alone, shows 25 differences outside the styles the site sets by design. The pass has corrected 24 of them. The other is "cart" under Night, whose type is hard to judge.
- Where three readers do not agree on a word, it keeps the record's style.
- About 107,000 words of running text in printed entries, 3% of it, have no box on the scan. The pass compares one of them only when it stands on a line that was read for another word.
