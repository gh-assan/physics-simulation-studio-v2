import * as fs from 'fs';
import * as path from 'path';

describe('Architecture: Studio should not directly instantiate Raycaster (moved to InteractionSystem)', () => {
  it('Studio.ts contains no new (THREE as any).Raycaster after extraction', () => {
    const studioPath = path.resolve(__dirname, '../../src/studio/Studio.ts');
    const content = fs.readFileSync(studioPath, 'utf8');
    const raycasterPattern = /new \(THREE as any\)\.Raycaster/;
    // This will initially fail until we refactor
    if (raycasterPattern.test(content)) {
      throw new Error('Raycaster instantiation still present in Studio.ts – extract to InteractionSystem.');
    }
  });
});
