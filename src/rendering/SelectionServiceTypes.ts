/**
 * Options for configuring selection highlighting
 */
export interface SelectionOptions {
  /** Highlight color (hex number, e.g., 0xffff00) */
  highlightColor?: number;
  /** Emissive intensity (0-1 range) */
  emissiveIntensity?: number;
  /** Enable outline effect (future: OutlinePass integration) */
  outlineEnabled?: boolean;
  /** Outline thickness in pixels (future feature) */
  outlineThickness?: number;
}

/**
 * Interface for selection/highlighting service
 *
 * Manages object selection with visual feedback through material modification.
 * Caches original material properties for proper restoration.
 */
export interface ISelectionService {
  /**
   * Select an object and apply highlight
   * @param id - Object ID to select
   * @param options - Selection options (overrides global options)
   * @throws If id is empty or invalid
   * @throws If options contain invalid values
   */
  select(id: string, options?: SelectionOptions): void;

  /**
   * Deselect an object and restore original material
   * @param id - Object ID to deselect (if omitted, deselects all)
   */
  deselect(id?: string): void;

  /**
   * Get array of currently selected object IDs
   */
  getSelected(): string[];

  /**
   * Check if an object is currently selected
   * @param id - Object ID to check
   */
  isSelected(id: string): boolean;

  /**
   * Set global default selection options
   * @param options - Default options to apply to future selections
   */
  setOptions(options: SelectionOptions): void;

  /**
   * Dispose and restore all materials
   */
  dispose(): void;
}
