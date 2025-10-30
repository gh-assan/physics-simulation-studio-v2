/**
 * Tests for Three.js version-controlled shim
 *
 * Purpose: Ensure Three.js is only imported through our controlled re-export
 * to enable future version management and potential swaps
 */

import { describe, expect, it } from "@jest/globals";

describe("Three.js Shim", () => {
  it("should re-export core Three.js classes", async () => {
    const threeModule = await import("@rendering/three/index");

    // Core classes that plugins will need
    expect(threeModule.Scene).toBeDefined();
    expect(threeModule.PerspectiveCamera).toBeDefined();
    expect(threeModule.WebGLRenderer).toBeDefined();
    expect(threeModule.Mesh).toBeDefined();
    expect(threeModule.BoxGeometry).toBeDefined();
    expect(threeModule.SphereGeometry).toBeDefined();
    expect(threeModule.CylinderGeometry).toBeDefined();
    expect(threeModule.BufferGeometry).toBeDefined();
    expect(threeModule.MeshLambertMaterial).toBeDefined();
    expect(threeModule.MeshBasicMaterial).toBeDefined();
    expect(threeModule.MeshStandardMaterial).toBeDefined();
    expect(threeModule.MeshPhysicalMaterial).toBeDefined();
    expect(threeModule.Vector3).toBeDefined();
    expect(threeModule.Quaternion).toBeDefined();
    expect(threeModule.Euler).toBeDefined();
    expect(threeModule.Color).toBeDefined();
  });

  it("should re-export lighting classes", async () => {
    const threeModule = await import("@rendering/three/index");

    expect(threeModule.DirectionalLight).toBeDefined();
    expect(threeModule.AmbientLight).toBeDefined();
    expect(threeModule.HemisphereLight).toBeDefined();
    expect(threeModule.PointLight).toBeDefined();
  });

  it("should re-export helper classes", async () => {
    const threeModule = await import("@rendering/three/index");

    expect(threeModule.GridHelper).toBeDefined();
    expect(threeModule.AxesHelper).toBeDefined();
  });

  it("should re-export line classes", async () => {
    const threeModule = await import("@rendering/three/index");

    expect(threeModule.Line).toBeDefined();
    expect(threeModule.LineBasicMaterial).toBeDefined();
  });

  it("should re-export controls", async () => {
    const threeModule = await import("@rendering/three/index");

    expect(threeModule.OrbitControls).toBeDefined();
  });

  it("should re-export constants", async () => {
    const threeModule = await import("@rendering/three/index");

    expect(threeModule.ACESFilmicToneMapping).toBeDefined();
    expect(threeModule.SRGBColorSpace).toBeDefined();
    expect(threeModule.PCFSoftShadowMap).toBeDefined();
  });

  it("should provide version information", async () => {
    const threeModule = await import("@rendering/three/index");

    // THREE has a REVISION property
    expect(threeModule).toHaveProperty("REVISION");
  });
});
