import { EVT_RUNTIME_SCENE_RESET } from "@core/runtimeEvents";
import { Studio } from "@studio/Studio";

describe("Studio.resetScene functionality", () => {
  it("clears the world and resets the scene", () => {
    const studio = new Studio();

    // Spy on world.clear
    const worldClearSpy = jest.spyOn(studio.world, "clear");

    // Reset scene
    studio.resetScene();

    // Verify world was cleared
    expect(worldClearSpy).toHaveBeenCalled();

    // Verify scene reset event was published
    const eventSpy = jest.fn();
    studio.eventBus.subscribe(EVT_RUNTIME_SCENE_RESET, eventSpy);
    studio.resetScene();
    expect(eventSpy).toHaveBeenCalled();
  });

  it("handles errors gracefully during reset", () => {
    const studio = new Studio();

    // Make world.clear throw
    jest.spyOn(studio.world, "clear").mockImplementation(() => {
      throw new Error("Test error");
    });

    // Should not throw - errors are logged
    expect(() => studio.resetScene()).not.toThrow();
  });
});
