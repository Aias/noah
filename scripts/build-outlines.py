# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["numpy~=2.3.0", "pillow~=12.0.0", "rembg[cpu]~=2.0.67", "scipy~=1.16.0"]
# ///
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
PICTURES = ROOT / 'public' / 'illustrations'
OUTLINES = ROOT / 'public' / 'outlines'
# The widest break in a line of the drawing that the outline runs across, in pixels.
BREAK = 10
MARGIN = 24
LEVELS = 8


def grow(area, radius):
    return ndimage.distance_transform_edt(~area) <= radius


def shrink(area, radius):
    return ~grow(~np.pad(area, 1), radius)[1:-1, 1:-1]


def larger(area, least):
    parts, count = ndimage.label(area)
    if not count:
        return area
    sizes = ndimage.sum(area, parts, range(1, count + 1))
    return np.isin(parts, 1 + np.flatnonzero(sizes > least(sizes)))


def outline(picture, notes, fill, session):
    page = Image.new('RGBA', (picture.width + 2 * MARGIN, picture.height + 2 * MARGIN), 'white')
    page.alpha_composite(picture.convert('RGBA'), (MARGIN, MARGIN))
    ink = 1 - np.asarray(page.convert('L')) / 255
    drawing = shrink(ndimage.binary_fill_holes(grow(ink > 0.3, BREAK / 2)), BREAK / 2)
    drawing = larger(drawing & grow(shrink(drawing, 9), 10.5), lambda sizes: max(0.06 * sizes.max(), 2500))
    subject = np.asarray(remove(page, session=session, only_mask=True)) > 127
    figure = drawing & grow(subject, 4)
    figure |= subject & grow(shrink(subject & ~grow(drawing, 1.5), 5), 6)
    figure &= grow(shrink(figure, 3), 3.5)
    parts, _ = ndimage.label(drawing & ~figure)
    for x, y in fill:
        figure |= drawing & ndimage.binary_dilation(parts == parts[y + MARGIN, x + MARGIN], iterations=4)
    figure = ~larger(~figure, lambda sizes: 60)
    for left, top, right, bottom in np.array(notes, int).reshape(-1, 4) + MARGIN:
        figure[top - 3 : bottom + 3, left - 3 : right + 3] = False
    # No rim of paper stands outside the outermost ink.
    figure &= ~ndimage.binary_dilation(~figure, np.ones((3, 3)), 7, mask=~figure | (ink < 0.35))
    figure = larger(figure, lambda sizes: max(400, 0.004 * sizes.max()))
    return ndimage.gaussian_filter(figure.astype(float), 1)[MARGIN:-MARGIN, MARGIN:-MARGIN]


def save(name, mask):
    image = Image.fromarray(np.uint8(mask * 255)).resize([max(1, round(side / 2)) for side in mask.shape[::-1]], Image.LANCZOS)
    levels = Image.fromarray(np.uint8(np.round(np.asarray(image) / 255 * (LEVELS - 1))))
    levels.putpalette([0] * 3 * LEVELS)
    alpha = bytes(round(level * 255 / (LEVELS - 1)) for level in range(LEVELS))
    levels.save(OUTLINES / name, optimize=True, transparency=alpha, bits=3)


def main():
    parser = argparse.ArgumentParser(description='Draw the outlines of pictures.')
    parser.add_argument('names', nargs='+', help='such as beaver.png')
    parser.add_argument('--fill', nargs='*', default=[], help='x,y in a pale part of the subject that the outline leaves out')
    options = parser.parse_args()
    fill = [tuple(map(int, point.split(','))) for point in options.fill]
    with (ROOT / 'reports' / 'dictionary-pictures.jsonl').open() as rows:
        notes = {row['image']: [note['rect'] for note in row.get('scale', []) if not note.get('onFigure')] for row in map(json.loads, rows)}
    session = new_session('birefnet-general-lite')
    for name in options.names:
        save(name, outline(Image.open(PICTURES / name), notes[name], fill, session))


main()
