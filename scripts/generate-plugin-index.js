#!/usr/bin/env node
/**
 * Static Plugin Index Generator
 * Scans src/plugins/* (excluding __generated__ and test/helper folders) and produces
 * a deterministic descriptor file with plugin factories.
 *
 * Hard constraints enforced:
 * - Duplicate IDs fail.
 * - Missing entry file fails.
 * - Missing exportName fails.
 * - Deterministic alphabetical ordering by id.
 * - Idempotent output (no rewrite if unchanged).
 */
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const pluginsRoot = path.join(projectRoot, 'src', 'plugins');
const generatedDir = path.join(pluginsRoot, '__generated__');
const outputFile = path.join(generatedDir, 'plugin-descriptors.ts');

function titleCase(id) {
  return id.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function pascalCase(id) {
  return id
    .split(/[-_]/)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function readManifest(dir) {
  const manifestNames = ['manifest.json', 'plugin.json'];
  for (const name of manifestNames) {
    const full = path.join(dir, name);
    if (fs.existsSync(full)) {
      try {
        return JSON.parse(fs.readFileSync(full, 'utf8'));
      } catch (e) {
        throw new Error(`Invalid JSON in ${full}: ${e.message}`);
      }
    }
  }
  return null;
}

function discoverPlugins() {
  if (!fs.existsSync(pluginsRoot)) return [];
  const entries = fs.readdirSync(pluginsRoot, { withFileTypes: true });
  const plugins = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const name = ent.name;
    if (name === '__generated__') continue;
    if (name.startsWith('_')) continue; // allow underscore folders for helpers
    const absDir = path.join(pluginsRoot, name);
    // Skip typical test or support folders
    if (/__tests__/i.test(name)) continue;

    const manifest = readManifest(absDir) || {};
    const id = manifest.id || name; // use folder name if id not specified
    const exportName = manifest.exportName || (pascalCase(name) + 'Plugin');
    const displayName = manifest.displayName || titleCase(name.replace(/-plugin$/, ''));
    let mainRel = manifest.main || 'index.ts';
    // Normalize cases where manifest incorrectly provides a project-relative path (e.g., './src/plugins/x/index.ts')
    if (mainRel.startsWith('./src/plugins/')) {
      const parts = mainRel.split('/');
      // Expect pattern ./src/plugins/<folder>/... -> slice until folder name segment
      const folderIndex = parts.indexOf(name);
      if (folderIndex !== -1) {
        mainRel = parts.slice(folderIndex + 1).join('/') || 'index.ts';
      }
    }
    const entryTs = path.join(absDir, mainRel);
    const entryJs = entryTs.replace(/\.ts$/, '.js');
    if (!fs.existsSync(entryTs) && !fs.existsSync(entryJs)) {
      throw new Error(`Plugin '${id}' missing entry file: ${mainRel}`);
    }
    plugins.push({ id, folder: name, exportName, displayName, main: mainRel });
  }
  return plugins;
}

function validate(plugins) {
  const ids = new Set();
  for (const p of plugins) {
    if (ids.has(p.id)) {
      throw new Error(`Duplicate plugin id detected: '${p.id}'`);
    }
    ids.add(p.id);
    if (!p.exportName) throw new Error(`Plugin '${p.id}' missing exportName`);
  }
}

function generateSource(descriptors) {
  // Produce deterministic, Biome-aligned import ordering: interface first, then plugins
  const pluginImportLines = descriptors
    .map(d => `import { ${d.exportName} } from "@plugins/${d.folder}";`);
  const imports = [`import { IPluginDescriptor } from "@interfaces/IPluginDescriptor";`, ...pluginImportLines].join('\n');
  const body = descriptors
  .map(d => `  {\n    id: "${d.id}",\n    displayName: "${d.displayName.replace(/"/g, '\\"')}",\n    exportName: "${d.exportName}",\n    factory: ({ physicsEngine, world }) =>\n      new ${d.exportName}(physicsEngine, world) as any,\n  },`)
    .join('\n');
  return `/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY\n   Run: npm run gen:plugins\n   Deterministic output: alphabetical by id.\n*/\n${imports}\n\nexport const GENERATED_PLUGINS: IPluginDescriptor[] = [\n${body}\n];\n`;
}

function main() {
  const plugins = discoverPlugins();
  plugins.sort((a, b) => a.id.localeCompare(b.id));
  validate(plugins);

  if (!fs.existsSync(generatedDir)) fs.mkdirSync(generatedDir, { recursive: true });
  const source = generateSource(plugins);
  const existing = fs.existsSync(outputFile) ? fs.readFileSync(outputFile, 'utf8') : null;
  if (existing !== source) {
    fs.writeFileSync(outputFile, source, 'utf8');
    // eslint-disable-next-line no-console
    console.log(`Generated ${outputFile} with ${plugins.length} plugin(s).`);
  } else {
    // eslint-disable-next-line no-console
    console.log('Static plugin descriptor file up-to-date.');
  }
}

try {
  main();
} catch (e) {
  // eslint-disable-next-line no-console
  console.error('[gen:plugins] Failed:', e.message);
  process.exit(1);
}
