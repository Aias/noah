import { env } from 'cloudflare:workers';
import { HTTPException } from 'hono/http-exception';

/** The readers' database, which the preview of a branch doesn't have. */
export function database(): D1Database {
  if (!env.DB) throw new HTTPException(503, { message: 'A preview has no accounts.' });
  return env.DB;
}
