/** The line at the foot of the printed pages, by the vowel or the consonants that it explains. */
const GROUPS = [
  '<b>ā</b>le, sen<b>ā̍</b>te, c<b>â</b>re, <b>ă</b>m, <b>ä</b>rm, <b>ȧ</b>sk, fin<b><i>a</i></b>l, <b>a̤</b>ll;',
  '<b>ē</b>ve, <b>ē̍</b>vent, <b>ĕ</b>nd, f<b>ẽ</b>rn, rec<b><i>e</i></b>nt;',
  '<b>ī</b>ce, <b>ī̍</b>dea, <b>ĭ</b>ll;',
  '<b>ō</b>ld, <b>ō̍</b>bey, <b>ô</b>rb, <b>ŏ</b>dd;',
  '<b>ū</b>se, <b>ū̍</b>nite, r<b>ṳ</b>de, f<b>ụ</b>ll, <b>ŭ</b>p, <b>û</b>rn;  pit<b>y̆</b>;',
  'f<b>o͞o</b>d, f<b>o͝o</b>t;  <b>ou</b>t, <b>oi</b>l;',
  '<b>ch</b>air;  <b>g</b>o;  si<b>ng</b>, i<b>ṉ</b>k;  <b>t͟h</b>en, <b>th</b>in;  bo<b>N</b>;  <b>zh</b> = <b>z</b> in azure.',
];
/** Whether the printed pronunciation key stands at the foot of the pages. */
export const SHOWS_KEY: boolean = false;
/** Rems that a character of the line takes at most. */
const CHARACTER = 0.32;

/** The pages divide the line among them where it is too long for one, as in the printed book. */
export function keyLine(page: number, width: number): string {
  const lines = [''];
  for (const group of GROUPS) {
    const longer = `${lines[lines.length - 1]}  ${group}`.trim();
    if (longer.replace(/<[^>]+>|\p{M}/gu, '').length * CHARACTER > width - 2) lines.push(group);
    else lines[lines.length - 1] = longer;
  }
  return `<footer>${lines[page % lines.length]}</footer>`;
}
