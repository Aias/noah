import { expect, test } from 'bun:test';
import { parseEntry } from '../../scripts/parse-entry';
import { entryText } from '../../scripts/text-chunks';
import { ENTRY } from './format';
import { markdown } from './plain-text';

test('writes an entry as Markdown', () => {
  const entry = parseEntry(
    'Abaddon',
    '<h2 class="hw">A-bad′don </h2><div class="pr">(ȧ-băd′dŭn)</div>, <div class="pos">noun </div><div class="ety">[Heb. <div class="ets">ābaddōn </div>destruction.] </div><div class="sn">1. </div><div class="def">The destroyer. </div><div class="rj"><div class="au">Rev. ix. 11.</div></div><br/> <div class="sn">2. </div><div class="def">Hell. </div><div class="mark">[Poetic]</div><br/> <div class="q">In all her gates, <div class="qex">Abaddon </div>rues<br/> Thy bold attempt. <div class="qau">Milton.</div></div><br/> '
  );
  const [, , text] = entryText(entry).split(ENTRY);
  expect(markdown(text, 'https://example.com/#abaddon')).toBe(
    `**[A-bad′don](https://example.com/#abaddon)** (ȧ-băd′dŭn) *n.*

[Heb. *ābaddōn* destruction.]

1. The destroyer. *Rev. ix. 11.*

2. Hell. *[Poetic]*

   > In all her gates, Abaddon rues  
   > Thy bold attempt.  
   > — Milton.`
  );
});
