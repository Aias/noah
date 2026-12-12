# Type styles

The print sets its text in four styles: roman, italic, bold and small capitals. This pass compares the style of each word in the record with the print and corrects the record where they differ. It applies 3,794 corrections to 3,037 entries. The [ledger](dictionary-audit-type-styles.jsonl) has a row for each, with the page, the column and the text before and after.

| Style in the record | Style in print | Corrections |
| ------------------- | -------------- | ----------: |
| Italic              | Roman          |       1,900 |
| Roman               | Italic         |       1,322 |
| Small capitals      | Roman          |         131 |
| Roman               | Small capitals |         131 |
| Small capitals      | Italic         |          85 |
| Bold                | Roman          |          64 |
| Italic              | Small capitals |          48 |
| Bold                | Italic         |          46 |
| Roman               | Bold           |          36 |
| Mixed               | Mixed          |          16 |
| Small capitals      | Bold           |           4 |
| Mixed               | Italic         |           4 |
| Mixed               | Roman          |           3 |
| Roman               | Roman          |           3 |
| Italic              | Bold           |           1 |

## What was wrong

- **Labels in running words.** The record set a whole bracketed label in italic. The print sets only the label proper in italic, as in "[_Obs._ except in the phrase]". The "or" of "[_Obs._ or _Prov. Eng._]" is usually roman.
- **Names tagged as italic.** GCIDE's tags for an alternate name, a kind, a genus, an order or a product bring italic type with them, and the print often sets the name in roman.
- **References set as plain words.** About 170 words that the print sets in small capitals, most of them after "See" or "Cf.", are now cross-references. Seven inflected forms that were plain text now carry the tag for an inflected form, so a search for "Gelt" or "Neuroses" finds them.
- **Examples and quoted words cut short or run on.** An example's italic covered one word too few or too many.
- **Compound headings split from their last word**, as in "**Succulent** plants".
- **Formulas.** The record set the variables of 45 entries' formulas in roman. The print sets them in italic. Digits, operators and function names stay roman.

## Method

1. Each word of the record was tied to its box on the 1895 scan through the first blind page reading. 3,449,836 words have a box, and 221,401 more have a box interpolated from their neighbours on the line. Pronunciations, headwords and part-of-speech labels are left out, because the site sets their style by design.
2. A small image classifier learned the four styles from the record's own tags on half the pages and judged the other half, both ways round. No word was judged by a model that had trained on it. It agrees with the record on 99.8% of the words.
3. The lines where it disagrees or is unsure went to blind readers: 4,339 lines in the first round and 12,949 in the second. Opus read every line. GPT-6.3-Astra, a model of another family, read every line of the first round and the 943 lines of the second round and the random sample where Opus contradicted the record. No reader saw the record.
4. A correction needs both readers to give the same style, and the words beside it on the line to match the record, so that a word is not compared with the same word elsewhere on the line.
5. Heavy inking can look like bold, so each bold reading was also checked by eye. 40 were kept.

The words of an entry do not change, with one exception: Morphogeny's etymology regains its lost Greek word, "μορφή". The parser gives the same structure before and after for every entry except 20. Those are Morphogeny, nine entries where a word joined its heading, seven where an inflected form gained its tag, Cruelty and Falsify, whose author lines had stood as quotations of their own, and Nailery, whose "n." is now a part of speech. Every search name still works except three that were cut short: "To beat out of", "To walk" and "shearer" are now "To beat out of a thing", "To walk in" and "Cloth shearer".

## What the print's style does not decide

The site styles some elements by design, and this pass leaves them: part-of-speech labels, subsense letters, authors and citations, inflected forms, and quotations. A cross-reference keeps its link and shows the printed style inside it. The stylesheet had no rule for the source's `plain` tag, which marks roman type inside an italic or bold element, and now has one.

## What is left

- A second look at 4,000 lines drawn at random, read by Opus alone, shows 25 differences outside the styles the site sets by design. The pass had already found 23 of them. The other two are "Odontotormae" under Ichthyornis and "cart" under Night, whose type is hard to judge. That suggests a few hundred words in the whole dictionary still differ.
- The two readers disagree on 77 words, and one reader leaves out 70 more. These keep the record's style.
- About 107,000 words of running text in printed entries, 3% of it, have no box on the scan. The pass compares one of them only when it stands on a line that was read for another word.
