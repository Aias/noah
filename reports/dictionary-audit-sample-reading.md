# Third blind reading of a sample of pages

A third blind reading of 380 printed pages, drawn at random across the 17 page ranges of the [page-reading batches](dictionary-audit-page-reading-2.md), measures what the passes have left behind. One model read the columns of each page blind to the record, by the batches' own method (the same column pieces and the same reader prompt): Opus read 370 pages and Fable 10. The reading was compared with the record as it stands. The [ledger](dictionary-audit-sample-reading.jsonl) has a row for each difference.

The sample reading has 940,295 words. It differs from the record in 2,012 places. 48 are corrected and 5 are held. That puts what the passes left behind at 0.06 differences per 1,000 words, counting the corrections and the held places, and 0.05 corrections per 1,000 words.

## The sample

The pages of each range were shuffled with `random.Random(20261121)`, the ranges were taken in a shuffled order, and pages were drawn round-robin across them, leaving out the 145 pages of the 10 November benchmark (`sample-reading-plan.json` in `.context/dictionary-audit/exhaustive/`). Printed pages read: 1, 4, 5, 6, 11, 12, 18, 20, 22, 23, 24, 26, 29, 33, 34, 37, 38, 39, 40, 46, 47, 49, 53, 65, 79, 82, 84, 97, 101, 106, 109, 110, 111, 112, 114, 117, 118, 125, 126, 127, 135, 138, 139, 150, 161, 165, 172, 173, 176, 178, 180, 185, 188, 189, 200, 211, 215, 216, 217, 220, 222, 224, 230, 233, 238, 246, 251, 257, 264, 265, 275, 281, 284, 287, 288, 292, 296, 301, 312, 314, 320, 321, 329, 334, 336, 341, 344, 345, 353, 356, 357, 358, 362, 364, 366, 372, 373, 383, 384, 393, 402, 408, 420, 421, 428, 431, 432, 438, 441, 444, 448, 453, 457, 462, 477, 481, 482, 489, 503, 510, 513, 514, 517, 526, 528, 529, 533, 537, 539, 540, 542, 543, 548, 552, 565, 566, 567, 568, 569, 573, 582, 584, 590, 593, 595, 599, 600, 601, 602, 611, 620, 623, 631, 637, 649, 659, 666, 673, 677, 678, 683, 686, 693, 696, 702, 717, 722, 724, 725, 726, 728, 730, 733, 742, 743, 745, 746, 747, 756, 766, 767, 783, 785, 790, 791, 794, 795, 799, 802, 803, 805, 810, 820, 825, 827, 828, 830, 835, 837, 839, 847, 851, 852, 853, 859, 861, 862, 865, 868, 878, 888, 891, 901, 907, 908, 912, 917, 919, 921, 927, 930, 933, 935, 946, 963, 969, 970, 971, 972, 974, 982, 994, 999, 1000, 1002, 1008, 1014, 1022, 1027, 1028, 1030, 1033, 1044, 1045, 1046, 1051, 1052, 1062, 1063, 1064, 1068, 1071, 1079, 1086, 1088, 1089, 1092, 1093, 1096, 1114, 1124, 1125, 1126, 1128, 1134, 1140, 1148, 1150, 1156, 1164, 1165, 1168, 1173, 1185, 1186, 1191, 1194, 1195, 1200, 1207, 1210, 1215, 1217, 1230, 1231, 1235, 1238, 1239, 1245, 1259, 1260, 1261, 1262, 1263, 1281, 1291, 1292, 1295, 1298, 1299, 1301, 1302, 1303, 1306, 1310, 1311, 1323, 1324, 1327, 1330, 1339, 1340, 1380, 1381, 1386, 1392, 1393, 1399, 1400, 1401, 1404, 1405, 1406, 1409, 1433, 1435, 1436, 1437, 1443, 1445, 1449, 1450, 1451, 1453, 1463, 1472, 1473, 1492, 1496, 1497, 1499, 1510, 1511, 1513, 1515, 1519, 1524, 1529, 1530, 1541, 1542, 1544, 1548, 1550, 1554, 1556, 1560, 1563, 1566, 1572, 1575, 1585, 1591, 1595, 1600, 1615, 1624, 1626, 1630, 1631, 1638, 1641, 1642, 1646, 1647, 1649, 1655, 1656, 1662, 1666.

## What the differences are

| Where the difference lies      | Differences |
| ------------------------------ | ----------: |
| In a registered later addition |         772 |
| In the text itself             |         603 |
| A genus the print abbreviates  |         256 |
| Text only GCIDE has            |         119 |
| Unreadable in the reading      |         105 |
| Inside braces                  |          62 |
| Inside inflected-form brackets |          44 |
| In a pronunciation             |          44 |
| A source mark                  |           7 |

An open difference is settled only where two certain readings agree against the record: the new blind reading, and a blind reading by Opus of a strip of the 1898 printing that reads as the print. The 1898 strip reads as the new reading in 418 of the 603 open differences. Sense numbers and letters count as structure, as the senses-5 lesson describes, and are not changed here.

Under the ruling of 12 December 2026 that the print is the source of truth, a definition or etymology that GCIDE rewrote in the printed one's place is restored as a unit where every reading of the page and the 1898 strip agree on the printed text. Where Gutenberg's transcription of the 1913 printing agrees with the record and not with the older pages, the 1913 printing revised the passage, and the record stands. Later text that only GCIDE has, such as a later synonym line, stays after the printed text and is registered as a later addition. Each step compares every page read so far with the record as it stands, so the counts of earlier pages change as the record is corrected.

| Outcome                                                                                                                                                                                                    | Differences |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------: |
| Corrected                                                                                                                                                                                                  |          48 |
| In a registered later addition                                                                                                                                                                             |         804 |
| A genus the print abbreviates                                                                                                                                                                              |         256 |
| Text only GCIDE has                                                                                                                                                                                        |         119 |
| The source batch already decided this place                                                                                                                                                                |         116 |
| Unreadable in the reading                                                                                                                                                                                  |         105 |
| By hand, comparison artifact                                                                                                                                                                               |          89 |
| The 1898 reading does not side with the new reading                                                                                                                                                        |          86 |
| Inside braces                                                                                                                                                                                              |          62 |
| Inside inflected-form brackets                                                                                                                                                                             |          44 |
| In a pronunciation                                                                                                                                                                                         |          44 |
| Viewed on the page and read blind by Opus                                                                                                                                                                  |          35 |
| Page edge                                                                                                                                                                                                  |          34 |
| By hand, reading artifact                                                                                                                                                                                  |          27 |
| By hand, an abbreviated compound heading in the print, which the record spells out                                                                                                                         |          24 |
| By hand, a misprint the record corrects                                                                                                                                                                    |          22 |
| Structure                                                                                                                                                                                                  |          20 |
| By hand, page-edge artifact                                                                                                                                                                                |          16 |
| By hand, Gutenberg's 1913 text agrees with the record, so the 1913 printing revised the definition, and the later printing stands                                                                          |          13 |
| A source mark                                                                                                                                                                                              |           7 |
| By hand, the print abbreviates a compound heading that the record spells out                                                                                                                               |           7 |
| By hand, the record holds the 1913 Supplement's entry in place of the main printed one, which Gutenberg's 1913 text also prints                                                                            |           4 |
| The entry has an open hold                                                                                                                                                                                 |           4 |
| By hand, Gutenberg's 1913 text reads "is thirty inches for quick time, and thirty-six inches for double time" as the record does, so the 1913 printing revised the sentence, and the later printing stands |           4 |
| By hand, Gutenberg's 1913 text agrees with the record, so the 1913 printing revised the etymology, and the later printing stands                                                                           |           3 |
| By hand, only how the ordinal is written                                                                                                                                                                   |           2 |
| By hand, the record repeats the genus that the print gives once for three species, as it spells out an abbreviated genus                                                                                   |           2 |
| By hand, the record adds a word, and page-reading-4 kept it                                                                                                                                                |           1 |
| By hand, page-reading-7 ruled that the print misquotes Scott, who wrote "ravines", and Gutenberg's 1913 text has "ravines" too                                                                             |           1 |
| By hand, page-reading-8 ruled that the definition was rewritten after 1913 and the conjunction follows the rewrite                                                                                         |           1 |
| By hand, the record adds GCIDE's "unattractive", which the print and Gutenberg's 1913 text lack, so it stays                                                                                               |           1 |
| By hand, the record adds GCIDE's "usually used of a face                                                                                                                                                   |           1 |
| By hand, the record adds "to enrage                                                                                                                                                                        |           1 |
| By hand, page-layout artifact                                                                                                                                                                              |           1 |
| By hand, the record adds text the print lacks, which the batches keep                                                                                                                                      |           1 |
| By hand, Gutenberg's 1913 text agrees with the record's label, so the 1913 printing revised it, and the later printing stands                                                                              |           1 |
| By hand, the record's sense 8 rewrites the printed phrase "To place                                                                                                                                        |           1 |
| By hand, page-reading-14 read the 1898 printing without "incursion of an enemy                                                                                                                             |           1 |
| By hand, Gutenberg's 1913 text agrees with the record, so the 1913 printing revised the name to Erigeron annuus, and the later printing stands                                                             |           1 |
| By hand, the record spells out the print's "God you                                                                                                                                                        |           1 |
| By hand, the record sets GCIDE's heading "Chrome steel" before the printed Chromium steel, which Gutenberg's 1913 text lacks                                                                               |           1 |
| By hand, Gutenberg's 1913 text agrees with the record's "1st pref. un-", the 1913 printing's form for these etymologies, so the later printing stands                                                      |           1 |

## Cost

1,110 Opus calls and 30 Fable calls read the 1,140 columns, and 100 Opus calls read the 1898 strips. The ledger's `reader` field gives the model that read each difference's column.

## Limits

- The sample's pages are not contiguous, so an entry that runs onto a page outside the sample is compared only in part. Differences at those page edges are set aside.
- The comparison is by word, as in the batches. It does not compare punctuation, capitals or type styles.
- One blind reading sees a difference where the record and the print agree about 5 times in 1,000 words (the benchmark of 10 November). The 1898 strip and the hand review remove those.
