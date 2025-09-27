import { Studio } from "@studio/Studio";

/**
 * Task 15 – System API conformity (RED phase)
 * Ensures all systems override execute() and no longer define update().
 * Current implementation still uses update() methods -> this test FAILS now.
 */
describe("System Method Conformity (Task 15)", () => {
  let studio: Studio;

  beforeAll(async () => {
    studio = new Studio();
    await studio.start();
  });

  it("ALL systems expose their own execute() and no longer define update()", () => {
    const systems = studio.world.getSystems();
    const offenders: string[] = [];

    for (const sys of systems as any[]) {
      const name = sys.constructor.name;
      const hasOwnExecute =
        typeof sys.execute === "function" &&
        Object.prototype.hasOwnProperty.call(sys, "execute");
      if (!hasOwnExecute) offenders.push(`${name}:missingExecuteOwn`);
      const hasOwnUpdate = Object.prototype.hasOwnProperty.call(sys, "update");
      if (hasOwnUpdate) offenders.push(`${name}:stillHasUpdate`);
    }

    expect(offenders).toEqual([]);
  });
});
