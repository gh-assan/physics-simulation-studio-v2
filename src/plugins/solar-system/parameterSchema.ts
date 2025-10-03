import { IParameterSchema } from "@interfaces/IParameterSchema";

// Solar System parameter schema: mirrors rigid-body approach for basic grouping via `group` field.
export const solarSystemParameterSchema: IParameterSchema = {
  timeScale: { type: "number", label: "Time Scale", min: 0.001, max: 1_000_000, step: 1, group: "time", default: 86400 },
  mutualGravity: { type: "boolean", label: "Mutual Gravity (N-body)", group: "physicsSettings", default: true },
  scenarioPreset: { type: "select", label: "Preset", options: ["inner-planets", "full-basic"], group: "scenarios", default: "inner-planets" },
};

export default solarSystemParameterSchema;
