import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ownershipSignature } from '../dictionary-audit/conservation';
import { parseEntry } from '../parse-entry.ts';
import { PACKETS, flatten, gcideText, loose, readJson, readPacketEntries } from './lib.ts';
import { locate } from './locate.ts';

const MAX_DISTANCE = 8;

interface Finding {
  key: string;
  old: string;
  new: string;
  reason: string;
}

function isFinding(value: unknown): value is Finding {
  return (
    typeof value === 'object' &&
    value !== null &&
    'key' in value &&
    'old' in value &&
    'new' in value &&
    typeof value.key === 'string' &&
    typeof value.old === 'string' &&
    typeof value.new === 'string'
  );
}

function readFindings(file: string): Finding[] {
  const parsed = readJson(file);
  const list: unknown =
    typeof parsed === 'object' && parsed !== null && 'findings' in parsed
      ? parsed.findings
      : parsed;
  if (!Array.isArray(list)) throw new Error(`${file}: expected {findings: [...]}`);
  return list.map((item: unknown, index) => {
    if (!isFinding(item)) throw new Error(`${file}: finding ${index} needs key, old, new`);
    return {
      key: item.key,
      old: item.old,
      new: item.new,
      reason: 'reason' in item && typeof item.reason === 'string' ? item.reason : '',
    };
  });
}

export interface Item {
  id: string;
  key: string;
  status: 'accepted' | 'hold' | 'rejected';
  old: string;
  new: string;
  rawStart?: number;
  rawEnd?: number;
  rawOld?: string;
  rawNew?: string;
  container?: string;
  distance?: number;
  gcide?: 'confirmed' | 'shared' | 'both' | 'neither' | 'no-entry';
  wordSwap?: boolean;
  gcideSnippet?: string;
  reason: string;
  problems: string[];
}

export function isItem(value: unknown): value is Item {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'key' in value &&
    'status' in value &&
    'problems' in value
  );
}

function snippet(text: string, needle: string): string | undefined {
  const words = loose(needle).split(' ');
  for (const probe of [words.slice(0, 3).join(' '), words.slice(-3).join(' '), words[0]]) {
    const at = probe ? text.indexOf(probe) : -1;
    if (at >= 0) return `…${text.slice(Math.max(0, at - 120), at + probe.length + 120)}…`;
  }
  return undefined;
}

export function applyItems(html: string, items: Item[]): { html: string; failed?: Item } {
  const ordered = [...items].sort((a, b) => (b.rawStart ?? 0) - (a.rawStart ?? 0));
  let result = html;
  let floor = Number.POSITIVE_INFINITY;
  for (const item of ordered) {
    if (
      item.rawStart === undefined ||
      item.rawEnd === undefined ||
      item.rawOld === undefined ||
      item.rawNew === undefined
    )
      return { html, failed: item };
    if (item.rawEnd > floor || result.slice(item.rawStart, item.rawEnd) !== item.rawOld)
      return { html, failed: item };
    result = result.slice(0, item.rawStart) + item.rawNew + result.slice(item.rawEnd);
    floor = item.rawStart;
  }
  return { html: result };
}

export function validatePacket(packet: string): {
  items: Item[];
  newRawByKey: Record<string, { oldSha256: string; newRaw: string }>;
} {
  const dir = join(PACKETS, packet);
  const entries = readPacketEntries(packet);
  const findings = readFindings(join(dir, 'findings.json'));
  const seen = new Set<string>();
  const items: Item[] = findings.map((finding, index) => {
    const item: Item = {
      id: `${packet}:${index}`,
      key: finding.key,
      status: 'rejected',
      old: finding.old,
      new: finding.new,
      reason: finding.reason,
      problems: [],
    };
    const entry = entries.get(finding.key);
    if (!entry) return { ...item, problems: ['unknown-key'] };
    if (finding.old === finding.new) return { ...item, problems: ['old-equals-new'] };
    if (/[<>]/.test(finding.new)) return { ...item, problems: ['markup-in-new'] };
    if (finding.old.includes('\uFFFD')) return { ...item, problems: ['replacement-char'] };
    const signature = `${finding.key}\u0000${finding.old}`;
    if (seen.has(signature)) return { ...item, problems: ['duplicate-finding'] };
    seen.add(signature);
    const located = locate(entry, flatten(entry.html), finding.old, finding.new);
    if ('problem' in located)
      return { ...item, container: located.container, problems: [located.problem] };
    const witness = gcideText(entry.gcideKey ?? entry.key);
    let gcide: Item['gcide'] = 'no-entry';
    let gcideSnippet: string | undefined;
    if (witness !== undefined) {
      const text = loose(witness);
      const hasOld = text.includes(loose(located.probeOld));
      const hasNew = text.includes(loose(located.probeNew));
      gcide = hasOld && hasNew ? 'both' : hasNew ? 'confirmed' : hasOld ? 'shared' : 'neither';
      if (gcide === 'neither') gcideSnippet = snippet(text, located.probeOld);
    }
    const holds: string[] = [];
    if (located.distance > MAX_DISTANCE && !located.duplicate)
      holds.push(`large-edit(${located.distance})`);
    if (gcide === 'neither') holds.push('gcide-neither');
    if (located.insertion && gcide !== 'confirmed') holds.push('insertion');
    if (located.boundary) holds.push('boundary-insertion');
    if (located.edgePunctuation) holds.push('edge-punctuation');
    const {
      probeOld: _probeOld,
      probeNew: _probeNew,
      duplicate: _duplicate,
      insertion: _insertion,
      boundary: _boundary,
      edgePunctuation: _edgePunctuation,
      ...fields
    } = located;
    return {
      ...item,
      ...fields,
      status: holds.length ? 'hold' : 'accepted',
      gcide,
      gcideSnippet,
      problems: holds,
    };
  });

  const newRawByKey: Record<string, { oldSha256: string; newRaw: string }> = {};
  const byKey = new Map<string, Item[]>();
  for (const item of items)
    if (item.status === 'accepted') byKey.set(item.key, [...(byKey.get(item.key) ?? []), item]);
  for (const [key, group] of byKey) {
    const entry = entries.get(key);
    if (!entry) continue;
    let applied = applyItems(entry.html, group);
    while (applied.failed) {
      applied.failed.status = 'hold';
      applied.failed.problems.push('overlap');
      applied = applyItems(
        entry.html,
        group.filter((item) => item.status === 'accepted')
      );
    }
    const accepted = group.filter((item) => item.status === 'accepted');
    if (!accepted.length) continue;
    try {
      if (
        JSON.stringify(ownershipSignature(parseEntry(key, entry.html))) !==
        JSON.stringify(ownershipSignature(parseEntry(key, applied.html)))
      )
        throw new Error('structure-changed');
      newRawByKey[key] = { oldSha256: entry.sha256, newRaw: applied.html };
    } catch (error) {
      for (const item of accepted) {
        item.status = 'hold';
        item.problems.push(error instanceof Error ? error.message : 'parse-failed');
      }
    }
  }
  return { items, newRawByKey };
}

function manifestMarkdown(packet: string, items: Item[]): string {
  const counts = { accepted: 0, hold: 0, rejected: 0 };
  for (const item of items) counts[item.status]++;
  const section = (status: Item['status']): string =>
    items
      .filter((item) => item.status === status)
      .map((item) => {
        const meta = [
          item.gcide ? `gcide: ${item.gcide}` : '',
          item.distance === undefined ? '' : `distance: ${item.distance}`,
          item.container ? `in: ${item.container}` : '',
          ...item.problems,
        ]
          .filter(Boolean)
          .join(' · ');
        const lines = [
          `### ${item.id} ${item.key}`,
          meta,
          `- ${item.old}`,
          `+ ${item.new}`,
          item.rawOld === undefined
            ? ''
            : `raw: ${JSON.stringify(item.rawOld)} → ${JSON.stringify(item.rawNew)}`,
          item.reason ? `reason: ${item.reason}` : '',
        ];
        if (item.gcideSnippet) lines.push(`GCIDE: ${item.gcideSnippet}`);
        return lines.filter(Boolean).join('\n');
      })
      .join('\n\n');
  return `# ${packet} manifest — accepted ${counts.accepted}, hold ${counts.hold}, rejected ${counts.rejected}\n\n## accepted\n\n${section('accepted')}\n\n## hold\n\n${section('hold')}\n\n## rejected\n\n${section('rejected')}\n`;
}

if (import.meta.main) {
  const packet = process.argv[2];
  if (!packet || !existsSync(join(PACKETS, packet, 'findings.json')))
    throw new Error(
      'usage: bun scripts/quick-wins/validate.ts <packet> (needs .cache/quick-wins/packets/<packet>/findings.json)'
    );
  const { items, newRawByKey } = validatePacket(packet);
  const counts = { accepted: 0, hold: 0, rejected: 0 };
  for (const item of items) counts[item.status]++;
  writeFileSync(
    join(PACKETS, packet, 'manifest.json'),
    `${JSON.stringify({ packet, counts, items, newRawByKey }, null, 2)}\n`
  );
  writeFileSync(join(PACKETS, packet, 'manifest.md'), manifestMarkdown(packet, items));
  console.log(
    JSON.stringify(
      {
        packet,
        ...counts,
        problems: items
          .filter((item) => item.status !== 'accepted')
          .map((item) => `${item.id} ${item.key}: ${item.problems.join(',')}`),
      },
      null,
      2
    )
  );
}
