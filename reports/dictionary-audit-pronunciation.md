# Headword pronunciation pass

The print gives a pronunciation in parentheses after most headwords. The record had one for about 23,000 of its 120,705 headwords. This pass adds 62,367 printed pronunciations and replaces 3,577 damaged ones. 36,431 of the additions and 1,499 of the replacements come from the two blind readings that the [page-reading batches](dictionary-audit-page-reading-2.md) already made. The other 25,936 additions and 2,078 replacements needed a closer reading of an enlarged crop. 93,800 headwords now carry a whole pronunciation.

A pronunciation is added from the page readings only where both readers give the same marks and the reading falls outside the cases where readers are known to miss a mark. 63 printed pronunciations stay out for now. Each has a row in its ledger that says why.

| Pages     | Record lacked |  Added | Replaced | After a closer reading | Could hide a missed mark | Readers differ | Other held | Ledger                                           |
| --------- | ------------: | -----: | -------: | ---------------------: | -----------------------: | -------------: | ---------: | ------------------------------------------------ |
| 1–50      |           915 |    598 |        3 |                    313 |                        0 |              0 |          1 | [jsonl](dictionary-audit-pronunciation-2.jsonl)  |
| 51–150    |           324 |    161 |        0 |                    160 |                        0 |              0 |          3 | [jsonl](dictionary-audit-pronunciation-3.jsonl)  |
| 151–250   |         2,402 |  1,340 |        6 |                  1,050 |                        0 |              1 |          5 | [jsonl](dictionary-audit-pronunciation-4.jsonl)  |
| 251–350   |         3,808 |  1,687 |      572 |                  1,546 |                        1 |              1 |          1 | [jsonl](dictionary-audit-pronunciation-5.jsonl)  |
| 351–450   |         4,561 |  2,167 |      249 |                  2,141 |                        0 |              0 |          4 | [jsonl](dictionary-audit-pronunciation-6.jsonl)  |
| 451–550   |         4,806 |  2,613 |       25 |                  2,163 |                        1 |              1 |          3 | [jsonl](dictionary-audit-pronunciation-7.jsonl)  |
| 551–650   |         4,097 |  2,407 |       30 |                  1,655 |                        2 |              0 |          3 | [jsonl](dictionary-audit-pronunciation-8.jsonl)  |
| 651–750   |         4,095 |  2,357 |        9 |                  1,725 |                        0 |              0 |          4 | [jsonl](dictionary-audit-pronunciation-9.jsonl)  |
| 751–850   |         4,209 |  2,488 |       14 |                  1,704 |                        0 |              1 |          2 | [jsonl](dictionary-audit-pronunciation-10.jsonl) |
| 851–960   |         4,903 |  2,737 |       13 |                  2,148 |                        1 |              1 |          3 | [jsonl](dictionary-audit-pronunciation-11.jsonl) |
| 961–1060  |         5,007 |  2,835 |        5 |                  2,164 |                        0 |              2 |          1 | [jsonl](dictionary-audit-pronunciation-12.jsonl) |
| 1061–1160 |         5,262 |  2,742 |       18 |                  2,497 |                        2 |              2 |          1 | [jsonl](dictionary-audit-pronunciation-13.jsonl) |
| 1161–1260 |         3,523 |  1,195 |      505 |                  1,822 |                        0 |              0 |          1 | [jsonl](dictionary-audit-pronunciation-14.jsonl) |
| 1261–1360 |         4,140 |  2,614 |       20 |                  1,505 |                        0 |              0 |          1 | [jsonl](dictionary-audit-pronunciation-15.jsonl) |
| 1361–1460 |         3,758 |  2,299 |       10 |                  1,446 |                        1 |              0 |          2 | [jsonl](dictionary-audit-pronunciation-16.jsonl) |
| 1461–1560 |         4,389 |  2,450 |        2 |                  1,934 |                        0 |              3 |          0 | [jsonl](dictionary-audit-pronunciation-17.jsonl) |
| 1561–1681 |         5,808 |  3,741 |       18 |                  2,041 |                        0 |              1 |          7 | [jsonl](dictionary-audit-pronunciation-18.jsonl) |
| Total     |        66,007 | 36,431 |    1,499 |                 28,014 |                        8 |             13 |         42 |                                                  |

"Record lacked" counts entries that both readers pair with a printed entry, where the print has a pronunciation and the record had none or a damaged one.

## Method

1. **Pair entries.** Each record entry is paired with the printed entry of each reader by its opening words, as in the [homograph order pass](dictionary-audit-homograph-order.md). 105,296 of the record's 111,589 entries are paired by both readers. The print has a pronunciation for 86,760 of them.
2. **Bring both readings to one notation.** The readers write the same printed mark in several ways. A macron with a tick, a dot or an acute above it is one mark, the vowel of "senate" or "event". A y with any mark is the y of "pity", because the notation has no other marked y. An a with a ring or an accent is the dotted a of "ask", which the second reader writes that way about 2,000 times. The long and short oo are each written one way, and every stress mark and apostrophe is compared as one sign.
3. **Require agreement.** The two readings must then be equal, letter for letter and mark for mark.
4. **Set aside what readers miss.** The record's own pronunciations show where two agreeing readers can both be wrong. Those cases are listed below and stay out.
5. **Write the record's markup.** Each mark becomes a combining hex reference after its letter. An unmarked vowel outside "oi", "ou" and "oo" is set in italic, as the print sets its obscure vowels and as the record's existing pronunciations do. The printed form is kept as it is, so a pronunciation that gives only the last syllables stays partial.
6. **Take the stress weights from the headword.** The readers do not tell a heavy stress mark from a light one. The record's headword has both, so each stress in the respelling takes the weight of the same syllable of the headword. A pronunciation whose syllables or stresses do not line up with the headword stays out, and so does one under a headword whose own marks are unsound, such as two heavy marks in one word.

## What the record's own pronunciations show

12,601 entries already had a whole pronunciation and fall in the class that is added. The same steps were run on them as a check.

| Result                                                              | Entries |
| ------------------------------------------------------------------- | ------: |
| The markup built from the readings is the record's own              |  10,899 |
| Same marks, with the record writing italics or a weight differently |     113 |
| The record spells out what the print abbreviates                    |   1,194 |
| A mark differs                                                      |     185 |
| A letter differs                                                    |      96 |
| A stress or a section number differs                                |      71 |
| The lengths differ in another way                                   |      43 |

A mark differs in 1.5% of these entries. Many of the differences are the record's own slips: "clăm" for "klăm" under Clam, "ĭn-kûv′" under Incurve, "pĕr-ĕn′nĭ-yy̆" under Perennity. The 1,194 spelled-out forms are full respellings where the print has only the last syllables, as "ăk-kloi′" under Accloy for the printed "-kloi′". The record sets only the printed part of an abbreviated pronunciation. 2,182 of them, headwords and forms together, have the whole respelling on the same element as `data-full`, and readers see it on hover, tap or focus. A vowel the print drops is written ’, as in "-ĭz’m" and "-b’l".

Of the 1,499 pronunciations that the page readings replace, 241 were bare placeholders. The other 1,258 had lost their vowels but kept their consonants, hyphens and stress marks. The new reading fits that surviving frame in 1,203 of them. The other 55 are mostly slips inside the damaged text.

## Where two readers agree and are both wrong

| Case                                                        | Held back |
| ----------------------------------------------------------- | --------: |
| A plain long vowel in a syllable without stress             |         6 |
| A plain long vowel in a word the print marks as foreign     |         1 |
| "th", which may be the barred th of "then"                  |         1 |
| A vowel with dots below, where one dot and two are confused |         2 |
| An n before k or g, which may carry the line under it       |         0 |

A pronunciation can fall under more than one case. 8 are held back in all.

The first case is the largest. The print sets a small tick on the macron of the vowels of "senate", "event", "idea", "obey" and "unite". Of 4,077 such vowels in the record's pronunciations, both readers saw the tick on 15%, one reader on 44%, and neither on 40%. A tick that either reader saw is almost always real: readers put one on under 1% of the record's 7,621 plain long vowels. A plain long vowel in an unstressed syllable therefore proves nothing, and those pronunciations wait for a closer reading.

## Audit against the 1898 printing

200 pronunciations added from the page readings were drawn at random, 100 from each volume. For each, the entry's first lines were cut from the 1898 printing and enlarged three times, and Opus transcribed the pronunciation without seeing the draft.

| Result                                           | Count |
| ------------------------------------------------ | ----: |
| The reader found the entry in the crop           |   185 |
| Its reading equals the draft                     |   181 |
| The crop showed a neighbouring entry (Downiness) |     1 |
| The draft is wrong                               |     3 |

The three errors were checked by eye on the crops. Déblai has ticked vowels under its stress marks, as French words do. Diesinker has the n with a line under it. Both cases were then added to the list above and are held back throughout, so neither word was added from the page readings. Didine reads "dī′dīn" in print where both readers have "dī′dĭn". That one has no pattern, and it stands in the record as the readers gave it. On this sample about one added pronunciation in 180 has a wrong mark of that kind, and the sample is small enough that the true rate could be as high as 3%.

## Closer reading

The pronunciations held back above need marks that a reader of the whole column misses. For each, the entry's first lines were cut from the 1898 printing, enlarged three times, and read blind by Opus. The closer reading covers printed pages 1 to 1681. With the second closer reading described below, it adds 25,936 pronunciations and replaces 2,078 damaged ones.

The three readings are then fused letter by letter. All three must have the same letters, hyphens and stresses. A mark stands when the closer reading gives it and a page reader agrees, or when the closer reading shows one of the marks page readers miss: the tick, the line under n, the bar through th, or the other count of dots below. A mark that a page reader saw and the closer reading did not is left open.

Before the pass ran, the closer reading was tried on 200 entries whose existing pronunciation has one of those marks. It saw 144 of 147 ticks and added none to 71 plain long vowels. The two page readers had both seen six of those ticks. A second closer reading of the same crops missed different ticks: only one was missed by both. Fused with the page readings, the result equals the record in 129 of 133 entries where the record and the print give the same form.

| Outcome of 28,077 closer readings                                      | Entries |
| ---------------------------------------------------------------------- | ------: |
| Added                                                                  |  25,936 |
| Replaced a damaged pronunciation                                       |   2,078 |
| The entry has several headwords                                        |      32 |
| Astra gives a reading that no earlier reader gave                      |      11 |
| Astra finds no pronunciation printed after the headword                |       8 |
| The weights read on the page leave a whole word without a heavy accent |       5 |
| It holds something other than a respelling                             |       3 |
| No two closer readings give the accents the same weights               |       2 |
| Astra gives no reading                                                 |       2 |

A reading that keeps a plain long vowel in an unstressed syllable rests on one closer reading having seen no tick there. A second closer reading of those entries would catch most of the ticks the first one missed.

## Second closer reading

The first closer reading left 8,293 entries open that another reading could settle. 4,700 had never been found on the 1898 page. 1,862 crops had not shown the entry. In 1,731 the closer reading had other letters or marks than the page readings.

Each entry is now placed in another way. The reader's lines of its column are lined up with the words recognized on the scan, which gives the line the entry starts on. That line is carried to the 1898 page, and the crop is set on the headword where the 1898 page's own recognized words show it. Only 0 entries are still without a crop that shows them.

Where a first closer reading exists, both closer readings are fused with the page readings. Two closer readings that agree stand. A mark of a kind readers miss stands when either closer reading shows it. Otherwise three of the four readings must agree. On the calibration entries that rule equals the record in 137 of 141 entries where the record and the print give the same form. Of the other four, one is a missed tick, one a missed bar through th, one a breve that the 1898 page itself lacks, and one a neighbouring entry with the same headword.

The second pass adds 6,753 pronunciations and replaces 453 damaged ones.

| Settled by                                                                                          | Entries |
| --------------------------------------------------------------------------------------------------- | ------: |
| Both page readings and one closer reading                                                           |   3,594 |
| Two closer readings that agree                                                                      |   3,396 |
| One page reading and one closer reading, where the other page reading has other letters or stresses |     101 |
| Two closer readings, one of which shows a mark the other missed                                     |      66 |
| Two closer readings, and both page readings on the mark where they differ                           |      48 |
| Two closer readings that agree, where the page readings have other hyphens or stresses              |       1 |

### Entries beside a same-spelled entry

The reader is told only the headword. Where two entries with the same headword stand within two lines of each other, it can transcribe the wrong one. Of the pronunciations the first closer reading wrote, 447 have such a neighbour, and twelve of those neighbours have a pronunciation of the same shape with other marks. All twelve were read by eye on the 1898 page. Eleven were right. River, one who rives, had taken the short i of the river, and is corrected to (rīv′ẽr). The second pass holds such entries back until a reading that tells the reader which entry to take.

## Later readings

**Readings made for the headwords.** The [headword pass](dictionary-audit-headword.md) read the first lines of about 2,900 entries again, to check a headword or because a pronunciation waited on one, and each reading also wrote out the pronunciation. Fused with the earlier readings, and with the headwords corrected, they settle 1,029 more pronunciations.

**A second closer reading for what rested on one.** A pronunciation that keeps a plain long vowel without stress, a plain th, an n before k or g, or dots below stood on one closer reading having seen nothing more there. 9,825 of them have now been read a second time. The second reading confirms 9,539 and corrects 166, most of them by adding the tick on a long vowel that the first reading missed. In 120 the two closer readings differ in a way the page readings do not settle, and the record stays as it is. Entries that stand beside a same-spelled entry were read with the reader told which entry to take, which adds 27 pronunciations that had been held back for that reason.

**Accent weights read from the page.** Where a pronunciation's accents do not line up with the headword's, their weights cannot come from the headword. Two closer readings then give them: the reading that wrote out the pronunciation, and one that is asked only how thick each accent in the parentheses is, beside a reference image. Tried on pronunciations whose weights the record has, the second was right in all 70 where it called itself certain. Where the two agree, the pronunciation is built with those weights: 697 so far.

**Accent weights from a wrong heading.** After blind readings of the 1898 printing by GPT-6.3-Astra and Opus 5.6, 213 headings have other accent weights than the [headword pass](dictionary-audit-headword.md#headings-with-two-heavy-accents) gave them. 26 pronunciations took the wrong weight from these headings. Both readers read them on the same crops. The record follows them where they agree, and the agent decided the faint accents where they do not. The [ledger](dictionary-audit-heading-accents.jsonl) has the rows.

**Held pronunciations read again.** A held-back pronunciation is written where two closer readings give it letter for letter and mark for mark, the rules above take it against the page readings, and it builds against the headword as it now stands, with its accent weights read from the page where they do not line up with the headword's. 170 already had the readings they needed and had been held only by the pipeline of their day: a headword corrected since, an earlier reading written with accent weights, a mark the markup now takes, or a row that no later fuse took up. 654 more are settled by a further closer reading by Fable, made blind on an enlarged crop of the 1898 printing, that agrees with an earlier closer reading. 262 are settled by a further Opus reading, of the first lines of the entry or of the thickness of the accents alone, that agrees with an earlier one. 548 of these take their accent weights from two readings of the page.

**Held pronunciations read by another model family.** On 2026-12-12 GPT-6.3-Astra read every pronunciation that was still held back, blind, on an enlarged crop of the 1898 printing. Astra belongs to another model family than the page readers and the earlier closer readers, so it does not share their habits. On 80 pronunciations that were already settled, 40 of them hard ones, it had given all 80 letter for letter and mark for mark. A held-back pronunciation is now written where Astra's reading equals, letter for letter and mark for mark, a reading that an earlier reader gave it, from the page or from a crop. Astra decides between readers who differ, and no reading is preferred for having one mark more. Where Astra gives a reading of its own, or none, the pronunciation stays held and its ledger row has Astra's reading. In 29 of them, accent weights aside, only one earlier reading was the same as Astra's, and two others agreed on something else. All 29 were checked by eye, and the print has Astra's reading. 424 are settled this way and 63 stay held.

Neither the page readers nor the closer readers are right by default. 132 pronunciations, 118 after a headword and 14 after a form, had been held because only a page reader saw a mark, such as the tick on a long vowel, that the closer readings lack. Astra sides with the closer readings in 115 of them, with the page reader in 13, and in 4 it agrees with neither on every mark.

Astra's accent weights were measured before any of them counted. On 60 pronunciations whose weights the record has, asked only for the thickness of each accent on a narrow crop, it was right on all 88 accents. The weights it writes inside a whole pronunciation were compared with the record's on 449 sampled headwords, and 555 of 560 accents were the same. The other five fall in four words, and in each the enlarged crop shows what Astra wrote. 93 of the pronunciations settled this way take weights in which Astra has a vote. 16 of those rest on two of its own readings, one of the whole pronunciation and one of the accents alone, and all 16 were checked by eye.

| Why it had been held                                                                                                                                       | Settled | Still held |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------: | ---------: |
| A page reader saw a mark that neither closer reading did                                                                                                   |     117 |          1 |
| The closer reading has other letters or stresses                                                                                                           |      64 |          2 |
| A closer reading saw a mark that the two that agree did not                                                                                                |      46 |          1 |
| No closer reading shows the entry                                                                                                                          |      26 |         18 |
| No two closer readings agree on every letter and mark                                                                                                      |      28 |          5 |
| The pronunciation has fewer syllables than the headword and no hyphen before it                                                                            |      27 |          4 |
| No two closer readings give the accents the same weights                                                                                                   |      30 |          0 |
| It holds something other than a respelling                                                                                                                 |      26 |          3 |
| The entry has several headwords                                                                                                                            |       0 |         26 |
| Two closer readings agree, but the markup after the headword has a shape the writer does not take                                                          |      18 |          0 |
| Closer readings give the accents different weights                                                                                                         |       9 |          0 |
| Closer readings agree in pairs on different readings                                                                                                       |       7 |          0 |
| Its syllables or stresses do not line up with the headword                                                                                                 |       6 |          0 |
| An entry with the same headword stands beside it, and fewer than two readings that agree were told which to take                                           |       5 |          0 |
| A blind Fable reading made to check the written pronunciation and an extra Opus reading of a taller crop give another reading                              |       3 |          0 |
| The weights read on the page leave a whole word without a heavy accent                                                                                     |       2 |          1 |
| It has a mark the notation does not use                                                                                                                    |       3 |          0 |
| A page reader saw a mark that the closer reading did not                                                                                                   |       2 |          0 |
| The two closer readings have different letters or stresses                                                                                                 |       2 |          0 |
| Closer readings agree in pairs on different readings: a blind Fable reading made to sample the written pronunciations sides with the earlier Fable reading |       2 |          0 |
| An entry with the same headword stands beside it, and the reader was not told which to take                                                                |       0 |          1 |
| The two readers give different marks                                                                                                                       |       0 |          1 |
| The three readings give three marks                                                                                                                        |       1 |          0 |

**A blind check of what rests on Opus readings alone.** 757 of the headword pronunciations written on 2026-11-21 on Opus readings alone, from the held rows and from the corrections of the check below, were read again blind by Fable on an enlarged crop of the 1898 printing. 725 match letter for letter and mark for mark. Where Fable differed, a taller crop was read by GPT-6.3-Astra, which belongs to another model family than the other readers, and on 2026-11-21 also by Opus. In 12 rows Fable and Astra agree against the record and the rules above take their reading, so the record takes it. 4 of them give back what both page readings had and two Opus readings had wrongly corrected. 6 more corrections had been undone that day, where the extra Opus reading sided with Fable. The other rows stay, because Astra sides with the record or gives a reading of its own. A mismatch with Fable alone changed nothing.

## A closer reading of what the page readings wrote

The pronunciations written from the two page readings alone had no closer reading, and the audit above put their error at about one wrong mark in 180. Each is now read again on an enlarged crop of the 1898 printing. 37,908 have been read so far. The closer reading confirms 37,550. Where it differs, a second closer reading is made, and the pronunciation changes only where the two closer readings agree with each other: 334 corrections so far. 24 still differ after two closer readings and stay as they are, and 0 wait for their second reading.

## Settled pronunciations read again by another model family

**Samples.** On 2026-12-12 GPT-6.3-Astra read a random sample of each class of settled pronunciation blind, on an enlarged crop of the 1898 printing. Every pronunciation it contradicted was then viewed enlarged by eye. The counts are of letters and marks. Accent weights were wrong in four more sampled rows, Preadvertise, Trou-de-loup, Sea pincushion and the form Criminating. In 31 sampled forms the record spells out what the print shortens, which is a question for the person (`pronunciation-spelled-out-Accloy`) and is not counted.

| Class                                                    | Pronunciations | Shown in the crop | Astra differs | Record wrong |
| -------------------------------------------------------- | -------------: | ----------------: | ------------: | -----------: |
| The record had it and it sides with one page reading     |          2,438 |               318 |            14 |    12 (3.8%) |
| Two or more Opus closer readings settled it              |         12,262 |               320 |             9 |     9 (2.8%) |
| The record had it with a mark neither page reading gives |          1,132 |               157 |             3 |     3 (1.9%) |
| Forms the record had                                     |          8,412 |               128 |             2 |     2 (1.6%) |
| The record had it and both page readings match           |         14,281 |               317 |             2 |     2 (0.6%) |
| One Opus closer reading settled it                       |         14,238 |               320 |             1 |     1 (0.3%) |
| Both page readings and one closer reading agree          |         37,439 |               320 |             1 |     1 (0.3%) |
| Forms the audit added                                    |          6,694 |               191 |             0 |     0 (0.0%) |

**A crop on another entry's line.** The crops of the closer readings were placed by a search for the line that has the entry's headword letters and the page reader's pronunciation. The search took the first such line, so a later entry of the same spelling that the page readers had read the same way was cut from the earlier entry's line. Every closer reading of such a row agreed, and all of them described the other entry. 295 settled pronunciations had such crops. The search now finds an entry by its own opening line, and those rows were cut again, each crop showing its entry alone. Most of the errors are verbs in -ate that took the tick of the adjective printed above them, as Adequate, v. t., "(-kwāt)", had taken "(-kwā̍t)", and adjectives and nouns that took a verb's plain vowel. The adjective Vergetté had been given the pronunciation "(vẽr-jĕt′)" of the noun Vergette below it, and the print has "(vârˊzhā̍ˊtā̍′)". A second check found no other settled pronunciation with the letters of a neighbouring line that neither page reading gives. Each reader also writes the headword it sees, with its accents. A reading from a crop meant to show one entry alone changes nothing when that headword has other letters or lacks an accent of the entry's own, as when the crop for the verb Sal′ve showed the noun Salve printed below it. Nor does a reading that gives a whole pronunciation where the record prints only its end: the crop for the noun Orbiculate, printed "(-lā̍t)", showed the adjective's "(ôr-bĭk′ū-lāt)" above it.

**Corrections.** 17,815 settled headword pronunciations have been read by Astra so far. A pronunciation changes only where Astra's reading and one other reading give the same letters, stresses and marks: a further blind reading by Opus or Fable, an earlier closer reading on file, or a page reading. Where the change would take away a mark of a kind readers miss, a page reading does not count. 379 are corrected, each with a `laterCorrection` field in its ledger row that keeps the earlier value and the readings. The other rows read have Astra's reading in an `astraRead` field.

Every correction that changes a letter was viewed enlarged on the page. 6 that had landed were taken back after the view, and their ledger rows carry the reason in a `held` field. Heteroousian: the 1907 page prints a tilde over the e, as the page readings give, where Astra and Opus give a circumflex. Infusory: the crop shows the adjective Infusory printed above the noun, and the noun has (-ry̆). Koaita: a line across the scan runs through the end of the pronunciation, so the crop cannot show whether the print has the final syllable. Reform: the 1907 page prints the tick over the macron, as it does in Refine, which Astra and Opus leave out. Subduer: the print has a tilde over the e, as the closer reading gives, where Astra and the second reading of the page give a breve. Witen: the readings of the crop and of the page divide between a short and a long i, and the print does not show which. The corrections that only add or change a mark readers miss (a tick, a bar through th, a line under n, or the dots below a vowel) were sampled: 20 drawn at random from those not viewed already were viewed the same way, and from the third batch on the rest were viewed as well. One of the two readers marked its reading uncertain in 62 corrections that landed through the fourth batch, and all 62 match the print. The views also caught Twinkling and Ingerminate, where Astra and Fable agree on a crop that shows the line under the n and the tick that both readings leave out.

| Batch                                                     | Corrections that change only such a mark | Viewed | Match the print |
| --------------------------------------------------------- | ---------------------------------------: | -----: | --------------: |
| Settled pronunciations, first batch                       |                                      132 |     20 |              20 |
| Settled pronunciations and the record's own, second batch |                                       81 |     20 |              20 |
| Settled pronunciations, third batch                       |                                       38 |     38 |              38 |
| Settled pronunciations and the record's own, fourth batch |                                       44 |     44 |              44 |
| Settled pronunciations, fifth batch                       |                                       27 |     27 |              27 |
| Disputed pronunciations read on the 1907 page             |                                       34 |     34 |              34 |

**A second reading at the highest effort.** Astra read again, at its highest reasoning effort, the corrections that rest on its reading and one other, and the held pronunciations that its first reading settled with an earlier one. Of the 170 corrections it could read, 168 keep the same letters and marks. The reading of Congruence lacks the line under n that the print has, and the reading of Koaita again lacks the final syllable, which is why Koaita is held. A second such reading of the 86 corrections of the third batch agrees with every one in letters, marks and weights. Of the 246 held pronunciations it could read, 236 keep the same letters, marks and weights. Of the other ten, four readings describe a neighbouring entry, three differ in weights or notation, and the reading of Unthriftfully lacks the breve that the print has. The other two, Eulerian and Tortuose, show a tick on the ū that the record lacked. Eulerian is corrected where the first reading of the page agrees, and Tortuose where a further blind reading by Fable agrees.

| Corrected because                                                                                                       | Pronunciations |
| ----------------------------------------------------------------------------------------------------------------------- | -------------: |
| Astra and a further blind reading by Opus give the same letters, stresses and marks                                     |            148 |
| Astra and an earlier blind reading of an enlarged crop give the same letters, stresses and marks                        |             96 |
| Astra and a further blind reading by Fable give the same letters, stresses and marks                                    |             57 |
| Astra and a further blind reading by Opus give the accents the same weights                                             |             41 |
| Astra and a further blind reading by Fable give the accents the same weights                                            |             22 |
| Astra and the first reading of the page give the same letters, stresses and marks                                       |             11 |
| Both blind readings of the page give a hyphen or a semicolon that worn type has lost from the crop of the 1898 printing |              3 |
| Astra and the second reading of the page give the same letters, stresses and marks                                      |              1 |

## Pronunciations compared with the third page reading

The [comparison with the third page reading](dictionary-audit-pronunciation-third-reading.md) has Astra read the pronunciations where the third blind reading of the printed pages differs from the record, and the record's own pronunciations that the existing-pronunciation audit settled without a reader from another model family. Of 10,032 read, 580 are corrected to the print, 9,317 are confirmed and 135 are held. It also adds 4,559 printed pronunciations to headings of braced groups, which this pass held back as entries with several headwords, and replaces 59 composite placeholders such as "(?; 277)" with the printed pronunciation.

## Pronunciations compared with the book's key

The book prints a key to its symbols on page lv, and `scripts/dictionary-pronunciation-key.test.ts` compares every respelling with it. The [ledger](dictionary-audit-pronunciation-key.jsonl) has a row for each field that the comparison corrects or questions.

- 66 fields take the printed italic type of a vowel, and 64 that of an "or" between two respellings.
- 23 take a printed symbol in place of one that the key lacks, as in Adunque's "(ȧ-dŭṉk′)", or in place of a placeholder, as in Curari's "(kū̍-rā′rē̍)".
- 18 take a printed ticked macron that the page readings gave as another mark. 13 of them cite the section of the guide that shows the error: § 135 gives "-ture" and "-sure" a ū̍, and § 48 gives "-age" an ā̍.
- 117 correct a misprint. The page prints a symbol that the key lacks, as in Carry's "(căr′ry̆)" and Balearic's "(bălˊē̍-ăr′ik)", and the record takes the one that the key requires, "(kăr′ry̆)" and "(bălˊē̍-ăr′ĭk)". The ledger rows with `pronunciation-key-misprint` under `ruling` have the printed form, the printings that show it and the related word that gives the mark.
- 9 take a symbol that the page prints in place of another symbol of the key, as in Writhen's "(rīt͟h′’n)" and the italic a of Alchemical's "(-ĭ-kal)".

Every number that a pronunciation cites is a section of the guide. The guide also has a synopsis of words that authorities pronounce differently, and for 40 of its words, ten from each of four pages drawn at random, the record has the same letters, marks and accents.

## Respellings that the page abbreviates

The page often prints only the end of a respelling, as in Harbingered's "(-jẽrd)", where GCIDE has the whole one. The [ledger](dictionary-audit-pronunciation-short-forms.jsonl) has a row for each of 850 fields where a page reading gives less than GCIDE does.

- 779 fields take the printed part and keep the whole respelling as `data-full`. Two blind readings of the page give it for 429, and a blind Opus 5.6 reading of an enlarged crop gives it for 350, which include every form with an accent.
- 6 of these forms also take another accent weight, as Expurgated does in "(-gāˊtĕd)". GPT-6.3-Astra and Opus 5.6 both read it from the same crop. Their readings also correct the first accent of the headings Lignum-vitae, Linsey-woolsey and Merry-andrew, and the accent of Dogmatical.
- 53 whole respellings differ from GCIDE's. In some the page prints another letter or mark, such as the macron of Oeillade's "īl′-". In the others a related word gives the hidden syllables, or the heading gives the weight of their accents. Retract's "(rē̍-trăkt′)" corrects Retractate's "(rē̍-trākt′āt)".
- 71 fields stay as they are, because the page prints the whole respelling, the record already has the printed part, or the page does not print the heading.
- Tundra takes its first syllable, "tŭn′", from Tun-bellied and Tun-dish, the words above it on the page.

Two random samples of 40 fields were compared with enlarged crops of both printings. The letters and marks of all 80 match. Of the 30 forms with an accent, 29 have the printed weight. The other is Backsettler, whose accent the two readers weigh differently. The agent decided it, and the first accent of Overcarking's heading, as heavy.

The [ledger of whole respellings](dictionary-audit-pronunciation-whole-respellings.jsonl) has a row for each of 36 abbreviated fields whose `data-full` opens differently from a related word on the page. 29 take the syllables of the related word, as Harbinger takes "här′" from Harberous. The other 7 stay as they are. Clotheshorse, Clothesline and Gaper follow one of the two respellings that the page prints for Clothes and Gape. Depraver agrees with Deprave, and Radiate-veined agrees with the adjective Radiate. Distillate and Statuesque have an extra alternative that GCIDE gives. The ledger also has the accent weights of Headfirst, "(hĕdˊfẽrst′)", and the corrected headings of Heliocentrical and the adjective Linsey-woolsey.

The same ledger has 75 whole respellings whose end differs from the part that the page prints. 63 take the printed part, as Riddler does in "(rĭd′dlẽr)" for the printed "(-dlẽr)". Busbies and Crocheted have no `data-full`, because GCIDE gives only the printed part too. The other 10 stay as they are. Most of them have an extra alternative from GCIDE, such as Vagaries' "(vȧ-gā′rĭz or văg′ȧ-rē̍z)", and the page prints only a guide number for Home and the noun Excerpt.

## Pronunciations that run over a line end

The headword pass took a pronunciation only from the line that the heading stands on. The page breaks Goblet after "(gŏb′-" and sets "lĕt)" on the next line, so the pass recorded such an entry as one without a printed pronunciation. Every entry without a pronunciation was compared with the page readings again, with the broken lines joined, and each find was read blind by Opus 5.6 on an enlarged crop of the 1898 printing. Fable read the ones where that reading and the page readings differ. The [ledger](dictionary-audit-pronunciation-line-ends.jsonl) has a row for each.

- 951 headings take their printed pronunciation. 850 rest on readings that agree. The agent read the other 101 on enlarged scans, most of them in braced groups and in entries whose heading a page reader could not read whole.
- 77 plurals, verb forms and further headings take theirs, as Knights bachelors does in "(nīts′ băch′ē̍-lẽrz)".
- 32 headings take the letters, division and accents of the page, as Patronize does in "Pat′ron-ize".
- 23 finds change nothing, because the page prints the pronunciation for another homograph.
- Five entries take the spelling of the page as their key: Lixiviated, Kicky-wicky, Decagynous and Cannie, and the entry "Ical", which had joined Abrahamitic and Brahmanic into one.
- 18 entries, such as Tuberculin and Pasteurize, are in the 1898 printing and not in the 1895 or 1907 one that the page readings come from. Their pronunciation and page come from 1898. Overgaze, Pasteurization and Telepheme also take its wording.

60 of the 850 were drawn at random and compared with the crops by eye. All 60 match.

## Pronunciations that only a heading comparison finds

The page readings miss an entry that their printing lacks, such as Nativist, and one that a slip of paper covers on the 1895 scan, such as Rhabdopleura. The program that compared the headings of the 1898 printing with the record listed every heading with a parenthesis after it whose entry has no pronunciation. The agent read each on enlarged scans of the 1898 printing and of the 1907 or 1895 one. The [ledger](dictionary-audit-pronunciation-1898-headings.jsonl) has a row for each of the 33 headings that take their pronunciation.

## Limits and remaining work

- 63 printed pronunciations are not yet in the record: 50 that could hide a missed mark or do not line up with the headword, and 13 where the readers differ. Most wait on the weight of an accent, on an entry that holds several headwords, or on a second reader for a reading that only one gives.
- The pronunciations added from the page readings rest on two readings of one scan until the closer reading described above has reached them.
- The pass covers the pronunciation after a headword. Pronunciations after inflected forms and plurals have a [pass of their own](dictionary-audit-pronunciation-forms.md). 10 headword pronunciations still hold a lost character.
- 0 pronunciations are held back under a headword with no heavy accent, or with two in one word. The [headword pass](dictionary-audit-headword.md) corrected most such headwords, and these are the ones whose accent weights two readings did not settle.
- The pronunciations the record already had are the subject of a [separate audit](dictionary-audit-pronunciation-existing.md), which read again those that both page readings question.
- The stress weights come from the record's headword wherever the accents line up with it. 0 pronunciations whose accents do not line up are still held back. Their weights have to be read from the page.
