import { UIManager } from "@core/UIManager";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";

// Minimal mock for tweakpane already auto-mocked elsewhere if needed; provide here to avoid real DOM reliance.
jest.mock("tweakpane", () => ({
  Pane: jest.fn(() => ({
    addFolder: jest.fn(() => ({
      addBinding: jest.fn(() => ({ on: jest.fn() })),
      addButton: jest.fn(() => ({ on: jest.fn() })),
      dispose: jest.fn(),
    })),
    addBinding: jest.fn(() => ({ on: jest.fn() })),
    addButton: jest.fn(() => ({ on: jest.fn() })),
  })),
}));

describe("UIManager plugin parameter accessors", () => {
  test("getPluginParameters returns shallow copy and not live object reference", () => {
    const ui = new UIManager();
    // Setup a fake schema with two params
    const schema: any = {
      shape: {
        type: "select",
        label: "Shape",
        options: ["cube", "sphere"],
        default: "cube",
      },
      mass: { type: "number", label: "Mass", default: 1 },
    };
    ui.setupPluginParameters("rigid-body", schema);

    // Mutate internal state through test hook
    (ui as any).__test_setParameter("mass", 5);

    const params = (ui as any).getPluginParameters();
    expect(params.mass).toBe(5);

    // Mutating the returned object should NOT affect internal state
    params.mass = 999;
    const params2 = (ui as any).getPluginParameters();
    expect(params2.mass).toBe(5);
  });
});

// Legacy tower parameter migration test removed: demo scenes UI deprecated in favor of control panel provider system.
