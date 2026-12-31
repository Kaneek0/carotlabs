#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/skill_meta.json');
const LOCAL_FALLBACK_PATH = path.resolve(__dirname, '../data/raw/skills_all.json');

const UMATOOLS_SKILLS_URLS = [
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/skills_all.json',
];
const TIMEOUT_MS = 15000;

import { buildSkillMetadata } from '../src/engine/buildSkillMetadata.js';

async function fetchSkillsAll() {
  for (const url of UMATOOLS_SKILLS_URLS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) {
        const json = await res.json();
        return { data: json, source: url };
      }
    } catch {
      // Tenta fallback local
    } finally {
      clearTimeout(timer);
    }
  }

  if (fs.existsSync(LOCAL_FALLBACK_PATH)) {
    console.warn(
      `[build-skill-meta] Não foi possível baixar skills_all.json do UmaTools. Usando arquivo local em ${LOCAL_FALLBACK_PATH}.`
    );
    const raw = JSON.parse(fs.readFileSync(LOCAL_FALLBACK_PATH, 'utf8'));
    return { data: raw, source: 'data/raw/skills_all.json' };
  }

  throw new Error(
    'Não foi possível obter skills_all.json do UmaTools e nenhum arquivo local foi encontrado em data/raw/skills_all.json.'
  );
}

async function main() {
  const { data: rawSkills, source } = await fetchSkillsAll();
  const output = buildSkillMetadata(rawSkills, source);
  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(
    `[build-skill-meta] Gerado ${path.relative(process.cwd(), OUTPUT_PATH)} com ${output.meta.skillCount} skills (${output.meta.nameIndexCount} nomes indexados) a partir de ${source}.`
  );
}

main().catch((err) => {
  console.error('[build-skill-meta] Erro:', err.message);
  process.exit(1);
});
