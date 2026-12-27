# Dictionary illustrations

[`dictionary-pictures.jsonl`](../../reports/dictionary-pictures.jsonl) lists every picture with its entry, its printing and printed page (`readIn`), and its bounds in the page scan (`rect`: left, top, right, bottom, in pixels). Many pictures contain a printed note of their scale, such as 1/20 beside an animal drawn at a twentieth of its size, or ×5 beside an enlarged insect. `scale` lists these notes with their bounds in the picture, so that a page can hide them, color them, or show them as text. `onFigure` marks the few that are printed on what the picture shows. `subject` is the heading under which the gallery after Z shows the picture, and `label` is its name there where the printed caption is longer or missing. The notes below say how each group was cut.

[`public/outlines`](../outlines) contains the outline of what each picture shows, at half its size, which the dark theme fills with color. It leaves out the ground, the letters that name the parts, the scale notes, and the gaps where the page shows through, such as the space between the legs of an animal. `uv run scripts/build-outlines.py beaver.png` draws one from the ink of the picture and an image model that marks its subject. The model often leaves out pale parts of a subject, so look at the result and add them with `--fill`, or correct it in an image editor. The outlines of diagrams and lettering are empty.

## Ampersand

`ampersand-form-one.png` and `ampersand-form-two.png` are the two typographic forms preceding the ordinary ampersand in _Webster’s International Dictionary_ (1907), printed page 50, [Internet Archive scan n155](https://archive.org/download/webstersinternat01webs/page/n155.jpg?scale=1).

The unchanged crops of the 2399 × 3371 pixel scan are bounded by (571, 1035) and (593, 1059), and by (610, 1035) and (633, 1059), respectively.

## Dash

`dash-staccato.png` is the staccato mark in the musical sense of _Dash_ in _Webster’s International Dictionary_ (1907), printed page 369, [Internet Archive scan n474](https://archive.org/download/webstersinternat01webs/page/n474.jpg?scale=1).

The unchanged 5 × 18 pixel crop of the 2399 × 3371 pixel scan is bounded by (1491, 3005) and (1496, 3023). It runs from the top of the wedge down to the baseline of its line, so the mark sits raised as the print sets it.

## Direct

`direct-custos.png` is the musical direct, or custos, illustrated under _Direct_ in _Webster’s International Dictionary_ (1907), printed page 416, [Internet Archive scan n521](https://archive.org/download/webstersinternat01webs/page/n521.jpg?scale=1).

The unchanged 58 × 27 pixel crop of the 2399 × 3371 pixel scan is bounded by (2046, 504) and (2104, 531). Two heavy downstrokes joined by hairlines form a zigzag with a hairline lead-in and tail.

## Figurate numbers

`figurate-numbers.png` is the row of points set as triangles of one, three, six and ten under _Figurate numbers_ in _Webster’s International Dictionary_ (1907), printed page 558, [Internet Archive scan n663](https://archive.org/download/webstersinternat01webs/page/n663.jpg?scale=1).

The 255 × 38 pixel crop of the 2399 × 3371 pixel scan is bounded by (194, 2668) and (449, 2706), with the gray of the paper set to white. The printed “etc.” after the points and the three lines of numbers beside them are text in the entry.

## Geological series

`geological-series.png` is the chart of _The Geological Series_ that the page sets between two columns for _Geology_ in _Webster’s International Dictionary_ (1898), printed page 621.

The 1112 × 3250 pixel crop is bounded by (744, 488) and (1856, 3738), with the gray of the paper set to white. The note above the chart and the caption are text in the entry.

## Captioned pictures

These pictures are cut from _Webster’s International Dictionary_ (1898), [Internet Archive scan](https://archive.org/details/webstersinternat00port), whose engravings match the 1907 and 1895 volumes and keep more of their fine lines. Neighboring text inside the bounds is erased, the paper is evened to white and made transparent, and the ink is saved as black in 16 levels of opacity at the size of the scan. The entry gives each image its printed size on the same scale as the type specimens, and sets its caption as text. Where the 1898 page is worn or clogged with ink, the picture comes from the [1907](https://archive.org/details/webstersinternat01webs) scan of Volume I or the [1895](https://archive.org/details/webstersinternat02websuoft) scan of Volume II.

## Pictures by subject

The 1898 volume repeats its pictures on printed pages 1929 to 2011, _A Classified Selection of Pictorial Illustrations_. 239 of them are printed only there, and on page 1958 six more portraits under the heading _Races of Men_. They are cut like the captioned pictures. Their rows give the entry that each belongs to (`entry`), the full caption (`caption`) and a description for screen readers (`description`), which the other pictures have in their entries.

## Vocal organs

`vocal-organs-fig-1.png` to `vocal-organs-fig-5.png` are the five views of the vocal organs in the guide to pronunciation, printed page lviii. The first four are from the 1898 scan. The fifth is from the 1907 scan, because its hatching is clogged with ink in 1898. They are cut like the captioned pictures and set upright, which turned only the fifth, by 0.8°.
