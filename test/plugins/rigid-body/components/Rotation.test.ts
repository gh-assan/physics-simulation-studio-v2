
import { Rotation } from '../../../../src/plugins/rigid-body/components/Rotation';

describe('Rotation Component', () => {
  it('should create a Rotation component with default values (identity quaternion)', () => {
    const rotation = new Rotation();
    expect(rotation.x).toBe(0);
    expect(rotation.y).toBe(0);
    expect(rotation.z).toBe(0);
    expect(rotation.w).toBe(1);
  });

  it('should create a Rotation component with specified values', () => {
    const rotation = new Rotation(0.1, 0.2, 0.3, 0.9);
    expect(rotation.x).toBe(0.1);
    expect(rotation.y).toBe(0.2);
    expect(rotation.z).toBe(0.3);
    expect(rotation.w).toBe(0.9);
  });
});
