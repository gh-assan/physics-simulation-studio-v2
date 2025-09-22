import * as fs from 'fs';
import * as path from 'path';

describe('Architecture: Studio should not directly instantiate Raycaster (construction lives only in InteractionSystem.createWithThree)', () => {
  it('Studio.ts does not contain direct THREE.Raycaster construction pattern', () => {
    const studioPath = path.resolve(__dirname, '../../src/studio/Studio.ts');
    const content = fs.readFileSync(studioPath, 'utf8');
    const raycasterPattern = /new \(THREE as any\)\.Raycaster/;
    expect(raycasterPattern.test(content)).toBe(false);
  });
});
