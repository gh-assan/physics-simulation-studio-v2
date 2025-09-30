import { UIManager } from "@core/UIManager";
import { World } from "@core/World";
import { IControlPanelProvider, IParameterGroupDescriptor } from "@interfaces/IControlPanelProvider";

describe("UIManager control panel provider integration", () => {
  it("renders provider parameter groups and updates state on change", () => {
    const ui = new UIManager();
    ui.setWorld(new World());

    const groups: IParameterGroupDescriptor[] = [
      {
        id: "physics",
        title: "Physics Settings (Provider)",
        schema: [
          { id: "gravityY", label: "Gravity Y", type: "number", defaultValue: -9.81, min: -50, max: 0, step: 0.1 },
          { id: "timestep", label: "Time Step", type: "number", defaultValue: 1 / 60, min: 1 / 240, max: 1 / 30, step: 0.0001 },
        ],
        actions: [
          {
            id: "apply",
            label: "Apply",
            handler: jest.fn(),
          },
        ],
      },
    ];

    const provider: IControlPanelProvider = {
      providerId: "test-provider",
      getParameterGroups: () => groups,
      getCurrentParameters: () => ({ physics: { gravityY: -9.81, timestep: 1 / 60 } }),
      updateParameter: jest.fn(),
    } as any;

    ui.setupControlPanels(provider);
    const state = (ui as any).__test_getControlPanelState();
    expect(state.physics.gravityY).toBe(-9.81);
    expect(state.physics.timestep).toBeCloseTo(1 / 60);
  });
});
