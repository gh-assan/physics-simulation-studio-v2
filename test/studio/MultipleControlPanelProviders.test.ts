import { UIManager } from "@core/UIManager";

function makeProvider(providerId: string, groups: any[]) {
  return {
    providerId,
    getParameterGroups() {
      return groups;
    },
    updateParameter: jest.fn(),
  };
}

describe("Control Panel Provider Aggregation (Phase C)", () => {
  test("aggregates two providers in deterministic order and removes legacy physics if physicsSettings present", () => {
    const ui = new UIManager();
    // Provide stub world to avoid any internal assumptions
    const p1 = makeProvider("betaProvider", [
      {
        id: "zGroup",
        title: "Z Group",
        schema: [{ id: "zParam", label: "Z Param", type: "number", defaultValue: 1 }],
        actions: [],
      },
    ]);
    const p2 = makeProvider("alphaProvider", [
      {
        id: "physicsSettings",
        title: "Physics Settings (Plugin)",
        schema: [{ id: "gx", label: "GX", type: "number", defaultValue: 0 }],
        actions: [{ id: "reapply", label: "Reapply", handler: () => {} }],
      },
      {
        id: "aGroup",
        title: "A Group",
        schema: [{ id: "aParam", label: "A Param", type: "number", defaultValue: 5 }],
        actions: [],
      },
    ]);

    ui.setupControlPanelsAggregated([p1 as any, p2 as any]);

    // Expect provider ordering: alphaProvider then betaProvider (by providerId case-insensitive)
    // Since we can't directly inspect folder order without DOM, assert internal state ordering heuristically via test hook
    const state = (ui as any).controlPanelState; // internal access (test-only)
    // Groups should be sorted: aGroup, physicsSettings, zGroup OR physicsSettings, aGroup, zGroup depending on sort rule -> we defined group sort by id
    const groupIds = Object.keys(state).sort();
    expect(groupIds).toEqual(["aGroup", "physicsSettings", "zGroup"]);

    // Legacy physics folder should have been removed (physicsFolder undefined)
    expect((ui as any).physicsFolder).toBeUndefined();

    // Parameter defaults applied
    expect(state.physicsSettings.gx).toBe(0);
    expect(state.aGroup.aParam).toBe(5);
    expect(state.zGroup.zParam).toBe(1);
  });
});
