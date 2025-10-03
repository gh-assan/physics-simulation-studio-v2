import { World as ECSWorld } from "@core/World";
import { __setSolarSystemSceneBuilderContext, SolarSystemSceneBuilder } from "../SolarSystemSceneBuilder";
import { SolarSystemEntityCreationService } from "../services/SolarSystemEntityCreationService";

describe("SolarSystemSceneBuilder (Phase 3 ECS)", () => {
  let sceneBuilder: SolarSystemSceneBuilder;
  let mockWorld: jest.Mocked<ECSWorld>;
  let mockEntityCreationService: jest.Mocked<SolarSystemEntityCreationService>;

  beforeEach(() => {
    // Mock ECS world
    mockWorld = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
    } as any;

    // Mock entity creation service
    mockEntityCreationService = {
      createBasicSolarSystem: jest.fn().mockReturnValue([{ id: "sun" }, { id: "earth" }, { id: "mars" }]),
    } as any;

    sceneBuilder = new SolarSystemSceneBuilder();

    // Set up the context for the ECS scene builder
    __setSolarSystemSceneBuilderContext({
      world: mockWorld,
      entityCreationService: mockEntityCreationService,
    });
  });

  it("should be available and properly initialized", () => {
    expect(sceneBuilder).toBeDefined();
    expect(sceneBuilder).toBeInstanceOf(SolarSystemSceneBuilder);
  });

  it("should support solar system scenes", () => {
    expect(sceneBuilder.canBuildScene("solar-system")).toBe(true);
    expect(sceneBuilder.canBuildScene("solar-system-default")).toBe(true);
    expect(sceneBuilder.canBuildScene("tower")).toBe(false);
  });

  it("should build solar system scene successfully using ECS entities", async () => {
    const result = await sceneBuilder.buildScene("solar-system", {});

    expect(result?.success).toBe(true);
    expect(result?.entityCount).toBe(3); // sun, earth, mars
    expect(result?.message).toContain("Solar system created with 3 celestial bodies");

    // Should have called the entity creation service
    expect(mockEntityCreationService.createBasicSolarSystem).toHaveBeenCalledTimes(1);

    // Should have added entities to the world
    expect(mockWorld.addEntity).toHaveBeenCalledTimes(3);
  });

  it("should handle ECS entity creation properly", async () => {
    await sceneBuilder.buildScene("solar-system", {});

    // Verify entities were created and added to world
    expect(mockEntityCreationService.createBasicSolarSystem).toHaveBeenCalled();
    expect(mockWorld.addEntity).toHaveBeenCalledWith({ id: "sun" });
    expect(mockWorld.addEntity).toHaveBeenCalledWith({ id: "earth" });
    expect(mockWorld.addEntity).toHaveBeenCalledWith({ id: "mars" });
  });

  it("should return error for unsupported scenes", async () => {
    const result = await sceneBuilder?.buildScene("unsupported-scene", {});

    expect(result?.success).toBe(false);
    expect(result?.entityCount).toBe(0);
    expect(result?.message).toBe("Unsupported scene");
  });
});
