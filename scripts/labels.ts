import type { Database } from 'bun:sqlite';
import { ABBREVIATIONS, filingKey, hrefOf, LABELS } from '../app/(dictionary)/format';
import { readFrontMatter, type Section } from '../app/lib/printed-blocks';
import type { LexicalBlock } from '../app/lib/types';
import { chunksOf, inGroups, LEADING } from './quoted-authors';
import { slugify } from './slug';

/** A field or a usage that the book prints beside a meaning, as "(Naut.)" and "[Obs.]" are. */
interface Label {
  slug: string;
  /** The first word or phrase that the abbreviation stands for. */
  name: string;
  /** All of them, as printed. */
  meaning: string;
  /** Whether the list of abbreviations explains it. */
  isListed: boolean;
}

const SECTION = ABBREVIATIONS.slice(1, -1);
/** A row of the list of abbreviations. */
const ROW = /<tr>(<td>(.*?)<\/td>)<td>(.*?)<\/td><\/tr>/g;
const LINKED = new RegExp(`(?:${hrefOf(ABBREVIATIONS)}|${hrefOf(LABELS)})([^"\\\\]*)`, 'g');
const PRINTED = /(<span class="(?:fld|mark)">)(.*?)(<\/span>)/gs;
/**
 * Abbreviations that stand for something else in a label, as "Phil." does in "[Phil. Islands]", or
 * for a language that only etymologies abbreviate.
 */
const OTHERS = new Set(
  'Ar. Armor. Cant. Celt. Cf. Chin. Corn. D. E. Ir. Is. Jap. Jas. Lit. M. N. Num. OE. OF. OIr. Per. Phil. Russ. lit. p. p.p. pron. sing. v. v.i.'.split(
    ' '
  )
);
/**
 * The fields and usages with at least five headwords that the list of abbreviations leaves out, and
 * forms that it leaves out of those that it explains. The name comes first in each.
 */
const UNLISTED = `
  Aëronautics; Alaska; Alchemy, Alchem.; Angling; Anthropology, Anthropol.; Archæology, Archæol.;
  Archaic; Archery; Armor; Art; Australia; Bacteriology, Bacteriol.; Baseball; Billiards;
  Biogeography; Bookbinding; Bookkeeping; Brewing; Brickmaking, Brick Making; Building; Canada;
  Canals, Canal; Cant; Card Playing; Ceramics; Chess; China; Coinage; Contemptuous; Cookery;
  Coopering; Costume; Cricket; Croquet; Curling; Dancing; Dentistry; Dialing; Diplomacy; Drama;
  Drawing; Dressmaking; Dyeing; East Indies; Ecclesiastical, Eccles.; Electronics; Engineering,
  Hydraul. Eng., Locomotive Eng., Steam Eng.; Engraving; Equity; Ethics; Falconry; Familiar;
  Fencing; Figurative, Figuratively; Finance; Fine Arts; Firearms; Fishing; Football; Forestry;
  Founding; France; Gallicism; Gardening; Gearing; Geodesy, Geod.; Glass Making, Glassmaking;
  Golf; Great Britain, Brit., British; Hindoo; Hinduism; Humorous; Hunting; India; Insurance;
  Ireland, Irish; Iron; Jewelry; Jewish; Jocose; Jocular; Kinematics; Knitting; Latinism; Law;
  Leather; Legislation; Literature, Lit.; Local; Locomotives, Locomotive; Logging; Logic; Low;
  Magnetism; Masonry; Metal Working; Meteorology, Meteorol.; Metric System; Mexico; Milling;
  Mining; Modern; Navy, Naval; Needlework; New England, New Eng.; Ordnance; Paper Making;
  Parliamentary Practice; Philippine Islands, Phil. Islands; Plastering; Plumbing; Poetry, Poetic;
  Poker; Politics; Pottery; Pronunciation, Pron.; Psychology, Psychol.; Pyrotechny, Pyrotech.,
  Pyrotechnics; Racing, Horse Racing; Railroads, Railroad, Railway, Railways; Recent; Rope Making;
  Saddlery; Scotland, Scotch; Scots Law; Sewing; Shipbuilding; Shoemaking; Slang; South Africa;
  Southern; Southwestern; Spinning; Sportive; Sports, Sport, Sporting; Steam Boilers, Steam
  Boiler; Steam Engine, Steam Engines; Steel; Stock Breeding; Stock Exchange; Sugar; Tennis, Lawn
  Tennis; Texas; Textiles, Textile; Theater, Theat., Theaters, Theatrical; Thermodynamics; Turkey;
  University, Universities; Vulgar; Weaving; West Indies; Western; Whist; Wrestling
`
  .trim()
  .replace(/\s+/g, ' ')
  .split('; ');

/** A form as the entries write it, but without spaces after periods, since they print both "U. S." and "U.S.". */
const formOf = (printed: string) =>
  printed
    .normalize('NFD')
    .replace(/<[^>]*>|(?<=\.)\s+/g, '')
    .trim();
const formsIn = (printed: string) => printed.split(',').map(formOf).filter(Boolean);
const meaningOf = (printed: string) => printed.replace(/\.$/, '');

function readLabels(): Map<string, Label> {
  const labels = new Map<string, Label>();
  const html = readFrontMatter().find(({ id }) => id === SECTION)?.blocks[1].html ?? '';
  for (const [, , printed, full] of html.matchAll(ROW)) {
    const meaning = meaningOf(full);
    const [name] = meaning.split(', ');
    const forms = formsIn(printed).filter((form) => !OTHERS.has(form));
    // Of two rows with the same form, the later one is a book or a person.
    if (!forms.length || labels.has(forms[0])) continue;
    // Some labels print the name of a field or a usage in full.
    if (/^\p{Lu}/u.test(name)) forms.push(formOf(name));
    for (const form of forms)
      labels.set(form, { slug: slugify(name), name, meaning, isListed: true });
  }
  for (const printed of UNLISTED) {
    const [name] = printed.split(', ');
    const forms = formsIn(printed);
    const label = labels.get(forms[0]) ?? {
      slug: slugify(name),
      name,
      meaning: name,
      isListed: false,
    };
    for (const form of forms) labels.set(form, label);
  }
  for (const [form, label] of [...labels])
    if (!labels.has(form.toLowerCase()) && !OTHERS.has(form.toLowerCase()))
      labels.set(form.toLowerCase(), label);
  return labels;
}

const BY_FORM = readLabels();
const FORM = new RegExp(
  `(?<![\\p{L}\\p{M}-])(?:${Array.from(BY_FORM.keys())
    .sort((a, b) => b.length - a.length)
    .map((form) =>
      form
        .split(/(?<=\.)(?=.)/)
        .map(RegExp.escape)
        .join('\\s*')
    )
    .join('|')})(?!\\p{L})(?![^<]*>)`,
  'gu'
);

/**
 * Links each abbreviation in a label to its row in the list of abbreviations. A field or a usage that
 * is printed in full, or that the list leaves out, leads to its meanings.
 */
export function linkLabel(html: string): string {
  return html.replace(FORM, (form) => {
    const { slug = '', isListed } = BY_FORM.get(formOf(form)) ?? {};
    const address = isListed && form.includes('.') ? ABBREVIATIONS : LABELS;
    return `<a href="${hrefOf(address + slug)}">${form}</a>`;
  });
}

export function linkLabels(html: string): string {
  return html.replace(
    PRINTED,
    (_, open: string, label: string, close: string) => open + linkLabel(label) + close
  );
}

/** The slugs of the labels in some blocks, which link to them. */
export function labelsIn(blocks: ReadonlyArray<LexicalBlock>): Set<string> {
  return new Set(
    Array.from(JSON.stringify(blocks).matchAll(LINKED), ([, slug]) => decodeURIComponent(slug))
  );
}

/** The meanings that have a label, and what leads to them, without the others. */
export function labeledWith(blocks: ReadonlyArray<LexicalBlock>, slug: string): LexicalBlock[] {
  const links = [ABBREVIATIONS, LABELS].map((address) => `"${hrefOf(address + slug)}"`);
  const isLabeled = blocks.some(
    (block) => 'html' in block && links.some((link) => block.html.includes(link))
  );
  let leads = isLabeled;
  return blocks
    .toReversed()
    .flatMap((block): LexicalBlock[] => {
      if (!('content' in block))
        return leads && (LEADING.has(block.kind) || (isLabeled && block.kind !== 'etymology'))
          ? [block]
          : [];
      // A label before the numbered senses belongs to all of them.
      if (isLabeled && block.kind === 'sense') return [block];
      const content = labeledWith(block.content, slug);
      if (!content.length) return [];
      leads ||= block.kind === 'sense';
      return [{ ...block, content }];
    })
    .toReversed();
}

/** Adds how many headwords have each label to the list of abbreviations, and links its row to their pages. */
export function countLabels(section: Section, headwords: ReadonlyMap<string, number>): Section {
  if (section.id !== SECTION) return section;
  const listed = new Set<string>();
  const countRow = (_: string, first: string, printed: string, full: string) => {
    const { slug = '', meaning } = BY_FORM.get(formsIn(printed)[0]) ?? {};
    const count = headwords.get(slug);
    if (!count || meaning !== meaningOf(full))
      return `<tr>${first}<td colspan="2">${full}</td></tr>`;
    const id = listed.has(slug) ? '' : ` id="${SECTION}/${slug}"`;
    listed.add(slug);
    return `<tr${id} href="${hrefOf(LABELS + slug)}">${first}<td>${full}</td><td><small>${count.toLocaleString('en')}</small></td></tr>`;
  };
  const blocks = section.blocks.map(({ html, ...block }) => ({
    ...block,
    html: html.replace(ROW, countRow),
  }));
  return { ...section, blocks };
}

export function writeLabels(db: Database, headwords: ReadonlyMap<string, number>): void {
  db.run('DROP TABLE IF EXISTS labels');
  db.run(
    'CREATE TABLE labels (slug TEXT PRIMARY KEY, name TEXT NOT NULL, meaning TEXT NOT NULL, headwords INTEGER NOT NULL)'
  );
  const insert = db.prepare('INSERT OR IGNORE INTO labels VALUES (?, ?, ?, ?)');
  for (const { slug, name, meaning } of BY_FORM.values()) {
    const count = headwords.get(slug);
    if (count) insert.run(slug, name, meaning, count);
  }
}

/** The labels in alphabetical order, with the number of their headwords and the chunks of their meanings. */
export function labelList(db: Database) {
  const labels = db
    .query<Omit<Label, 'isListed'> & { headwords: number }, []>(
      'SELECT slug, name, meaning, headwords FROM labels'
    )
    .all();
  return inGroups(labels, ({ name }) => filingKey(name)).map((label) => ({
    ...label,
    chunks: chunksOf(db, LABELS + label.slug),
  }));
}
