import { join } from 'node:path';
import { Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  appliedReviewIds,
  recordReviewDecision,
  REVIEW_IMAGES,
  reviewDecisions,
  reviewItems,
  sourceHtml,
} from './queue';
import { changeBetween, decodeFragment, encodeEdit, passageAround, tagsOf } from './text';

const FONTS = join(import.meta.dir, '..', '..', 'app', 'fonts');
const STYLES = `
  @font-face { font-family: Webster; src: url(/fonts/OldStandard-Regular.woff2); }
  @font-face { font-family: Webster; src: url(/fonts/Besley-ExtraBold.woff2); font-weight: bold; }
  :root { color-scheme: light dark; font-family: Webster, serif; }
  main { display: grid; grid-template-columns: 12rem 1fr; gap: 2.5rem; max-width: 72rem; margin: 2rem auto; }
  nav ol { list-style: none; margin: 0; padding: 0; line-height: 1.75; }
  a { color: inherit; text-decoration: none; }
  a[aria-current] { font-weight: bold; }
  a:is([data-state='decided'], [data-state='applied']), dt, figcaption, dd > span { color: GrayText; }
  a[data-state='applied'] { text-decoration: line-through; }
  figure { margin: 1.5rem 0; }
  img { width: 100%; background: white; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.25rem 1rem; }
  dd { margin: 0; }
  del, ins { text-decoration: none; background: rgb(255 0 0 / 0.2); }
  ins { background: rgb(0 160 0 / 0.2); }
  textarea { box-sizing: border-box; width: 100%; margin-bottom: 0.5rem; font: 0.875rem ui-monospace, Webster, monospace; }
`;

function ReviewPage({ requested }: { requested: string | null }) {
  const items = reviewItems();
  const decisions = reviewDecisions();
  const applied = appliedReviewIds();
  const item =
    items.find(({ id }) => id === requested) ??
    items.find(({ id }) => !decisions.has(id)) ??
    items[0];
  if (!item) return <p>No questions</p>;
  const decision = decisions.get(item.id);
  const isApplied = applied.has(item.id);
  const target = decision?.new ?? item.proposed ?? item.old;
  const change = changeBetween(item.old, target);
  const passage = passageAround(sourceHtml(item.key), isApplied ? target : item.old);
  return (
    <main>
      <nav aria-label="Questions">
        <ol>
          {items.map(({ id, key }) => (
            <li key={id}>
              <a
                href={`/?item=${encodeURIComponent(id)}`}
                aria-current={id === item.id ? 'page' : undefined}
                data-state={applied.has(id) ? 'applied' : decisions.has(id) ? 'decided' : 'open'}
              >
                {key}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <article>
        <h1>{item.key}</h1>
        <p>{item.question}</p>
        {item.images.map(({ file, label }) => (
          <figure key={file}>
            <img src={`/images/${file}`} alt={label} />
            <figcaption>{label}</figcaption>
          </figure>
        ))}
        <dl>
          {item.readings.map(({ reader, text }) => (
            <Fragment key={reader}>
              <dt>{reader}</dt>
              <dd>{text}</dd>
            </Fragment>
          ))}
          <dt>Ours</dt>
          <dd>
            <span>{passage.before}</span>
            {change.prefix}
            <del>{change.removed}</del>
            {change.suffix}
            <span>{passage.after}</span>
          </dd>
          {target !== item.old && (
            <>
              <dt>{decision ? 'Decided' : 'Proposed'}</dt>
              <dd>
                <span>{passage.before}</span>
                {change.prefix}
                <ins>{change.added}</ins>
                {change.suffix}
                <span>{passage.after}</span>
              </dd>
            </>
          )}
          <dt>
            <label htmlFor="correction">Correction</label>
          </dt>
          <dd>
            <form method="post">
              <input type="hidden" name="id" value={item.id} />
              <textarea
                name="text"
                id="correction"
                defaultValue={decodeFragment(target)}
                rows={4}
                disabled={isApplied}
              />
              <button name="choice" value="save" disabled={isApplied}>
                Accept
              </button>{' '}
              <button name="choice" value="keep" disabled={isApplied}>
                Keep ours
              </button>
            </form>
          </dd>
        </dl>
      </article>
    </main>
  );
}

async function decide(request: Request): Promise<Response> {
  const form = await request.formData();
  const id = form.get('id');
  const text = form.get('text');
  const items = reviewItems();
  const item = items.find((candidate) => candidate.id === id);
  if (!item || typeof text !== 'string' || appliedReviewIds().has(item.id))
    return new Response('Malformed decision', { status: 400 });
  const base = item.proposed ?? item.old;
  const kept = form.get('choice') === 'keep';
  const next = kept ? item.old : encodeEdit(base, text.replace(/\r\n/g, '\n'));
  if (!kept && tagsOf(next) !== tagsOf(base))
    return new Response('The markup tags changed', { status: 400 });
  await recordReviewDecision({ id: item.id, new: next, decidedAt: new Date().toISOString() });
  const decisions = reviewDecisions();
  const following = items.find((candidate) => !decisions.has(candidate.id)) ?? item;
  return Response.redirect(`/?item=${encodeURIComponent(following.id)}`, 303);
}

const server = Bun.serve({
  hostname: 'localhost',
  port: 3041,
  routes: {
    '/': {
      GET: (request) => {
        const requested = new URL(request.url).searchParams.get('item');
        return new Response(
          `<!doctype html><html lang="en"><meta charset="utf-8"><title>Review</title><style>${STYLES}</style>${renderToStaticMarkup(<ReviewPage requested={requested} />)}`,
          { headers: { 'Content-Type': 'text/html' } }
        );
      },
      POST: decide,
    },
    '/images/:file': ({ params }) => new Response(Bun.file(join(REVIEW_IMAGES, params.file))),
    '/fonts/:file': ({ params }) => new Response(Bun.file(join(FONTS, params.file))),
  },
});
console.log(`Review questions at ${server.url}`);
