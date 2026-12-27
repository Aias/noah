import { headwordId } from '../app/(dictionary)/format';
import { escapeHtml } from '../app/(dictionary)/text';
import type { Block, Section } from '../app/lib/printed-blocks';
import type { DictionaryEntry, InlineHTML, LexicalBlock } from '../app/lib/types';
import { pictureRows } from './picture-rows';

const ID = 'pictures';
const TITLE = 'A Classified Selection of Pictorial Illustrations';
/** The subjects in groups, each with the picture that stands over its name. */
const GROUPS: ReadonlyArray<ReadonlyArray<[name: string, ornament: string]>> = [
  [
    ['Mammals', 'deer'],
    ['Birds', 'blackbird-of-europe'],
    ['Reptiles and Amphibians', 'sculptured-tortoise'],
    ['Fishes', 'common-american-perch'],
    ['Insects', 'dragon-fly'],
    ['Spiders and Crabs', 'blue-crab'],
    ['Shells and Mollusks', 'paper-nautilus'],
    ['Sea Creatures', 'brittle-star'],
  ],
  [
    ['Plants', 'cocoa-palm'],
    ['Leaves, Flowers and Fruits', 'digitate-leaf'],
  ],
  [
    ['Anatomy', 'eyeball'],
    ['Fossils', 'ammonite'],
    ['Crystals and Geology', 'quartzoid'],
    ['Astronomy', 'armillary-sphere'],
    ['Geometry', 'rhombic-dodecahedron'],
    ['Scientific Instruments', 'hourglass'],
  ],
  [
    ['Architecture', 'doric-temple-at-segesta'],
    ['Machines', 'spur-gear'],
    ['Tools', 'anvil'],
    ['Household', 'candelabrum'],
    ['Dress and Ornament', 'truelove-knots'],
  ],
  [
    ['Vehicles', 'coach'],
    ['Ships', 'brig'],
    ['Arms and Fortification', 'crossbow'],
    ['Heraldry', 'fleur-de-lis'],
  ],
  [
    ['Musical Instruments', 'lyre'],
    ['Games and Sports', 'battledoors'],
    ['Religion and Myth', 'caduceus'],
    ['Archæology', 'bronze-hanging-pot'],
    ['Letters and Signs', 'hieroglyphics'],
  ],
  [['Races of Men (1890)', 'zones']],
];

/** Pixels of a picture on the page for each pixel of its scan. */
const PRINTED_SCALE = 0.5552;
/** Characters that a caption has beyond its label before the note beside the picture repeats it. */
const LONGER_CAPTION = 12;

/** A subject of the gallery as the list beside it shows it. */
export interface Subject {
  slug: string;
  name: string;
  pictures: number;
  startsGroup: boolean;
}

function idOf(subject: string): string {
  const name = subject.replace(/ \(.*/, '').replace('æ', 'ae').toLowerCase();
  return `${ID}/${name.replace(/\W+/g, '-')}`;
}

export function subjects(): Subject[] {
  const rows = [...pictureRows.values()];
  return GROUPS.flatMap((group) =>
    group.map(([name], place) => ({
      slug: `/${idOf(name)}`,
      name,
      pictures: rows.filter(({ subject }) => subject === name).length,
      startsGroup: !place,
    }))
  );
}

/** A definition or a picture of a headword, or the name of a part of it. */
interface Item {
  kind: 'name' | 'definition' | 'figure';
  html: InlineHTML;
  /** The headword, the compound or the item of a list that it belongs to. */
  word: InlineHTML;
  speech: InlineHTML;
  field: InlineHTML;
  /** The blocks that it stands among. */
  among: ReadonlyArray<LexicalBlock>;
}

const FIELD = /^<span class="fld">[^<]*<\/span>\s*$/;
const SPEECH = /^<span class="pos">/;
/** An item of a list, such as the grasses under Grass. */
const LISTED = /^\s*(<span(?=.*"stypec").*<\/span>)[.,]?\s*$/;
/** The part of speech, the sense or compound, and the letter of the sense in it, that a picture belongs to. */
const OWNER = /, ([a-z ]+)(?: \d)?, (?:entry|sense|compound|list)\b ?(.*?)(?: \((\w)\.?\))?$/;

function plain(html: InlineHTML): string {
  return html
    .replace(/<[^>]*>|[().,]/g, '')
    .replace(/’/g, "'")
    .trim();
}

/** Lists what the blocks of a headword contain, in order. */
function itemsOf(
  blocks: ReadonlyArray<LexicalBlock>,
  outer: Pick<Item, 'word' | 'speech' | 'field'>,
  among = blocks
): Item[] {
  let { word, speech, field } = outer;
  return blocks.flatMap((block): Item[] => {
    const put = (kind: Item['kind'], html: InlineHTML): Item => ({
      kind,
      html,
      word,
      speech,
      field,
      among,
    });
    switch (block.kind) {
      case 'section': {
        const isWhole = block.content.some(({ kind }) => kind === 'definition');
        return itemsOf(block.content, { word, speech, field }, isWhole ? block.content : among);
      }
      case 'sense':
        return [put('name', block.number), ...itemsOf(block.content, { word, speech, field })];
      case 'compound': {
        const compound = { word: block.headwordHtml, speech: '', field: '' };
        return [
          ...block.headwords.map((name) => ({ ...put('name', name), ...compound })),
          ...itemsOf(block.content, compound),
        ];
      }
      case 'figure':
        return [put('figure', block.html)];
      case 'label':
        if (FIELD.test(block.html)) field = block.html;
        if (SPEECH.test(block.html)) speech = block.html;
        return [put('name', block.html)];
      case 'definition':
        if (FIELD.test(block.html)) field = block.html;
        else return [put('definition', block.html)];
        return [];
      case 'text': {
        const listed = block.html.match(LISTED)?.[1];
        if (!listed) return [];
        [word, speech] = [listed, ''];
        return [put('name', listed)];
      }
      default:
        return [];
    }
  });
}

/** The definition of what a picture shows: that of the part it belongs to, or else the nearest one. */
function definitionOf(items: ReadonlyArray<Item>, owner = '', index = 0): Item | undefined {
  const isDefinition = ({ kind }: Item) => kind === 'definition';
  const [, ...names] = owner.match(OWNER) ?? [];
  let part = -1;
  for (const name of names.filter(Boolean)) {
    const found = items.findIndex(
      ({ kind, html }, at) => at > part && kind === 'name' && plain(html) === plain(name)
    );
    if (found >= 0) part = found;
  }
  if (part >= 0) {
    const definition = items.slice(part).find(isDefinition);
    return definition && { ...definition, word: items[part].word };
  }
  const { among } = items[index];
  const [before, after] = [items.slice(0, index), items.slice(index)];
  const isBeside = (item: Item) => isDefinition(item) && item.among === among;
  return (
    before.findLast(isBeside) ??
    after.find(isBeside) ??
    after.find(isDefinition) ??
    before.findLast(isDefinition)
  );
}

/** The pictures of the book by subject, in the order of their entries. */
export class Gallery {
  private blocks = new Map<string, Block[]>(GROUPS.flat().map(([name]) => [name, []]));
  /** The pictures without their captions, by file. */
  private images = new Map<string, InlineHTML>();
  /** Those that only the gallery shows, by the ids of their headwords. */
  private added = Map.groupBy(
    [...pictureRows.values()].filter(({ entry }) => entry),
    ({ entry }) => entry
  );

  add({ slug, homographs }: DictionaryEntry): void {
    for (const [place, { headword, partOfSpeech, header, content }] of homographs.entries()) {
      const id = headwordId(slug, place);
      const items = itemsOf(content, {
        word: header.find(({ kind }) => kind === 'headword')?.html ?? escapeHtml(headword),
        speech: `<span class="pos">${partOfSpeech ?? ''}</span>`,
        field: '',
      });
      for (const [index, { kind, html }] of items.entries())
        if (kind === 'figure') this.show(id, html, items, index);
      for (const { image, rect, label = '', caption = label, description = '' } of this.added.get(
        id
      ) ?? []) {
        const [width, height] = [rect[2] - rect[0], rect[3] - rect[1]].map((pixels) =>
          Math.round(pixels * PRINTED_SCALE)
        );
        const figure = `<img src="/illustrations/${image}" width="${width}" height="${height}" alt="${escapeHtml(description)}"><figcaption>${caption}</figcaption>`;
        this.show(id, figure, items);
      }
      this.added.delete(id);
    }
  }

  private show(id: string, figure: InlineHTML, items: ReadonlyArray<Item>, index?: number): void {
    const [, image = '', , caption = ''] =
      figure.match(/src="\/illustrations\/([^"]*)"[^>]*>(<figcaption>(.*)<\/figcaption>)?/s) ?? [];
    const drawing = figure.replace(/<figcaption>.*/s, '');
    this.images.set(image, drawing);
    const { subject = '', label = caption, owner } = pictureRows.get(image) ?? {};
    const { word, speech, field, html } = definitionOf(items, owner, index) ?? items[0];
    const isLonger = plain(caption).length > plain(label).length + LONGER_CAPTION;
    this.blocks.get(subject)?.push({
      id: `${idOf(subject)}/${image.replace('.png', '')}`,
      html:
        `<p><b><a href="#${id}">${word}</a></b> ${speech} ${field} ${html}</p>` +
        `${isLonger ? `<p>${caption}</p>` : ''}<figure>${drawing}<figcaption>${label}</figcaption></figure>`,
    });
  }

  /** The title of the gallery, then its subjects. */
  sections(): Section[] {
    if (this.added.size) throw new Error(`No entries for ${[...this.added.keys()].join(', ')}`);
    return [
      { id: ID, title: TITLE, blocks: [{ id: ID, html: `<p>${TITLE}</p>` }] },
      ...GROUPS.flat().map(([name, ornament]) => ({
        id: idOf(name),
        title: name,
        blocks: [
          {
            id: idOf(name),
            html: `<p>${name}</p><figure>${this.images.get(`${ornament}.png`)}</figure>`,
          },
          ...(this.blocks.get(name) ?? []),
        ],
      })),
    ];
  }
}
