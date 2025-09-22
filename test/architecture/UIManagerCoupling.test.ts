import * as fs from 'fs';
import * as path from 'path';

/**
 * Phase 2 Architecture Guard (expected to FAIL initially):
 * UIManager must not directly import or reference simulation component classes.
 * After refactor, UIManager will rely on plugin-provided creation services instead.
 */

describe('Architecture / UIManager decoupling (Phase 2)', () => {
  const file = path.resolve(__dirname, '../../src/core/UIManager.ts');
  const content = fs.readFileSync(file, 'utf8');

  test('UIManager should not import Position/Rotation/PhysicsBody (delegated to creation service)', () => {
    const forbiddenImports = /(Position|Rotation|PhysicsBody)/;
    expect(forbiddenImports.test(content)).toBe(false);
  });

  test('UIManager should not call new Entity directly (delegated to creation service)', () => {
    const entityCtor = /new Entity\s*\(/;
    expect(content.match(entityCtor)).toBeNull();
  });
});
