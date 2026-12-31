# Restored wording

GCIDE, the electronic text this dictionary descends from, rewrote some of Webster's definitions after 1913. This pass returns the printed wording to 362 passages in 358 entries, restores 63 printed passages that the record had lost, and returns the printed order, spelling or division to 29 more. It follows the ruling of December 12, 2026: the print is the source of truth over the earlier digitization wherever the print is read with confidence. The [ledger](dictionary-audit-restored-wording.jsonl) has a row for each passage, with the text before and after and the printed text it rests on.

| Entry       | GCIDE                                                                                                     | Print                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Abrasion, 3 | (a) A superficial excoriation, with loss of skin or mucous membranes. (b) Erosion of the tooth substance. | A superficial excoriation, with loss of substance under the form of small shreds. _Dunglison._                                    |
| Itchy       | 1. Infected with the itch. _Cowper._ 2. Having an itching sensation.                                      | Infected with the itch, or with an itching sensation. _Cowper._                                                                   |
| Optical, 1  | Of, pertaining to, or using vision or sight; as, _optical_ illusions.                                     | Of or pertaining to vision or sight.                                                                                              |
| Terbium     | A rare metallic element … Symbol Tb. Atomic number 65. Atomic weight 158.925.                             | A rare metallic element, of uncertain identification, supposed to exist in certain minerals … Symbol Tr or Tb. Atomic weight 150. |

## What changes for a reader

- **Some definitions become cross-references.** The print defines the word once, under the spelling it prefers. Hello reads "See HALLOO", Entrench "See INTRENCH", Kilter "See KELTER", Lectern "See LECTURN" and Pinocle "See PENUCHLE". Every such reference has an entry to lead to.
- **Science and medicine stand as they did in 1913.** Platinum, Thyroid and the rare earths lose their modern wording.
- **Senses that GCIDE split are one sense again**, and the senses after them are renumbered.
- **Twelve names leave the search index** because only GCIDE's wording carried them: naval code, deflowered, deflowering, dourikuli, kowtowed, kowtowing, to be off one's feed, orangutang, penny pincher, ulterior motive, to yield the breath up and to yield the ghost up.

Text that only GCIDE has stays where it is separate from the rewriting: synonym lists, Battalion's note on the army of 1898, Nephrite's on jade, and Chary's second sense. Darky is "A negro. [_Slang_]" in the print. GCIDE's remark that the word is now considered offensive follows as a note.

## How each passage was confirmed

1. Two models read the whole page blind, from the 1907 printing for A to M and the 1895 printing for N to Z. The title pages give those dates.
2. Where Project Gutenberg's transcription of the 1913 printing covers the passage, its wording was compared with the print. That separates a GCIDE rewriting, where the two agree, from a revision the 1913 printing made.
3. GPT-6.3-Astra and Claude Opus each read the passage blind on the 1898 printing, and Opus marked the italic, bold and small capitals. The differences led to 11 corrections of the drafts' type. Six set a roman "or" or "formerly" inside an italic species name.
4. Passages a crop cut short were read by eye on the page. Joule rests on the 1907 page and the 1913 transcription, because the 1898 printing has an earlier definition. Neodymium rests on the 1913 transcription alone, because both scans have an earlier definition.

Two proposals were refused because later printings read as the record does. Bossy's etymology matches the 1913 transcription. Transfigurate's quotation, "High heaven is there, transfused, transfigurated", is in the 1895 printing and gone from the 1898 printing and the 1913 transcription.

## Order, spelling and entries

The same ruling settles 35 further holds. Each was compared with both scans, the 1898 printing and the 1913 transcription.

- **Printed order, 12 entries.** GCIDE had moved words without changing them. Force opens again with "Strength or energy of body or mind", and Supplant's second sense with "To remove or displace by stratagem".
- **Printed headword, 3 entries.** Centiped, Gendarmery and Matzoth take the spelling the print heads them with. The earlier spellings, Centipede, Gendarmerie and Matzoh, still find them.
- **Entries the print sets on their own, 6.** Orgies, Arm's end, Y-, Inosite and Jaganatha have records, and the verb Gouge returns to Gouge from Bouge.
- **Repeats, 2 entries.** Aristarchy and Asphaltite lose a second copy that the print does not have.
- **Single passages.** Exchange ends its sixth sense as printed, and Escape's later botanical sense follows the printed senses as 8.
- **Kept, 7 entries.** Cliency, Isochroous, Quandong and Nebulosity stand as they are, because the 1913 transcription agrees with the record against the older scans. Even's "5." is in the 1907 printing alone. Body and Tail already have their printed senses in order.

Virus has its later sense on submicroscopic viruses again, as 3 after the printed senses. The first pass had removed it with the rewritten text. A check of the other 346 passages for a definition or note whose words were lost found no second case.

527 rows of the [later-additions register](dictionary-later-additions.md) marked text that this pass replaced, and are retired. 13 new rows mark the later text it kept.

## Printed text the record lacked

A second pass compared 194 entries whose page readings hold text that the record does not. Both page readings and Gutenberg's 1913 text had to agree on every restored word. Where Gutenberg's typists erred, archive.org's text search of the 1913 printing decided, and a third model proofread each draft blind against the readings. 78 passages in 78 entries changed, and the main entries of four entries the sample reading had held followed.

| Entry          | GCIDE                                                                                         | Print                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Mimeograph     | A copying device that uses a stencil through which ink is pressed; it was invented by Edison. | An autographic stencil copying device invented by Edison.                                                        |
| Morse alphabet | same as Morse code.                                                                           | A telegraphic alphabet in very general use, invented by Samuel F. B. Morse, the inventor of Morse's telegraph. … |
| Tuna, 2d       | 1. Any one of several species of large oceanic fishes … 2. The bonito, 2.                     | (Zoöl.) (a) The tunny. (b) The bonito, 2.                                                                        |
| Page           | (no verb)                                                                                     | Page, v. t. To attend (one) as a page. [Obs.] _Shak._                                                            |

- **Lost text, 25 entries.** Gee and Page each regain a printed verb. Grass regains the printed list of 54 grasses before Wood grass, the one GCIDE kept. Knock regains its phrases from "To knock down" to "To knock up", Hit its compounds Base hit, Safe hit and Sacrifice hit, and Park its Park of artillery and Park phaeton. Chic and Jumper regain the printed nouns that stood before the 1913 Supplement's entries, and Delf its "Same as Delftware". Poteen regains its Irish etymology, and Electrocute and Stop-over their labels.
- **Rewritten text, 15 entries.** Besides Mimeograph, Morse alphabet and Tuna, Awash is again "said of a rock or strip of shore, or (Naut.) of an anchor, etc., when flush with the surface of the water", and Kelter is "[Written also kilter.] [Colloq.]", where GCIDE had called it the British spelling. Spectroscopy takes back the 1913 Supplement's own wording, which GCIDE had rewritten.
- **Main entries before the Supplement's, 38 entries.** In Angioma, Boswellian, Culex, Cutin, Emissivity, Extrajudicial, Gadolinia, Landsturm and Multipolar the record held only the 1913 Supplement's revision. The main printed entry, which the 1913 printing also kept, returns before it, read on the 1907 page for its type and pronunciation. Culex is again "A genus of dipterous insects, including the gnat and mosquito." before the Supplement's account of mosquitoes. In 17 more, among them Argon, Ion, Raskolnik and Spectroscopy, Opus and Fable each read the main entry blind on an enlarged crop of the 1907 or 1895 page, and Opus proofread each draft against the crop. Hone regains its printed verb "To pine; to lament; to long", and the adjective printed as "Tac′tic, Tac′tic-al" returns under Tactical. In Dolman, Tramway and Wheatworm GCIDE had written the Supplement's text over the printed text: Dolman's "A cloak of a peculiar fashion worn by women", Tramway's horse railroad and Wheatworm's (Zoöl.) definition return, and the Supplement's entry follows in the wording the 1913 printing's text search confirms. A review then found that the Supplement homographs behind these entries still carried GCIDE's merged text: the main entry's etymology or "[Written also …]" line, merged phrases, and later words. Thirteen now read as Gutenberg's text of the 1913 Supplement, with later text after it and registered: Raskolnik and Cooee lose the main entry's "[Written also …]", Jet d'eau, Sylvanite, Pharmacodynamics and Hone take the Supplement's own etymology, Tactical, Lithophane and Banshie its wording, and Culex, Gadolinia, Angioma and Cutin its text. Ion's and Aeroplane's Supplement entries, which GCIDE had rewritten throughout, then returned whole in Gutenberg's wording, which phrase searches of the 1913 printing confirm, with GCIDE's later sentences after it in a note. Twelve more main entries then returned the same way, with their Supplement homographs read against Gutenberg's text of the 1913 Supplement: Babism, Dolerite, Extra's noun, Helium, Juggernaut, Matelote, Motile, Oxyhydrogen, Paranoia, Thermocurrent, Ulema and Wattle. Wattle regains its printed sense 4 (b) and Wattle turkey ahead of the Supplement's two senses, Oxyhydrogen its printed definition, and Juggernaut its printed entry and note, which GCIDE had rewritten with sentences repeated from the Supplement's Jagannath entry. Helium's Supplement entry, also rewritten throughout, stays held: no phrase search found Gutenberg's wording in the 1913 printing.
- **Order and entries, 4 records.** Petrify quotes De Quincey before George Eliot. Locke's "The conceits of a warmed or overweening brain" returns from Overweening to Overweener. The verb "To place in huts" returns from Hutch to Hut, which a Gutenberg typist had misread as Hutch.

Later text stays after the printed text. Ostracize keeps GCIDE's sentence on formal and informal ostracism as a note, Tuna its note on related species, Flunk its sense "To fail to pass (a test, examination, or course of study)" as 2, and Amyloid its synonym list. 23 rows of the [later-additions register](dictionary-later-additions.md) marked text that this pass replaced, and are retired. 3 new rows mark the later text it kept.

The other differences needed no change.

- **The record writes the text another way, 71 entries.** In 31 the readings carry a verb's inflected forms, which the record spells out. In 32 the difference is spacing, a label or a reader's repeated line. In 8 the record writes a genus in full that the print abbreviates.
- **A neighbouring entry holds the text, 39 entries.** The record keeps it under its own key, such as Bangue beside Bang, Breast's "A torus" under Breast, or the Ariel gazelle under Ariel gazelle.
- **The 1913 Supplement's text stands in place of the main text, 28 entries.** The record carried the revision that the Supplement printed, and the main definition, which the 1913 printing also kept, was missing. 26 now have their main entry back, as listed above. Autodynamic waited on one punctuation mark, and Piña cloth on the heading of the 1913 printing. Later batches return both.
- **The 1913 printing differs, 4 entries.** Gutenberg agrees with the record or lacks the passage in Offshoot, Pyramid, Pastor and Ure.
- **Held, 1 entry.** The print sets Kangaroo rat under both Kangaroo and Rat, and a second copy would leave its search name ambiguous.

## Divided senses

The ruling of December 21, 2026 returns a printed sense that GCIDE had cut in two to one sense, with the printed punctuation and capitals at the cut. It covers 35 entries.

| Entry     | GCIDE                                                                                              | Print                                                                                                   |
| --------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Lukewarm  | 1. Moderately warm; neither cold nor hot; tepid. 2. Not ardent; not zealous; cool; indifferent.    | Moderately warm; neither cold nor hot; tepid; not ardent; not zealous; cool; indifferent.               |
| Boeotian  | Of or pertaining to Bœotia. … 2. Hence: Stupid; dull; obtuse.                                      | Of or pertaining to Bœotia, or its inhabitants; hence, stupid; dull; obtuse.                            |
| Side line | 2. A line of goods sold in addition to one's principal articles of trade; … 3. A secondary road; … | 2. (a) A line of goods sold in addition to one's principal articles of trade; … (b) A secondary road; … |

GCIDE's added words stay in the sense where taking them out leaves the print, as in Mascotte's "hence, anything that brings good luck; especially, an animal kept by a group". Miscible's chemical definition follows the printed one, because its words do not fit inside it. Both page readings support 31 of the entries. Walk-over rests on one page reading and Gutenberg's 1913 text, Lightweight and Side line on the 1913 Supplement, and Lancet fish on the page reading of Lancet. Gutenberg lacks Boeotian's "or its inhabitants" and Newsroom's "are", and archive.org's text of the 1913 printing has both.

The print sets only a pointer under Hodometer ("See Odometer."), Migraine ("[F.] Same as Megrim.") and Osmosis ("[NL.] Osmose."). Each pointer opens its entry again, and GCIDE's copy of the entry it names follows, marked as later.

## Wick and Handfast

The village entry "Wick, or Wich" stands first under Wick, ahead of the candle wick and the verb, and Wich reads "A variant of 1st Wick." GCIDE had set the village under Wich. Its example is the printed "Greenwich", where the record and Gutenberg typed "Greenwick".

Handfast reads "in order to cohabitation, before the celebration of marriage". The record and Gutenberg share an added "permit", and neither page reading, the 1898 printing nor archive.org's text of the 1913 printing has it.

## Inspire and Eupnoea

Inspire quotes "Come, Holy Ghost, our souls inspire." from Keble after the lines from Dryden. Gutenberg's typists passed over the quotation. Both page readings, the 1898 printing and archive.org's text of the 1913 printing have it.

Eupnoea takes the printed heading "Eup-nœ′a" and the printed "dyspnœa" in its definition, where the record and Gutenberg had æ. The spellings eupnæa and eupnaea still find it.

Pen keeps "A female swan." The 1895 and 1898 printings have "The male of the domestic swan", and archive.org's text of the 1913 printing reads as the record does, so the publisher corrected the definition for 1913.

## Supplement spellings

Wash's dry stream bed lies "at the bottom of a cañon", where GCIDE had "canyon", and Cowpea gives the synonym as "V. Catjang", where GCIDE wrote out "Vigna". Iris opens with "Inner circle of an ocellated color spot" and Strike's bowling sense with "Act of leveling", each without GCIDE's "the". Rent reads "Called also economic, or Ricardian, rent", where GCIDE had "economic rent, or Ricardian rent". Brush's definition opens again with "In Australia", and GCIDE's "Land covered with brush" follows it, marked. Gutenberg's book 670 and archive.org's text of the 1913 printing both have the printed forms. Gutenberg's "oscillated color spot" in Iris is a typing error. Shop's first sense reads "generally in deprecation", where GCIDE had "sometimes in deprecation or disapproval", and Extern's Supplement noun opens with "An extern; esp.,".

GCIDE set some Supplement definitions in place of the printed ones. The printed text returns to Barracouta ("A voracious, pikelike, marine fish"), Bundesrath, Fireball ("A luminous meteor"), Ghetto ("The Jews' quarter in an Italian town or city"), Lithotype's first noun, Para grass, Pipevine, Slam's sense 3, Til tree, Trust's sense 8 and Wave's sense 7. Place has the printed "To place (a person), to identify him" and "Syn. — See Put" again. Both page readings give each passage. The Supplement's own definitions return to Fireball, Geocentrical and Urethane.

A fourth batch returns words to 101 entries whose Supplement text GCIDE had reworded, merged or cut. Hermit's cookery sense is "A spiced molasses cooky", Precipitation has "(Meteor.)", and Progressive "(U. S. Politics)". Each returned word stands in Gutenberg's book 670 and in a second text: archive.org's text of the 1913 printing, the 1915 New International, or the printed entry where both entries have the words. Cuirassier and the label "(Meteor.)" of Sundog have no second text yet and stay held in `supplement-labels-rewritten`. Some printed text returns with them. Key has its noun for a bank or wharf again ("[F. quai…]"), Radiograph its first noun ("A picture produced by the Röntgen rays"), and Draw reads "They drew out the staves".

A fifth batch returns 13 printed entries that GCIDE had replaced with the Supplement's: Aerator, Anti-trade, Autodynamic, Bandeau, Caber, Doffer, Effendi, In situ, Masseur, Passementerie, Perseid, Photic and Soi-disant. Each stands in front of the Supplement's entry, with its italics and pronunciation from a close reading of the 1907 or 1895 page beside the 1898 page. Autodynamic has "Supplying its own power; — applied to", with the semicolon that the 1898 page prints. The Supplement's nouns Kill ("The act of killing") and Sympathy return too, and Dicky gets its sense 3 (b), "A seat at the back for servants". Supplement-headings returns Piña cloth's printed entry, and only its pronunciation in the 1913 printing stays held.

Supplement-holds settles the Supplement's wording of 34 more entries. The 1915 New International prints Gutenberg's words for 18 of them, among them Nova ("A new star, usually appearing suddenly"), Limerick ("A nonsense poem of five anapestic lines"), Hike's intransitive verb and the missing entries of Badigeon, Teache and Veinstone. The text search of the 1913 printing shows the words of 13: Fluorescence, Bench mark, Parcel post, Basidiomycetes, Stylus, whose phonograph sense the 1915 text words differently, Modiste, Chromatin, Erbium, Astrophysics, Cuirassier, Sundog, Trigon and Psychoanalysis. Modiste, Chromatin, Erbium, Astrophysics, Cuirassier and Sundog came back only when the search asked for phrases of 3 to 5 words, and Psychoanalysis only for one rare word. Erbium keeps Gutenberg's "at. wt. 167.4", which the 1913 page has and the 1915 text changes. Modiste reads "One, esp. a woman", where Gutenberg dropped the "a". GCIDE had moved the Basidiomycetes entry to a heading of its own, Basidiomycota, and rewritten it there. It had also moved Psychanalysis's definition to Psychoanalysis, which has its printed reference "= Psychanalysis, Psychanalytic." again. The 1907 Supplement prints Trolley car's definition on page 221, Telemeter's recording apparatus on page 211 and Aleppo evil's on page 10. GCIDE's own definitions follow the printed ones, marked, and its small rewordings stand in the register's `later`. In Millimicron and Squeegee's verb GCIDE had only added words, which stay in place, marked. Handball has the printed sense 1 again, and its sense 2 stays held because the 1915 text words it differently and the 1913 search seems not to reach its page.

It also returns seven printed entries that the Supplement's had replaced: Axminster carpet, Bairam, Gallium, Hot-short, Kinetoscope, Kodak and Mithgarthr. Each was read on the 1907 page beside the 1898 one. Kinetoscope's printed sense is "An instrument for producing curves by the combination of circular movements", and Kodak's is "A kind of portable camera." Both stand in the main vocabulary of the 1913 printing, as its text search shows, and Gutenberg's typists left them out. Squeegee's noun opens with the printed "Same as Squilgee.", and the definition that GCIDE copied from Squilgee follows it, marked.

Structure-holds applies the standing rulings to the holds that asked where a text belongs. The adjective Confident and the intransitive verb Flutter have their headings and first senses again, and their other senses return from the ends of Confidence and Flutist. The Supplement entries Odometer, Interne, Consolation game and Trustee process stand on their own. Cosmology and Media open with their printed definitions, Poison ivy and Intervention have theirs whole, and GCIDE's text follows each, marked. The text search of the 1913 printing shows the wording of the older pages in A ("a in far"), Hont, Job ("Odd jobs") and Unthrone, the "of" that Earth's electrical sense lacked, Sciascope's second form "Sci-as′co-py", Ophite's "O-phit′ic", and Stomatoplasty's label.

54 keys take the printed spelling, such as Aard-vark, Buzz saw and Anti-. An earlier spelling that a reader might type stays a search name. A key that only held a typing slip, such as "Imprison ment" or "Tracer/y", keeps none. Allfours joins All fours, "Re sign" joins Resign, and Chow-chow, which repeated Chowchow, is removed after its compound returned there.

Supplement-headings compares all 4,825 paragraphs of the 1913 Supplement with the records, one homograph at a time. 15 Supplement entries that GCIDE had merged into the printed entry are homographs of their own again, such as Bluenose, Jeffersonian and Safety. Gas, Pyramid, Ovist, Switch and Chemosmosis get a Supplement homograph that their records lacked. Fungi, Milk, Piña cloth, Tundra and Whang have their printed entries back in front of the Supplement's, and Keloid's two adjectives stand apart with their two etymologies. Skitter's transitive verb has its heading and definition again, and Yeomanry its third sense. Udal has its printed noun and the Supplement entry that stood under Udalman.

12 keys change. Bluenose, Carburetor, Knight service, Pachisi, Photometrician, Babism and Matelote take the first printed heading, and the earlier key stays a search name. Remoulade, Stovain and Para-anesthesia lose GCIDE's misspellings. "-lin" and "-sane", the printed endings of a second name, become Arecoline and Pentosan.

Lost-entries compares every entry of both page readings and of Gutenberg's 1913 text with the record, one homograph at a time. 65 printed homographs that the record lacked are in their printed places. 24 of them were in the first import, which held "palm" for the hand and "Palm" for the tree. When the keys were given capitals, one record was written over the other. Palm, Perch, Groin, Pad, Pallet, Spar and the noun Wise returned from there. Eight were gone before the import, among them the verbs Coax and Hash and the adjective Homeward. The other 33 are in no electronic text, such as the transitive verbs of Gush and Leak and the "lead work" of Leading. Both page readings print them, and archive.org's text search shows them in the 1913 printing.

Nine homographs move to the key that the page prints. The noun Skim was filed as "Srim", the adjective Cormorant as "Cormoraut", the noun Hurt under Hurter, and Hurst's band on a trip hammer under Hurt. Eight keys lose a typing slip, such as "Snipper-snaper", and "Unifromness" goes, because Uniformness has the same entry. A check in the other direction takes each of the record's 116,992 homographs and looks for a printed entry under its heading. All nine moves come up in it, and it finds no other misfiled entry. The full entries stand at Cañon, Grewsome and Anbury, and Canyon, Gruesome and Ambury have the printed pointers to them. Homeward, Ho, Digitate and Invaginate take the first printed heading, and the earlier key stays a search name.

Printed-labels compares the part of speech of each homograph with the label that both page readings print, and then reads the printed label itself on an enlarged crop, without the record or the readings in view. 370 homographs take the printed label. 62 had "transitive verb" for a printed "v. i.", such as Creep, Slide and Think, and 42 had the reverse, such as Upbraid and Cajole. 57 adjectives were called nouns, such as Pulpy and Euclidian, and 43 nouns were called adjectives, such as Heritage and Promise. 109 had no label, such as Capitol, Notion and Visitor. Most of these are typing errors: of the 363 that Gutenberg's 1913 text has, it sets a wrong label in 241 and none in 101. Magnetize's verb form is "present participle and verbal noun" again, where the typists had "prep. & adv.", and the references to Laud at Laud and Laudable and to Slide at Slidder and Sliddery name the verb as the page does. Three homographs keep their label because the printed one contradicts the definition: Pliancy has a printed "a.", and Stenostome and Rachiodont have a printed "n."

Label-marks gives the Supplement entry Puttee its printed "n.", which the record lacked. Missing-labels does the same for Pygargus, Dahoon, Demountable and Carborundum, and returns Crêpe's "n." to its place before the etymology.

Label-details corrects the labels that stand inside an entry, each read on an enlarged crop as well as in both page readings. 10 references name the part of speech that the page prints, such as "See Sink, v. i." at Sig and "See Ventose, a." at Ventosity. 27 homographs take the printed verb forms or their labels. At Electroplate, Interrogate, Uplift and Wilt the typists had skipped from the first label to the last form, so "imperfect and past participle" stood before the present participle. Collimate, Constuprate and Spice called the present participle a past one. Seven verbs, such as Chide and Minute, had their forms in an etymology element, where each form was a reference. They are verb forms again, so a search finds them. Caulk is one entry, "v. t. & n.", as the page prints it. Consignature and Ross lose a typed repeat of "; 135)" and "; 115)" that had kept the label out of the heading.

Form-respellings adds the pronunciation that the page prints after 145 verb forms, such as Bounden's "(bound′’n)" and Cataloguing's "(-lŏgˊĭng)". Both page readings give each one, a closer reading of an enlarged crop confirms its letters and marks, and two closer readings agree on the weight of every accent that stands in a part of a word. The [forms report](dictionary-audit-pronunciation-forms.md) has the counts. Four of those entries also take another correction. Pronounce has "Pronouncing" for the typed "Pronounging", Knuckle loses a second semicolon, Lustre has the printed "Lustered, or Lustred" where the record had only the second spelling, and Interweave's three forms take their capitals. Puttee and Kaaba open with the pointer that the print sets there, "Same as Putty, a kind of gaiter." and "See Caaba." GCIDE's copies of the entries that they name follow, marked as later. The long definition of the gaiter stands under Putty in the 1913 Supplement, and the record has it there too.

## Marks that the print lacks

The ‖ before a heading flags a foreign word. Seven more English entries lose one that neither page reading nor Gutenberg has: Akinesic, Anæsthetic, Anæsthetize, Antaphrodisiac, Antacid, Dead beat and Fructiferous. Anilinism, Knockout and "Floating charge, Lien, etc.", from the Supplement, lose one that Gutenberg lacks. Homeless, Intern and Jawbone lose it from entries that only GCIDE has.

## Headings that differ between printings

Mesocœle takes the 1907 heading "Mes′o-cœle", which archive.org's text of the 1913 printing shares, in place of the 1898 heading "Mesˊo-cœ′le". Epicœle takes the ligature of the 1907 heading.

In volume 2 the 1913 printing makes the same change to "-cœle", and Neurocœle, Procœle, Prosocœle, Pseudocœle, Schizocœle, Syringocœle and Thalamocœle take its headings, such as "Neu′ro-cœle" for the 1898 heading "Neuˊro-cœ′le". Schizocœle's heading loses its ‖ mark with the change. The [printing variants](dictionary-printing-variants.jsonl) give the text of each printing.

## Text reworded for the 1913 printing

Short circuit, Yellow spot and Boomdas follow the 1913 printing, whose words differ from the earlier printings on file. In each, archive.org's text of the 1913 printing agrees with Gutenberg's.

| Entry           | Earlier printings                                                                                                                           | 1913 printing                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Short circuit   | A circuit closed or made continuous so that a current may pass, especially such a circuit having a low resistance.                          | A circuit formed or closed by a conductor of relatively low resistance because shorter or of relatively great conductivity.           |
| Yellow spot (a) | A small yellowish depression in the center of the retina where vision is most acute; — called also _fovea centralis_. See _Illust._ of Eye. | A small yellowish spot with a central pit, the _fovea centralis_, in the center of the retina where vision is most accurate. See Eye. |
| Boomdas         | [Native name.]                                                                                                                              | [D. _boom_ tree + _das_ badger.]                                                                                                      |

-graph keeps "as, autograph, cryptograph, telegraph, phonograph, chronograph", which the 1898, 1907 and 1913 printings share. Gutenberg's typists set "crystograph" and "photograph" there.

## Text that the 1898 printing changed

A comparison of the 1895 and 1898 scans, page by page for N to Z, finds the places that the publisher reset. The record already followed the later wording at all but these:

- Toxine takes its printed definition, "A poisonous product formed by pathogenic bacteria, as a toxic proteid or poisonous ptomaïne." GCIDE had a modern one in its place, which names tetrodotoxin.
- X ray takes the short entry that the 1898 printing adds, "X ray. See under Ray.", before the Supplement's entry. The text search of the 1913 scan shows the same line.
- The verb Telephone loses "[imp. & p. p. Telephoned; p. pr. & vb. n. Telephoning.]", which only the 1895 printing has.
- Röntgen ray, under Ray, shows the pronunciation of its first word, as the page does. Razorbill has "arctic" with a small letter, and Reference has a colon after "Specifically".

Two pages of the 1898 printing are torn (1091 to 1092 and 1227 to 1228) and page 1188 is missing from its scan, so the comparison says little about them. It can also miss a change of a letter or two.

The headings of the whole 1898 printing were then compared with the headwords of the record, and with the entries that the [register of later additions](dictionary-later-additions.md) marks as wholly later.

- Verrugas takes its printed entry, "[Sp., warts.] (Med.) Yaws.", before the Supplement's. Both printings have it.
- Kyley and Mustachioed take their printed definitions, "A variety of the boomerang." and "Having mustachios."
- Gregarinida takes its whole entry, "n. pl. [NL.] (Zoöl.) See Gregarinæ.", of which the record had the last word. Impatronize takes its etymology, "[Cf. F. impatroniser. See 1st In-, and Patron.]". An earlier batch had passed over both as printed pronunciations, and the text of the other rows in that class is in the record. Groveling takes "[Written also grovelling.]", Ariel gazelle loses a repeated "dorcas", and Passé takes its printed pronunciation.
- 33 other printed entries, such as Brede or Breede, Chives and Grovelling, are no longer listed as wholly later. The register had marked the whole entry because GCIDE files it under another spelling. The words that GCIDE added inside them have rows of their own.
- Centrosphere stays as the Supplement has it. The 1898 page also prints "Centrosphere … (Biol.) See Centrosome." in the main vocabulary. The 1907 page and Gutenberg's 1913 text lack it, so the publisher took it out.

## Pronunciations printed once

A heading with one printed pronunciation has it once in the record. In Curtsy, Negligee and 19 other entries, the pronunciation follows the printed heading, and the spelling that GCIDE adds beside it has none. Turmoil and Brachial give both of their pronunciations in one parenthesis, as the page does. Olefine, Megalopolis, Life-sized and Evanescing show the part that the page prints, and the application can still show the full respelling.

The page prints a pronunciation after "Es′kar" and none after "Es′ker", and it prints Pretense and Pretence with one pronunciation after their brace. Obdured is "(ŏb-dūrd′)", and the last accent of "Angostura bark" is light.

Locke's "A dictionary containing a natural history requires too many hands" stands once in the dictionary, under Hand, sense 7, where the page prints it. The entry titled "Front/Back Matter" is not in the dictionary, because it belongs to the sample project of Apple's Dictionary Development Kit and no printing has it.

## Entries filed under the wrong name

Obiter dictum stands inside Obiter and Snatch block inside Snatch, as the page prints them. Lateen sail stands only inside Lateen. Palæographer and Palæographic are one entry with the printed "See Paleographer, Paleographic, etc.", and the cone of silver amalgam is sense 2 of Piña.

Admitted, Lamellar, Dreinte, Dreynte and Zuñis take their first printed heading as key in place of a later one, such as Admittedly. The last four regain their printed pronunciations. Every former name still finds its entry.

## Printed clauses inside a later sentence

GCIDE had taken the printed clause of Inventory, Microscopical, Pellagra and Strong into wording of its own. The printed clause stands whole again, and GCIDE's sentence follows it, marked. Pellagra reads "with severe constitutional and nervous symptoms, endemic in Northern Italy." Ultraviolet takes the wording of the 1913 text, which differs from the 1898 page. Metric system has its printed "See Metric" before GCIDE's definition.

Overestimate and Ill-used regain the second half of their definitions, "to overvalue" and "treated badly". Hydraulic regains ὑδραυλικός. The Supplement's entry Candle power repeats the compound printed under Candle, so the compound stands alone and both search names open it.
