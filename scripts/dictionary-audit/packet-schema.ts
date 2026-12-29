import { digest, isObject, named, offset, proof, type FileProof } from './file-proof';

export type Receipt = { reviewer: string; trace: string };
export type IdentityReceipt = Receipt & {
  key: string;
  pageId: string;
  printedPage: string;
  runningHead: string;
  entryText: string;
};
export type Window = { start: number; end: number; sha256: string };
export type Rect = { x: number; y: number; width: number; height: number };
export type TextField = 'raw' | 'decoded' | 'parsed' | 'browserText' | 'gcide' | 'gutenberg';
export type TextEvidence = {
  field: TextField;
  file: FileProof;
  delivery: Window[];
  inspected?: Receipt;
};
export type ImagePiece = {
  file: FileProof;
  rect: Rect;
  deliveredSha256?: string;
  inspected?: Receipt;
};
export type ImageEvidence = {
  role: 'rendered' | 'print';
  pageId: string;
  file: FileProof;
  source?: { url: string; edition: string };
  generationReceipt?: FileProof;
  nativeWidth: number;
  nativeHeight: number;
  required: Rect[];
  pieces: ImagePiece[];
  entryIdentity?: IdentityReceipt;
};
export type Dossier = { key: string; text: TextEvidence[]; images: ImageEvidence[] };
export type Packet = { assignedKeys: string[]; rules: FileProof; dossiers: Dossier[] };

const positive = (value: unknown): value is number =>
  Number.isSafeInteger(value) && typeof value === 'number' && value > 0;
const receipt = (value: unknown): value is Receipt =>
  isObject(value) && named(value.reviewer) && named(value.trace);
const identityReceipt = (value: unknown): value is IdentityReceipt =>
  isObject(value) &&
  named(value.key) &&
  named(value.pageId) &&
  named(value.printedPage) &&
  named(value.runningHead) &&
  named(value.entryText) &&
  receipt(value);
const rect = (value: unknown): value is Rect =>
  isObject(value) &&
  offset(value.x) &&
  offset(value.y) &&
  positive(value.width) &&
  positive(value.height);
const windowProof = (value: unknown): value is Window =>
  isObject(value) && offset(value.start) && positive(value.end) && digest(value.sha256);
const field = (value: unknown): value is TextField =>
  value === 'raw' ||
  value === 'decoded' ||
  value === 'parsed' ||
  value === 'browserText' ||
  value === 'gcide' ||
  value === 'gutenberg';
const textEvidence = (value: unknown): value is TextEvidence =>
  isObject(value) &&
  field(value.field) &&
  proof(value.file) &&
  Array.isArray(value.delivery) &&
  value.delivery.every(windowProof) &&
  (value.inspected === undefined || receipt(value.inspected));
const imagePiece = (value: unknown): value is ImagePiece =>
  isObject(value) &&
  proof(value.file) &&
  rect(value.rect) &&
  (value.deliveredSha256 === undefined || digest(value.deliveredSha256)) &&
  (value.inspected === undefined || receipt(value.inspected));
const imageEvidence = (value: unknown): value is ImageEvidence =>
  isObject(value) &&
  (value.role === 'rendered' || value.role === 'print') &&
  named(value.pageId) &&
  proof(value.file) &&
  (value.source === undefined ||
    (isObject(value.source) && named(value.source.url) && named(value.source.edition))) &&
  (value.generationReceipt === undefined || proof(value.generationReceipt)) &&
  positive(value.nativeWidth) &&
  positive(value.nativeHeight) &&
  Array.isArray(value.required) &&
  value.required.every(rect) &&
  Array.isArray(value.pieces) &&
  value.pieces.every(imagePiece) &&
  (value.entryIdentity === undefined || identityReceipt(value.entryIdentity));
const dossier = (value: unknown): value is Dossier =>
  isObject(value) &&
  named(value.key) &&
  Array.isArray(value.text) &&
  value.text.every(textEvidence) &&
  Array.isArray(value.images) &&
  value.images.every(imageEvidence);

export function parsePacket(value: unknown): Packet {
  if (
    !isObject(value) ||
    !Array.isArray(value.assignedKeys) ||
    !value.assignedKeys.every(named) ||
    !proof(value.rules) ||
    !Array.isArray(value.dossiers) ||
    !value.dossiers.every(dossier)
  ) {
    throw new Error('Invalid packet schema');
  }
  return { assignedKeys: value.assignedKeys, rules: value.rules, dossiers: value.dossiers };
}
