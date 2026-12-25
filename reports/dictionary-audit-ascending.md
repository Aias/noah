# Ascending dictionary review

The [adjudicated edit review](dictionary-audit-exception-recheck.md) records a targeted recheck of forty descending exceptions. It retains twenty-two edits and reverses eighteen unsupported edits across sixteen entries, without changing the ascending coverage counts or granting new complete-entry credit.

## Scope and progress

The repair inventory contains 4,468 entries. The character-only checkpoint repairs 1,692 spans across 974 entries. Those entries do not receive complete-entry review credit from that pass.

The remaining complete-entry queue contains 3,494 entries, ordered by JavaScript `localeCompare` from the frozen `bb2e667` source. Counts below describe this queue, not the whole dictionary.

| Stage                                                                       | Entries |
| --------------------------------------------------------------------------- | ------: |
| Earlier pilot inspections reconciled with current source and browser output |      24 |
| Additional entries examined, Arthrodesis through Metaleptic                 |     988 |
| Source, parser, browser text, and visual review closed                      |     925 |
| Examined entries with unresolved source readings or lookup defects          |      87 |
| Entries the descending audit examined, Scomm through Xanthomelanous         |   1,179 |
| Entries neither audit has examined, Metallochromy through Scolopendra       |   1,303 |

The 87 unresolved entries comprise 85 with a row in the [open holds register](dictionary-audit-holds.md) and Make and Metabolic, whose open questions sit in the [structural issues register](dictionary-structural-issues.jsonl). Later rulings and cleanup rounds resolved most of the fields held at Metaleptic's checkpoint. Sections below describe the batches through Kynurenic. [PR #29 (Restore print-witnessed dictionary text and apply editorial rulings)](https://github.com/Aias/noah/pull/29) carries Kyriology through Metaleptic, batches a97 through a170.

The pilot's closed entries are -ite, -yl, Algometer, Aliphatic, Amylopsin, Anaseismic, Anoetic, Anthracnose, Aplotomy, Apneumatic, Aristotype, Arm, and Arnaout. Additional closed entries are Auxometer, Arthrodesis, Arthrospore, Ascariasis, Bacteriolysis, Baresthesiometer, Barothermograph, Blepharitis, Brontograph, Brontometer, Cachemia, Cacostomia, Capsulotomy, Cataclasm, and Catelectrotonus. Closed entries from Celiac through Crenelate are listed below. The pilot's earlier initial inspections are preserved. Reconciliation and post-integration verification are separate from new source review.

## Witnessed corrections

Complete-entry review restores Greek etymons without replacing coherent electronic definitions with wording from a related edition. Independent print inspection supports the pilot's source repairs. Empty tagged pronunciation fields are omitted by the shared parser, while their raw source remains available.

| Entry       | Restored field | Print witness                                                                                        |
| ----------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| Atmiatry    | ἀτμός          | [1915 printing, page 147](https://archive.org/download/bwb_O8-DDQ-914/page/n254.jpg?scale=1)         |
| Aurora      | ἠώς            | [1907 printing, page 102](https://archive.org/download/webstersinternat01webs/page/n207.jpg?scale=1) |
| Auxetophone | αὐξητός        | [1915 printing, page 158](https://archive.org/download/bwb_O8-DDQ-914/page/n267.jpg?scale=1)         |
| Auxometer   | αὔξειν         | [1915 printing, page 158](https://archive.org/download/bwb_O8-DDQ-914/page/n267.jpg?scale=1)         |

The additional print-backed repairs include:

| Entry                                | Restored fields                                     | Print witness                                                                                                                                                                           |
| ------------------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arthrodesis                          | ἄρθρον, δέσις                                       | [Own entry and arthro-](https://archive.org/download/bwb_O8-DDQ-914/page/n237.jpg?scale=1)                                                                                              |
| Arthropathy, Arthrospore, Arthrotome | ἄρθρον                                              | [Arthro-](https://archive.org/download/bwb_O8-DDQ-914/page/n237.jpg?scale=1), [Arthrotome](https://archive.org/download/bwb_O8-DDQ-914/page/n238.jpg?scale=1)                           |
| Ascariasis                           | ἀσκαρίς                                             | [Own entry and Ascaris](https://archive.org/download/bwb_O8-DDQ-914/page/n240.jpg?scale=1)                                                                                              |
| Bacteriolysis                        | λύσις                                               | [Own entry](https://archive.org/download/bwb_O8-DDQ-914/page/n277.jpg?scale=1), [-lysis](https://archive.org/download/bwb_O8-DDQ-914/page/n1410.jpg?scale=1)                            |
| Baresthesiometer                     | βάρος                                               | [Own entry](https://archive.org/download/bwb_O8-DDQ-914/page/n290.jpg?scale=1)                                                                                                          |
| Barothermograph                      | βάρος                                               | [Own entry](https://archive.org/download/bwb_O8-DDQ-914/page/n294.jpg?scale=1), [baro-](https://archive.org/download/bwb_O8-DDQ-914/page/n293.jpg?scale=1)                              |
| Blepharitis                          | βλέφαρον; -ilis to -itis                            | [Own entry and blepharo-](https://archive.org/download/bwb_O8-DDQ-914/page/n346.jpg?scale=1)                                                                                            |
| Bromatology                          | βρῶμα, βρώματος                                     | [Own entry](https://archive.org/download/webstersinternat01webs/page/n289.jpg?scale=1)                                                                                                  |
| Brontograph, Brontometer             | βροντή                                              | [Own entries and bronto-](https://archive.org/download/bwb_O8-DDQ-914/page/n390.jpg?scale=1)                                                                                            |
| Brontozoum                           | βροντή, ζῷον                                        | [Own entry](https://archive.org/download/webstersinternat01webs/page/n289.jpg?scale=1)                                                                                                  |
| Buprestidan                          | βούπρηστις; existing damaged pronunciation restored | [Own entry](https://archive.org/download/webstersinternat01webs/page/n297.jpg?scale=1), [pronunciation guide](https://archive.org/download/webstersinternat01webs/page/n62.jpg?scale=1) |
| Cachemia                             | αἷμα                                                | [Own entry](https://archive.org/download/bwb_O8-DDQ-914/page/n413.jpg?scale=1), [-hæmia](https://archive.org/download/bwb_O8-DDQ-914/page/n138.jpg?scale=1)                             |
| Cacostomia                           | στόμα                                               | [Own entry](https://archive.org/download/bwb_O8-DDQ-914/page/n413.jpg?scale=1), [-stoma and -stome](https://archive.org/download/bwb_O8-DDQ-914/page/n2188.jpg?scale=1)                 |
| Capsulotomy                          | τέμνειν                                             | [Own entry](https://archive.org/download/bwb_O8-DDQ-914/page/n436.jpg?scale=1), [-tomy](https://archive.org/download/bwb_O8-DDQ-914/page/n2307.jpg?scale=1)                             |
| Cataclasm                            | κατάκλασμα, κατά, κλᾶν                              | [Own entry](https://archive.org/download/bwb_O8-DDQ-914/page/n453.jpg?scale=1)                                                                                                          |
| Catelectrotonus                      | ἤλεκτρον                                            | [Own entry](https://archive.org/download/webstersinternat01webs/page/n332.jpg?scale=1)                                                                                                  |

An explicit component reference supports a restoration only when the entry names that component and the inspected component article supplies the exact missing Greek form and gloss. Pronunciation recovery also requires an existing unreadable electronic field and the matching printed owner. Buprestidan's recovered field preserves the u uptack, vowel breves, primary stress, and reduced italic a.

These are related print editions. Only matching fields authorize corrections. The 1915 printing's shorter etymologies, additional senses, and different definitions do not authorize replacing the electronic entry.

## Celiac through Crenelate

The 36-entry group has 34 changed source entries. The accepted changes comprise 32 Greek fields, 12 other text fields, 16 existing pronunciation fields, and one synonym-ownership annotation. Two unchanged entries, Clavicle and Clavier, remain source-held.

| Entries                         | Accepted readings                                           |
| ------------------------------- | ----------------------------------------------------------- |
| Celiac; Cenogenesis             | κοιλιακός, κοιλία; καινός                                   |
| Centrosphere; Cerotype          | κέντρον; κηρός, through their explicit component references |
| Characterize; Chemiotaxis       | χαρακτηρίζειν; τάξις, τάσσειν                               |
| Chiliarch; Chilostomata         | ἀρχός, ἄρχειν; χεῖλος lip, στόμα, στόματος                  |
| Chlorite; Chloroplast           | λίθος stone; πλάσσειν                                       |
| Chromatology; Chromophotograph  | χρῶμα, χρώματος; χρῶμα                                      |
| Chronological; Chronophotograph | χρονολογικός; χρόνος                                        |
| Chrysopa; Cinemograph; Circinal | ὤψ; κίνημα; κίρκινος                                        |
| Clinostat; Coleoptera; Coly     | κλίνειν, ἱστάναι; κολεός, πτερόν; κολεός                    |
| Congruity; Coolie               | congruité; three etymological ū readings                    |
| Coprophagous; Cotyledon         | κόπρος, φαγεῖν; κοτυληδών, κοτύλη                           |

Matching native owners and their named components support these fields. Representative direct witnesses include [Celiac's Coeliac owner, page 274](https://archive.org/download/webstersinternat01webs/page/n379.jpg?scale=1), [Chiliarch and Chilostomata, page 248](https://archive.org/download/webstersinternat01webs/page/n353.jpg?scale=1), [Chronological and Chrysopa, page 254](https://archive.org/download/webstersinternat01webs/page/n359.jpg?scale=1), [Clinostat, page 418](https://archive.org/download/bwb_O8-DDQ-914/page/n529.jpg?scale=1), and [Cotyledon, page 330](https://archive.org/download/webstersinternat01webs/page/n435.jpg?scale=1). Coly's unfamiliar κολεός is the printed reading and is preserved as such.

Chilostomata also restores "mouth" and the variant "Cheilostomata." Clinostat restores "which," and Coprophagous restores "excrement." Couched's damaged reference becomes "Couché," matching [the printed heraldry reference](https://archive.org/download/webstersinternat01webs/page/n435.jpg?scale=1). The live application follows it to Couche rather than Couch. Crenel and Crenelate recover the printed French etymological accents.

Existing pronunciation fields are restored in Corage, Cordon, Cordon bleu, Corniculum, Corpus, Correspondency, Cotyledon, Cough, Crenel, and Crenelate. No pronunciation nodes are added in this group. The [printed guide, page lv](https://archive.org/download/webstersinternat01webs/page/n62.jpg?scale=1), distinguishes Cordon sanitaire's single-dot ȧ and e uptack, Cordon bleu's e tilde, Cough's two dots below a, nasal N, stress marks, and reduced italic vowels. The transcription retains those distinctions.

Characterize's printed synonym list spans multiple senses. Its source uses the parser's existing `data-scope="homograph"` annotation, with no parser change. A blanket rule moving terminal synonym lists would be incorrect: Agreement's terminal list belongs to its legal sense. Characterize's four coherent electronic readings, including "to make with distinctive features," remain unchanged because the related printing alone does not prove corruption.

The 26 newly closed entries are Celiac, Cenogenesis, Centrosphere, Cerotype, Chemiotaxis, Chiliarch, Chloroplast, Chromatology, Chromophotograph, Chronological, Chronophotograph, Chrysopa, Cinemograph, Circinal, Clinostat, Coolie, Coprophagous, Corage, Cordon, Cordon bleu, Corniculum, Corpus, Correspondency, Cotyledon, Couched, and Cough.

## Criterion through Diathermometer

This 36-entry group has 92 witnessed corrections across 35 changed entries. Dash remains unchanged. No new pronunciation owners are introduced. Criteria and Cypresses retain their existing unwrapped inflection fields, and Deciduous retains its guide reference, 135.

| Entries                                     | Accepted readings                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Criterion                                   | κριτήριον, κριτής, κρίνειν; missing comma in “principles, opinions”                          |
| Crunkle; Cumber                             | Historical krūnka; Sanskrit çū and the self-reference Cumber rather than Cuber               |
| Cryometer                                   | κρύος, through its printed cryo- component reference                                         |
| Cyclone; Cymometer; Cymoscope               | κυκλῶν, κυκλοῦν; κῦμα in both wave instruments; Cymometer's missing plus sign and “electric” |
| Cynarrhodium; Cynegetics; Cyperus           | κυνόροδον, κύων, κυνός, ῥόδον; ἡγεῖσθαι; κύπειρος                                            |
| Cyphonism; Cypress                          | κυφωνισμός, κύφων, κυφός; κυπάρισσος, cyprès, gōpher, and Ipomœa                             |
| Cyprinodont; Cytherean                      | κυπρῖνος, ὀδούς, ὀδόντος; Κύθηρα                                                             |
| Daedalian; Decagon; Denticete               | δαίδαλος, δαιδάλλειν, Δαίδαλος; γωνία; κῆτος                                                 |
| Deontology; Dermestes; Derotremata          | δέον, δέοντος, δεῖ; ἐσθίειν; τρῆμα, τρήματος                                                 |
| Diacodium; Diadelphia; Diadem               | διά, κωδειῶν, κώδεια; ἀδελφός; διάδημα, διαδεῖν, δεῖν                                        |
| Diaphragm; Diarthrosis                      | διάφραγμα, διαφραγνύναι, φραγνύναι, φράσσειν; διάρθρωσις, διαρθροῦν, ἀρθροῦν                 |
| Diaspora; Diastase; Diastem; Diathermometer | διασπορά; διάστασις, διαστῆναι, διιστάναι, στῆναι, ἱστάναι; διάστημα, διαστῆναι; διάθερμος   |

The [Criterion owner, page 346](https://archive.org/download/webstersinternat01webs/page/n451.jpg?scale=1), [Cyphonism and Cypress, page 363](https://archive.org/download/webstersinternat01webs/page/n468.jpg?scale=1), and [Diaphragm through Diathermometer, page 407](https://archive.org/download/webstersinternat01webs/page/n512.jpg?scale=1) supply representative direct witnesses. The [1915 Diaspora entry, page 616](https://archive.org/download/bwb_O8-DDQ-914/page/n733.jpg?scale=1), supplies its missing Greek field. Historical single-rho κυνόροδον and the printed accents are preserved rather than normalized to familiar forms.

D restores the guide's section signs, §§, and the two archaic numeral forms ↀ and CIↃ. Dal segno restores the musical sign 𝄋. Their [D owner](https://archive.org/download/webstersinternat01webs/page/n469.jpg?scale=1) and [Dal segno owner](https://archive.org/download/webstersinternat01webs/page/n471.jpg?scale=1) were compared with actual rendered glyphs and the bundled font maps. Existing fonts supply these signs. Dash's tapered articulation mark has no established faithful encoding and remains unresolved.

Daedalian restores “Then doth” in its Spenser quotation. Deciduous restores Latin decĭdere, and Decile restores the colon after “ten.” Diaphragm restores farcire: its own printed entry and its explicit Farce cross-reference agree, including Farce's reciprocal Diaphragm reference. The electronic form fareire conflicts with that source pair. Diastase's contributor definition is preserved despite the related printing's older ferment wording.

Seventeen existing phonetic fields recover their printed notation. The recoveries preserve Criterion's initial ī̍, Crura's ṳ and ȧ, Crustalogist's ō̍, Cumber's ẽ, Cyperus's ē̍, Cyphonism's primary stress, Cytherean's secondary stress and reduced italic a, and Deciduous's two uptacks and guide number. The 34 closed entries are the group keys other than Dash and Dermestes.

## Diatryma through Drabble

This 36-entry group has 75 accepted source operations across 35 changed entries. Dihedral remains unchanged. Twenty-seven entries are source-closed, including Divine after its separate form-role repair. Nine retain source holds.

| Entries                            | Accepted readings                                          |
| ---------------------------------- | ---------------------------------------------------------- |
| Diatryma; Dichroism; Dicynodont    | τρῦμα; δίχροος, χρόα; κύων                                 |
| Die; Dieresis; Diesis              | afdōjan, dēia; διαίρεσις, διαιρεῖν; δίεσις, διιέναι        |
| Digamma; Digonous; Diiambus        | δίγαμμα, δι-, δίς, Ϝ, ϝ; γωνία; δίιαμβος, Iambus, ⏑ – ⏑ –  |
| Dimyaria; Dine; Dinetical          | δι-, δίς, μύειν; Déjeuner; δινεῖν                          |
| Dinichthys; Dionysia; Dip          | δεινός, ἰχθύς; Διονύσια; dēpan, dōpian, duplŭ              |
| Diplogenic; Diplograph; Dipneumona | διπλόος, γεννᾶν; διπλόος; δι-, δίς + πνεύμων               |
| Dipnoi; Diptych; Disertitude       | δίπνοος, πνοή; δίπτυχος, πτύσσειν; disertitudo             |
| Dismantle; Distyle; Ditrochee      | demolish, Demolish; στῦλος; διτρόχαιος, τροχαῖος           |
| Dive; Divergency; Divine           | dȳfan, dūfan, dȳfa; Paley; δῖος                            |
| Docetae; Dochmius; Docile          | δοκεῖν; δόχμιος, ⏑ – – ⏑ –; διδάσκειν, ἐδάην, δεδαώς       |
| Doni; Dower; Doxology; Drabble     | tōnī; δώς; δοξολογία, δοξολόγος, δόξα, δοκεῖν, λέγειν; √73 |

Representative witnesses include [Die, page 409](https://archive.org/download/webstersinternat01webs/page/n514.jpg?scale=1), [Dip, page 415](https://archive.org/download/webstersinternat01webs/page/n520.jpg?scale=1), [Dive and Divergency, page 437](https://archive.org/download/webstersinternat01webs/page/n542.jpg?scale=1), [Divine, page 438](https://archive.org/download/webstersinternat01webs/page/n543.jpg?scale=1), and [Dochmius, page 440](https://archive.org/download/webstersinternat01webs/page/n545.jpg?scale=1). Exact component references supply Diplograph's missing form. Diatryma's unfamiliar τρῦμα and Dower's acute-marked δώς follow their own print rather than familiar alternative spellings.

Existing damaged pronunciation fields recover Dieresis's guide-bearing notation and Dipt's form pronunciation. Three fields retained as explicitly unreadable in GCIDE but dropped by the conversion are restored only at their exact owners: alternate Dimyaria, Dove in Dive, and comparative Diviner in Divine. Bare markers for Dimya, Dived, Divine, Doxologies, and other forms remain unchanged. The Diviner field does not belong to the independent noun entry.

Direct's transitive synonym list and Divine's adjective and transitive lists use the existing homograph-scope annotation. Each list spans several named senses and does not belong to the final sense. Dismantle's ownership remains unchanged because its synonym terms do not establish that broader scope. The repaired Déjeuner, Iambus, and Demolish references were followed in the live application and resolve to Dejeuner, Iambus, and Demolish respectively.

## Dragoman through Ectypal

This 24-entry group has 53 witnessed source operations across all 24 entries. Nineteen entries are source-closed, and five remain held. Only one pronunciation owner is added: Ecchymoses, whose plural field is explicitly unreadable in GCIDE and legible as `(-sēz)` in print. Its singular headword remains unfilled.

| Entries                 | Accepted readings                                                         |
| ----------------------- | ------------------------------------------------------------------------- |
| Dragoman; Drake         | δραγούμανος; νῆσσα                                                        |
| Drawback; Dray; Dusk    | M'Culloch; √73; √71                                                       |
| Drone                   | τενθρήνη, θρῶναξ, θρῆνος, θρέεσθαι; missing space after a quotation comma |
| Duck; Durbar; Durio     | tūhhan, tūchen, “It belongs to the subclass”; darbār; dūri                |
| Dysmenorrhea; Dysodile  | μήν, ῥεῖν; δυσωδία, δυσώδης                                               |
| Dyspnoea                | δύσπνοια, δύσπνοος, πνοή, πνοιή, πνεῖν                                    |
| Eagre; Ebriety          | ēgor; Sober, uninterrupted “from ebrius,” final acute in ébriété          |
| Ecchymosis; Eclegm      | ἐκχύμωσις, ἐκχυμοῦσθαι, χέειν; ἔκλειγμα, ἐκλείχειν                        |
| Ecphractic; Ecthlipsis  | ἐκφρακτικός, φράσσειν; ἔκθλιψις, ἐκθλίβειν                                |
| Ecthoreum; Ecthyma      | ἐκθρώσκειν, θρώσκειν, θορεῖν; ἔκθυμα, ἐκθύειν                             |
| Ectolecithal; Ectropion | λέκιθος; ἐκτρόπιον, ἔκτροπος, ἐκ, τρέπειν                                 |
| Ectrotic; Ectypal       | ἐκτρωτικός, τιτρώσκειν; ἔκτυπος, τύπος, omitted standalone ἐκ             |

[Dragoman's own entry, page 450](https://archive.org/download/webstersinternat01webs/page/n555.jpg?scale=1), fixes the acute over upsilon. [Duck, page 459](https://archive.org/download/webstersinternat01webs/page/n564.jpg?scale=1), supplies both macrons and the missing preposition in its broken duck-mole sentence. [Ecchymosis, page 468](https://archive.org/download/webstersinternat01webs/page/n573.jpg?scale=1), supplies the plural pronunciation and Greek fields. The [1915 Ecchymosis owner, page 695](https://archive.org/download/bwb_O8-DDQ-914/page/n812.jpg), corroborates its Greek marks. Ectypal's missing standalone ἐκ is present in Gutenberg and both its [1907 owner, page 470](https://archive.org/download/webstersinternat01webs/page/n575.jpg?scale=1), and [1915 owner, page 698](https://archive.org/download/bwb_O8-DDQ-914/page/n815.jpg).

The second printing corroborates exact fields rather than authorizing revised definitions or omitted components. Ecthoreum retains the printed forms without adding modern iota subscripts. Ecphractic's middle infinitive remains wholly unreadable because neither print establishes its initial breathing. Exact frozen offsets keep that held field unchanged while repairing its later component.

## Edify through Empyreal

This 24-entry group has 64 accepted operations across 23 changed entries. Empyesis remains unchanged. Sixteen entries are source-closed, and eight remain held.

| Entries                             | Accepted readings                                                                            |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| Edify; Effendi; Egg                 | first homograph transitive label; ἀφέντης, αὐθέντης; √1                                      |
| Egyptian; Elaeagnus                 | Αἰγύπτιος; ἐλαίαγνος, ἐλαία                                                                  |
| Electuary                           | ἐκλεικτόν, ἐκλείχειν, λείχειν; existing guide-bearing pronunciation; comma after electarium  |
| Elegy; Elephantine; Ell             | ἐλεγεία, ἐλεγεῖα, ἐλεγεῖον, ἐλεγεῖος; ἐλεφάντινος; ὠλένη                                     |
| Emanate; Ember; Emery               | μαδός, μαδαρός, μαδᾶν, quotation “form”; ǣmyrie; σμίρις, σμύρις, σμῆρις, σμᾶν, final “forms” |
| Empaistic; Empasm                   | ἐμπαιστική, τεχνή, ἐμπαίειν, ἐν, παίειν; ἐμπάσσειν, ἐν, πάσσειν                              |
| Emphractic; Emphysema               | ἐμφρακτικός, ἐμφράσσειν; ἐμφύσημα, ἐμφυσᾶν, ἐν, φυσᾶν                                        |
| Emplaster; Emplecton                | ἔμπλαστρον, ἐμπλάσσειν, ἐν, πλάσσειν; ἔμπλεκτον, ἔμπλεκτος, ἐμπλέκειν, ἐν, πλέκειν           |
| Emporetical; Emprosthotonos; Empuse | ἐμπορευτικός; ἔμπροσθεν, τείνειν; ἔμπουσα                                                    |
| Empyema; Empyreal                   | ἐμπύημα, ἐμπυεῖν, ἐν, πύον; ἐμπύριος, ἔμπυρος, ἐν, πῦρ                                       |

[Edify's own header, page 471](https://archive.org/download/webstersinternat01webs/page/n576.jpg?scale=1), labels the first homograph transitive. Its other homographs are unchanged. [Electuary, page 478](https://archive.org/download/webstersinternat01webs/page/n583.jpg?scale=1), and the pronunciation guide support `(-tū̍-ā̍-ry̆; 135)`, retaining both uptacks, the final y breve, and the guide number. Only the existing composite field changes, with no new pronunciation owner.

[Emanate's continuation, page 482](https://archive.org/download/webstersinternat01webs/page/n587.jpg?scale=1), supplies “form” in the quotation and its whole-intransitive synonym list. “Flow” and “issue” reproduce sense 1's defining verbs. “Arise,” “proceed,” and “originate” reproduce sense 2's defining verbs. The existing homograph-scope annotation preserves that combined ownership while leaving the quotation under sense 2 and the following adjective unchanged. [Emery, page 484](https://archive.org/download/webstersinternat01webs/page/n589.jpg?scale=1), supplies the word “forms” missing from a broken definition.

Empaistic's unfamiliar τεχνή retains its final-eta acute, visible in both its [1907 owner, page 485](https://archive.org/download/webstersinternat01webs/page/n590.jpg?scale=1), and [1915 owner, page 717](https://archive.org/download/bwb_O8-DDQ-914/page/n834.jpg). Empyesis's two own printings disagree about accent placement, so its unknown Greek word remains unchanged. Revised related-edition etymologies are not substituted for the electronic entries.

## Enchylemma through Epodic

This 36-entry group has 84 accepted operations across 32 changed entries. Twenty-eight entries are source-closed, and eight remain held. Seventy-nine operations restore Greek fields. The other five restore Engine's existing body pronunciation, separate Enthusiast's two lettered definitions, retain its shared synonym scope, and remove a stray semicolon.

[Engine's transitive sense 3, page 492](https://archive.org/download/webstersinternat01webs/page/n597.jpg?scale=1), supplies `ĕn-jēn′` in its explicit pronunciation note. GCIDE retains five unreadable markers in that same sense. The repair stays inside that definition. The noun homograph, its pronunciation fields, and the verb heading remain unchanged.

[Enthusiast, page 498](https://archive.org/download/webstersinternat01webs/page/n603.jpg?scale=1), prints two distinct lettered definitions and “peculiar fervor” without the electronic semicolon. Existing source annotations separate the definitions while preserving the Irving quotation under (b). The synonym list includes “fanatic” from (a) and terms covering (b), so its ownership remains the whole noun. The printed Greek ἐνθουσιάστης retains its alpha acute. [Epicaridan, page 500](https://archive.org/download/webstersinternat01webs/page/n605.jpg?scale=1), likewise retains the unfamiliar printed circumflex in καρῖδος.

[Epode and Epodic, page 503](https://archive.org/download/webstersinternat01webs/page/n608.jpg?scale=1), retain the witnessed iota subscripts in ἐπῳδός, ἐπᾴδειν, ᾄδειν, and ἐπῳδικός. Related printings support exact owned fields where they agree. Episode's first restored Greek field and Epiplexis's final component are supported by the 1907 printing alone, without claiming corroboration from the revised 1915 entries. Endostoma and Ennead retain the abbreviated, unaccented suffixes -ατος and -αδος. Bare pronunciation placeholders remain unfilled.

## Epoophoron through Exenterate

These 48 selected entries have 84 accepted source operations across 45 changed entries. Twenty-eight entries are source-closed, and twenty retain holds. Essonite, Ethos, and Euornithes remain unchanged.

[Epopoeia's own etymology, page 740](https://archive.org/download/bwb_O8-DDQ-914/page/n857.jpg?scale=1), establishes ἐποποιΐα with both diaeresis and acute on the second iota. [Eridanus and Ermine, page 507](https://archive.org/download/webstersinternat01webs/page/n612.jpg?scale=1), supply the astronomy label and Lithuanian ů. Ermine's native-only illustration remains unresolved rather than being inserted without provenance.

Six pronunciation recoveries belong to exact fields retained as unreadable in GCIDE. The [A-side grouped entries, page 27](https://archive.org/download/webstersinternat01webs/page/n132.jpg?scale=1), supply Esopic, Esthesiometer, and Esthetics. The [E-side Esthetics group, page 511](https://archive.org/download/webstersinternat01webs/page/n616.jpg?scale=1), supplies three separately marked fields. Five fields are inserted, and one existing composite field is repaired. Esthetics retains guide number 277. Reduced italic a, uptacks, breve vowels, and stress distinctions are preserved. Bare markers for Esthete and the other E-side owners remain unfilled.

[Espy, page 510](https://archive.org/download/webstersinternat01webs/page/n615.jpg?scale=1), retains its quotation under sense 2 while placing the mixed synonym list at the transitive homograph. Recognition terms match sense 1, while “spy” also covers sense 2's inspection and watching. Its later homographs remain unchanged. Etch restores √6, Ethical restores two Sanskrit macrons, and Ethmoidal restores the gloss “form.” Twelve compact Greek readings remain wholly unknown because neither independent reader could establish their breathing direction.

[Eutexia, page 758](https://archive.org/download/bwb_O8-DDQ-914/page/n875.jpg?scale=1), supplies εὐτηξία without replacing the coherent electronic definition with the revised edition's wording. Euthanasia preserves literal θνήσκειν without adding an unwitnessed iota subscript. [Excantation, page 520](https://archive.org/download/webstersinternat01webs/page/n625.jpg?scale=1), restores Ex-. This repairs both its display and its destination from an unresolved Ex reference to the canonical prefix Ex-. The link was followed in the live application and checked against the lookup API. All 238,657 catalog lookup names retain their existing destinations.

## Exogyra through Hidrosis

These 48 selected entries have 74 accepted operations across 37 changed entries. Twenty entries are source-closed, and 28 remain held. Sixty-two operations restore Greek fields. Independent readers corrected the proposed hair noun to θρῖξ and Hexapod’s genitive to ἑξαπόδος before integration.

[Hepar, page 686](https://archive.org/download/webstersinternat01webs/page/n791.jpg?scale=1), supplies three separately owned body pronunciations. GCIDE retains unreadable fields for those exact children. Two missing fields are inserted, and one existing damaged field is repaired. The bare headword pronunciation remains unfilled. [Hepatite on the same page](https://archive.org/download/webstersinternat01webs/page/n791.jpg?scale=1), and [Heresiarch, page 687](https://archive.org/download/webstersinternat01webs/page/n792.jpg?scale=1), recover existing composite pronunciation fields, preserving guide number 277, reduced a, vowel marks, and distinct uptack positions.

[Exoterical, page 526](https://archive.org/download/webstersinternat01webs/page/n631.jpg?scale=1), establishes that its existing hyphen belongs inside the Ex- reference. Moving the hyphen into that reference preserves visible text and repairs its unresolved destination. The live link and lookup API both reach the canonical prefix Ex-. Exostosis restores the damaged French abbreviation F., Hepatic restores Sanskrit ṛ, and Heresy restores “of” in Blackstone’s quotation.

[Hexahemeron through Heyten, page 691](https://archive.org/download/webstersinternat01webs/page/n796.jpg?scale=1), supplies “six days’,” the witnessed Greek accents, and Heyten’s Icelandic hēðan. The printed Heythen heading remains a key-name hold. Hexahedron’s historical mathematical wording is preserved. [Hidrosis, page 1015](https://archive.org/download/bwb_O8-DDQ-914/page/n1132.jpg), supplies ἱδροῦν and ἱδρώς while its coherent electronic idrosis note remains unchanged.

Heretic’s terminal synonym and usage ownership remains held. Neither reader found decisive evidence that its list spans distinct senses, so its nesting and text are unchanged. Related editions’ revised definitions and omitted Greek fields do not authorize substitutions.

## Hidrotic through Homogonous

These 48 selected entries have 45 accepted operations across 33 changed entries. Twelve entries are source-closed, and 36 retain holds. Thirty-one operations restore Greek fields. No pronunciation fields are inserted or repaired.

[Hieromnemon, page 692](https://archive.org/download/webstersinternat01webs/page/n797.jpg?scale=1), restores Liddell in both attributions. [Hippopotamus, page 695](https://archive.org/download/webstersinternat01webs/page/n800.jpg?scale=1), restores Liberiensis and a missing space after Gr. Its river etymon remains wholly unknown because the two inspected printings disagree about accent placement. [Hist, page 695](https://archive.org/download/webstersinternat01webs/page/n800.jpg?scale=1), restores the printed root reference √43.

[Hodograph, page 697](https://archive.org/download/webstersinternat01webs/page/n802.jpg?scale=1), separates the broken “-used” boundary with its printed em dash. Five language-abbreviation boundaries also recover spaces. Holaspidean preserves the abbreviated genitive -ίδος. Holophytic restores φυτόν, but its compound’s unreadable electronic field remains held. The owning print shows a biology label, while another printing omits the compound. Neither supports a pronunciation insertion.

[Holt, Holy, and Homage, page 700](https://archive.org/download/webstersinternat01webs/page/n805.jpg?scale=1), restore “through” in the Tennyson quotation, the Old Saxon hēlag, and the Greek χαμαί. Homage’s synonym list has positive cross-sense evidence: fealty matches sense 1, respect matches sense 2, and reverence matches sense 3. Its usage and contrasting quotations belong to the noun as a whole. Chaucer remains under sense 3, Hooker and Pope remain under sense 2, and the following verb is unchanged.

[Homochromous through Homogonous, page 701](https://archive.org/download/webstersinternat01webs/page/n806.jpg?scale=1), restores eight clear Greek fields. Homodont’s proposed front-to-form change is held. The inspected print reads form, but the electronic front remains grammatically possible, without sufficient evidence to classify it as corruption. Homoeomery’s printed Homœometry heading remains a name hold. The coherent electronic past-tense wording in Homogeny is preserved.

## Homoioptoton through Horror

These 37 selected entries have 37 accepted operations across 26 changed entries. Thirteen entries are source-closed, and 24 retain holds. Thirty-three operations restore Greek fields. No pronunciation fields are inserted or repaired.

[Homoiothermic, page 701](https://archive.org/download/webstersinternat01webs/page/n806.jpg?scale=1), restores the broken phrase “in distinct from” to “in distinction from.” Its expanded electronic definition and synonyms remain intact. The grouped Homoiothermal and Homoiothermic headings are preserved. [Homology, page 702](https://archive.org/download/webstersinternat01webs/page/n807.jpg?scale=1), restores ὁμολογία while preserving its three senses, chemical subscripts, three compounds, and reference destinations.

[Homothermous, page 702](https://archive.org/download/webstersinternat01webs/page/n807.jpg?scale=1), preserves literal θέρμα with final alpha. Homoplasmy’s coherent electronic wording and stress pattern remain unchanged. Homotaxis retains its expanded definition. The later WordNet Homophonous record supplies no historical pronunciation evidence.

[Horehound, page 705](https://archive.org/download/webstersinternat01webs/page/n810.jpg?scale=1), restores κονίλη, Sanskrit knūy, and the missing i in origanum. The botanical gloss requires the plant genus Origanum, which the dictionary distinguishes from the instrument or method Organum. The matching print reads origanum. Hoplite’s Milford attribution remains unchanged: the related print reads Mitford, but both electronic witnesses agree on Milford, and the inspected 1915 owner omits the attribution. The available evidence does not establish that surname as conversion damage.

[Horror, pages 706–707](https://archive.org/download/webstersinternat01webs/page/n811.jpg?scale=1), restores the underdotted r in Sanskrit hṛsh. Its four senses, Chapman, Milton, and Pope quotations, and compound remain unchanged. All 37 current article texts match their approved After exports, and all 238,657 catalog lookup destinations are conserved.

## Horse through Hulk

These 13 selected entries have 27 accepted operations across 11 changed entries. Seven entries are source-closed, and six retain holds. Three operations restore Greek fields, and one recovers an eligible pronunciation.

[Horse, page 707](https://archive.org/download/webstersinternat01webs/page/n812.jpg?scale=1), restores the damaged horse-dealer separator and the horseshoe crab and horseshoe vetch aliases. Its composition note applies to the noun as a whole, rather than the supplemental student-slang definition. The nine noun senses, 43 compounds, following verbs, and reference destinations are conserved. The proposed stop after current and the proposed monogymnum-to-monogynum taxon spelling remain unchanged. Both electronic owners agree, and the related print alone does not establish those fields as conversion damage.

[Hough’s grouped Hock/Hough owner, page 697](https://archive.org/download/webstersinternat01webs/page/n802.jpg?scale=1), recovers hŏk from an explicitly unreadable GCIDE pronunciation field and restores Old English hōh. The separate Hough and Houghed bare placeholders remain unfilled. [Hosanna, page 708](https://archive.org/download/webstersinternat01webs/page/n813.jpg?scale=1), restores ὡσαννά and the boundary before save. [Hound and Hours, page 709](https://archive.org/download/webstersinternat01webs/page/n814.jpg?scale=1), restore Lithuanian szů, κύων, κυνός, and a missing example boundary. Hours restores Goddesses, consistent with its plural owner, and the independently corroborated rosy-bosomed quotation. Hour and Hours retain whole Greek fields with unresolved breathing marks.

[House, page 709](https://archive.org/download/webstersinternat01webs/page/n814.jpg?scale=1), restores six ū fields and gives its general composition note whole-noun ownership. The note’s house cricket, housemaid, house painter, and housework examples do not belong under the grave definition. All three homographs, 19 senses, 26 compounds, and the existing whole-noun synonym list are preserved. Three illustrations and the Simonds/Simmonds attribution variance remain held.

[How, Howl, and Howlet, page 710](https://archive.org/download/webstersinternat01webs/page/n815.jpg?scale=1), and [Huckster and Hug, page 711](https://archive.org/download/webstersinternat01webs/page/n816.jpg?scale=1), restore five directly witnessed ū characters. How’s note explicitly applies to each sense. It and the Holmes usage quotation move out of the obsolete price definition without changing text or order. How’s Old Saxon word/gloss boundary and Hulk’s two whole Greek words remain held. The coherent electronic huggen quotation is preserved.

All 13 current article texts match their approved After exports. Full tall-entry captures include Horse’s 4,342-pixel article and House’s 3,544-pixel article, with independent bottom-edge inspection. All 238,657 catalog lookup destinations are conserved.

## Hun through Hydranth

These 24 selected entries have 31 accepted operations across 12 changed entries. Husband, Hustings, Hyalonema, Hyalophane, and Hyalospongia are source-closed. The other 19 entries retain source holds. Existing initial inspections and independent reviews are preserved, with final source and rendered-output verification recorded separately.

[Hun, Hunger, and Hunt, page 713](https://archive.org/download/webstersinternat01webs/page/n818.jpg?scale=1), restore four ū characters and the Gothic thorn in hinþan. [Hurdle and Husband, page 714](https://archive.org/download/webstersinternat01webs/page/n819.jpg?scale=1), restore Icelandic hurð, Greek κυρτία, two Sanskrit syllabic-r fields, and seven ū characters. Husband's printed House, Be references replace the nonexistent combined House Be target. Both references retain their own canonical destinations. [Hussy and Hustings, page 715](https://archive.org/download/webstersinternat01webs/page/n820.jpg?scale=1), restore missing macrons and thorns. Hustings also restores council, and Hyacinth restores the witnessed Camassia Fraseri spelling, corroborated by the separate Camass entry.

Hyalonema restores νῆμα and the physical comparison "strands of a cord." Hyalophane and Hyalospongia restore φαίνεσθαι and σπόγγος. Hydatid restores only the separately delimited suffix -ίδος. Its first Greek word remains unknown. The matching owners appear on [pages 715](https://archive.org/download/webstersinternat01webs/page/n820.jpg?scale=1) and [716](https://archive.org/download/webstersinternat01webs/page/n821.jpg?scale=1). No pronunciation fields are added.

Unclear whole Greek readings, coherent electronic wording, the Hunt and Hybrid supplement coverage gaps, and illustration provenance remain held. All 24 final article texts agree with their After exports. The comparison preserves narrow-screen text shaping by painting mixed-text unchanged ranges at half alpha without splitting text nodes. Whole unchanged panes and images retain the opacity filter.

## Hydraulic through Hydrophobic

These 18 selected entries have 14 accepted operations across 14 changed entries. Hydrobranchiata, Hydrognosy, Hydrometrograph, Hydronephrosis, and Hydrophane are source-closed. Thirteen entries retain source or lookup holds.

The matching owners on [page 716](https://archive.org/download/webstersinternat01webs/page/n821.jpg?scale=1) restore Hydriad's separately delimited -άδος, Hydrobranchiata's βράγχια, Hydrocaulus's καυλός, Hydrocele's κήλη, and Hydrocephalus's κεφαλή. On [page 717](https://archive.org/download/webstersinternat01webs/page/n822.jpg?scale=1), Hydrognosy restores γνῶσις, Hydrolytic restores λύειν, Hydromel restores μέλι, and Hydrometrograph restores μέτρον. Hydronephrosis, Hydropathy, Hydrophane, and Hydrophobia restore νεφρός, πάσχειν, φαίνειν, and φόβος. Hydrogode's printed synonym-gloss pair restores the comma in "way, path." Its unreadable Greek word remains unchanged.

Independent readings are bound to the exact damaged occurrence and its English gloss. Hydrocephalus's head component and Hydromel's honey component are distinct from their unresolved first Greek words. Four proposed whole-word restorations in the Hydraulic-through-Hydrocele group remain unfilled because the independent reader could not resolve their breathing marks. Existing pronunciation fields, aliases, definitions, forms, and quotation ownership are preserved.

Hydrolytic's Hydrolase and Hydrolytic enzyme references remain unresolved in the application. The matching GCIDE Hydrolase article is contributor-only, so this source checkpoint adds neither that article nor an invented alias. Those lookup failures remain separate from the accepted etymological repair. All 18 current article texts agree with their final After exports, and all 238,657 existing lookup destinations are conserved.

## Hydrophyllium through Hydrostatical

These six selected entries have four accepted Greek restorations across four changed entries. Hydrophyllium and Hydropult are source-closed. Hydrophyte, Hydropical, Hydrorhiza, and Hydrostatical retain source holds.

The matching owners on [page 717](https://archive.org/download/webstersinternat01webs/page/n822.jpg?scale=1) restore Hydrophyllium's φύλλον, Hydrophyte's plant component φυτόν, and Hydropult's πάλλειν. [Hydrostatical, page 718](https://archive.org/download/webstersinternat01webs/page/n823.jpg?scale=1), restores στατικός. The grouped Hydropic/Hydropical and Hydrostatic/Hydrostatical electronic headings, Tillotson and Hallam quotations, plurals, and all five hydrostatic compounds retain their ownership and order. No pronunciation fields are added.

Three unclear whole Greek fields remain unknown. Hydrorhiza's referenced illustration and Hydrostatical's labeled press illustration remain provenance holds. The native press description reads "required work," but both electronic witnesses read "reduced work." That coherent electronic wording remains unchanged pending evidence that distinguishes a transcription defect from an edition difference. All six final article texts agree with their After exports.

## Hydrotheca through Hygroscope

These 18 selected entries have five accepted Greek restorations across five changed entries. Hydrotheca and Hydrotrope are source-closed. Sixteen entries retain source holds.

[Hydrotheca and Hydrotrope, page 718](https://archive.org/download/webstersinternat01webs/page/n823.jpg?scale=1), restore θήκη and τρέπειν. Five other proposed whole-word readings in the Hydrotheca-through-Hyetograph group remain unknown because their breathing marks could not be resolved independently. Hyena also retains its second Greek-field, illustration, and coherent edition-wording holds.

[Hygrodeik's 1915 owner, page 1055](https://archive.org/download/bwb_O8-DDQ-914/page/n1174.jpg?scale=1), clearly supplies δεικνύναι for the existing "to show" field. Both readers directly inspected that owner. Its abbreviated first etymological component does not resolve the separate unreadable wet/moist field, and the 1907 accent is not claimed as independently legible. Hyetology's related 1915 owner also abbreviates its etymology, so neither its Greek placeholder nor the electronic plus/rain ordering is rewritten from that printing.

[Hygrophanous and Hygroplasm, page 718](https://archive.org/download/webstersinternat01webs/page/n823.jpg?scale=1), restore only their second Greek fields, φαίνειν and πλάσμα. The six Hygrology-through-Hygroscope first-etymon fields remain held, together with Hygrometer's illustration provenance. No pronunciation fields are added. All 18 final article texts agree with their After exports. Unchanged entries retain byte-identical source, models, and rendered output.

## Hygrostatics through Hymenophore

These 18 selected entries have eleven accepted Greek restorations across eight changed entries. All 18 retain at least one source hold. No pronunciation fields are added.

[Hygrostatics and Hylaeosaurus, page 718](https://archive.org/download/webstersinternat01webs/page/n823.jpg?scale=1), restore στατική and σαῦρος at their exact second and third damaged occurrences. Their earlier whole Greek fields remain unknown. Hyksos belongs to the electronic Supplement and has no matching native owner in the inspected volumes. Its source gap remains open.

The matching owners on [page 719](https://archive.org/download/webstersinternat01webs/page/n824.jpg?scale=1) restore Hylobate's βαίνειν, Hylopathism's πάσχειν and παθεῖν, Hylophagous's φαγεῖν, and Hylotheism's θεός. The existing definitions and ownership remain intact. Hylobate's coherent electronic colon is preserved despite the related print's semicolon.

Hylozoism restores its separate life and to-live components, ζωή and ζῆν. Hymenomycetes restores μύκης and the printed abbreviated genitive -ητος without expanding it. Its native Berkeley attribution differs from both electronic witnesses' Berkley. That coherent surname remains unchanged pending evidence distinguishing a transcription error from an edition difference. The first etymons and other uncertain breathing marks remain held. Hymen's two homographs, contributor wording, quotations, and author links retain their separate ownership.

All 18 final article texts agree with their After exports. Exact source guards and distinct blinded native readers support the accepted fields. The remaining source records and all 238,657 lookup destinations are preserved.

## Hymenoptera through Hyperion

These 18 selected entries have six accepted operations across six changed entries. Five operations restore Greek fields, and one repairs an abbreviation stop. Hyoglossal and Hyostylic are source-closed. Sixteen entries retain source holds. No pronunciation fields are added.

The matching owners on [page 719](https://archive.org/download/webstersinternat01webs/page/n824.jpg?scale=1) restore Hymenoptera's wing component πτερόν, Hyoglossal's γλῶσσα, Hyoscyamus's bean component κύαμος, and Hyostylic's στῦλος. Hypallage restores the stop in its existing from abbreviation, fr. Its coherent second Latin example remains unchanged despite the related printing's different case ending. Hyoid's punctuation boundary also remains held.

[Hyperborean, page 720](https://archive.org/download/webstersinternat01webs/page/n825.jpg?scale=1), restores only its second Greek field, βορέας. Its unresolved first etymon remains unknown. The existing correct word frigid is preserved rather than counted as a new correction against the electronic witnesses' fright. Definitions, homographs, quotations, references, and form ownership remain intact.

Hymn's proposed bright-to-birthright quotation repair remains unapplied. Two literal readings of dictionary print agree on birthright, but Bright explicitly has the poetic noun sense "Splendor; brightness." The independent [Keble author-work transcription](https://www.gutenberg.org/cache/epub/4272/pg4272-images.html), from the 1887 Cassell edition, reads birth-night in the corresponding poem. That transcription is not an inspected author-book scan. The evidence preserves uncertainty about the historical dictionary field and does not authorize either replacement. The original votes, conflicting evidence, and unchanged quotation are retained separately.

Unclear whole Greek fields, Hymenoptera's illustration provenance, and coherent edition differences remain held. All 18 final article texts agree with their After exports. The remaining source records and all 238,657 lookup destinations are preserved.

## Hyperkinesis through Hypnology

These 18 selected entries have fourteen accepted operations across nine changed entries. Thirteen operations restore Greek fields, and one repairs a printed reference. Hyperkinesis, Hyperplasia, and Hypertrophy are source-closed. Fifteen entries retain source or lookup holds. No pronunciation fields are added.

The matching owners on [page 720](https://archive.org/download/webstersinternat01webs/page/n825.jpg?scale=1) support these restorations:

| Entry          | Restored fields      |
| -------------- | -------------------- |
| Hyperkinesis   | κίνησις              |
| Hypermeter     | μέτρον               |
| Hypermyriorama | μυρίος               |
| Hyperplasia    | πλάσις, πλάσσειν     |
| Hyperpnoea     | πνοή, πνοιή, Dyspnœa |
| Hyperthyrion   | θύρα                 |
| Hypertrophy    | τροφή, τρέφειν       |
| Hyphomycetes   | μύκης, -ητος         |
| Hypnobate      | βαίνειν              |

Hypermyriorama preserves the unusual printed acute on iota in μυρίος. Hyphomycetes preserves the abbreviated genitive -ητος. Hyperpnoea's Dyspnœa reference retains the printed y and œ ligature while resolving to the existing canonical Dyspnoea entry. Its former Dispnœa destination returned 404. The corrected link was followed in the current application. The separate Eupnœa reference remains unresolved, with no invented alias or unsupported spelling change to Eupnaea.

Whole Greek fields with unclear breathing marks remain unknown. Hyperthetical's expression/expressions variance, Hyphen's native apostrophe, the Berkley/Berkeley attribution difference, and Hypermetropy's qualified editorial difference remain unchanged. Hypnocyst preserves inclose. Hypnogenic retains its existing Greek form and the historical De Watteville claim. All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved.

## Hypnoscope through Hypocritical

These 18 selected entries have nine accepted operations across eight changed entries. Eight operations restore Greek fields. One repairs the English etymology gloss in Hypochondriac. No pronunciation fields are added. Hypocarpogean is source-closed. 17 entries retain holds.

| Entry         | Restored fields      |
| ------------- | -------------------- |
| Hypobole      | βάλλειν              |
| Hypocarpium   | καρπός               |
| Hypocarpogean | καρπός, γῆ           |
| Hypocaust     | καίειν               |
| Hypochondriac | affocated → affected |
| Hypochondrium | χόνδρος              |
| Hypocleidium  | κλειδίον             |
| Hypocoristic  | κορίζεσθαι           |

The matching owners on [page 720](https://archive.org/download/webstersinternat01webs/page/n825.jpg?scale=1) and [page 721](https://archive.org/download/webstersinternat01webs/page/n826.jpg?scale=1) supply the restored Greek. Hypocarpium continues across the page boundary. Hypochondrium and Hypocleidium retain their etymologies after the plural blocks in the parsed model.

Hypochondriac's 1907 gloss prints af- and fected across a line break. The matching [1915 etymology on page 1059](https://archive.org/download/bwb_O8-DDQ-914/page/n1178.jpg?scale=1) prints affected in the hypochondrium without a line break, followed by the same French forms. Two distinct native readers agree on affected. These related printings may share editorial ancestry. Only the isolated matching gloss is corrected, without adopting the later definition body. Hypocaust's bath/baths and Hypochondriac's noun hypochondria/hypochondriasis differences remain unchanged.

Hypnoscope's owner is located in the [1915 New International, page 1058](https://archive.org/download/bwb_O8-DDQ-914/page/n1177.jpg?scale=1), but its shorter etymology does not witness the electronic entry's missing Greek field. All six Hypnoscope-through-Hypo- entries remain unchanged and held. Hypnosis and Hypnotism preserve their electronic editorial expansions, and Hypo- retains oxidization. The empty restoration packet establishes no independent reading of those unresolved fields.

Whole Greek fields with unclear marks remain unknown. Hypocarpium's illustration provenance and Hypocleidium's plural discrepancy remain held. Hypocoristic retains or favor. Hypocrite retains its two electronic quotations without importing the related printing's additional Dryden quotation or its OF. label. All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved.

## Hypodactylum through Hypostyle

These 18 selected entries have eighteen accepted operations across sixteen changed entries. Sixteen operations restore Greek fields, including the capital letter Υ in Hypohyal. Two restore settling in Hypostatical. No pronunciation fields are added. Hypodactylum, Hypoglossal, Hypohyal, Hyponastic, Hypophyllous are source-closed. 13 entries retain holds.

| Entry        | Restored fields                  |
| ------------ | -------------------------------- |
| Hypodactylum | δάκτυλος                         |
| Hypogastrium | γαστήρ                           |
| Hypogean     | γῆ                               |
| Hypogeum     | γαῖα, γῆ                         |
| Hypoglossal  | γλῶσσα                           |
| Hypognathous | γνάθος                           |
| Hypogynous   | γυνή                             |
| Hypohyal     | Υ                                |
| Hyponastic   | ναστός                           |
| Hypophyllous | φύλλον                           |
| Hypophysis   | φύσις                            |
| Hypoptilum   | πτίλον                           |
| Hypostatical | settling, at both sense-3 fields |
| Hypostoma    | στόμα                            |
| Hypostrophe  | στρέφειν                         |
| Hypostyle    | στῦλος                           |

The matching owners on [page 721](https://archive.org/download/webstersinternat01webs/page/n826.jpg?scale=1) and [page 722](https://archive.org/download/webstersinternat01webs/page/n827.jpg?scale=1) supply the restorations. Hypohyal explicitly identifies a Greek letter, so its restored capital is Υ rather than Latin Y. Hypodactylum and Hyponastic have documented discretionary print line breaks. Hypogeum restores only its fourth and fifth Greek fields, without borrowing their readings for its three unresolved fields.

Hypostatical's complete 1907 sense-3 definition prints settling twice, with an explicit l at each owner. Two distinct native readers agree. The related [1915 owner on page 1060](https://archive.org/download/bwb_O8-DDQ-914/page/n1179.jpg?scale=1) also prints settling of blood by gravitation. Its shorter first clause is not adopted and does not witness the earlier first field. Only the two matching words in the electronic definition are corrected.

Hypognathous follows the printed headword, which both electronic witnesses misspell as Hypognatous. Hypogean preserves its optional-gloss difference. Hypogynous and Hypoptilum retain their illustration-provenance holds. Hypohyal's existing ceratohyal agrees with print and is not counted as a new repair against the electronic witnesses' caratohyal. Unclear whole Greek words and ineligible bare pronunciations remain unchanged. All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved.

## Hypotheca through Iambus

These 18 selected entries have ten accepted operations across eight changed entries. Eight operations restore Greek fields. One corrects viscosity in Hysteresis, and one restores Iambic's Iambus reference. No pronunciation fields are added. 18 entries retain holds.

| Entry          | Restored fields      |
| -------------- | -------------------- |
| Hypothenuse    | γραμμή, τείνειν      |
| Hypothesis     | τιθέναι              |
| Hypotrachelium | τράχηλος             |
| Hypotricha     | θρίξ, τριχός         |
| Hypotyposis    | τυποῦν               |
| Hysteresis     | velocity → viscosity |
| Hysterology    | λόγος                |
| Iambic         | Lambus → Iambus      |

The matching owners on [page 722](https://archive.org/download/webstersinternat01webs/page/n827.jpg?scale=1) and [page 723](https://archive.org/download/webstersinternat01webs/page/n828.jpg?scale=1) support the repairs. Hypothesis restores only its fourth Greek field. Hypotricha preserves the distinct nominative θρίξ and genitive τριχός.

Hysteresis's complete 1907 definition and the matching [1915 clause on page 1062](https://archive.org/download/bwb_O8-DDQ-914/page/n1181.jpg?scale=1) both print as if from viscosity or internal friction. Distinct primary and unexposed blind readers agree on viscosity at the exact frozen definition owner. Only that word is corrected. The later edition's rewritten material and diagram are not imported, and its shared editorial ancestry is not treated as independent transcription provenance.

Iambic's adjective sense-2 See reference prints Iambus with an initial full capital I followed by small capitals. The former Lambus article returned HTTP404 and its lookup returned exists:false. The corrected link was followed in the current application and reaches the existing Iambus article, with no alias or entry added.

Hypothenuse and Hypotricha retain related-edition illustration holds. Hypothenuse retains its coherent prob./prop. abbreviation difference. Hyssop retains the electronic omission of the related printing's Bot. label. Hysterical preserves its supported electronic expansion. Iambus preserves its existing ămāns quantity notation, rather than changing a marked short syllable to a long vowel. Unclear whole Greek fields and ineligible pronunciations remain unchanged. All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved.

## Ianthina through Ichthyophthira

These 18 selected entries have six accepted operations across five changed entries. Five operations restore Greek fields, and one repairs Ichnography's French form. No pronunciation fields are added. Ichthyodorulite and Ichthyolatry are source-closed. 16 entries retain holds.

| Entry           | Restored fields                       |
| --------------- | ------------------------------------- |
| Ichnography     | γράφειν; ichonographie → ichnographie |
| Ichthyocolla    | κόλλα                                 |
| Ichthyodorulite | δόρυ                                  |
| Ichthyolatry    | λατρεύειν                             |
| Ichthyophthira  | φθείρ                                 |

The matching owners on [page 724](https://archive.org/download/webstersinternat01webs/page/n829.jpg?scale=1) support the repairs. Ichnography's French form is read separately from its Greek field. The 1907 owner breaks the French word after ich-, while the matching [1915 owner on page 1064](https://archive.org/download/bwb_O8-DDQ-914/page/n1183.jpg?scale=1) breaks it after ichnogra-. Both print ichnographie without the extra electronic o. Distinct primary and blind readers agree, with the discretionary line break documented. The independent reader's earlier view of the native covering column is disclosed, without exposure to the primary candidate or reading. Only the matching French field is corrected, not the related printing's different definition.

All six Ianthina-through-Ibis entries remain unchanged and held. Their fourteen unclear Greek fields, Ibis's edition differences, and illustration provenance remain recorded. The empty packet supplies no independent entry or held-field reading credit. Iatromathematician's existing students agrees with print and is preserved.

Hypostoma's earlier completed inspection is reconciled as source-closed. Its original published receipt is preserved. A separate adjudication preserves mouth, without the print's optional a, as a coherent electronic variant. Both bare pronunciations are ineligible rather than source holds. Current raw source and browser text still match its validated After. This classification recovery adds no initial inspection or source operation.

Ichneumon's two related-print illustrations and Ichthyophthira's figure remain provenance holds. Whole Greek words with unclear initial marks and ineligible bare pronunciations remain unchanged. All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved.

## Ichthyopsida through Idea

These 18 selected entries have fifteen accepted source operations across twelve changed entries. Twelve operations restore Greek fields, and three repair source-qualified ordinary text. No pronunciation fields are added. Ichthyopterygium, Ichthyotomy, Iconoclast, Iconodulist, Iconolater, Iconophilist are source-closed. 12 entries retain holds.

| Entry            | Restored fields                        |
| ---------------- | -------------------------------------- |
| Ichthyopterygium | πτερύγιον                              |
| Ichthyotomy      | τέμνειν                                |
| Iconoclast       | κλᾶν                                   |
| Iconodulist      | δοῦλος                                 |
| Iconography      | γράφειν; of describe → to describe     |
| Iconolater       | λατρεύειν                              |
| Iconology        | λόγος                                  |
| Iconomachy       | μάχη                                   |
| Iconomical       | μάχη                                   |
| Iconophilist     | φιλεῖν                                 |
| Icositetrahedron | τέτρα-, τέσσαρες                       |
| Idea             | Caroll → Carroll; fiction → fictitious |

The matching owners on [page 724](https://archive.org/download/webstersinternat01webs/page/n829.jpg?scale=1) support the Greek repairs and Iconography's infinitive gloss. Gutenberg also supplies to describe. Iconography's existing art of representation agrees with print and remains unchanged. Ichthyopterygium's compositor line break is joined, while Icositetrahedron's lexical terminal hyphen in τέτρα- is retained. Distinct native readers agree at the exact frozen owners. Prior native-column viewing is disclosed without candidate or primary-reading exposure.

Idea's [1907 owner on page 725](https://archive.org/download/webstersinternat01webs/page/n830.jpg?scale=1) supplies Carroll and fictitious. Both electronic witnesses retain the damaged forms, so the ordinary repairs receive additional source qualification. The inspected [Alice facsimile](https://assets.cambridge.org/97811080/59589/excerpt/9781108059589_excerpt.pdf) contains the latitude quotation on printed page 5 and identifies Lewis Carroll in its publisher header. Its original title-page byline was not inspected. The [1898 Australasian printing, page 725](https://archive.org/details/webstersinternat00port/page/n842/mode/1up) supplies the complete matching seventh definition with fictitious. Actual title and entry pixels establish the edition and owner. Its metadata's suggested image 843 is rejected because those pixels show page 726. A separate printing corroborates the reading without proving an independent transmission lineage. The rewritten 1915 entry is not used as a witness for that definition.

Only the missing author-name letter and malformed adjective are repaired in Idea. Its quotation wording, seven senses, Hamilton note, compounds, synonyms and usage remain intact. The canonical author map adds the corrected l_carroll form alongside l_caroll, preserving all 2,013 existing mappings. Actual navigation from the corrected attribution reaches Lewis Carroll's existing page and the Idea quotation.

Twenty whole Greek readings retain unresolved marks, and Ichthyornis retains illustration-provenance uncertainty. Bare pronunciation owners remain ineligible rather than being reconstructed. All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved.

## Ideogeny through Idoloclast

These 18 selected entries have seventeen accepted source operations across eleven changed entries. Fifteen operations restore Greek fields. Two repair Idle's malformed quotation word and incomplete definition. No pronunciation fields are added. Ideogeny, Idiocrasy, Idiocyclophanous, Idiolatry, Idiophanous, Idioplasma are source-closed. 12 entries retain holds.

| Entry            | Restored fields                             |
| ---------------- | ------------------------------------------- |
| Ideogeny         | γένεσις                                     |
| Idiocrasy        | κεραννύναι                                  |
| Idiocyclophanous | κύκλος, φαίνεσθαι                           |
| Idiolatry        | λατρεύειν                                   |
| Idiopathy        | παθεῖν, πάσχειν                             |
| Idiophanous      | φαίνεσθαι                                   |
| Idioplasma       | πλάσμα                                      |
| Idiosyncrasy     | σύγκρασις, συγκεραννύναι, σύν, κεραννύναι   |
| Idle             | uphing → uphung; Given rest → Given to rest |
| Idolatry         | λατρεία                                     |
| Idoloclast       | κλᾶν                                        |

The matching owners on [page 725](https://archive.org/download/webstersinternat01webs/page/n830.jpg?scale=1) and [page 726](https://archive.org/download/webstersinternat01webs/page/n831.jpg?scale=1) support the Greek fields. Distinct native readers agree at the exact frozen owners. Their prior native-column views are disclosed without primary-candidate exposure.

Idle's Milton quotation and fourth definition are also checked against the full matching owners in the [1898 Australasian printing, page 726](https://archive.org/details/webstersinternat00port/page/n843/mode/1up). The two related prints agree on uphung and Given to rest. Only the malformed word and missing preposition are repaired. The two prints corroborate the readings without establishing independent transmission lineage or an exact 1913 witness.

Idiotism's way of fashion and Idle's love to ease remain unchanged. Both electronic witnesses share those readings. The related prints have way or fashion and love of ease, but that difference alone does not demonstrate corruption of potentially coherent historical wording. The native readings are recorded separately from the decision not to apply them. Idiocy's lack versus want of education and Idioticon's peculiar versus particular remain unresolved edition differences.

Nineteen whole Greek fields retain unresolved marks. Idle's wheel illustration remains a provenance hold. Existing complete pronunciation fields are preserved, and bare or absent pronunciation owners remain ineligible. All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved.

## Idorgan through Inthronize

These 18 selected entries have thirteen accepted source operations across eleven changed entries. Eight restore Greek fields, three restore missing letters inside existing etymological components, one removes a stray article, and one restores an explicitly referenced illustration. No pronunciation fields are added. Ilixanthin, Immanuel, Inoceramus, Insobriety, Interhyal, Internecine are source-closed. 12 entries retain holds.

| Entry       | Restored fields                                    |
| ----------- | -------------------------------------------------- |
| Iguanodon   | Referenced tooth illustration                      |
| Iliad       | -άδος, ποίησις                                     |
| Ilixanthin  | ξανθός                                             |
| Immanuel    | ū in each of two Hebrew-transliteration components |
| Imp         | φύειν                                              |
| Indian      | a common in woods → common in woods                |
| Indonesian  | νῆσος                                              |
| Inoceramus  | κέραμος                                            |
| Insobriety  | Missing initial s in sobriety                      |
| Interhyal   | Uppercase Greek Υ                                  |
| Internecine | νεκρός                                             |

Each text repair has distinct exact native readings bound to its frozen raw owner, offset and occurrence. Iliad's abbreviated -άδος retains its leading hyphen. Immanuel's two macron-u glyphs and Insobriety's initial s are restored inside the existing wrappers, preserving all surrounding text. Interhyal explicitly names the Greek letter, supporting uppercase upsilon rather than Latin Y. Indonesian's matching etymological field is supplied by the related [1915 owner, page 1099](https://archive.org/download/bwb_O8-DDQ-914/page/n1218.jpg?scale=1), with edition differences recorded separately.

Indian cucumber's malformed a common in woods is checked against the matching [1907 owner, page 751](https://archive.org/download/webstersinternat01webs/page/n856.jpg?scale=1) and the [1898 owner, page 751](https://archive.org/download/webstersinternat00port/page/n868.jpg?scale=1). Both print common in woods. Only the stray article is removed. The electronic expansion Medeola Virginica is preserved instead of importing the printed abbreviation. Related-print agreement does not establish independent textual lineage or an exact 1913 exemplar.

Iguanodon's definition explicitly points to an appendix illustration. The exact [1895 Volume II appendix, page 1957](https://archive.org/download/webstersinternat02websuoft/page/n1004.jpg?scale=1) labels the tooth with Iguanodon and page 727. Its complete caption, one-half scale mark and engraving correspond to the inline tooth in the [1907 entry, page 727](https://archive.org/download/webstersinternat01webs/page/n832.jpg?scale=1). Three reviewers inspect the title, full plate, entry owner and exact crop. The unchanged 202 × 390 pixel image preserves the complete tooth and labels. Its source, crop bounds and edition qualification are documented in `public/illustrations/README.md`. The original appendix-reference text remains intact. This resolves the figure's identity without claiming an exact 1913 plate or closing the entry's unclear Greek fields.

Indian corn's separate electronic entry is preserved. Indian's other print figures remain provenance holds, and its Jack in the Pulpit reference remains unresolved: the canonical target is absent and the attempted navigation is not counted as a passed link check. Related mentions in Arum and Wake-robin do not establish a replacement target. Internecine's one-sense source remains intact rather than importing GCIDE's additional contributor sense. Complete existing pronunciations, intact Greek fields and coherent wording variants are preserved. Unclear whole Greek readings remain held.

All 18 current article texts agree with their After exports. The remaining source records and all 238,657 catalog lookup destinations are preserved. The new image is checked in the actual entry and approved comparison at desktop and narrow widths, including complete alt text, loaded dimensions and unchanged pixel hashes.

## Intoxicate through Isis

These 18 selected entries have six accepted source operations across four changed entries. Four restore Greek fields, one corrects a language label, and one preserves an explicitly identified type specimen. No pronunciation fields are added. Intoxicate, Ischiopodite are source-closed. 16 entries retain holds.

| Entry        | Restored fields              |
| ------------ | ---------------------------- |
| Intoxicate   | τοξικόν, τοξικός             |
| Ionic        | Printed heavy-faced specimen |
| Isagoge      | fr. Fr. → fr. Gr.            |
| Ischiopodite | πούς, ποδός                  |

Distinct native readers agree on each exact text owner. Intoxicate's second Greek word joins a documented printed line break without importing its discretionary hyphen. Isagoge's French label contradicts the Greek derivation it introduces. The complete [1907 owner, page 790](https://archive.org/download/webstersinternat01webs/page/n895.jpg?scale=1) and [1898 owner, page 790](https://archive.org/download/webstersinternat00port/page/n907.jpg?scale=1) print Gr. The correction is confined to that label, with all four unclear Greek fields held.

Ionic type explicitly identifies the following sentence as a heavy-faced specimen, but the electronic sentence renders in the ordinary text face. Two native readers and the root reviewer qualify the exact [1907 specimen, page 787](https://archive.org/download/webstersinternat01webs/page/n892.jpg?scale=1). An unchanged 341 × 33 pixel crop preserves the complete printed sentence and terminal period. The original sentence remains verbatim as image alt text, with the pointing hand separate. No digital font, shared style or physical point-size claim is introduced. The unrelated reference to Capital's missing illustration remains held. Provenance and crop bounds are documented in `public/illustrations/README.md`.

Isapostolic's electronic apostles of their teachings is preserved. Related 1898 and 1907 print owners clearly read apostles or their teachings, but their agreement alone does not resolve a syntactically possible electronic wording variant. Iris's edition-specific wording and Flower-de-luce illustration dependency, the Isis figure's provenance, and all uncertain whole Greek fields remain held. Irony's contributor-marked clause and intact existing pronunciations remain unchanged.

All 18 current article texts agree with their After exports. The remaining source records and all 238,657 lookup destinations are preserved. The specimen is checked in the actual entry and approved comparison at desktop and narrow widths, including alt text, loaded dimensions, aspect ratio and unchanged pixel hashes.

## Island through Isopathy

These 18 selected entries have seventeen accepted source operations across twelve changed entries. Thirteen restore Greek fields and four restore damaged etymological letters. No pronunciation fields are added. Isobar, Isobathytherm, Isocheim, Isochroous, Isoclinic, Isocryme, Isodiabatic, Isogonism, Isonephelic, Isopathy are source-closed. 8 entries retain holds.

| Entry         | Restored fields                                          |
| ------------- | -------------------------------------------------------- |
| Island        | ē in three Anglo-Saxon components, o before existing uwa |
| Isobar        | βάρος                                                    |
| Isobathytherm | βαθύς, θέρμη                                             |
| Isocheim      | χεῖμα, χειμών                                            |
| Isochronous   | χρόνος                                                   |
| Isochroous    | χρόα                                                     |
| Isoclinic     | κλίνειν                                                  |
| Isocryme      | κρυμός                                                   |
| Isodiabatic   | διαβαίνειν                                               |
| Isogonism     | γονή                                                     |
| Isonephelic   | νεφέλη                                                   |
| Isopathy      | πάθος                                                    |

Distinct native readers agree on every exact frozen owner. Island's three macron-e characters and unaccented o are restored within the surviving etymological words in the [1907 owner, page 791](https://archive.org/download/webstersinternat01webs/page/n896.jpg?scale=1). Its first damaged Anglo-Saxon vowel remains held. No word, pronunciation or modern spelling is supplied by inference. Isodiabatic's complete Greek field joins the printed line wrap without importing its discretionary hyphen.

Isobar's optional article, Isonandra's source-family header difference, and Isogonism's intact hydranths are preserved. Electronic witness agreement does not authorize replacing the current hydranths with their hydrants. Isocheim's existing complete pronunciation remains unchanged. Isochronous's first Greek field is held independently of its clear time field.

Isodrome's related [1915 supplement owner, page 1147](https://archive.org/download/bwb_O8-DDQ-914/page/n1266.jpg?scale=1) uses a revised -drome derivation instead of the electronic entry's missing Greek field. It does not supply that field, which remains held. Isodynamous, Isocephalism, Isonandra, Isonomic and Isonomy also retain unclear whole Greek readings. Isopathy's complete sub-senses and attribution remain intact.

All 18 current article texts agree with their After exports. The remaining source records and all 238,657 lookup destinations are preserved. Complete entries are checked at desktop and narrow widths, including the restored macrons, all comparison modes, keyboard navigation, reference destinations and loaded fonts.

## Isoperimetrical through Jack

These 18 selected entries have eighteen accepted source operations across eleven changed entries. Fifteen restore Greek fields and three repair Jack's numbering, ordinal suffix and sense-reference markup. No pronunciation fields are added. Isopiestic, Isopogonous, Isospondyli, Isothere, Isotherm, Isothermobath, Isotrimorphism, Isotropic are source-closed. 10 entries retain holds.

| Entry           | Restored fields                                                    |
| --------------- | ------------------------------------------------------------------ |
| Isoperimetrical | περίμετρον                                                         |
| Isopiestic      | πιέζειν                                                            |
| Isopogonous     | πώγων                                                              |
| Isosceles       | σκέλος                                                             |
| Isospondyli     | σπόνδυλος, σφόνδυλος                                               |
| Isothere        | θέρος, θέρειν                                                      |
| Isotherm        | θέρμη, θερμός                                                      |
| Isothermobath   | θερμός, βάθος                                                      |
| Isotrimorphism  | τρίς                                                               |
| Isotropic       | τροπή, τρέπειν                                                     |
| Jack            | Mining (b) → (d); 17 century → 17th century; final 4, noun → 4, n. |

Distinct native readers agree on all selected fields at their exact frozen owners. Isospondyli's second word joins its printed line break without importing a discretionary hyphen. Isoperimetrical's existing or circumferences already matches print and receives no repair credit. Isothermobath retains its coherent electronic abbreviation punctuation rather than importing a print-only period. Isotherm's contributor-added electronic sense is distinguished from the supplied entry's scope.

Jack's complete six homographs, eleven main noun senses and forty compounds are reviewed. The 1907 owners on [page 794](https://archive.org/download/webstersinternat01webs/page/n899.jpg?scale=1) and [page 795](https://archive.org/download/webstersinternat01webs/page/n900.jpg?scale=1), and the 1898 owners on [page 794](https://archive.org/download/webstersinternat00port/page/n911.jpg?scale=1) and [page 795](https://archive.org/download/webstersinternat00port/page/n912.jpg?scale=1), support three narrow repairs. The Mining subdivision belongs between (c) and (e), correcting the duplicated (b) to (d) while retaining the historical jump from (i) to (k). The Jack boots clause restores only the missing ordinal suffix in 17th century.

The final reference in Jack's hunting verb selects the hunting-torch noun sense 4(n). Both printings show the italic sense letter. GCIDE wrongly marks that final n as a grammatical part of speech, and the supplied converted source already expands it to noun. The repair restores italic n and its period in that exact source span, preserving the earlier legitimate noun designation, target link and surrounding text. The parser and global grammatical conventions are unchanged.

Jackpot's canonical target is absent. The actual click settles on a missing article and returns HTTP 404, recorded as an unresolved lookup dependency rather than a passed navigation. No alias or separately keyed compound is invented. Jack's figures remain provenance records, and a print-only Jack-in-the-pulpit compound absent from the supplied Jack is not imported. Seven unclear Greek fields in Ithyphallic through Jack remain held. Israelite, Isthmian, Isoperimetrical and Isosceles also retain whole-field holds. Isosceles's print-only triangle is not inserted without electronic ownership evidence.

All 18 current article texts agree with their After exports. The remaining source records and all 238,657 lookup destinations are preserved. The complete tall Jack entry is inspected through overlapping native-width image parts, with full text, source filtering, all comparison modes, keyboard navigation and desktop/narrow layouts checked.

## Jaspachate through Katastate

These 18 selected entries have eighteen accepted source operations across twelve changed entries. Fifteen restore Greek fields. The other repairs recover an existing inline pronunciation, a language label and a shared part-of-speech label. No pronunciation fields are added. Jet, Kainite, Kaleidoscope, Kampylite, Karpholite, Karyostenosis are source-closed. 12 entries retain holds.

| Entry         | Restored fields                               |
| ------------- | --------------------------------------------- |
| Jasperize     | Existing Jasperized child pronunciation, -īzd |
| Jesse         | Herb. → Heb.                                  |
| Jet           | γαγάτης, Γάγας, Γάγγαι                        |
| Kainite       | καινός                                        |
| Kaleidophone  | καλός, φωνή; shared noun label                |
| Kaleidoscope  | καλός                                         |
| Kamptulicon   | κάμπτειν                                      |
| Kampylite     | καμπύλος, κάμπτειν                            |
| Karpholite    | κάρφος                                        |
| Karyostenosis | στένωσις                                      |
| Katabolism    | κατά, βάλλειν                                 |
| Katastate     | κατά                                          |

Distinct native readers agree on every accepted field at its exact frozen owner. Jasperized's existing unwrapped pronunciation is explicitly unreadable in GCIDE and the supplied source. The [printed owner, page 797](https://archive.org/download/webstersinternat01webs/page/n902.jpg?scale=1) and the inspected [pronunciation guide, page lv](https://archive.org/download/webstersinternat01webs/page/n62.jpg?scale=1) establish the hyphen, long-i macron and final zd. The combining macron follows i. The original child position and parentheses remain unchanged, while Jasperize's separate bare headword field stays empty.

Jesse's [printed owner, page 799](https://archive.org/download/webstersinternat01webs/page/n904.jpg?scale=1) identifies Hebrew before Yishai, supporting the narrow language-label repair. Kaleidophone's complete [printed header, page 808](https://archive.org/download/webstersinternat01webs/page/n913.jpg?scale=1) groups both spellings under a shared n. label. Restoring noun preserves the two names, their order and their single homograph. Its uncertain middle Greek field remains held.

Jet retains the coherent shorter electronic quotation beginning he jets under his advanced plumes. The related print's additional How does not establish a lost word. This is an adjudicated retention with no source operation. Whole Greek fields with uncertain accents or breathing remain held. Jasperized and Katabolism's Catabolism reference still reach missing entries, with no invented targets or aliases. The neighboring Kamichi illustration is not assigned to Kamptulicon.

All 18 current article texts agree with their After exports. Every stored Before hash and all four After hashes are checked, including the comparison copies and exact queue indices. The remaining source records and all 238,657 lookup destinations are preserved. The inline pronunciation and shared noun header are also checked directly in the rebuilt application.

## Kathetal through Kynurenic

These 18 selected entries have twenty accepted source operations across sixteen changed records. Seventeen restore Greek fields. Three restore Keeve's Old English vowel, Kiosk's Persian vowel and Kinesodic's French etymon. Every accepted span has matching independent native readings, an original-value hash guard and final application verification. No pronunciation fields are inserted.

| Entry         | Restored fields                    |
| ------------- | ---------------------------------- |
| Kathetal      | κάθετος                            |
| Keeve         | cȳf                                |
| Kenogenesis   | καινός                             |
| Keratome      | τέμνειν                            |
| Keratonyxis   | νύξις                              |
| Keratophyte   | φυτόν                              |
| Keraunograph  | κεραυνός                           |
| Kerosene      | κηρός                              |
| Kinematics    | κίνημα, κινήματος                  |
| Kinesiatrics  | κίνησις                            |
| Kinesipathy   | κίνησις                            |
| Kinesitherapy | κίνησις, θεραπεύειν                |
| Kinesodic     | κίνησις; kinésodigue → kinésodique |
| Kiosk         | kūshk                              |
| Kymograph     | κῦμα                               |
| Kynurenic     | κύων, κυνός                        |

Keeve's [1907 printed owner, page 810](https://archive.org/download/webstersinternat01webs/page/n915.jpg?scale=1), establishes the macron on y. Both complete homographs, five senses and the brewing attribution retain their original ownership. Kinesodic's [page 814 owner](https://archive.org/download/webstersinternat01webs/page/n919.jpg?scale=1) establishes the French q. Kiosk's [page 815 owner](https://archive.org/download/webstersinternat01webs/page/n920.jpg?scale=1) establishes the Persian u macron. Only the witnessed spans change.

Thirteen entries are source-closed. Kinaesthesis retains its unreadable perception etymon and literal alternate-spelling transcription notation. Kinesiatrics retains two unclear whole Greek words. Kinesodic's way etymon and Kynurenic's urine etymon retain unresolved breathing marks. Kinetograph lacks a matching native historical etymology: the inspected related 1915 article derives the word from kineto- and -graph instead of supplying the electronic entry's unreadable Greek word. It receives no speculative recovery.

All eighteen complete After entries are inspected at native width and agree with the rebuilt application's article text and DOM. The comparison preserves two unchanged panes, loaded fonts and desktop/narrow navigation. The preceding 760 ascending raw values and parsed models remain identical after importing the descending branch. These repairs preserve all 238,656 current lookup destinations. The imported Tropical year ambiguity remains a separate lookup hold.

## Adjective-form ownership

Divine, Greasy, and Showy have explicit printed comparative and superlative lists stored as etymology and entry references. Nine class-attribute corrections give those three blocks the existing `amorph` and `adjf` roles. All text and pronunciation bytes are unchanged. Their own [Divine](https://archive.org/download/webstersinternat01webs/page/n543.jpg?scale=1), [Greasy](https://archive.org/download/webstersinternat01webs/page/n753.jpg?scale=1), and [Showy](https://archive.org/download/webstersinternat02websuoft/page/n381.jpg?scale=1) print lines establish the form ownership.

The repair removes six permanent form links, including Divine's misleading Diviner link and broken Divinest link. Five missing aliases resolve to their adjective entries: Divinest, Greasier, Greasiest, Showier, and Showiest. Canonical noun entries Diviner and Fuller retain precedence. Full's existing unlinked Fuller form supplies the matching control. True base references in Chiefest and Rather, and the See references in Far, Farther, and Little, remain unchanged. No parser or resolver code changes are needed.

Live alias routes and lookup responses pass for all five forms and both canonical noun controls. Divine's lookup hold is closed. Greasy and Showy receive targeted role verification only, with no complete-entry review credit. All 238,652 existing lookup names are preserved, and the five additions bring the current total to 238,657.

## Unresolved readings

The pilot retains source holds for Actinogram, Actinophone, Adipolytic, Aërodonetics, Aërodrome, Aerophone, Alalia, Anisometropia, Anisospore, Aplasia, and Appendicectomy. Alalia's Greek is restored, but its historical definition and the word "ataxis" lack a matching print witness.

Atmiatry's healing etymon, Aurora's second Greek form, Auto's Greek field, both Autophagy fields, Autotropism's Greek field, Auxetophone's voice etymon, and Azoturia's urine etymon remain unchanged. A printed suffix reference does not establish the exact missing Greek form. Auto's prefix entry is a different lexical owner from its noun and adjective entries.

Additional holds remain for Arthropathy, Arthrotome, Ascomycetes, Assets, and Asterope. Assets' exact Greek breathing is unclear. Asterope's related print entry does not supply the original two-sense text. Basidiomycota has no matching native owner. Breve's historical and modern musical graphics remain unresolved. Bromatology's eligible unreadable pronunciation and Brontozoum's pronunciation stress remain open. Brontozoum and Buprestidan have print illustrations absent from both electronic witnesses, with insufficient evidence to classify them as conversion omissions or edition differences.

Characterize retains its four text-variant holds. Chlorite retains a slate-definition variance. Chilostomata, Coleoptera, Coly, Crenel, and Crenelate retain illustration-provenance holds. Clavicle's special curved character, Clavier's phonetic note, and Congruity's alternative pronunciation need stronger witnesses. These ten held entries receive no complete-entry closure credit. Dash adds an unresolved musical-symbol hold, and Dermestes adds an illustration-provenance hold.

Dicynodont, Dinichthys, and Dipnoi retain illustration-provenance holds. Dipnoi also has an explicit appendix illustration reference. Direct's musical custos and Dismantle's synonym ownership remain unresolved. Dihedral's two Greek words and one Greek word each in Dieresis, Diesis, and Diiambus remain unreadable because the breathing direction cannot be established from the available print. A second printing did not resolve those marks.

Drake's parenthesized Greek form and Dysodile's final Greek form retain unresolved breathing marks. Duck retains an illustration-provenance hold. Drone remains held for witnessed terminal punctuation lost when part-of-speech abbreviations were expanded. That recurring defect, also present in Duck, is recorded for a corpus pass rather than repaired locally. Ecphractic retains its unresolved middle Greek word.

Edify, Egyptian, Elaeagnus, Electuary, and Elegy each retain one unreadable Greek field with unresolved breathing marks. Egg retains three illustration-provenance holds. Empyesis retains its edition-accent hold, and Emplaster retains its deferred terminal-punctuation hold.

Enoptomancy, Entasia, Entasis, Enthelminthes, and Entomostraca retain unresolved Greek breathing marks. Enteropneusta retains its unavailable Appendix illustration hold. Epiphany's missing Greek word remains wholly unreadable because its initial breathing is unclear. Epistyle retains a print-only attribution absent from both electronic witnesses, without adding it as a presumed conversion omission.

Ermine retains illustration provenance uncertainty. Essonite, Esthesiometer, Estuate, and Etacism retain unreadable Greek words. Twelve compact marks remain unresolved across Eteostic, Etesian, Ethical, Ethiopian, Ethmoidal, Ethos, Etnean, Etymon, and Euchroic. Six further entries retain breathing-mark holds: Euornithes, Euplectella, Eupnaea, Eureka, Exegesis, and Exenterate. Eupnaea also preserves the electronic ae spelling pending resolution of the native oe variant, with no key rename.

Exogyra’s first Greek word remains held. Glycose lacks a matching native owner. Glycosometer and Graphophone lack the needed Greek in the inspected supplement printing, and Hemorrhoids retains two unclear whole Greek words. Nine Hepatic-through-Heresiarch entries retain Greek holds, with Hepatic also retaining its Digestive illustration dependency. Heresiography through Heterosis retain nine held keys, including Heretic’s ownership and the Hermaphrodite, Hermit, and Hesperornis figure references. Heterotricha and Hexagon retain illustration-provenance holds. Heterotricha, Hexahedron, and Hexicology retain unreadable Greek words. Heyten retains its printed-name discrepancy.

Hilarious, Hinny, Hippocampus, Hippopotamus, and Hippurite retain source holds, including four unresolved Greek fields, three illustrations, and Hippocampus’s coherent Zoology/Anatomy label difference. All twelve Historionomer-through-Holostraca entries retain holds, including fourteen whole Greek readings, Holophytic’s unreadable field, and two illustration dependencies. Holothure, Homacanth, Homaxonial, Homeopathy, Homiletical, Homilite, Homily, Homocentric, and Homocercal remain held. Ten Homochromous-through-Homogonous entries retain seventeen Greek-word holds, Homodont’s ordinary-word hold, or Homoeomery’s name discrepancy.

Six whole Greek readings remain held across five Homoioptoton-through-Homonymous entries. Eight Homonymy-through-Homotropous entries retain thirteen whole Greek readings. Eleven Hoopoo-through-Horoscope entries retain seventeen whole Greek readings, Hoopoo’s illustration provenance, or Hoplite’s attribution variance.

## Descending repairs

The descending branch at `9b4d10b` is integrated through merge commit `03b4cba`. Its selected queue runs from Synclinal through Xanthomelanous. The merge also includes its witnessed recurring-slip pass outside that queue. Comparison against the common source proves that all 640 descending changed records and all 528 ascending changed records are preserved exactly, with no overlapping changed keys, added keys or removed keys. The ascending review counts above exclude imported descending review.

The descending repairs recover Greek, Anglo-Saxon, Old English, Icelandic and Sanskrit fields, correct print-witnessed prose and grammatical labels, and preserve the branch's held canonical keys. Telerythin, Synneorosis, Synomocy and the misspelled Un- stubs retain their existing keys pending separate identity decisions.

Lookup comparison preserves each branch's intended corrections. Corrected forms introduce the witnessed Synneurosis, Synomosy, Syncytia, Tetrapharmacon, Thinnest, Trierarchies and Tropical month spellings. Tropical year's corrected compound now conflicts with the same alias under Year. Both complete definitions remain present, but that compound lookup is unresolved. No destination is assigned without evidence distinguishing the two entries.

## Continuation and verification

The ascending review owns the early-alphabet batches. Concurrent descending review owns separate late-alphabet claims on `chengdu-v4/full-entry-z`. Exact keys are recorded before review, and each branch has its own index and services. The combined changes are published in [draft PR #26 (Restore dictionary characters from print and continue entry reviews)](https://github.com/Aias/noah/pull/26), which includes the complete descending branch from [PR #27 (Restore lost characters and print-witnessed slips from the end of the alphabet)](https://github.com/Aias/noah/pull/27). Shared print scans remain read-only.

The next untouched ascending key is Metallochromy. No later ascending packet has review credit. The frozen queue skips entries excluded by the character-only checkpoint, so these are selected-entry boundaries rather than continuous alphabetic coverage. The separate three-entry form-role repair grants no complete-entry review credit to Greasy or Showy. The descending work is integrated into this branch. Its released claims remain unreviewed. Released, unreviewed descending claims receive no coverage credit.

Every counted inspection includes the complete raw entry, decoded text, parsed model, available electronic witnesses, actual browser text, and full native-width rendered images. Printed owners and explicit component references were read individually. Full intervening print columns were not reviewed, so these counts do not establish an exhaustive review of the surrounding alphabetic ranges.

The integrated database contains 100,771 entries with no parse errors. Current runtime text agrees with the current After exports for all 754 additional entries. Divine's form-role export supersedes its earlier source-only export. The pilot has separate current browser-text and visual verification. The corrupt Chillostomata alias is replaced with Cheilostomata, and the Ex- references in Excantation and Exoterical target the prefix. The printed Dyspnœa and Iambus references resolve to existing entries. The descending import changes only the lookup names established by its source corrections, including the held Tropical year ambiguity. The later ascending repairs preserve all current destinations. All other source records are byte-identical to their preceding checkpoints. Character-level comparison checks cover source filtering, keyboard navigation, all display modes, unchanged panes where present, loaded fonts, and narrow viewports. Each accepted source change has an original-value hash guard and independent native-witness judgment.

Temporary review storage is bounded per batch. Cleanup removes regenerable SQLite copies from inactive snapshots while preserving frozen source, code, fonts, exported entries, compact review records, and shared witnesses. The cleanup receipt records 7,732,379,648 bytes removed from 55 database copies. Exact, independently decompressed archives replace two further raw source snapshots, reclaiming a net 111,521,775 bytes without losing source data. Five further byte-identical archived source duplicates were removed, reclaiming 345,452,838 bytes while retaining their exact compressed sources. Unused root diagnostic locators and OCR scratch reclaim another 8,180,588 bytes, with accepted witness images preserved. Three completed source snapshots were byte-compared with their retained gzip archives before removal, reclaiming 207,296,902 further bytes.

Eight further completed raw source copies totaling 552,797,079 bytes are removed after byte comparison with retained gzip archives. Directly referenced immutable artifact paths, code, fonts, native witnesses and review images remain available.

A descriptive queueIndex field in three archived batch exports retains copied numbers. Their exact key lists, plan ranges, canonical identities and source hashes are verified against the frozen queue. A separate metadata reconciliation preserves the original evidence and supplies corrected descriptive indexes. Review counts and source operations are unchanged.

Isobar’s coherent optional-article variant is an adjudicated electronic retention under the same policy as Hypostoma. A separate classification reconciliation preserves its original published closure and complete source/runtime evidence. This recovers one source closure without adding an inspection or source operation.
