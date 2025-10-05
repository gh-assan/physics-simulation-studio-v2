import { IControlPanelProvider } from "@interfaces/IControlPanelProvider";

type UpdateFn = (groupId: string, parameterId: string, value: unknown) => void;

export function createSolarSystemControlPanelProvider(
  getTimeScale: () => number,
  updateParameter: UpdateFn,
  createSolarSystem: () => void,
  applyScenario: (preset: string) => void
): IControlPanelProvider {
  const provider: IControlPanelProvider = {
    providerId: "solar-system-provider",
    getParameterGroups: () => [buildTimeGroup(getTimeScale()), buildPhysicsSettingsGroup(), buildRenderingGroup(), buildActivationGroup(createSolarSystem), buildScenariosGroup(applyScenario)],
    getCurrentParameters: () => ({
      time: { timeScale: getTimeScale() },
      physicsSettings: { mutualGravity: true },
      rendering: { dynamicLighting: true },
    }),
    updateParameter: (groupId: string, parameterId: string, value: unknown) => updateParameter(groupId, parameterId, value),
  } as any;
  return provider;
}

function buildTimeGroup(currentTimeScale: number): any {
  return {
    id: "time",
    title: "Time Controls",
    schema: [{ id: "timeScale", label: "Time Scale", type: "number", defaultValue: currentTimeScale, min: 0.001, max: 1_000_000, step: 1 }],
    actions: [],
  };
}

function buildRenderingGroup(): any {
  return {
    id: "rendering",
    title: "Rendering",
    schema: [{ id: "dynamicLighting", label: "Dynamic Lighting (Sun-follow)", type: "boolean", defaultValue: true, description: "Move scene's first directional light to follow the Sun" }],
    actions: [],
  };
}

function buildPhysicsSettingsGroup(): any {
  return {
    id: "physicsSettings",
    title: "Physics Settings",
    schema: [{ id: "mutualGravity", label: "Mutual Gravity (N-body)", type: "boolean", defaultValue: true }],
    actions: [],
  };
}

function buildActivationGroup(createSolarSystem: () => void): any {
  return {
    id: "activation",
    title: "Solar System Simulation",
    schema: [],
    actions: [{ id: "createSolarSystem", label: "Create Solar System", handler: () => createSolarSystem() }],
  };
}

function buildScenariosGroup(applyScenario: (preset: string) => void): any {
  return {
    id: "scenarios",
    title: "Scenarios",
    schema: [
      {
        id: "preset",
        label: "Preset",
        type: "select",
        defaultValue: "inner-planets",
        options: [
          { label: "Inner Planets", value: "inner-planets" },
          { label: "Full (Basic)", value: "full-basic" },
        ],
      },
    ],
    actions: [{ id: "applyScenario", label: "Apply Scenario", handler: (state: Record<string, unknown>) => applyScenario(String((state as any)?.preset || "inner-planets")) }],
  };
}
