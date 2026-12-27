import { env } from 'cloudflare:workers';
import { html, raw } from 'hono/html';
import { render } from 'takumi-js';
import wreath from '../app/(dictionary)/title-wreath.svg';
import bold from '../app/fonts/Besley-ExtraBold.woff2';
import italic from '../app/fonts/OldStandard-Italic.woff2';
import regular from '../app/fonts/OldStandard-Regular.woff2';
import { shorten } from '../app/lib/shorten';
import type { SearchResult, WordPage } from '../app/lib/types';

const WIDTH = 1200;
const HEIGHT = 630;

const FONTS = [
  { name: 'Webster', weight: 400, style: 'normal', data: regular },
  { name: 'Webster', weight: 400, style: 'italic', data: italic },
  { name: 'Webster', weight: 700, style: 'normal', data: bold },
];

const CSS = `
  main { display: flex; flex-direction: column; width: ${WIDTH}px; height: ${HEIGHT}px; padding: 64px 76px 52px; background: oklch(98% 0.009 85); color: oklch(26% 0.014 60); font: 50px / 1.3 Webster; }
  section { display: flex; gap: 56px; flex: 1; min-height: 0; }
  section > div { flex: 1; min-width: 0; }
  h1 { margin: 0; font-weight: 700; line-height: 1; }
  p { margin: 0; }
  a { color: inherit; text-decoration: none; }
  .pronunciation, footer { color: oklch(44% 0.016 65); }
  .pronunciation { margin: 14px 0 22px; font-size: 42px; }
  img { align-self: center; width: 440px; max-height: 420px; object-fit: contain; }
  footer { display: flex; align-items: center; gap: 20px; font-size: 25px; letter-spacing: 0.16em; text-transform: uppercase; }
  footer span { position: relative; top: 0.14em; }
  svg { width: 62px; height: 57px; }
`;

/** Draws the picture that a link to a word shows where it is shared. */
export async function drawSharePicture(
  { partsOfSpeech: [partOfSpeech] }: SearchResult,
  { headword, pronunciation, definition, picture }: WordPage
): Promise<Response> {
  const [width, length] = picture ? [552, 64] : [1048, 115];
  const size = Math.min(112, Math.max(56, width / (headword.length * 0.6)));
  const image = await render(
    html`<main>
      <section>
        <div>
          <h1 style="font-size: ${size}px">${headword}</h1>
          <p class="pronunciation">${raw(pronunciation)} <em>${partOfSpeech}</em></p>
          <p>${shorten(definition, length)}</p>
        </div>
        ${picture && html`<img src="${env.ORIGIN}${picture}" />`}
      </section>
      <footer>${raw(wreath)}<span>Webster’s 1913 Dictionary</span></footer>
    </main>`,
    {
      width: WIDTH,
      height: HEIGHT,
      css: CSS,
      fonts: FONTS,
      emoji: false,
      images: { fetch: (input) => env.ASSETS.fetch(input) },
    }
  );
  return new Response(image, {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
}
