import * as fs from 'fs';
import * as path from 'path';

/**
 * Ensures BrowserPluginManifestLoader does not import Node-only modules (fs, path).
 */

describe('Architecture: BrowserPluginManifestLoader has no Node deps', () => {
  it('contains no fs/path imports', () => {
    const projectRoot = path.resolve(__dirname, '../..');
    const file = path.join(projectRoot, 'src', 'infrastructure', 'BrowserPluginManifestLoader.ts');
    if (!fs.existsSync(file)) {
      // Intentional failure until implementation is added
      throw new Error('BrowserPluginManifestLoader.ts not yet implemented');
    }
    const content = fs.readFileSync(file, 'utf8');
    if (/from\s+['"]fs['"]/g.test(content) || /from\s+['"]path['"]/g.test(content)) {
      throw new Error('BrowserPluginManifestLoader must not import fs or path');
    }
  });
});
