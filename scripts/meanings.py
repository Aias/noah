# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy~=2.3.0", "sentence-transformers~=5.6.0"]
# ///
"""Turns the definitions from `meanings.ts` into the file that `worker/meanings.ts` searches: how many there are, 768 bits for each, and the headword and the place of each."""

import sys
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer

OUTPUT = Path(__file__).resolve().parents[1] / '.next' / 'cache' / 'meanings.bin'
LONGEST = 500

model = SentenceTransformer('BAAI/bge-base-en-v1.5', model_kwargs={'dtype': 'float16'})
model.max_seq_length = 128
rows = [line.rstrip('\n').split('\t') for line in sys.stdin]


def vectors(texts):
    return model.encode(texts, batch_size=256, normalize_embeddings=True, show_progress_bar=True)


# The definition alone counts as much as with its word, which can hide what it says.
alone = vectors([meaning[:LONGEST] for *_, meaning in rows])
named = vectors([f'{word}: {meaning[:LONGEST]}' for *_, word, meaning in rows])
bits = np.packbits(alone + named > 0, axis=1)
places = '\n'.join(f'{headword} {place}' for headword, place, *_ in rows)
OUTPUT.write_bytes(np.array([len(rows)], '<u4').tobytes() + bits.tobytes() + places.encode())
print(f'{len(rows)} definitions, {OUTPUT.stat().st_size} bytes')
