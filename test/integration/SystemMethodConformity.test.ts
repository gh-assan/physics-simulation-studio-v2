import { Studio } from '@studio/Studio';

/**
 * Task 15 – System API conformity (RED phase)
 * Ensures all systems override execute() and no longer define update().
 * Current implementation still uses update() methods -> this test FAILS now.
 */
describe('System Method Conformity (Task 15)', () => {
  let studio: Studio;

  beforeAll(async () => {
    studio = new Studio();
    await studio.start();
  });

  it('migrated systems expose own execute() (incremental one-by-one migration)', () => {
    // Incremental strategy: only assert for systems that have been migrated so far.
    // Update this list with each one-by-one migration commit; final commit will remove whitelist and require all.
  const migrated = ['ForceApplicationSystem', 'PhysicsSystem', 'MetricsSamplerSystem', 'RigidBodyDebugSystem', 'InputSystem'];
    const systems = studio.world.getSystems();
    const offenders: string[] = [];
    for (const sys of systems as any[]) {
      const name = sys.constructor.name;
      if (!migrated.includes(name)) continue; // not migrated yet
      const hasExecuteOwn = typeof sys.execute === 'function' && Object.prototype.hasOwnProperty.call(sys, 'execute');
      if (!hasExecuteOwn) offenders.push(name + ':missingExecuteOwn');
      const hasOwnUpdate = Object.prototype.hasOwnProperty.call(sys, 'update');
      if (hasOwnUpdate) offenders.push(name + ':stillHasUpdate');
    }
    expect(offenders).toEqual([]);
  });
});
