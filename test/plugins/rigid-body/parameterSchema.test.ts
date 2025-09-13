import { rigidBodyParameterSchema } from '../../../src/plugins/rigid-body/parameterSchema';

describe('Rigid Body Parameter Schema', () => {
  it('should define parameters for mass, friction, and restitution', () => {
    expect(rigidBodyParameterSchema).toBeDefined();
    expect(rigidBodyParameterSchema.mass).toBeDefined();
    expect(rigidBodyParameterSchema.friction).toBeDefined();
    expect(rigidBodyParameterSchema.restitution).toBeDefined();

    expect(rigidBodyParameterSchema.mass.type).toBe('number');
    expect(rigidBodyParameterSchema.mass.default).toBe(1);
    expect(rigidBodyParameterSchema.mass.min).toBe(0.1);

    expect(rigidBodyParameterSchema.friction.type).toBe('number');
    expect(rigidBodyParameterSchema.friction.default).toBe(0.5);
    expect(rigidBodyParameterSchema.friction.min).toBe(0);
    expect(rigidBodyParameterSchema.friction.max).toBe(1);

    expect(rigidBodyParameterSchema.restitution.type).toBe('number');
    expect(rigidBodyParameterSchema.restitution.default).toBe(0.1);
    expect(rigidBodyParameterSchema.restitution.min).toBe(0);
    expect(rigidBodyParameterSchema.restitution.max).toBe(1);
  });
});
