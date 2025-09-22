export interface IHighlighting {
  /** Highlight (or clear with null) the currently selected entity's visual.
   * Implementations should be idempotent and restore prior material state when clearing.
   */
  highlightSelection(id: string | null): void;
  /** Trigger a one-frame (or short duration) collision flash effect for provided entity ids. */
  flashCollision(ids: string[]): void;
}
