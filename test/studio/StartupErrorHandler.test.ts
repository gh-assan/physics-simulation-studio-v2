import { StartupErrorHandler } from "@studio/StartupErrorHandler";

describe("StartupErrorHandler", () => {
  let handler: StartupErrorHandler;
  let appElement: HTMLElement;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="app">
        <div class="loading">Loading...</div>
      </div>
    `;

    handler = new StartupErrorHandler();
    appElement = document.getElementById("app")!;
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  describe("updateLoadingMessage", () => {
    it("updates loading text", () => {
      handler.updateLoadingMessage("Initializing physics...");
      const loading = document.querySelector(".loading");
      expect(loading?.textContent).toBe("Initializing physics...");
    });

    it("handles missing loading element gracefully", () => {
      document.querySelector(".loading")?.remove();
      expect(() => {
        handler.updateLoadingMessage("Test");
      }).not.toThrow();
    });
  });

  describe("showSuccess", () => {
    it("removes loading screen", () => {
      handler.showSuccess();
      const loading = document.querySelector(".loading");
      expect(loading).toBeNull();
    });

    it("handles missing loading element gracefully", () => {
      document.querySelector(".loading")?.remove();
      expect(() => {
        handler.showSuccess();
      }).not.toThrow();
    });
  });

  describe("showError", () => {
    it("displays error message", () => {
      const error = new Error("Test error");
      handler.showError(error);

      expect(appElement.innerHTML).toContain("Failed to Start Application");
      expect(appElement.innerHTML).toContain("Test error");
    });

    it("displays error phase", () => {
      const error = new Error("Test error");
      handler.showError(error, { phase: "Plugin Loading" });

      expect(appElement.innerHTML).toContain("During: Plugin Loading");
    });

    it("displays technical details", () => {
      const error = new Error("Test error");
      handler.showError(error, {
        details: ["Detail 1", "Detail 2"],
      });

      expect(appElement.innerHTML).toContain("Technical Details");
      expect(appElement.innerHTML).toContain("Detail 1");
      expect(appElement.innerHTML).toContain("Detail 2");
    });

    it("shows retry button by default", () => {
      const error = new Error("Test error");
      handler.showError(error);

      expect(appElement.innerHTML).toContain("Retry");
      expect(appElement.innerHTML).toContain('class="retry-btn"');
    });

    it("hides retry button when canRetry is false", () => {
      const error = new Error("Test error");
      handler.showError(error, { canRetry: false });

      expect(appElement.innerHTML).not.toContain("retry-btn");
    });

    it("escapes HTML in error messages", () => {
      const error = new Error('<script>alert("xss")</script>');
      handler.showError(error);

      expect(appElement.innerHTML).toContain("&lt;script&gt;");
      expect(appElement.innerHTML).not.toContain("<script>alert");
    });

    it("escapes HTML in phase", () => {
      const error = new Error("Test");
      handler.showError(error, { phase: '<img src=x onerror="alert(1)">' });

      expect(appElement.innerHTML).toContain("&lt;img");
      expect(appElement.innerHTML).not.toContain("<img src=x");
    });

    it("escapes HTML in details", () => {
      const error = new Error("Test");
      handler.showError(error, {
        details: ['<script>alert("xss")</script>'],
      });

      expect(appElement.innerHTML).toContain("&lt;script&gt;");
      expect(appElement.innerHTML).not.toContain("<script>alert");
    });

    it("displays stack trace", () => {
      const error = new Error("Test error");
      error.stack = "Error: Test error\n    at test.ts:10:5";
      handler.showError(error);

      expect(appElement.innerHTML).toContain("Stack Trace");
      expect(appElement.innerHTML).toContain("test.ts:10:5");
    });

    it("handles missing stack trace", () => {
      const error = new Error("Test error");
      error.stack = undefined;
      handler.showError(error);

      expect(appElement.innerHTML).toContain("Stack Trace");
      expect(appElement.innerHTML).toContain("No stack trace available");
    });

    it("displays help text", () => {
      const error = new Error("Test error");
      handler.showError(error);

      expect(appElement.innerHTML).toContain("If the problem persists");
      expect(appElement.innerHTML).toContain("browser console");
      expect(appElement.innerHTML).toContain("Clear browser cache");
    });

    it("handles missing app element", () => {
      document.body.innerHTML = "";
      const newHandler = new StartupErrorHandler();
      const error = new Error("Test");

      expect(() => {
        newHandler.showError(error);
      }).not.toThrow();
    });
  });

  describe("showTimeout", () => {
    it("displays timeout error", () => {
      handler.showTimeout(30000);

      expect(appElement.innerHTML).toContain("failed to initialize within 30 seconds");
      expect(appElement.innerHTML).toContain("Initialization Timeout");
    });

    it("includes helpful details", () => {
      handler.showTimeout(30000);

      expect(appElement.innerHTML).toContain("took too long to start");
      expect(appElement.innerHTML).toContain("network issue");
      expect(appElement.innerHTML).toContain("internet connection");
    });

    it("shows retry button for timeout", () => {
      handler.showTimeout(30000);

      expect(appElement.innerHTML).toContain("Retry");
    });

    it("formats timeout message correctly", () => {
      handler.showTimeout(60000);

      expect(appElement.innerHTML).toContain("60 seconds");
    });
  });

  describe("HTML escaping", () => {
    it("prevents XSS in all fields", () => {
      const maliciousString = '<script>alert("xss")</script>';
      const error = new Error(maliciousString);
      error.stack = maliciousString;

      handler.showError(error, {
        phase: maliciousString,
        details: [maliciousString],
      });

      // Should not contain unescaped script tags
      expect(appElement.innerHTML).not.toContain("<script>alert");
      // Should contain escaped versions
      expect(appElement.innerHTML).toContain("&lt;script&gt;");
    });
  });
});
