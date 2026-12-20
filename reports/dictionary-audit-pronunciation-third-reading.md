# Pronunciations compared with the third page reading

The [third blind reading](dictionary-audit-sample-reading.md) of the printed pages writes out every pronunciation again. This batch compares those pronunciations with the record and has GPT-6.3-Astra (Astra) read crops of the 1898 printing where they differ. Astra also reads the record's own pronunciations that the [existing-pronunciation audit](dictionary-audit-pronunciation-existing.md) settled from the page readings and a closer reading by Claude alone. Of 2,389 pronunciations read, 173 are corrected to the print, 2,127 are confirmed and 89 are held. The [ledger](dictionary-audit-pronunciation-third-reading.jsonl) has a row for each, with the record's value, every reading, the view of the page where one was made, and the rule.

## Method

1. `compare.py` pairs each pronunciation of the third reading with its record entry by the pronunciation pass's own pairing, and folds both into the readers' notation. A pair that differs in a letter, a stress, a syllable break or a mark is a lead.
2. Leads whose only difference is a tick on a long vowel that the record has and the third reading lacks are set aside, for the reason given under the pilot below.
3. The pass's crop placer cuts the entry's opening lines from the 1898 printing. Astra reads each crop blind at high reasoning effort, 16 crops a call, and marks each reading certain or uncertain.
4. The pass's rule settles each row. The pronunciation changes where Astra and one other reading give the same letters, stresses and marks. The other reading can be a further blind reading of the crop by Opus or Fable, an earlier crop reading on file, or a reading of the page, the third reading included. A page reading does not count where the change would take away a mark of a kind readers miss. Accent weights come from the headword, as in the pass.
5. A correction waits for a view of the page where it changes a letter, takes away a mark of a kind readers miss or a mark below a letter, or rests on a reading Astra marks uncertain. A headless Opus call looks at the enlarged crop beside the candidate readings, in random order, and says which one the page prints, or neither. A contradiction Astra marks uncertain counts as no evidence until the view shows Astra's reading, and so does a view that marks itself uncertain until a look by eye settles it.
6. A correction that the pronunciation pass took back after a view of the page stays held.
7. Where the record spells out a pronunciation that the print gives only in part, a correction sets the printed part and keeps the record's respelling as `data-full`, under the [ruling on abbreviated pronunciations](../.agents/skills/dictionary-audit/references/sources-and-lexical-behavior.md#editorial-rulings).

## What the pilot measured

On the 580 pages, 32,754 pronunciations of the third reading pair with a whole pronunciation in the record, and 3,272 of them (10.0%) are leads. Astra read a random 300 leads, and each contradiction was viewed on the page. 13 are record errors: 13 of 300, 4.3% (2.5% to 7.3%).

In 2,262 leads the only difference is a tick that the record has. The third reader misses ticks at page scale, and Astra gave the record's reading for 194 of the 195 such leads in the sample. Setting them aside leaves 1,010 leads, 31% of the cost, and keeps 12 of the 13 errors. The one lost is Dictyogen, whose wrong letter the third reading shares with the record, so its lead showed only the tick.

All 13 contradictions that Astra marked certain in the sample were record errors. Both that it marked uncertain, Nepa and Supermaxillary, were misreadings.

## Results

| Rows                                                                       |  Read | Corrected | Confirmed | Held |
| -------------------------------------------------------------------------- | ----: | --------: | --------: | ---: |
| A random sample of 300 leads                                               |   300 |        12 |       285 |    3 |
| The other leads left by the filter                                         |   906 |        82 |       783 |   41 |
| The record's own pronunciations that the existing-pronunciation audit read | 1,183 |        79 |     1,059 |   45 |
| All                                                                        | 2,389 |       173 |     2,127 |   89 |

- Among the filtered leads the sample did not hold, 82 of 906, 9.1% (7.4% to 11.1%) are record errors.
- Among the record's own pronunciations that the existing-pronunciation audit read, 79 of 1,183, 6.7% (5.4% to 8.2%) are record errors.

71 corrections and uncertain contradictions were viewed on the page. The view showed Astra's reading for 67, the record's for 3, the third reading's for 1 and none of them for 0. To check the views, 8 of the same crops were also read by eye, and 8 of the looks agree with the view. 4 more corrections were looked at by eye where the readings on file disagree, and the page shows Astra's reading in 4.

**Corrections.** 34 of them set the printed part of a pronunciation the record spells out.

| Corrected because Astra and                  | Pronunciations |
| -------------------------------------------- | -------------: |
| an earlier blind reading of an enlarged crop |            115 |
| the first reading of the page                |             24 |
| the third reading of the page                |             17 |
| a further blind reading by Fable             |             15 |
| a further blind reading by Opus              |              1 |
| the second reading of the page               |              1 |

**Held.**

| Held because                                                                                                                                                                            | Pronunciations | Entries                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------: | -------------------------------------------------------------------------------------------------------------- |
| its syllables or stresses do not line up with the headword                                                                                                                              |             34 | Ambrosia, Balancereef, Balsamation, Balsamiferous, Breechcloth, Calamistration, Caravan, Colophony, and others |
| it holds something other than a respelling                                                                                                                                              |             17 | A, Chamois, Form, Forte, Foulard, Gape, Magyar, Mainsail, and others                                           |
| the crop cut to show the entry alone shows another headword of the same spelling                                                                                                        |              8 | Formal, Kytomiton, Orthoepist, Piligerous, Placate, Razure, Totear, Tragedienne                                |
| the reading is that of an entry with the same headword                                                                                                                                  |              6 | Adversary, Alternate, Dog, Even, Indian, Quarter                                                               |
| Astra gives a reading that no other reader gives, and a further reading gives the pronunciation of the record                                                                           |              5 | Allwhere, Divertissement, Dreadful, Figurine, Tupai                                                            |
| Astra gives a reading that no other reader gives                                                                                                                                        |              4 | Antisplenetic, Cabezon, Criosphinx, Microspectroscope                                                          |
| Astra and a reading of the page lack a mark that readers miss and the record has                                                                                                        |              4 | Meninges, Perjure, Repossess, Supermaxillary                                                                   |
| Astra finds no pronunciation in the crop                                                                                                                                                |              2 | Amour propre, Orthodoxality                                                                                    |
| the view of the page does not settle the mark                                                                                                                                           |              2 | Antilogarithm, Ton                                                                                             |
| the page viewed enlarged does not show the reading                                                                                                                                      |              2 | Contentful, Lituite                                                                                            |
| Astra marks its reading uncertain and the page does not show it                                                                                                                         |              2 | Innocuous, Nepa                                                                                                |
| the record gives the entry's heading no pronunciation, and the one after it belongs to a later headword                                                                                 |              1 | Coordinate                                                                                                     |
| not read                                                                                                                                                                                |              1 | Rangle                                                                                                         |
| a view of the page in the pronunciation pass held this correction back: the readings of the crop and of the page divide between a short and a long i, and the print does not show which |              1 | Witen                                                                                                          |

## Not compared

- The 2,262 leads with only a tick the record has. Scaled from the sample, they hold about 12 record errors (2 to 64).
- 1,778 headwords of braced groups on the 580 pages, such as Ai′gret under Aigrette. The pass pairs a braced group only where it opens a record of its own letters.
- Pronunciations where the record and the third reading share an error. These make no lead, so every rate above is a lower bound.
