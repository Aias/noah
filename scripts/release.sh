#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
version=$(bun -p "require('./package.json').version")
git fetch --quiet origin main
if [ -n "$(git status --porcelain)" ] || [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  echo 'Release from a clean checkout of origin/main.' >&2
  exit 1
fi
if [ "$(grep -m 1 '^## ' CHANGELOG.md | cut -d ' ' -f 2)" != "$version" ]; then
  echo "The first section of CHANGELOG.md must be $version, the version in package.json." >&2
  exit 1
fi
if gh release view "v$version" > /dev/null 2>&1; then
  echo "Release v$version already exists. Delete it to build it again." >&2
  exit 1
fi
bun run build:db
bun run lint:check
bun run type-check
bun run format:check
bun test
rm -rf build
mkdir -p build/release
bun run build:macos &
bun run deploy:meanings
gzip -9c src/dict.jsonl > build/release/dict.jsonl.gz
gzip -9c .next/cache/dictionary.db > build/release/dictionary.db.gz
wait $!
ditto -c -k --norsrc --noextattr --keepParent build/macos/objects/Webster1913.dictionary build/release/Webster1913.dictionary.zip
awk '/^## / { section++; next } section == 1' CHANGELOG.md | cat - scripts/release-notes.md |
  gh release create "v$version" build/release/* --draft --target "$(git rev-parse HEAD)" --title "$version" --notes-file -
