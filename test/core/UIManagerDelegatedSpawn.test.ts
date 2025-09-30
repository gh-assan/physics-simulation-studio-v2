import { UIManager } from "@core/UIManager";
import { World } from "@core/World";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";

/**
 * Task24: Ensures UIManager delegates spawn logic to creationService.createFromUIState
 * when the method is implemented, avoiding shape branching in core.
 */
describe("UIManager delegated spawn (Task24)", () => {
  it("delegates to creationService.createFromUIState when available", () => {
    const ui = new UIManager();
    const world = new World();
    ui.setWorld(world);
    const delegated = jest.fn();
    const svc: IEntityCreationService = {
      getName: () => "DelegatedCreation",
      supports: () => true,
      createPhysicsObject: jest.fn() as any,
      createFromUIState: delegated,
    };
    ui.setEntityCreationService(svc);
    // Inject parameter state directly
    (ui as any).pluginParameterState = { shape: "sphere", spawnCount: 2, radius: 0.5 };
    ui.__test_triggerSpawn();
    expect(delegated).toHaveBeenCalledTimes(1);
    expect(delegated.mock.calls[0][0].shape).toBe("sphere");
  });
});
