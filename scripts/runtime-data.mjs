import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { RUNTIME_DATA_FILES, RUNTIME_SCHEMA, validateRuntimeDataset } from '../src/engine/runtimeData.js';

export function createRuntimeAssets() {
  const files = {};
  const assets = {};
  for (const [name, filename] of Object.entries(RUNTIME_DATA_FILES)) {
    const source = readFileSync(new URL('../src/data/' + filename, import.meta.url), 'utf8');
    const parsed = JSON.parse(source);
    if (!validateRuntimeDataset(name, parsed)) throw new Error('Invalid published runtime data: ' + filename);
    const raw = JSON.stringify(parsed);
    const sha256 = createHash('sha256').update(raw).digest('hex');
    const path = name + '-' + sha256 + '.json';
    files[name] = { path, sha256 };
    assets[path] = raw;
  }
  const revision = createHash('sha256').update(JSON.stringify(files)).digest('hex');
  assets['manifest.json'] = JSON.stringify({ schemaVersion: RUNTIME_SCHEMA, revision, files });
  return assets;
}
export function runtimeDataPlugin() {
  return {
    name: 'carotlabs-runtime-data',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = req.url?.match(/^\/data\/runtime\/([a-zA-Z0-9-]+\.json)(?:\?.*)?$/);
        if (!match) return next();
        let asset;
        try { asset = createRuntimeAssets()[match[1]]; }
        catch { res.statusCode = 500; res.end('Invalid runtime data'); return; }
        if (asset == null) { res.statusCode = 404; res.end(); return; }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(asset);
      });
    },
    generateBundle() {
      for (const [name, source] of Object.entries(createRuntimeAssets()))
        this.emitFile({ type: 'asset', fileName: 'data/runtime/' + name, source });
    },
  };
}
