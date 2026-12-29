import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import { escapeHtml } from '../app/(dictionary)/format';
import { entryReferenceSlug, type EntryResolver } from './entry-references';
import { getOuterHtml, getText, hasClass, isElement, textNodes } from './source-dom';
import { normalizeSourceTypography } from './source-typography';

function senseReference(text: string, following: string, qualified: boolean) {
  const inside = /,\s*(\d+)\.?\s*$/.exec(text);
  if (inside) return { sense: inside[1] };
  const match = /^\s*(,?)\s*(\d+)(?:\s*\(([a-z])\))?(?=[\s.,;:)]|$)/.exec(following);
  return match && (match[1] || qualified) ? { sense: match[2], subsense: match[3] } : {};
}

function ownerHeadwords($: cheerio.CheerioAPI, node: AnyNode): string[] {
  for (let current: AnyNode | null = node; current; current = current.parent) {
    for (let sibling = current.prev; sibling; sibling = sibling.prev) {
      if (!isElement(sibling)) continue;
      const names = $(sibling).find('.col, .hw').addBack('.col, .hw').toArray();
      if (names.length)
        return names.map((name) => $(name).attr('data-headword') ?? getText($, name));
    }
  }
  return [];
}

function listedReferenceLead(node: AnyNode): string | undefined {
  let before = node.previousSibling;
  let listed = false;
  while (
    before?.type === 'text' &&
    /^\s*(?:,|,?\s*(?:and|or))\s*$/.test(before.data) &&
    before.previousSibling &&
    hasClass(before.previousSibling, 'er')
  ) {
    listed = true;
    before = before.previousSibling.previousSibling;
  }
  return listed && before?.type === 'text' ? before.data : undefined;
}

const SECTIONS = String.raw`\d+(?:[-–]\d+)?(?:(?:,|,?\s+and)\s+\d+(?:[-–]\d+)?)*(?!\w)`;
/** Sections named in a pronunciation, but not senses, as in "in senses 8, 9", "senses 1 & 4" or "; 2d sense". */
const IN_PRONUNCIATION = new RegExp(
  String.raw`(?<=(?:[([§]|(?<!&amp);|(?<!\d),)\s*)${SECTIONS}`,
  'g'
);
const ELSEWHERE = new RegExp(String.raw`(?<=§\s*)${SECTIONS}`, 'g');

/** Links the numbers of sections to the guide to pronunciation. */
function linkSections($: cheerio.CheerioAPI): void {
  for (const node of textNodes($.root().toArray())) {
    if (!/\d/.test(node.data)) continue;
    const text = escapeHtml(node.data);
    const linked = text.replace(
      $(node).closest('.pr').length ? IN_PRONUNCIATION : ELSEWHERE,
      (list) => list.replace(/(\d+)(?:[-–]\d+)?/g, '<a href="/pronunciation#$1">$&</a>')
    );
    if (linked !== text) $(node).replaceWith(linked);
  }
}

/** Links the numbers after a radical sign in the etymologies to the list of roots. */
function linkRoots($: cheerio.CheerioAPI): void {
  const nodes = textNodes($.root().toArray());
  for (const [index, node] of nodes.entries()) {
    // A definition can name a square root, as in "√2 is a surd".
    const isRoot = $(node).closest('.ety, .note').length > 0 || node.data.includes('[√');
    if (!isRoot || !/√\s*\d/.test(node.data)) continue;
    const linked = escapeHtml(node.data).replace(/√\s*\d+(?:(?:, | &amp; )\d+)*/g, (list) =>
      list.replace(/(?:√\s*)?(\d+)/g, '<a href="#/roots/$1">$&</a>')
    );
    // The second of two roots with one number has a letter in italics after it, as in "√47 b".
    const isSecond = /^b\b/.test(nodes[index + 1]?.data ?? '');
    $(node).replaceWith(isSecond ? linked.replace(/(?=">[^<]*<\/a>\s*$)/, 'b') : linked);
  }
}

export function loadPreprocessedDocument(
  html: string,
  resolve?: EntryResolver
): cheerio.CheerioAPI {
  const $ = cheerio.load(
    html,
    { xml: { xmlMode: false, recognizeSelfClosing: true, encodeEntities: 'utf8' } },
    false
  );

  // Drop executable containers from trusted source before extracting any HTML fragments.
  $('script,style,iframe,object,embed,template').remove();
  $('.ver').remove();

  $('[data-missing]:empty').remove();
  $('*').each((_, el) => {
    if (!isElement(el)) return;

    if (el.tagName === 'b') {
      el.tagName = 'strong';
    } else if (el.tagName === 'i') {
      el.tagName = 'em';
    } else if (el.tagName === 'div') {
      el.tagName = hasClass(el, 'q') ? 'blockquote' : 'span';
    }

    if (hasClass(el, 'er')) {
      if (
        $(el).closest('.ety').length &&
        /^\p{Script=Greek}[\p{Script=Greek}\p{M}]*$/u.test(getText($, el))
      ) {
        $(el).removeClass('er').addClass('grk');
      } else {
        let next = el.nextSibling;
        while (next?.type === 'text' && /^[\s,]*$/.test(next.data)) next = next.nextSibling;
        let partOfSpeech = next && hasClass(next, 'pos') ? getText($, next) : undefined;
        const nestedPos = $(el).children('.pos').last();
        const nested = nestedPos[0];
        let text = $(el).text();
        if (
          nested &&
          nested.previousSibling?.type === 'text' &&
          /,\s*$/.test(nested.previousSibling.data)
        ) {
          let trailing = nested.nextSibling;
          while (trailing?.type === 'text' && /^\s*$/.test(trailing.data))
            trailing = trailing.nextSibling;
          if (!trailing) {
            text = el.children
              .slice(0, el.children.indexOf(nested))
              .map((child) => $(child).text())
              .join('')
              .replace(/,\s*$/, '');
            partOfSpeech = getText($, nested);
          }
        }
        const printed = /^\s*(\d+)(?:st|nd|rd|th|d)\s+(?=\p{L})/iu.exec(text);
        if (printed) text = text.slice(printed[0].length);
        const slug = entryReferenceSlug(el.attribs['data-entry'] ?? text, resolve, partOfSpeech);
        if (slug) {
          const after = (next && hasClass(next, 'pos') ? next : el).nextSibling;
          const before = el.previousSibling;
          const referenceLead = before?.type === 'text' ? before.data : '';
          const ordinal = /(?<![\w.])(\d+)(?:st|nd|rd|th|d)\s*$/i.exec(referenceLead);
          const lead = ordinal ? referenceLead.slice(0, ordinal.index) : referenceLead;
          const letter = before?.previousSibling;
          const lettered = letter && hasClass(letter, 'sd');
          const cref = lettered ? letter.previousSibling : letter;
          const named = /^\s*,?\s*under\s*$/i.test(lead) ? cref : undefined;
          const listLead = listedReferenceLead(el) ?? lead;
          const phrases =
            !/\bunder\s*$/i.test(listLead) || /\bnote\s+under\s*$/i.test(listLead)
              ? []
              : named && hasClass(named, 'cref')
                ? [getText($, named)]
                : [
                    ...(named && hasClass(named, 'xex') ? [getText($, named)] : []),
                    ...ownerHeadwords($, el),
                  ];
          let marker = after;
          while (marker?.type === 'text' && /^\s*$/.test(marker.data)) marker = marker.nextSibling;
          const subsenseLetter =
            marker &&
            isElement(marker) &&
            hasClass(marker, 'sd') &&
            marker.attribs['data-role'] !== 'definition' &&
            !/\bIllust/.test(`${letter ? getText($, letter) : ''}${referenceLead}`)
              ? /^\(([a-z])\)$/.exec(getText($, marker).trim())?.[1]
              : undefined;
          const compoundSense = lettered
            ? /^\(([a-z])\)$/.exec(getText($, letter).trim())?.[1]
            : undefined;
          const fragment = resolve?.fragment?.(slug, {
            recorded: el.attribs['data-target'],
            ...senseReference(
              text,
              after?.type === 'text' ? after.data : '',
              Boolean(partOfSpeech)
            ),
            partOfSpeech,
            compoundSense,
            subsenseLetter,
            homographNumber: Number((ordinal ?? printed)?.[1]) || undefined,
            phrases: [...phrases, text.replace(/,\s*\d+\.?\s*$/, '')],
          });
          el.tagName = 'a';
          el.attribs['href'] = `/entry/${slug}${fragment ? `#${fragment}` : ''}`;
        }
      }
    }

    for (const [attributeName, attributeValue] of Object.entries(el.attribs)) {
      const normalizedName = attributeName.toLowerCase();

      if (normalizedName === 'class') continue;
      if (normalizedName === 'data-headword' && hasClass(el, 'col')) continue;
      if (normalizedName === 'data-full' && hasClass(el, 'pr')) continue;
      if (normalizedName === 'data-role' && attributeValue === 'definition' && hasClass(el, 'sd'))
        continue;
      if (
        el.tagName === 'img' &&
        (normalizedName === 'alt' ||
          (normalizedName === 'src' && /^\/illustrations\/[a-z0-9-]+\.png$/.test(attributeValue)) ||
          (['width', 'height'].includes(normalizedName) && /^[1-9]\d*$/.test(attributeValue)))
      )
        continue;
      if (
        normalizedName === 'data-scope' &&
        (hasClass(el, 'cs')
          ? attributeValue === 'sense'
          : (hasClass(el, 'syn') || hasClass(el, 'note')) &&
            /^(?:homograph|sense(?::\d+)?)$/.test(attributeValue))
      )
        continue;
      if (
        normalizedName === 'colspan' &&
        /^(?:[1-9]\d*)$/.test(attributeValue) &&
        (hasClass(el, 'td') || hasClass(el, 'th') || el.tagName === 'td' || el.tagName === 'th')
      )
        continue;
      if (normalizedName === 'scope' && el.tagName === 'th' && /^(?:col|row)$/.test(attributeValue))
        continue;
      if (normalizedName === 'href' && typeof attributeValue === 'string') {
        if (/^(?:\/entry|#\/illustrations)\//.test(attributeValue)) continue;
      }
      delete el.attribs[attributeName];
    }
  });

  $('.pos').each((_, node) => {
    const fragments: AnyNode[] = [];
    let previous = node.previousSibling;
    while (
      previous &&
      (previous.type === 'text' || (isElement(previous) && previous.tagName === 'em'))
    ) {
      fragments.unshift(previous);
      previous = previous.previousSibling;
    }
    if (!previous || !hasClass(previous, 'hw')) return;
    const field = /^\s*(\((?!\s*\d)[^()]+\))\s*([,;]?)\s*$/.exec(
      fragments.map((part) => getOuterHtml($, part)).join('')
    );
    if (!field) return;
    $(node).before(`<span class="pr">${field[1]}</span>${field[2]}`);
    for (const fragment of fragments) $(fragment).remove();
  });
  $('h2.hw, .col').each((_, node) => {
    const previous = node.previousSibling;
    if (previous?.type === 'text' && /‖\s*$/.test(previous.data)) {
      previous.data = previous.data.replace(/‖\s*$/, '');
      $(node).prepend('‖');
    }
  });

  normalizeSourceTypography($);

  // Normalize whitespace: move leading/trailing spaces outside inline elements
  // so CSS decorations (underlines, etc.) don't extend over whitespace.
  // Merge into adjacent text nodes rather than creating whitespace-only nodes
  // (which get filtered by parsers that skip empty text).
  // Process in reverse document order so nested elements propagate outward.
  const inlineElements = $('em, span, strong, a').toArray().reverse();
  for (const el of inlineElements) {
    const { children } = el;
    if (children.length === 0) continue;

    const last = children[children.length - 1];
    if (last.type === 'text') {
      const trailing = last.data.match(/(\s+)$/);
      if (trailing) {
        last.data = last.data.slice(0, -trailing[1].length);
        const next = el.nextSibling;
        if (next?.type === 'text') {
          next.data = trailing[1] + next.data;
        } else {
          $(el).after(trailing[1]);
        }
      }
    }

    const first = children[0];
    if (first.type === 'text') {
      const leading = first.data.match(/^(\s+)/);
      if (leading) {
        first.data = first.data.slice(leading[1].length);
        const prev = el.previousSibling;
        if (prev?.type === 'text') {
          prev.data += leading[1];
        } else {
          $(el).before(leading[1]);
        }
      }
    }
  }

  for (const node of textNodes($.root().toArray())) {
    if (!node.data.includes('{') || $(node).parents('pre,table').length) continue;
    const previous = node.prev;
    if (previous && isElement(previous) && /\p{L}$/u.test($(previous).text()))
      node.data = node.data.replace(/^\{\d+\}/, '');
    node.data = node.data.replace(/(?<=\p{L})\{\d+\}/gu, '');
  }
  linkSections($);
  linkRoots($);
  $('.pr[data-full]').each((_, node) => {
    const full = loadPreprocessedDocument($(node).attr('data-full') ?? '').html();
    $(node)
      .removeAttr('data-full')
      .wrapInner('<span class="pr-abbreviated"></span>')
      .children()
      .append(`<span class="pr-full">${full}</span>`);
  });

  return $;
}

export function preprocess(html: string, resolve?: EntryResolver): string {
  return loadPreprocessedDocument(html, resolve).html();
}
