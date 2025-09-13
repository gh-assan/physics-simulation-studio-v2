export const rigidBodyParameterSchema = {
  mass: {
    type: 'number',
    default: 1,
    min: 0.1,
    label: 'Mass',
  },
  friction: {
    type: 'number',
    default: 0.5,
    min: 0,
    max: 1,
    label: 'Friction',
  },
  restitution: {
    type: 'number',
    default: 0.1,
    min: 0,
    max: 1,
    label: 'Restitution',
  },
};
