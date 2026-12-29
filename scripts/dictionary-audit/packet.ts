import { dirname, resolve } from 'node:path';
import { proofReader, sha256 } from './file-proof';
import { covers, inside, nativeSize, pngSize } from './image-geometry';
import { parsePacket, type ImageEvidence, type Packet, type TextField } from './packet-schema';

export type PacketPhase = 'prepare' | 'review';
export type PacketRow = {
  key: string;
  phase: PacketPhase;
  status: 'ready' | 'hold';
  reasons: string[];
};
export type FrozenKey = { key: string; sourceHash: string; codeHash: string };
export type FieldHold = { field: string; reason: string };
export type EntryReview = {
  key: string;
  examined: boolean;
  source?: { hash: string };
  glyph?: { hash: string };
  complete?: { sourceHash: string; codeHash: string };
  holds: FieldHold[];
};

function unique(values: string[], label: string): void {
  if (new Set(values).size !== values.length) throw new Error(`Duplicate ${label}`);
}

export async function preparePacket(
  packet: Packet,
  baseDir: string,
  phase: PacketPhase = 'prepare'
): Promise<PacketRow[]> {
  unique(packet.assignedKeys, 'assigned key');
  unique(
    packet.dossiers.map((item) => item.key),
    'dossier key'
  );
  if (
    packet.assignedKeys.length !== packet.dossiers.length ||
    packet.assignedKeys.some((key, index) => key !== packet.dossiers[index]?.key)
  ) {
    throw new Error('Dossiers do not exactly match ordered assigned keys');
  }
  const bytes = proofReader(baseDir);
  await bytes(packet.rules);
  const rows: PacketRow[] = [];
  for (const item of packet.dossiers) {
    unique(
      item.text.map((evidence) => evidence.field),
      `${item.key} text field`
    );
    unique(
      item.images.map((evidence) => `${evidence.role}:${evidence.pageId}`),
      `${item.key} image identity`
    );
    const reasons: string[] = [];
    const requiredFields: TextField[] = [
      'raw',
      'decoded',
      'parsed',
      'browserText',
      'gcide',
      'gutenberg',
    ];
    for (const required of requiredFields) {
      if (!item.text.some((evidence) => evidence.field === required))
        reasons.push(`missing ${required}`);
    }
    for (const evidence of item.text) {
      const content = await bytes(evidence.file);
      const intervals = [...evidence.delivery].sort((a, b) => a.start - b.start);
      let end = 0;
      for (const part of intervals) {
        if (
          part.end > content.byteLength ||
          part.end <= part.start ||
          sha256(content.subarray(part.start, part.end)) !== part.sha256
        ) {
          throw new Error(`Invalid delivered text window: ${item.key}/${evidence.field}`);
        }
        if (phase === 'review' && part.start > end)
          reasons.push(`incomplete ${evidence.field} delivery`);
        end = Math.max(end, part.end);
      }
      if (phase === 'review' && (!intervals.length || end !== content.byteLength))
        reasons.push(`incomplete ${evidence.field} delivery`);
      if (phase === 'review' && !evidence.inspected) reasons.push(`uninspected ${evidence.field}`);
    }
    const requiredImages: ImageEvidence['role'][] = ['rendered', 'print'];
    for (const role of requiredImages) {
      if (!item.images.some((evidence) => evidence.role === role)) reasons.push(`missing ${role}`);
    }
    for (const evidence of item.images) {
      const original = nativeSize(await bytes(evidence.file));
      if (original.width !== evidence.nativeWidth || original.height !== evidence.nativeHeight) {
        throw new Error(`Native image dimensions differ: ${item.key}/${evidence.pageId}`);
      }
      if (
        !evidence.required.length ||
        evidence.required.some((area) => !inside(area, original.width, original.height))
      ) {
        throw new Error(`Invalid required image rectangle: ${item.key}/${evidence.pageId}`);
      }
      if (evidence.generationReceipt) await bytes(evidence.generationReceipt);
      if (evidence.role === 'print' && !evidence.source)
        reasons.push(`missing print source metadata: ${evidence.pageId}`);
      if (evidence.role === 'print' && !evidence.generationReceipt)
        reasons.push(`missing crop generation receipt: ${evidence.pageId}`);
      for (const piece of evidence.pieces) {
        const content = await bytes(piece.file);
        const size = pngSize(content);
        if (
          !inside(piece.rect, original.width, original.height) ||
          size.width !== piece.rect.width ||
          size.height !== piece.rect.height
        ) {
          throw new Error(`Scaled or invalid image piece: ${item.key}/${evidence.pageId}`);
        }
        if (piece.deliveredSha256 && piece.deliveredSha256 !== sha256(content))
          throw new Error(`Invalid delivered image: ${item.key}/${evidence.pageId}`);
      }
      const prepared = evidence.pieces.map((piece) => piece.rect);
      if (evidence.required.some((area) => !covers(area, prepared)))
        reasons.push(`incomplete ${evidence.role} image preparation: ${evidence.pageId}`);
      if (phase === 'review') {
        const inspected = evidence.pieces
          .filter((piece) => piece.deliveredSha256 && piece.inspected)
          .map((piece) => piece.rect);
        if (evidence.required.some((area) => !covers(area, inspected)))
          reasons.push(`incomplete ${evidence.role} image inspection: ${evidence.pageId}`);
        if (evidence.role === 'print' && !evidence.entryIdentity)
          reasons.push(`unverified entry identity: ${evidence.pageId}`);
      }
      if (
        evidence.entryIdentity &&
        (evidence.entryIdentity.key !== item.key ||
          evidence.entryIdentity.pageId !== evidence.pageId)
      ) {
        throw new Error(`Mismatched entry identity: ${item.key}/${evidence.pageId}`);
      }
    }
    rows.push({ key: item.key, phase, status: reasons.length ? 'hold' : 'ready', reasons });
  }
  return rows;
}

export function deriveProgress(frozen: FrozenKey[], reviews: EntryReview[]) {
  unique(
    frozen.map((item) => item.key),
    'frozen key'
  );
  unique(
    reviews.map((item) => item.key),
    'review key'
  );
  const byKey = new Map(reviews.map((item) => [item.key, item]));
  if (
    frozen.length !== reviews.length ||
    reviews.some((item) => !frozen.some((entry) => entry.key === item.key))
  ) {
    throw new Error('Review rows must exactly match frozen keys');
  }
  let examined = 0;
  let closed = 0;
  let held = 0;
  let unstarted = 0;
  let sourceReviewed = 0;
  let glyphReviewed = 0;
  let completeReviewed = 0;
  let nextUnstarted: string | null = null;
  for (const entry of frozen) {
    const review = byKey.get(entry.key);
    if (!review) throw new Error(`Missing review row: ${entry.key}`);
    if (review.source && review.source.hash !== entry.sourceHash)
      throw new Error(`Stale source review: ${entry.key}`);
    if (review.glyph && review.glyph.hash !== entry.sourceHash)
      throw new Error(`Stale glyph review: ${entry.key}`);
    if (
      review.complete &&
      (review.complete.sourceHash !== entry.sourceHash ||
        review.complete.codeHash !== entry.codeHash)
    ) {
      throw new Error(`Stale complete review: ${entry.key}`);
    }
    if (
      (review.source || review.glyph || review.complete || review.holds.length) &&
      !review.examined
    ) {
      throw new Error(`Evidence recorded as unexamined: ${entry.key}`);
    }
    if (review.source) sourceReviewed++;
    if (review.glyph) glyphReviewed++;
    if (review.complete) completeReviewed++;
    if (review.examined) examined++;
    else {
      unstarted++;
      nextUnstarted ??= entry.key;
    }
    if (review.holds.length) held++;
    if (review.complete && !review.holds.length) closed++;
  }
  return {
    total: frozen.length,
    examined,
    closed,
    held,
    unstarted,
    sourceReviewed,
    glyphReviewed,
    completeReviewed,
    nextUnstarted,
  };
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);
  const phase = args.includes('--review') ? 'review' : 'prepare';
  const paths = args.filter((arg) => arg !== '--review');
  const path = paths[0];
  if (!path || paths.length !== 1)
    throw new Error('Usage: bun scripts/dictionary-audit/packet.ts <packet.json> [--review]');
  const packet = parsePacket(JSON.parse(await Bun.file(path).text()));
  console.log(JSON.stringify(await preparePacket(packet, dirname(resolve(path)), phase), null, 2));
}
