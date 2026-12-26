#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
version=$(date +%Y.%m.%d)
git fetch --quiet origin main
if [ -n "$(git status --porcelain)" ] || [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  echo 'Release from a clean checkout of origin/main.' >&2
  exit 1
fi
if gh release view "$version" > /dev/null 2>&1; then
  echo "Release $version already exists. Delete it to build it again." >&2
  exit 1
fi
bun run build:db
bun run lint:check
bun run type-check
bun run format:check
rm -rf build
bun run build:macos
bun test
mkdir build/release
ditto -c -k --norsrc --noextattr --keepParent build/macos/objects/Webster1913.dictionary build/release/Webster1913.dictionary.zip
gzip -9c src/dict.jsonl > build/release/dict.jsonl.gz
gzip -9c .next/cache/dictionary.db > build/release/dictionary.db.gz
gh release create "$version" build/release/* --draft --target "$(git rev-parse HEAD)" --title "$version" --notes-file scripts/release-notes.md
