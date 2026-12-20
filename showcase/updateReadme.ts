import fs from 'node:fs';
import path from 'node:path';
import type { ShowcaseManifest } from './types.ts';

const START_MARKER = '<!-- SHOWCASE:START -->';
const END_MARKER = '<!-- SHOWCASE:END -->';

export function buildShowcaseMarkdown(manifest: ShowcaseManifest): string {
  const heroItem = manifest.items.find((i) => i.hero) || manifest.items[0];
  const otherItems = manifest.items.filter((i) => i.id !== heroItem?.id);

  const lines: string[] = [START_MARKER, ''];

  if (heroItem) {
    lines.push(`![${heroItem.title}](${heroItem.file})`);
    lines.push(`*${heroItem.caption}*`);
    lines.push('');
  }

  lines.push('## Showcase & UI Overview');
  lines.push('');
  lines.push(
    '> Auto-generated via `npm run showcase` against an isolated SQLite database. Every state below is captured deterministically for both documentation and visual UI review.'
  );
  lines.push('');

  for (const item of otherItems) {
    lines.push(`### ${item.title} *(${item.category})*`);
    lines.push('');
    lines.push(item.caption);
    lines.push('');
    lines.push(`![${item.title}](${item.file})`);
    lines.push('');
  }

  lines.push(END_MARKER);
  return lines.join('\n');
}

export function updateReadmeWithShowcase(
  readmePath: string,
  manifest: ShowcaseManifest
): void {
  const current = fs.readFileSync(readmePath, 'utf8');
  const generatedBlock = buildShowcaseMarkdown(manifest);

  const startIdx = current.indexOf(START_MARKER);
  const endIdx = current.indexOf(END_MARKER);

  let updated: string;
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    updated =
      current.slice(0, startIdx) +
      generatedBlock +
      current.slice(endIdx + END_MARKER.length);
  } else {
    // Fallback: append after first heading paragraph
    updated = `${current.trimEnd()}\n\n${generatedBlock}\n`;
  }

  fs.writeFileSync(readmePath, updated, 'utf8');
}

// Allow running standalone: `tsx showcase/updateReadme.ts`
if (process.argv[1] && path.basename(process.argv[1]).startsWith('updateReadme')) {
  const root = process.cwd();
  const manifestPath = path.join(root, 'docs', 'showcase', 'manifest.json');
  const readmePath = path.join(root, 'README.md');
  const manifest = JSON.parse(
    fs.readFileSync(manifestPath, 'utf8')
  ) as ShowcaseManifest;
  updateReadmeWithShowcase(readmePath, manifest);
  console.log('[Showcase] README.md updated from manifest.json');
}
