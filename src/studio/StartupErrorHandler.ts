/**
 * StartupErrorHandler - Manages startup error display and user feedback
 *
 * Responsibilities:
 * - Show/update loading state
 * - Display error messages with details
 * - Provide retry mechanism
 * - Show expandable diagnostics
 * - Handle timeout scenarios
 */
export class StartupErrorHandler {
  private loadingElement: HTMLElement | null = null;
  private appElement: HTMLElement | null = null;

  constructor() {
    this.loadingElement = document.querySelector(".loading");
    this.appElement = document.getElementById("app");
  }

  /**
   * Update loading message (e.g., "Initializing physics...")
   */
  updateLoadingMessage(message: string): void {
    if (this.loadingElement) {
      this.loadingElement.textContent = message;
    }
  }

  /**
   * Show success and remove loading screen
   */
  showSuccess(): void {
    if (this.loadingElement) {
      this.loadingElement.remove();
    }
  }

  /**
   * Show error message to user with details and retry option
   */
  showError(
    error: Error,
    context?: {
      phase?: string;
      details?: string[];
      canRetry?: boolean;
    }
  ): void {
    if (!this.appElement) return;

    const canRetry = context?.canRetry !== false;

    // Create error UI
    const errorHtml = `
      <div class="startup-error">
        <div class="error-icon">⚠️</div>
        <h2>Failed to Start Application</h2>
        <p class="error-message">${this.escapeHtml(error.message)}</p>
        ${context?.phase ? `<p class="error-phase">During: ${this.escapeHtml(context.phase)}</p>` : ""}
        
        ${
          context?.details && context.details.length > 0
            ? `
          <details class="error-details">
            <summary>Technical Details</summary>
            <ul>
              ${context.details.map((d) => `<li>${this.escapeHtml(d)}</li>`).join("")}
            </ul>
          </details>
        `
            : ""
        }
        
        <div class="error-stack">
          <details>
            <summary>Stack Trace</summary>
            <pre>${this.escapeHtml(error.stack || "No stack trace available")}</pre>
          </details>
        </div>
        
        ${
          canRetry
            ? `
          <button class="retry-btn" onclick="window.location.reload()">
            Retry
          </button>
        `
            : ""
        }
        
        <p class="error-help">
          If the problem persists:
          <ul>
            <li>Check the browser console (F12) for more details</li>
            <li>Clear browser cache and reload</li>
            <li>Report the issue with the stack trace above</li>
          </ul>
        </p>
      </div>
    `;

    // Replace loading screen with error
    this.appElement.innerHTML = errorHtml;
  }

  /**
   * Show timeout error (special case)
   */
  showTimeout(timeoutMs: number): void {
    const error = new Error(`Application failed to initialize within ${timeoutMs / 1000} seconds`);

    this.showError(error, {
      phase: "Initialization Timeout",
      details: ["The application took too long to start", "This might indicate a network issue or a problem with required resources", "Check your internet connection and try again"],
      canRetry: true,
    });
  }

  /**
   * Escape HTML to prevent XSS attacks
   */
  private escapeHtml(str: string): string {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }
}
