import { World } from "@dimforge/rapier3d-compat";
import { System } from "../core/System";
import { IEntityCreationService } from "./IEntityCreationService";
import { IParameterSchema } from "./IParameterSchema";
import { IStudio } from "./IStudio";

export interface ISimulationPlugin {
  getName(): string;
  register(world: World, context: IStudio): void;
  getSystems(): System[];
  /**
   * Returns a parameter schema used for dynamic UI generation or null if
   * the plugin exposes no tweakable parameters.
   */
  getParameterSchema(): IParameterSchema | null;
  /** Optional: Provide an entity creation service (Phase 2 decoupling) */
  getEntityCreationService?(): IEntityCreationService | null;
  /** Optional Task24: service-bag registration (non-Rapier specific) */
  registerWithServices?(bag: import("./ICoreServiceBag").CoreServiceBag): void;
  /** Optional Task24: control panel provider exposing grouped parameters & actions */
  getControlPanelProvider?(): import("./IControlPanelProvider").IControlPanelProvider | undefined;
  /** Optional Task39: lifecycle management for activation/deactivation */
  setActive?(active: boolean): void;
}
