import * as cheerio from 'cheerio';
import type { AnyNode, Element } from 'domhandler';
import type {
  CompoundForm,
  InlineBlock,
  LexicalBlock,
  Quotation,
  Sense,
} from '../app/lib/types.ts';
import { getHtml, getOuterHtml, getText, hasClass, isBr, isElement, isTag } from './source-dom';

interface MutableSense extends Sense {
  content: LexicalBlock[];
}

interface MutableCompound extends CompoundForm {
  headwords: string[];
  content: LexicalBlock[];
}

interface ContentScope {
  content: LexicalBlock[];
  senses: { level: number; sense: MutableSense }[];
}

function contentTarget(scope: ContentScope): LexicalBlock[] {
  return scope.senses.at(-1)?.sense.content ?? scope.content;
}

export function inlineHtml($: cheerio.CheerioAPI, node: Element): string {
  return getOuterHtml($, node, !hasClass(node, 'col') && !hasClass(node, 'mcol'));
}

function parseQuotation($: cheerio.CheerioAPI, node: Element): Quotation {
  const $clone = $(node).clone();
  const authors = $clone
    .find('.qau')
    .toArray()
    .map((author) => getText($, author));
  $clone.find('.qau').remove();
  return { kind: 'quotation', html: ($clone.html() ?? '').trim(), authors };
}

function endsHomograph(node: AnyNode): boolean {
  const boundary = (other: AnyNode) => isTag(other, 'h2') && hasClass(other, 'hw');
  let senseBetween = false;
  for (let earlier = node.prev; earlier && !boundary(earlier); earlier = earlier.prev) {
    if (hasClass(earlier, 'sn') || hasClass(earlier, 'sd')) senseBetween = true;
    else if (senseBetween && hasClass(earlier, 'wordforms')) return false;
  }
  for (let later = node.next; later && !boundary(later); later = later.next) {
    if (isBr(later) || (later.type === 'text' && /^[\s\u2013\u2014.,;]*$/.test(later.data)))
      continue;
    if (!['wordforms', 'rj', 'au', 'qau', 'mark'].some((cls) => hasClass(later, cls))) return false;
  }
  return true;
}

export function parseContent($: cheerio.CheerioAPI, nodes: ReadonlyArray<AnyNode>): LexicalBlock[] {
  const main: ContentScope = { content: [], senses: [] };
  let compound: {
    form: MutableCompound;
    scope: ContentScope;
    parent: LexicalBlock[];
    complete: boolean;
  } | null = null;
  let continuation: LexicalBlock[] | null = null;

  function target(): LexicalBlock[] {
    return continuation ?? contentTarget(compound?.scope ?? main);
  }

  function addHtml(kind: Exclude<InlineBlock['kind'], 'figure'>, html: string): void {
    if (!html) return;
    const blocks = target();
    const previous = blocks[blocks.length - 1];
    if (
      kind === 'text' &&
      /^[\s]*[.,;:!?][\s.,;:!?]*$/.test(html) &&
      (previous?.kind === 'synonyms' ||
        previous?.kind === 'note' ||
        previous?.kind === 'usage' ||
        previous?.kind === 'forms')
    ) {
      blocks[blocks.length - 1] = { ...previous, html: previous.html + html };
      return;
    }
    if (kind === 'forms' && blocks.length === 1 && previous.kind === 'text') {
      blocks[0] = { kind, html: (previous.html + html).replace(/^\s*;\s*/, '') };
      return;
    }
    if (previous?.kind === kind && (kind === 'text' || kind === 'forms' || kind === 'definition')) {
      blocks[blocks.length - 1] = { ...previous, html: previous.html + html };
    } else {
      blocks.push({ kind, html });
    }
  }

  function addNumber(number: string, sub: boolean, inCompound: boolean): void {
    continuation = null;
    if (!inCompound && !sub) compound = null;
    const scope = compound?.scope ?? main;
    const level = sub ? (/^[IVXLCDM]+[.)]?$/.test(number) ? 0 : 2) : 1;
    const previous = scope.senses.at(-1);
    if (
      previous?.level === level &&
      previous.sense.number === number &&
      previous.sense.content.every(
        (block) => block.kind === 'label' || (block.kind === 'text' && !block.html.trim())
      )
    )
      return;
    while (scope.senses.length > 0 && (scope.senses.at(-1)?.level ?? -1) >= level)
      scope.senses.pop();
    const sense: MutableSense = { kind: 'sense', number, content: [] };
    contentTarget(scope).push(sense);
    scope.senses.push({ level, sense });
  }

  function trailingContent(content: LexicalBlock[]): LexicalBlock[] {
    const last = content.at(-1);
    if (last?.kind !== 'sense' && last?.kind !== 'section') return content;
    const nested = [...last.content];
    content[content.length - 1] = { ...last, content: nested };
    return trailingContent(nested);
  }

  function addCompound(node: Element, parent: LexicalBlock[]): void {
    continuation = null;
    const headwords = (hasClass(node, 'mcol') ? $(node).find('.col') : $(node))
      .filter((_, word) => $(word).attr('data-headword') !== '')
      .toArray()
      .map((word) => ($(word).attr('data-headword') ?? getText($, word)).replace(/^‖\s*/, ''));
    if (
      compound &&
      !compound.complete &&
      compound.form.content.every(
        (block) =>
          block.kind === 'text' &&
          /^[\s,]*(?:(?:or|and)[\s,]*)?$/i.test(cheerio.load(block.html).text())
      )
    ) {
      const connector = compound.form.content
        .map((block) => (block.kind === 'text' ? block.html : ''))
        .join('');
      compound.form.headwords.push(...headwords);
      compound.form.headwordHtml += `${connector || ', '}${inlineHtml($, node).trim()}`;
      compound.form.content.length = 0;
      return;
    }
    const form: MutableCompound = {
      kind: 'compound',
      headwords,
      headwordHtml: inlineHtml($, node).trim(),
      content: [],
    };
    if (parent === main.content) main.senses = [];
    parent.push(form);
    compound = { form, scope: { content: form.content, senses: [] }, parent, complete: false };
  }

  function process(
    node: AnyNode,
    inCompound: boolean,
    parent: LexicalBlock[] = main.content
  ): void {
    if (isBr(node)) return;
    if (!isElement(node)) {
      if (node.type !== 'text') return;
      const blocks = target();
      if (!node.data.trim()) {
        if (blocks.length > 0 || compound) addHtml('text', getOuterHtml($, node));
        return;
      }
      if (/^[\s\u2013\u2014{}]+$/.test(node.data) || (inCompound && /^[\s-]+$/.test(node.data))) {
        if (compound && /[-\u2013\u2014]/.test(node.data)) compound.complete = true;
        return;
      }
      if (
        node.nextSibling &&
        (hasClass(node.nextSibling, 'col') || hasClass(node.nextSibling, 'mcol')) &&
        /[\u2013\u2014]\s*$/.test(node.data)
      ) {
        node.data = node.data.replace(/\s*[\u2013\u2014]\s*$/, '');
        if (compound) compound.complete = true;
      }
      const previous = blocks[blocks.length - 1];
      const isForm = previous?.kind === 'forms' && !node.data.trimStart().startsWith('“');
      addHtml(isForm ? 'forms' : 'text', getOuterHtml($, node));
      return;
    }

    if (hasClass(node, 'cs')) {
      compound = null;
      continuation = null;
      if (node.attribs['data-scope'] !== 'sense') main.senses = [];
      else while ((main.senses.at(-1)?.level ?? 0) > 1) main.senses.pop();
      const parent = contentTarget(main);
      for (const child of $(node).contents().toArray()) process(child, true, parent);
      return;
    }
    if (hasClass(node, 'col') || hasClass(node, 'mcol')) {
      addCompound(node, inCompound ? parent : (compound?.parent ?? main.content));
      return;
    }
    if (hasClass(node, 'sn') || hasClass(node, 'sd')) {
      const number = getText($, node);
      if (hasClass(node, 'sd') && !/^(?:\(?[a-z]\)|[IVXLCDM]+[.)]?|\(?\d+[.)]?)$/.test(number))
        addHtml('label', getOuterHtml($, node));
      else addNumber(number, hasClass(node, 'sd'), inCompound);
      return;
    }
    if (hasClass(node, 'plu') && /^\(pl\.\)$/.test(getText($, node))) {
      addHtml('label', getOuterHtml($, node));
      return;
    }
    if (
      !inCompound &&
      (compound || (hasClass(node, 'wordforms') && endsHomograph(node))) &&
      [
        'def2',
        'vmorph',
        'amorph',
        'nmorph',
        'plu',
        'sing',
        'wordforms',
        'note',
        'syn',
        'usage',
      ].some((cls) => hasClass(node, cls))
    ) {
      compound = null;
      if (
        node.attribs['data-scope'] !== 'sense' ||
        (!hasClass(node, 'note') && !hasClass(node, 'syn'))
      )
        main.senses = [];
      continuation = null;
    }
    if (
      hasClass(node, 'def2') ||
      (hasClass(node, 'wordforms') && $(node).find('.def,.def2,.hw').length > 0)
    ) {
      const content = parseContent($, $(node).contents().toArray());
      continuation = null;
      const scope = compound?.scope ?? main;
      const container =
        hasClass(node, 'def2') && $(node).prev().hasClass('specif') ? target() : scope.content;
      container.push({ kind: 'section', content });
      if (container === scope.content) scope.senses = [];
      continuation = trailingContent(content);
      return;
    }
    if (isTag(node, 'figure')) {
      const blocks = target();
      const previous = blocks.at(-1);
      const wide =
        Number($(node).children('img').attr('width')) > 320 ||
        (previous?.kind === 'figure' && previous.wide);
      const isInPlace = wide || $(node).next().hasClass('legend');
      const first = isInPlace ? -1 : blocks.findIndex((block) => block.kind !== 'figure');
      blocks.splice(first < 0 ? blocks.length : first, 0, {
        kind: 'figure',
        html: getHtml($, node),
        wide,
      });
      return;
    }
    if (hasClass(node, 'q')) {
      target().push(parseQuotation($, node));
      return;
    }
    if (hasClass(node, 'au') || hasClass(node, 'qau') || hasClass(node, 'rj')) {
      const blocks = target();
      let previousIndex = blocks.length - 1;
      while (previousIndex >= 0) {
        const previous = blocks[previousIndex];
        if (previous.kind !== 'text' || previous.html.trim()) break;
        previousIndex--;
      }
      const previous = blocks[previousIndex];
      if (previous?.kind === 'quotation') {
        const authors = hasClass(node, 'rj')
          ? $(node)
              .find('.au,.qau')
              .toArray()
              .map((author) => getText($, author))
          : [getText($, node)];
        if (authors.length > 0) {
          blocks[previousIndex] = { ...previous, authors: [...previous.authors, ...authors] };
          return;
        }
      }
      if (
        previous?.kind === 'note' ||
        previous?.kind === 'usage' ||
        previous?.kind === 'synonyms' ||
        previous?.kind === 'forms'
      ) {
        blocks[previousIndex] = {
          ...previous,
          html: `${previous.html.trimEnd()} ${getOuterHtml($, node)}`,
        };
        return;
      }
      addHtml('text', getOuterHtml($, node));
      return;
    }
    if (hasClass(node, 'def') || hasClass(node, 'cd')) {
      if (compound) compound.complete = true;
      if ($(node).children('.sd[data-role="definition"]').length > 0) {
        let fragment = '';
        for (const child of $(node).contents().toArray()) {
          if (
            isElement(child) &&
            hasClass(child, 'sd') &&
            child.attribs['data-role'] === 'definition'
          ) {
            addHtml('definition', fragment);
            fragment = '';
            process(child, inCompound, parent);
          } else fragment += getOuterHtml($, child);
        }
        addHtml('definition', fragment);
      } else addHtml('definition', inlineHtml($, node));
      return;
    }
    if (
      ['vmorph', 'amorph', 'nmorph', 'plu', 'sing', 'wordforms'].some((cls) => hasClass(node, cls))
    ) {
      addHtml('forms', inlineHtml($, node));
      return;
    }
    if (hasClass(node, 'plw') || hasClass(node, 'pr')) {
      addHtml('forms', getOuterHtml($, node));
      return;
    }
    if (hasClass(node, 'ety')) {
      addHtml('etymology', getHtml($, node));
      return;
    }
    if (hasClass(node, 'note') || hasClass(node, 'syn')) {
      const kind = hasClass(node, 'syn') ? 'synonyms' : 'note';
      const html = getHtml($, node);
      const scope = node.attribs['data-scope'];
      const owner = scope?.match(/^sense:(\d+)$/)?.[1];
      const ownerSense = owner ? `${owner}.` : undefined;
      const owned =
        ownerSense !== undefined &&
        main.content.some((block) => block.kind === 'sense' && block.number === ownerSense);
      if (
        owned ||
        scope === 'homograph' ||
        (kind === 'synonyms' &&
          scope !== 'sense' &&
          !inCompound &&
          !nodes
            .slice(nodes.indexOf(node))
            .some((later) => hasClass(later, 'sn') || hasClass(later, 'sd')))
      ) {
        compound = null;
        main.senses = [];
        continuation = null;
      } else if (scope === 'sense') {
        const senses = (compound?.scope ?? main).senses;
        while ((senses.at(-1)?.level ?? 0) > 1) senses.pop();
        continuation = null;
      }
      if (owned) main.content.push({ kind, html, ownerSense });
      else addHtml(kind, html);
      return;
    }
    if (hasClass(node, 'usage')) {
      addHtml('usage', getHtml($, node));
      return;
    }
    if (hasClass(node, 'legend')) {
      addHtml('legend', getHtml($, node));
      return;
    }
    if (['pos', 'fld', 'mark'].some((cls) => hasClass(node, cls))) {
      addHtml('label', getOuterHtml($, node));
      return;
    }
    if (isTag(node, 'h2') && hasClass(node, 'hw')) {
      addHtml('text', `<strong>${getHtml($, node)}</strong>`);
      return;
    }
    addHtml('text', getOuterHtml($, node));
  }

  for (const node of nodes) process(node, false);
  return main.content;
}
