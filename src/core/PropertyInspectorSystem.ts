import { FolderApi, Pane } from "tweakpane";
import { IParameterSchema } from "../interfaces/IParameterSchema";
import { IUIManager } from "../interfaces/IUIManager";
import { Entity } from "./Entity";
import { System } from "./System";

/**
 * Incremental Property Inspector
 * Caches folders and bindings per component type to avoid disposing the entire pane every frame.
 * Rebuild occurs only when a new component type is encountered for an entity.
 */
export class PropertyInspectorSystem extends System {
  private uiManager: IUIManager;
  // Map of component type name -> folder
  private folders: Map<string, FolderApi> = new Map();
  // Map componentTypeName -> binding keys present
  private bindings: Map<string, Set<string>> = new Map();

  constructor(uiManager: IUIManager) {
    super();
    this.uiManager = uiManager;
  }

  execute(entities: Entity[], _delta: number): void {
    const pane = this.uiManager.getPane();

    // Track which component types were seen this frame to eventually prune removed ones (future enhancement)
    const seenComponentTypes = new Set<string>();

    entities.forEach((entity) => {
      for (const componentType of entity.componentTypes()) {
        // componentType is a constructor function for a Component
        const component = entity.getComponent(componentType);
        // Schema is an optional static property on the constructor; retain guarded access
        const schema: IParameterSchema | undefined = (
          componentType as unknown as { schema?: IParameterSchema }
        ).schema;
        if (!component || !schema) continue;

        const typeName = componentType.name || "Component";
        seenComponentTypes.add(typeName);

        // Create folder lazily
        let folder = this.folders.get(typeName);
        if (!folder) {
          folder = pane.addFolder({ title: typeName });
          this.folders.set(typeName, folder);
          this.bindings.set(typeName, new Set());
        }

        const existingBindings = this.bindings.get(typeName)!;

        for (const key in schema) {
          if (!Object.prototype.hasOwnProperty.call(schema, key)) continue;
          if (existingBindings.has(key)) continue; // Binding already established
          const param = schema[key];
          // Binding target is the concrete component instance; tweakpane generics not modeled here
          // Provide a structural view for tweakpane binding while avoiding any-cast
          const bindTarget = component as unknown as Record<string, unknown>;
          folder.addBinding(bindTarget, key, {
            label: param.label,
            min: param.min,
            max: param.max,
            step: param.step,
            options: param.options,
          });
          existingBindings.add(key);
        }
      }
    });

    // (Optional future optimization): Remove folders for component types no longer present.
  }
}
