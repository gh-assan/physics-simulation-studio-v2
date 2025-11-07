import { IControlPanelProvider } from "@interfaces/IControlPanelProvider";

type UpdateFn = (groupId: string, parameterId: string, value: unknown) => void;

/**
 * FlagControlPanelProvider
 * Exposes control panel for flag simulation plugin with parameter groups and Start Simulation button.
 * Similar to RigidBodyPlugin and SolarSystemPlugin patterns.
 */
export function createFlagControlPanelProvider(updateParameter: UpdateFn, createSimulation: () => void): IControlPanelProvider {
  const provider: IControlPanelProvider = {
    providerId: "flag-simulation-provider",
    getParameterGroups: () => [buildPhysicsGroup(), buildMaterialGroup(), buildConstraintsGroup(), buildWindGroup(), buildVisualizationGroup(), buildActivationGroup(createSimulation)],
    getCurrentParameters: () => ({
      physics: {
        gravityScale: 1,
        integrator: "semi-implicit",
      },
      material: {
        damping: 0.02,
      },
      constraints: {
        stiffnessStructural: 800,
        stiffnessShear: 600,
        stiffnessBend: 300,
        iterations: 8,
      },
      wind: {
        windSpeed: 5,
        windVariation: 0.3,
      },
      visualization: {
        stripeMode: "horizontal",
        normalRecompute: true,
      },
    }),
    updateParameter: (groupId: string, parameterId: string, value: unknown) => updateParameter(groupId, parameterId, value),
  } as any;

  return provider;
}

function buildPhysicsGroup(): any {
  return {
    id: "physics",
    title: "Physics",
    schema: [
      {
        id: "gravityScale",
        label: "Gravity Scale",
        type: "number",
        defaultValue: 1,
        min: 0,
        max: 5,
        step: 0.1,
      },
      {
        id: "integrator",
        label: "Integrator",
        type: "select",
        defaultValue: "semi-implicit",
        options: [
          { label: "Semi-Implicit", value: "semi-implicit" },
          { label: "Verlet", value: "verlet" },
        ],
      },
    ],
    actions: [],
  };
}

function buildMaterialGroup(): any {
  return {
    id: "material",
    title: "Material",
    schema: [
      {
        id: "damping",
        label: "Damping",
        type: "number",
        defaultValue: 0.02,
        min: 0,
        max: 5,
        step: 0.01,
      },
    ],
    actions: [],
  };
}

function buildConstraintsGroup(): any {
  return {
    id: "constraints",
    title: "Constraints",
    schema: [
      {
        id: "stiffnessStructural",
        label: "Structural Stiffness",
        type: "number",
        defaultValue: 800,
        min: 10,
        max: 5000,
        step: 10,
      },
      {
        id: "stiffnessShear",
        label: "Shear Stiffness",
        type: "number",
        defaultValue: 600,
        min: 10,
        max: 5000,
        step: 10,
      },
      {
        id: "stiffnessBend",
        label: "Bend Stiffness",
        type: "number",
        defaultValue: 300,
        min: 10,
        max: 5000,
        step: 10,
      },
      {
        id: "iterations",
        label: "Constraint Iterations",
        type: "number",
        defaultValue: 8,
        min: 1,
        max: 50,
        step: 1,
      },
    ],
    actions: [],
  };
}

function buildWindGroup(): any {
  return {
    id: "wind",
    title: "Wind",
    schema: [
      {
        id: "windSpeed",
        label: "Wind Speed",
        type: "number",
        defaultValue: 5,
        min: 0,
        max: 50,
        step: 0.1,
      },
      {
        id: "windVariation",
        label: "Wind Gust Variation",
        type: "number",
        defaultValue: 0.3,
        min: 0,
        max: 1,
        step: 0.01,
      },
    ],
    actions: [],
  };
}

function buildVisualizationGroup(): any {
  return {
    id: "visualization",
    title: "Visualization",
    schema: [
      {
        id: "stripeMode",
        label: "Color Mode",
        type: "select",
        defaultValue: "horizontal",
        options: [
          { label: "Horizontal", value: "horizontal" },
          { label: "Vertical", value: "vertical" },
          { label: "Gradient", value: "gradient" },
        ],
      },
      {
        id: "normalRecompute",
        label: "Recompute Normals",
        type: "boolean",
        defaultValue: true,
      },
    ],
    actions: [],
  };
}

function buildActivationGroup(createSimulation: () => void): any {
  return {
    id: "activation",
    title: "Simulation",
    schema: [],
    actions: [
      {
        id: "start",
        label: "Start Simulation",
        handler: () => createSimulation(),
      },
    ],
  };
}
