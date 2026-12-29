import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export type FileProof = { path: string; sha256: string; byteLength: number };

export const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
export const digest = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export const offset = (value: unknown): value is number =>
  Number.isSafeInteger(value) && typeof value === 'number' && value >= 0;
export const named = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;
export const proof = (value: unknown): value is FileProof =>
  isObject(value) && named(value.path) && digest(value.sha256) && offset(value.byteLength);

/** Reads files under a directory, each once, and refuses one that differs from its proof. */
export function proofReader(baseDir: string) {
  const files = new Map<string, Uint8Array>();
  return async (file: FileProof): Promise<Uint8Array> => {
    const path = resolve(baseDir, file.path);
    let content = files.get(path);
    if (!content) {
      content = await readFile(path);
      files.set(path, content);
    }
    if (content.byteLength !== file.byteLength || sha256(content) !== file.sha256) {
      throw new Error(`File proof mismatch: ${file.path}`);
    }
    return content;
  };
}
