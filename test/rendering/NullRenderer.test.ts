/**
 * Tests for NullRenderer (headless mode)
 *
 * Purpose: Ensure rendering can be tested without DOM/WebGL context
 * Prevents "Cannot access 'window'" errors in headless environments
 */

import { beforeEach, describe, expect, it } from "@jest/globals";
import { NullRenderer } from "@rendering/NullRenderer";
import { PerspectiveCamera, Scene } from "three";

describe("NullRenderer", () => {
  let renderer: NullRenderer;

  beforeEach(() => {
    renderer = new NullRenderer();
  });

  it("should construct without DOM access", () => {
    expect(renderer).toBeDefined();
    expect(renderer).toBeInstanceOf(NullRenderer);
  });

  it("should not throw when calling render", () => {
    const scene = new Scene();
    const camera = new PerspectiveCamera(75, 16 / 9, 0.1, 1000);

    expect(() => {
      renderer.render(scene, camera);
    }).not.toThrow();
  });

  it("should not throw when calling setSize", () => {
    expect(() => {
      renderer.setSize(1920, 1080);
    }).not.toThrow();
  });

  it("should not throw when calling setPixelRatio", () => {
    expect(() => {
      renderer.setPixelRatio(2);
    }).not.toThrow();
  });

  it("should provide no-op domElement getter", () => {
    const domElement = renderer.domElement;
    expect(domElement).toBeDefined();
    // Should be a minimal mock, not actual DOM
  });

  it("should return default size", () => {
    const size = renderer.getSize({ width: 0, height: 0 });
    expect(size.width).toBe(1280);
    expect(size.height).toBe(720);
  });

  it("should update size after setSize", () => {
    renderer.setSize(1920, 1080);
    const size = renderer.getSize({ width: 0, height: 0 });
    expect(size.width).toBe(1920);
    expect(size.height).toBe(1080);
  });

  it("should not throw when accessing shadowMap", () => {
    expect(() => {
      renderer.shadowMap.enabled = true;
    }).not.toThrow();
  });

  it("should not throw when setting toneMapping", () => {
    expect(() => {
      renderer.toneMapping = 5; // ACESFilmicToneMapping value
    }).not.toThrow();
  });

  it("should not throw when setting outputColorSpace", () => {
    expect(() => {
      renderer.outputColorSpace = "srgb";
    }).not.toThrow();
  });

  it("should provide dispose method", () => {
    expect(() => {
      renderer.dispose();
    }).not.toThrow();
  });

  it("should be safe to use multiple times", () => {
    const scene = new Scene();
    const camera = new PerspectiveCamera();

    renderer.render(scene, camera);
    renderer.setSize(800, 600);
    renderer.render(scene, camera);
    renderer.dispose();

    // Should not throw at any point
    expect(true).toBe(true);
  });

  it("should not require WebGL context", () => {
    // This test passes if NullRenderer constructs without window/document
    const renderer2 = new NullRenderer();
    expect(renderer2).toBeDefined();

    // Verify no WebGL context access (NullRenderer shouldn't have getContext method)
    expect((renderer2 as any).getContext).toBeUndefined();
  });
});
