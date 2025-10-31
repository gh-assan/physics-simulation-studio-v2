import { Studio } from "@studio/Studio";

/**
 * Integration test: Loading screen removal
 * Reproduces migration regression where dual-mode (service mode) no longer clears the initial
 * loading message (<div class="loading">Loading Physics Simulation Studio...</div>) in #app.
 *
 * Expected Behavior (legacy mode reference): GraphicsManager (legacy) clears innerHTML of #app and mounts renderer.
 * Current Behavior (service mode): createGraphicsManagerWithServices uses RenderingContext which does not clear #app.
 * Result: Loading message persists visually / in DOM even after Studio.start() resolves.
 */
describe("Studio bootstrap loading screen removal", () => {
  beforeEach(() => {
    // Set up DOM fixture replicating index.html container
    document.body.innerHTML = `
      <div id="app">
        <div class="loading">Loading Physics Simulation Studio...</div>
      </div>`;
  });

  it("removes loading element after start (regression currently failing)", async () => {
    const studio = new Studio();
    await studio.start();
    const app = document.getElementById("app")!;
    // Legacy expectation: loading child removed
    const stillLoading = app.querySelector(".loading");
    expect(stillLoading).toBeNull(); // Fails under service mode
  });

  it("removes loading element even if physics adapter fails to load", async () => {
    // Force failure by temporarily mocking dynamic import in bootstrap to throw
    // We monkey patch global import for adapter path only.
    const originalImport = (global as any).import;
    (global as any).import = (specifier: string) => {
      if (specifier.includes("PhysicsEngineAdapter")) {
        return Promise.reject(new Error("mock failure"));
      }
      return originalImport(specifier);
    };
    const studio = new Studio();
    try {
      await studio.start();
    } catch {
      // swallow
    }
    const app = document.getElementById("app")!;
    const stillLoading = app.querySelector(".loading");
    expect(stillLoading).toBeNull();
    // Restore import
    (global as any).import = originalImport;
  });
});
