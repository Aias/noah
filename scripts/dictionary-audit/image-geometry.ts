import type { Rect } from './packet-schema';

export function inside(rectangle: Rect, width: number, height: number): boolean {
  return rectangle.x + rectangle.width <= width && rectangle.y + rectangle.height <= height;
}

export function covers(required: Rect, pieces: Rect[]): boolean {
  const xs = [required.x, required.x + required.width];
  const ys = [required.y, required.y + required.height];
  for (const piece of pieces) {
    xs.push(
      Math.max(required.x, piece.x),
      Math.min(required.x + required.width, piece.x + piece.width)
    );
    ys.push(
      Math.max(required.y, piece.y),
      Math.min(required.y + required.height, piece.y + piece.height)
    );
  }
  xs.sort((a, b) => a - b);
  ys.sort((a, b) => a - b);
  for (let x = 0; x < xs.length - 1; x++) {
    for (let y = 0; y < ys.length - 1; y++) {
      if (xs[x] === xs[x + 1] || ys[y] === ys[y + 1]) continue;
      const cx = (xs[x] + xs[x + 1]) / 2;
      const cy = (ys[y] + ys[y + 1]) / 2;
      if (
        cx < required.x ||
        cx >= required.x + required.width ||
        cy < required.y ||
        cy >= required.y + required.height
      )
        continue;
      if (
        !pieces.some(
          (piece) =>
            cx >= piece.x &&
            cx < piece.x + piece.width &&
            cy >= piece.y &&
            cy < piece.y + piece.height
        )
      )
        return false;
    }
  }
  return true;
}

export function pngSize(bytes: Uint8Array): { width: number; height: number } {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (
    bytes.length < 33 ||
    !signature.every((byte, index) => bytes[index] === byte) ||
    bytes[8] !== 0 ||
    bytes[9] !== 0 ||
    bytes[10] !== 0 ||
    bytes[11] !== 13 ||
    bytes[12] !== 73 ||
    bytes[13] !== 72 ||
    bytes[14] !== 68 ||
    bytes[15] !== 82
  ) {
    throw new Error('Invalid PNG header');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  if (!width || !height) throw new Error('Invalid PNG dimensions');
  return { width, height };
}

export function nativeSize(bytes: Uint8Array): { width: number; height: number } {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return pngSize(bytes);
  for (let at = 2; at < bytes.length;) {
    if (bytes[at] !== 0xff) throw new Error('Invalid JPEG marker');
    while (bytes[at] === 0xff) at++;
    const marker = bytes[at++];
    if (marker === undefined || marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (at + 2 > bytes.length) throw new Error('Truncated JPEG segment');
    const length = (bytes[at] << 8) | bytes[at + 1];
    if (length < 2 || at + length > bytes.length) throw new Error('Invalid JPEG segment');
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (length < 7) throw new Error('Invalid JPEG frame');
      const height = (bytes[at + 3] << 8) | bytes[at + 4];
      const width = (bytes[at + 5] << 8) | bytes[at + 6];
      if (!width || !height) throw new Error('Invalid JPEG dimensions');
      return { width, height };
    }
    at += length;
  }
  throw new Error('JPEG frame dimensions unavailable');
}
