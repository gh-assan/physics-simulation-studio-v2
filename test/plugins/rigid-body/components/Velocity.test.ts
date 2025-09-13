
import { Velocity } from '../../../../src/plugins/rigid-body/components/Velocity';

describe('Velocity Component', () => {
  it('should create a Velocity component with default values', () => {
    const velocity = new Velocity();
    expect(velocity.linearX).toBe(0);
    expect(velocity.linearY).toBe(0);
    expect(velocity.linearZ).toBe(0);
    expect(velocity.angularX).toBe(0);
    expect(velocity.angularY).toBe(0);
    expect(velocity.angularZ).toBe(0);
  });

  it('should create a Velocity component with specified values', () => {
    const velocity = new Velocity(1, 2, 3, 0.1, 0.2, 0.3);
    expect(velocity.linearX).toBe(1);
    expect(velocity.linearY).toBe(2);
    expect(velocity.linearZ).toBe(3);
    expect(velocity.angularX).toBe(0.1);
    expect(velocity.angularY).toBe(0.2);
    expect(velocity.angularZ).toBe(0.3);
  });
});
