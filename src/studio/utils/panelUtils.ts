/**
 * Utility for creating styled debug/stats panels with consistent appearance
 */
export interface PanelOptions {
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  initialText?: string;
  dataAttribute?: string;
}

/**
 * Creates a consistently styled overlay panel for debugging/stats display
 */
export function createStatsPanel(options: PanelOptions): HTMLElement | null {
  if (typeof document === "undefined" || !document.body) {
    return null;
  }

  const el = document.createElement("div");
  el.style.position = "fixed";
  el.style.padding = "6px 8px";
  el.style.background = "rgba(0,0,0,0.6)";
  el.style.color = "#0f0";
  el.style.font = "12px monospace";
  el.style.border = "1px solid #0f0";
  el.style.borderRadius = "4px";

  // Position the panel
  switch (options.position) {
    case "top-left":
      el.style.left = "8px";
      el.style.top = "8px";
      break;
    case "top-right":
      el.style.right = "8px";
      el.style.top = "8px";
      break;
    case "bottom-left":
      el.style.left = "8px";
      el.style.bottom = "8px";
      break;
    case "bottom-right":
      el.style.right = "8px";
      el.style.bottom = "8px";
      break;
  }

  if (options.initialText) {
    el.textContent = options.initialText;
  }

  if (options.dataAttribute) {
    el.dataset[options.dataAttribute] = "true";
  }

  document.body.appendChild(el);
  return el;
}
