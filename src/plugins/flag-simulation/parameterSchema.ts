import { IParameterSchema } from "@interfaces/IParameterSchema";

export const flagSimulationParameterSchema: IParameterSchema = {
  // Geometry
  width: {
    type: "number",
    label: "Flag Width",
    min: 0.5,
    max: 20,
    step: 0.5,
    default: 5,
    group: "geometry",
  },
  height: {
    type: "number",
    label: "Flag Height",
    min: 0.5,
    max: 20,
    step: 0.5,
    default: 3,
    group: "geometry",
  },

  // Resolution (affects vertex count and constraint counts)
  segmentsX: {
    type: "number",
    label: "Width Segments",
    min: 4,
    max: 100,
    step: 1,
    default: 10,
    group: "resolution",
  },
  segmentsY: {
    type: "number",
    label: "Height Segments",
    min: 4,
    max: 100,
    step: 1,
    default: 6,
    group: "resolution",
  },

  // Material
  mass: {
    type: "number",
    label: "Vertex Mass",
    min: 0.01,
    max: 5,
    step: 0.01,
    default: 0.1,
    group: "material",
  },
  damping: {
    type: "number",
    label: "Damping",
    min: 0,
    max: 5,
    step: 0.01,
    default: 0.02,
    group: "material",
  },

  // Constraints
  stiffnessStructural: {
    type: "number",
    label: "Structural Stiffness",
    min: 10,
    max: 5000,
    step: 10,
    default: 800,
    group: "constraints",
  },
  stiffnessShear: {
    type: "number",
    label: "Shear Stiffness",
    min: 10,
    max: 5000,
    step: 10,
    default: 600,
    group: "constraints",
  },
  stiffnessBend: {
    type: "number",
    label: "Bend Stiffness",
    min: 10,
    max: 5000,
    step: 10,
    default: 300,
    group: "constraints",
  },
  iterations: {
    type: "number",
    label: "Constraint Iterations",
    min: 1,
    max: 50,
    step: 1,
    default: 8,
    group: "constraints",
  },

  // Wind
  windSpeed: {
    type: "number",
    label: "Wind Speed",
    min: 0,
    max: 50,
    step: 0.1,
    default: 5,
    group: "wind",
  },
  windVariation: {
    type: "number",
    label: "Wind Gust Variation",
    min: 0,
    max: 1,
    step: 0.01,
    default: 0.3,
    group: "wind",
  },

  // Physics
  gravityScale: {
    type: "number",
    label: "Gravity Scale",
    min: 0,
    max: 5,
    step: 0.1,
    default: 1,
    group: "physics",
  },
  integrator: {
    type: "select",
    label: "Integrator",
    options: ["semi-implicit", "verlet"],
    default: "semi-implicit",
    group: "physics",
  },

  // Visualization
  stripeMode: {
    type: "select",
    label: "Color Mode",
    options: ["horizontal", "vertical", "gradient"],
    default: "horizontal",
    group: "visual",
  },
  normalRecompute: {
    type: "boolean",
    label: "Recompute Normals",
    default: true,
    group: "visual",
  },
};

export default flagSimulationParameterSchema;
