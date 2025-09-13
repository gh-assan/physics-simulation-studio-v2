
import { PhysicsBody } from '../../../../src/plugins/rigid-body/components/PhysicsBody';

describe('PhysicsBody Component', () => {
  it('should create a PhysicsBody component with default values', () => {
    const physicsBody = new PhysicsBody();
    expect(physicsBody.mass).toBe(1);
    expect(physicsBody.friction).toBe(0.5);
    expect(physicsBody.restitution).toBe(0.1);
    expect(physicsBody.rapierBody).toBeUndefined();
  });

  it('should create a PhysicsBody component with specified values', () => {
    const mockRapierBody = {}; // Mock a Rapier rigid body object
    const physicsBody = new PhysicsBody(10, 0.8, 0.3, mockRapierBody);
    expect(physicsBody.mass).toBe(10);
    expect(physicsBody.friction).toBe(0.8);
    expect(physicsBody.restitution).toBe(0.3);
    expect(physicsBody.rapierBody).toBe(mockRapierBody);
  });
});
