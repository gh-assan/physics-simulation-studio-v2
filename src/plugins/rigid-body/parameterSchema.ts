export const rigidBodyParameterSchema = {
  mass: {
    type: "number",
    default: 1,
    min: 0.1,
    label: "Mass",
  },
  friction: {
    type: "number",
    default: 0.5,
    min: 0,
    max: 1,
    label: "Friction",
  },
  restitution: {
    type: "number",
    default: 0.1,
    min: 0,
    max: 1,
    label: "Restitution",
  },
  shape: {
    type: "select",
    label: "Shape",
    options: ["cube", "sphere", "cylinder"],
    default: "cube",
    group: "Shape",
  },
  // Represent size as individual number controls (schema model limitation vs compound vec3)
  size: {
    type: "string", // placeholder representation; UI layer may parse JSON or comma list
    label: "Cube Size (x,y,z)",
    default: JSON.stringify({ x: 1, y: 1, z: 1 }),
    group: "Shape",
  },
  radius: {
    type: "number",
    label: "Radius",
    min: 0.01,
    default: 0.5,
    group: "Shape",
  },
  height: {
    type: "number",
    label: "Height",
    min: 0.01,
    default: 1,
    group: "Shape",
  },
  linearDamping: {
    type: "number",
    label: "Linear Damping",
    min: 0,
    max: 10,
    default: 0,
    step: 0.01,
    group: "Dynamics",
  },
  angularDamping: {
    type: "number",
    label: "Angular Damping",
    min: 0,
    max: 10,
    default: 0,
    step: 0.01,
    group: "Dynamics",
  },
  initialVelocity: {
    type: "string", // placeholder for vec3
    label: "Initial Velocity (x,y,z)",
    default: JSON.stringify({ x: 0, y: 0, z: 0 }),
    group: "Dynamics",
  },
  spawnCount: {
    type: "number",
    label: "Spawn Count",
    min: 1,
    max: 500,
    default: 1,
    group: "Spawn",
  },
};
