import { ENTRY } from './format';
import { CAPTION_SIZE, FONT_SIZE, INDENT, layOutWhole, pageGrid } from './layout-page';
import { pixelsPerRem, Typesetter } from './text';

/** Rems of a window for one column, which is a little wider than the narrowest on a page. */
const WIDTH = 24;
/** Rems of a window that is tall enough to leave all but the longest entries in one column. */
const HEIGHT = 80;
/** Pixels in the picture for each pixel on the page, so that it is sharp on any screen. */
const SCALE = 2;
/** Milliseconds that the masks take at most, about twice what was measured. */
const MASKS_LOAD = 100;

async function readFile(file: string | URL): Promise<string> {
  const response = await fetch(file);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const text = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return `data:${response.headers.get('Content-Type')};base64,${btoa(text)}`;
}

/** Puts the files that some styles or HTML name in place of their addresses. */
async function embedFiles(text: string, base: string): Promise<string> {
  const found = text.matchAll(/(?:url\(["']?|src=")(?!data:)([^"')]+)/g);
  const files = await Promise.all(
    Array.from(new Set(Array.from(found, ([, file]) => file)), async (file) => ({
      file,
      data: await readFile(new URL(file, base)),
    }))
  );
  return files.reduce((embedded, { file, data }) => embedded.replaceAll(file, data), text);
}

async function readStyles(): Promise<string> {
  const sheets = Array.from(document.styleSheets).flatMap(({ href }) => href ?? []);
  const styles = await Promise.all(
    sheets.map(async (sheet) => embedFiles(await (await fetch(sheet)).text(), sheet))
  );
  return styles.join('\n');
}

let styles: Promise<string> | undefined;

/** Draws a headword as it stands on the page, in the reader's theme and size of text. */
export async function drawWord(text: string): Promise<Blob> {
  const { documentElement: root, body } = document;
  const { fontFamily } = getComputedStyle(body);
  const captions = new Typesetter(fontFamily, CAPTION_SIZE);
  const typesetter = new Typesetter(fontFamily, FONT_SIZE, INDENT, captions);
  const column = pageGrid(WIDTH, HEIGHT, pixelsPerRem(), 0);
  const grid = { ...column, columns: Infinity };
  const word = typesetter.read(ENTRY + ENTRY + text);
  const card = document.createElement('div');
  card.className = `${body.className} w-max px-7 pt-6 pb-4.5`;
  card.innerHTML =
    `<div class="dictionary" style="--column-width:${column.columnWidth}rem;--indent:${INDENT}rem">` +
    `${layOutWhole([word], grid, typesetter)}</div>` +
    '<div class="mt-4.5 flex items-center justify-center gap-2 border-t border-border pt-3 text-[0.625rem] leading-none tracking-[0.18em] text-muted-foreground uppercase">' +
    '<div class="wreath w-5.5 text-foreground"></div>Webster’s 1913 Dictionary</div>';
  body.append(card);
  const { width, height } = card.getBoundingClientRect();
  card.remove();
  card.style.zoom = `${SCALE}`;
  const isDark =
    root.dataset.theme === 'dark' ||
    (root.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  const [css, html] = await Promise.all([
    (styles ??= readStyles()),
    embedFiles(new XMLSerializer().serializeToString(card), location.href),
  ]);
  const picture = new Image(Math.floor(width * SCALE), Math.floor(height * SCALE));
  // A browser refuses to read the pixels of a picture with HTML in it from any other address.
  picture.src = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${picture.width}" height="${picture.height}" class="${root.className}" data-theme="${isDark ? 'dark' : 'light'}" style="font-size:${pixelsPerRem()}px">` +
      `<style><![CDATA[${css}]]></style><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`
  )}`;
  await picture.decode();
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  const context = canvas.getContext('2d');
  context?.drawImage(picture, 0, 0);
  // Safari loads the masks of an engraving only when it first draws them, and doesn't say when it has.
  await new Promise((resolve) => setTimeout(resolve, MASKS_LOAD));
  context?.drawImage(picture, 0, 0);
  return canvas.convertToBlob();
}
