/**
 * SimulationStatusBadge - Manages the visual status indicator for simulation state.
 * Extracted from UIManager to separate DOM manipulation concerns.
 */
export class SimulationStatusBadge {
  private badge: HTMLElement | null = null;

  /**
   * Update the status badge display.
   * Creates the badge on first call if it doesn't exist.
   */
  public update(status: "Paused" | "Running"): void {
    if (typeof document === "undefined") return;

    if (!this.badge) {
      this.badge = this.createBadge();
    }

    // Only touch DOM if content actually changes (micro-optimization)
    const desiredText = `Simulation: ${status}`;
    if (this.badge.textContent !== desiredText) {
      this.badge.textContent = desiredText;
    }

    const desiredBg = status === "Running" ? "rgba(0,128,0,0.7)" : "rgba(128,0,0,0.7)";
    if (this.badge.style.background !== desiredBg) {
      this.badge.style.background = desiredBg;
    }
  }

  private createBadge(): HTMLElement {
    const badge = document.createElement("div");
    badge.id = "simulation-state-indicator";
    badge.style.position = "fixed";
    badge.style.left = "8px";
    badge.style.bottom = "8px";
    badge.style.padding = "4px 8px";
    badge.style.font = "12px sans-serif";
    badge.style.borderRadius = "4px";
    badge.style.background = "rgba(0,0,0,0.6)";
    badge.style.color = "#fff";
    badge.style.zIndex = "9999";
    document.body.appendChild(badge);
    return badge;
  }
}
