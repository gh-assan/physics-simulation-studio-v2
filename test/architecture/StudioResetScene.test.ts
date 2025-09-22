import * as fs from 'fs';
import * as path from 'path';

/** Architecture guard: Studio.resetScene should not use (as any) world hacks */

describe('Architecture / Studio resetScene', () => {
  const studioPath = path.resolve(__dirname, '../../src/studio/Studio.ts');
  const content = fs.readFileSync(studioPath, 'utf8');

  test('resetScene does not contain (this.world as any)', () => {
    const pattern = /this\.world as any/;
    expect(pattern.test(content)).toBe(false);
  });
});
