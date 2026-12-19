import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const PROJECT_ROOT = path.resolve(__dirname, '../..');
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const ROUNDED_CLASS_REGEX = /\brounded-(?!none\b)[a-z0-9-]+/g;

function collectFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === 'playwright-report'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, exts, out);
    } else if (exts.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

describe('Auditoria Automatizada de Regras Visuais (Fase 9)', () => {
  const sourceFiles = [
    ...collectFiles(path.join(PROJECT_ROOT, 'src'), new Set(['.ts', '.tsx', '.css'])),
    ...collectFiles(path.join(PROJECT_ROOT, 'e2e'), new Set(['.ts'])),
    path.join(PROJECT_ROOT, 'index.html'),
    path.join(PROJECT_ROOT, 'README.md'),
    path.join(PROJECT_ROOT, 'tailwind.config.ts'),
  ].filter((f) => fs.existsSync(f));

  it('garante ZERO emojis em todo o código-fonte, estilos, HTML, testes e README', () => {
    const violations: string[] = [];
    for (const file of sourceFiles) {
      if (file.endsWith('visual-rules.test.ts')) continue;
      const content = fs.readFileSync(file, 'utf-8');
      if (EMOJI_REGEX.test(content)) {
        violations.push(path.relative(PROJECT_ROOT, file));
      }
    }
    expect(violations).toEqual([]);
  });

  it('garante ZERO classes Tailwind rounded-* (exceto rounded-none) nos componentes', () => {
    const violations: string[] = [];
    for (const file of sourceFiles) {
      if (!file.endsWith('.tsx') && !file.endsWith('.ts')) continue;
      if (file.endsWith('visual-rules.test.ts')) continue;
      const content = fs.readFileSync(file, 'utf-8');
      const matches = content.match(ROUNDED_CLASS_REGEX);
      if (matches && matches.length > 0) {
        violations.push(`${path.relative(PROJECT_ROOT, file)}: ${matches.join(', ')}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('garante regra global border-radius: 0 !important em global.css e borderRadius zerado no Tailwind', () => {
    const globalCss = fs.readFileSync(path.join(PROJECT_ROOT, 'src/styles/global.css'), 'utf-8');
    const tailwindCfg = fs.readFileSync(path.join(PROJECT_ROOT, 'tailwind.config.ts'), 'utf-8');

    expect(globalCss).toContain('border-radius: 0 !important');
    expect(tailwindCfg).toContain("full: '0px'");
    expect(tailwindCfg).toContain("DEFAULT: '0px'");
  });
});
