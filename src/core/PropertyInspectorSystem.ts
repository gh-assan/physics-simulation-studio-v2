import { System } from './System';
import { Entity } from './Entity';
import { IUIManager } from '../interfaces/IUIManager';
import { IParameterSchema } from '../interfaces/IParameterSchema';
import { Component } from './Component';
import { Pane } from 'tweakpane'; // Import Pane

export class PropertyInspectorSystem extends System {
  private uiManager: IUIManager;

  constructor(uiManager: IUIManager) {
    super();
    this.uiManager = uiManager;
  }

  execute(entities: Entity[], delta: number): void {
    const pane = this.uiManager.getPane();
    // Remove all folders and bindings from the pane without disposing it
    while (pane.children.length > 0) {
      pane.remove(pane.children[0]);
    }

    entities.forEach(entity => {
      // Iterate over all components of the entity
      for (const componentType of (entity as any).components.keys()) {
        const component = entity.getComponent(componentType);
        const schema: IParameterSchema | undefined = (componentType as any).schema;

        if (component && schema) { // Ensure component is defined
          const folder = pane.addFolder({ title: componentType.name || 'Component' }); // Add fallback for name
          for (const key in schema) {
            if (Object.prototype.hasOwnProperty.call(schema, key)) {
              const param = schema[key];
              folder.addBinding(component, key as keyof typeof component, { // Cast key
                label: param.label,
                min: param.min,
                max: param.max,
                step: param.step,
                options: param.options,
              });
            }
          }
        }
      }
    });
  }
}
