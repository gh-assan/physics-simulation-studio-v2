import { describe, expect, it } from "@jest/globals";
import { createRegisteredPlugin } from "./helpers/solarSystemPluginTestUtils";

describe("SolarSystemPlugin - Rendering Host Integration & Visuals", () => {
  it("should manage visual lifecycle via rendering host with comprehensive validation", () => {
    const mockRenderingHost = {
      addMesh: jest.fn(),
      updateMesh: jest.fn(),
      removeMesh: jest.fn(),
      getScene: jest.fn(() => ({})),
    };

    const { plugin } = createRegisteredPlugin({
      renderingHost: mockRenderingHost,
    });

    // Initially no visuals
    expect(mockRenderingHost.addMesh).not.toHaveBeenCalled();

    // Activation creates celestial body meshes via rendering host
    plugin.setActive(true);
    expect(mockRenderingHost.addMesh).toHaveBeenCalled();

    const addMeshCalls = mockRenderingHost.addMesh.mock.calls;
    expect(addMeshCalls.length).toBeGreaterThanOrEqual(2); // sun, earth, potentially mars

    // All meshes use sphere geometry with ss- prefix
    addMeshCalls.forEach((call) => {
      const [id, position, _rotation, geometryType] = call;
      expect(id).toMatch(/^ss-/);
      expect(geometryType).toBe("sphere");
      expect(position).toHaveProperty("x");
    });

    // Deactivation removes all meshes
    plugin.setActive(false);
    expect(mockRenderingHost.removeMesh).toHaveBeenCalled();
    expect(mockRenderingHost.removeMesh.mock.calls.length).toBeGreaterThanOrEqual(2);

    // Test graceful fallback without rendering host
    const { plugin: fallbackPlugin } = createRegisteredPlugin({});
    expect(() => {
      fallbackPlugin.setActive(true);
      fallbackPlugin.setActive(false);
    }).not.toThrow();

    // Verify time scale functionality
    const timeScale = plugin.getTimeScale();
    expect(typeof timeScale).toBe("number");
  });
});
