/**
 * Interface for plugin-provided control panels consumed by core UI.
 * Each panel describes its schema and optional action buttons.
 */
import { IParameterSchema } from "./IParameterSchema";

export interface IControlPanelProvider {
  getPanels(): Array<{
    id: string;
    title: string;
    schema: IParameterSchema; // Existing schema type reused
    actions?: Array<{
      id: string;
      label: string;
      run(state: Record<string, any>): void; // Action invoked with current panel state
    }>;
  }>;
}
