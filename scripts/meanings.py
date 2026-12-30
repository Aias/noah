# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy~=2.3.0", "sentence-transformers~=5.6.0"]
# ///
"""Turns the definitions from `meanings.ts` into the file that `worker/meanings.ts` searches: how many there are, 768 bits for each, and the headword, the place and a hash of each. A definition whose hash is in the published file keeps its bits."""

import sys
from hashlib import blake2b, sha256
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer

FILE = Path(__file__).resolve().parents[1] / '.next' / 'cache' / 'meanings.bin'
BYTES = 96
LONGEST = 500
# A change to this script changes every hash, so that it computes everything again.
VERSION = sha256(Path(__file__).read_bytes()).digest()


def hash_of(*texts):
    return blake2b('\t'.join(texts).encode(), key=VERSION, digest_size=6).hexdigest()


def bits_of(definitions):
    model = SentenceTransformer('BAAI/bge-base-en-v1.5', model_kwargs={'dtype': 'float16'})
    model.max_seq_length = 128
    # The definition alone counts as much as with its word, which can hide what it says.
    alone, named = (
        model.encode(texts, batch_size=256, normalize_embeddings=True, show_progress_bar=True)
        for texts in (
            [meaning[:LONGEST] for _, meaning in definitions],
            [f'{word}: {meaning[:LONGEST]}' for word, meaning in definitions],
        )
    )
    return np.packbits(alone + named > 0, axis=1)


published = FILE.read_bytes()
end = 4 + int.from_bytes(published[:4], 'little') * BYTES
hashes = [line.split(' ')[-1] for line in published[end:].decode().split('\n')]
known = {key: published[at : at + BYTES] for key, at in zip(hashes, range(4, end, BYTES))}
rows = [line.rstrip('\n').split('\t') for line in sys.stdin]
places = [(headword, place, hash_of(*definition)) for headword, place, *definition in rows]
new = {key: (word, meaning) for (*_, key), (*_, word, meaning) in zip(places, rows) if key not in known}
if new:
    known.update(zip(new, map(bytes, bits_of(new.values()))))
FILE.write_bytes(
    len(rows).to_bytes(4, 'little')
    + b''.join(known[key] for *_, key in places)
    + '\n'.join(map(' '.join, places)).encode()
)
print(f'{len(rows)} definitions, {len(new)} of them new, {FILE.stat().st_size} bytes')
