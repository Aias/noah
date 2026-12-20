# Pronunciations compared with the third page reading

The [third blind reading](dictionary-audit-sample-reading.md) of the printed pages writes out every pronunciation again. This batch compares those pronunciations with the record and has GPT-6.3-Astra (Astra) read crops of the 1898 printing where they differ. Of 300 pronunciations read, 12 are corrected to the print, 285 are confirmed and 3 are held. The [ledger](dictionary-audit-pronunciation-third-reading.jsonl) has a row for each, with the record's value, every reading, the view of the page where one was made, and the rule.

## Method

1. `compare.py` pairs each pronunciation of the third reading with its record entry by the pronunciation pass's own pairing, and folds both into the readers' notation. A pair that differs in a letter, a stress, a syllable break or a mark is a lead.
2. Leads whose only difference is a tick on a long vowel that the record has and the third reading lacks are set aside, for the reason given under the pilot below.
3. The pass's crop placer cuts the entry's opening lines from the 1898 printing. Astra reads each crop blind at high reasoning effort, 16 crops a call, and marks each reading certain or uncertain.
4. The pass's rule settles each row. The pronunciation changes where Astra and one other reading give the same letters, stresses and marks. The other reading can be a further blind reading of the crop by Opus or Fable, an earlier crop reading on file, or a reading of the page, the third reading included. A page reading does not count where the change would take away a mark of a kind readers miss. Accent weights come from the headword, as in the pass.
5. A correction waits for a view of the page where it changes a letter, takes away a mark of a kind readers miss, or rests on a reading Astra marks uncertain. A headless Opus call looks at the enlarged crop beside the candidate readings, in random order, and says which one the page prints, or neither. A contradiction Astra marks uncertain counts as no evidence until the view shows Astra's reading.
6. Where the record spells out a pronunciation that the print gives only in part, a correction sets the printed part and keeps the record's respelling as `data-full`, under the [ruling on abbreviated pronunciations](../.agents/skills/dictionary-audit/references/sources-and-lexical-behavior.md#editorial-rulings).

## What the pilot measured

On the 580 pages, 32,754 pronunciations of the third reading pair with a whole pronunciation in the record, and 3,272 of them (10.0%) are leads. Astra read a random 300 leads, and each contradiction was viewed on the page. 13 are record errors: 13 of 300, 4.3% (2.5% to 7.3%).

In 2,262 leads the only difference is a tick that the record has. The third reader misses ticks at page scale, and Astra gave the record's reading for 194 of the 195 such leads in the sample. Setting them aside leaves 1,010 leads, 31% of the cost, and keeps 12 of the 13 errors. The one lost is Dictyogen, whose wrong letter the third reading shares with the record, so its lead showed only the tick.

All 13 contradictions that Astra marked certain in the sample were record errors. Both that it marked uncertain, Nepa and Supermaxillary, were misreadings.

## Results

| Rows                         | Read | Corrected | Confirmed | Held |
| ---------------------------- | ---: | --------: | --------: | ---: |
| A random sample of 300 leads |  300 |        12 |       285 |    3 |
| All                          |  300 |        12 |       285 |    3 |

5 corrections and uncertain contradictions were viewed on the page. The view showed Astra's reading for 4, the record's for 1 and neither for 0.

**Corrections.** 2 of them set the printed part of a pronunciation the record spells out.

| Corrected because Astra and                  | Pronunciations |
| -------------------------------------------- | -------------: |
| an earlier blind reading of an enlarged crop |              6 |
| a further blind reading by Fable             |              3 |
| the first reading of the page                |              2 |
| a further blind reading by Opus              |              1 |

**Held.**

| Held because                                                                                            | Pronunciations | Entries        |
| ------------------------------------------------------------------------------------------------------- | -------------: | -------------- |
| the record gives the entry's heading no pronunciation, and the one after it belongs to a later headword |              1 | Coordinate     |
| Astra marks its reading uncertain and the page does not show it                                         |              1 | Nepa           |
| Astra and a reading of the page lack a mark that readers miss and the record has                        |              1 | Supermaxillary |

## Not compared

- The 2,262 leads with only a tick the record has. Scaled from the sample, they hold about 12 record errors (2 to 64).
- 1,778 headwords of braced groups on the 580 pages, such as Ai′gret under Aigrette. The pass pairs a braced group only where it opens a record of its own letters.
- Pronunciations where the record and the third reading share an error. These make no lead, so every rate above is a lower bound.
