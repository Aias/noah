# The record's own pronunciations

About 23,000 headwords had a whole pronunciation before the [pronunciation pass](dictionary-audit-pronunciation.md) began. This pass compares those with the two blind page readings, reads the ones both readers question on the 1898 printing, and corrects 469. The [ledger](dictionary-audit-pronunciation-existing.jsonl) has a row for each pronunciation that was read again.

## Which ones were read again

20,757 entries have a whole pronunciation in the record and one from each reader.

| How the record stands against the two readings       | Entries |
| ---------------------------------------------------- | ------: |
| The record and both readers are the same             |  14,281 |
| The record sides with one reader at every letter     |   2,438 |
| The record has a mark of a kind readers miss         |   1,132 |
| The record spells out what the print abbreviates     |   1,592 |
| Both readers have another mark                       |     304 |
| The record and the two readers give three marks      |     511 |
| Both readers have other letters, hyphens or stresses |     419 |
| One reader has other letters, hyphens or stresses    |      80 |

The last four rows, 1,314 entries, were read again. A mark of a kind readers miss is no evidence against the record, and a respelling that the print abbreviates has [its own section](dictionary-audit-pronunciation.md#respellings-that-the-page-abbreviates).

## Rule

The entry's first lines were cut from the 1898 printing, enlarged three times, and read blind. A letter, a stress or a mark changes only where that reading and both page readings give the same thing. Three more conditions hold a change back. The record keeps a mark of a kind readers miss, such as the tick on a long vowel, even when no reading shows it. A stressed vowel keeps its mark when the readings show none, because a vowel in a stressed syllable is never printed bare and the page has lost the mark. And an entry must be paired with its printed entry for certain by both readers.

Corrections include "(fẽr)" to "(fĭp′p’l)" under Fipple; "(să′chem)" to "(sā′chem)" under Sachem; "(păth′ĭc)" to "(păth′ĭk)" under Pathic; "(ĭm-pĕrˊȧ-tō′rĭ-val)" to "(ĭm-pĕrˊȧ-tō′rĭ-al)" under Imperatorial; "(bȧ-sĭs′ẽr-ōt)" to "(bȧ-sĭs′ẽr-īt)" under Basicerite; "(thẽr′mŏl′ō̍-jy̆)" to "(thẽr-mŏl′ō̍-jy̆)" under Thermology; "(ăl′ma-năk; 277)" to "(a̤l′mȧ-năk; 277)" under Almanac.

## What stayed

| Reason                                                                | Entries |
| --------------------------------------------------------------------- | ------: |
| The readings confirm the record                                       |     508 |
| The three readings do not share their letters and stresses            |      93 |
| The print gives part of the respelling, and the record sets that part |      65 |
| Its syllables or stresses do not line up with the headword            |      55 |
| The readings do not agree on the mark that differs                    |      48 |
| The readings do not agree on a mark of the other form                 |      32 |
| It holds something other than a respelling                            |      22 |
| The entry has several headwords or has changed since it was read      |       6 |
| The entry is not paired with its printed entry for certain            |       5 |
| The readings show no mark on a stressed vowel that the record marks   |       4 |
| The crop did not show the entry                                       |       3 |
| The headword's own stress marks are unsound                           |       2 |

## Read again by another model family

The page readings question none of the pronunciations below together, so no closer reading had covered them. On 2026-12-12 GPT-6.3-Astra, which belongs to another model family than the page readers, read 17,794 of them blind on an enlarged crop of the 1898 printing. 174 are corrected. The [ledger](dictionary-audit-pronunciation-existing-2.jsonl) has a row for each.

| How the record stands against the page readings                      | Entries |   Read | Corrected | Waits for another reading |
| -------------------------------------------------------------------- | ------: | -----: | --------: | ------------------------: |
| It sides with one page reading at every letter                       |   2,438 |  2,432 |       101 |                         7 |
| Both page readings match it                                          |  14,281 | 14,234 |        38 |                        20 |
| It has a mark of a kind readers miss that neither page reading gives |   1,132 |  1,128 |        35 |                         1 |

A pronunciation changes only where Astra's reading and one other reading give the same letters, stresses and marks. The other reading is one of the two page readings, or a further blind reading by Opus or Fable. Where the change would take away a mark of a kind readers miss, such as the tick on a long vowel, or turn two dots below a vowel into one, a page reading does not count, because two readers can miss the same mark: Astra and a page reading both lack the tick that the print has under Bicaudate. The weight of an accent changes only where Astra and a further reading of the crop give the same weights.

Corrections include "(ăk-sĕs′sȧ-ry̆; 277)" to "(ăk-sĕs′sā̍-ry̆; 277)" under Accessary; "(-ȧ-ry̆)" to "(-ā̍-ry̆)" under Allodiary; "(ăn′īl-nĕs)" to "(ăn′ĭl-nĕs)" under Anileness; "(bălˊȧ-nĭf′ẽr-ŭs)" to "(bălˊȧ-nĭf′-ẽr-ŭs)" under Balaniferous; "(-bŭmp′)" to "(-bŭmpˊ)" under Bitterbump; "(-swa̤rd’)" to "(-swa̤rdˊ)" under Greensward.

| Why the others stay                                                                                                                                                                           | Entries |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------: |
| Astra gives the same letters, stresses, marks and weights                                                                                                                                     |  11,906 |
| Astra gives the same letters, stresses and marks                                                                                                                                              |   5,500 |
| The entry has changed since it was read                                                                                                                                                       |      87 |
| Astra finds no pronunciation in the crop                                                                                                                                                      |      33 |
| The correction waits for a view of the 1907 page that shows its line and confirms it                                                                                                          |      30 |
| Astra gives a reading that no other reader gives, and a further reading gives the pronunciation of the record                                                                                 |      13 |
| Astra gives the accents other weights, and no other reading does                                                                                                                              |       9 |
| The record prints only the end of the pronunciation and the crop shows a whole one, which belongs to another entry of the same spelling                                                       |       5 |
| The reading moves the bar of the double o onto another letter                                                                                                                                 |       4 |
| Whether the 1907 page bars the th, which the page at this size does not show clearly                                                                                                          |       4 |
| The reading is that of an entry with the same headword                                                                                                                                        |       4 |
| The crop cut to show the entry alone shows another headword of the same spelling                                                                                                              |       3 |
| Astra and a reading of the page lack a mark that readers miss and the record has                                                                                                              |       3 |
| Astra gives a reading that no other reader gives                                                                                                                                              |       3 |
| It holds something other than a respelling                                                                                                                                                    |       3 |
| The weights read on the page leave a whole word without a heavy accent                                                                                                                        |       2 |
| The mark over the a on the 1907 page may be a circumflex or a tick over a macron, and the page at this size does not show which                                                               |       2 |
| Gemini Neon, standing in GPT-6.3-Astra's place for letters and marks, and Astra's reading of a taller band give the record's pronunciation with a page reading, against Astra's first reading |       2 |
| The 1907 page prints the whole pronunciation the record gives, and the reading gives only its end                                                                                             |       1 |
| The 1907 page at this size does not show whether the i bears a macron and tick or a breve                                                                                                     |       1 |
| The 1907 page prints ōs without a final e, as the record does                                                                                                                                 |       1 |
| Gemini Neon, standing in GPT-6.3-Astra's place for letters and marks, and Astra's reading of a taller band give the record's earlier pronunciation, and a view of that band shows it, certain |       1 |
| The weight of the accent is not clear on the 1907 page at this size                                                                                                                           |       1 |
| The 1907 page prints the pronunciation the record gives                                                                                                                                       |       1 |
| The 1907 page appears to print the tilde the record has over the e                                                                                                                            |       1 |

28 readings that differ from the record wait for a further blind reading of the same crop by Fable or Opus, and 57 entries in the first table are not yet read.

## Limits

- Only pronunciations after a headword are covered, and only where both readers pair the entry with a printed one.
- Where the two readers differ from each other and from the record, one closer reading does not settle the mark, and the record stays.
- The corrected pronunciation takes the weight of each accent from the headword, as the pronunciation pass does.
