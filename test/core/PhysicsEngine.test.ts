import { PhysicsEngine } from '@core/PhysicsEngine';
import * as RAPIER from '@dimforge/rapier3d-compat';

// Top-level lightweight mocks used by jest.mock factory
// Use 'any' to avoid strict coupling to full Rapier types (we only need a few methods/fields)
const mockRigidBody: any = {
  handle: 123,
  isSleeping: jest.fn(() => false),
  setLinvel: jest.fn(),
  setAngvel: jest.fn(),
  setTranslation: jest.fn(),
  setRotation: jest.fn(),
};

const mockCollider: any = {
  handle: 456,
  parent: jest.fn(() => mockRigidBody),
  shape: {},
  setTranslation: jest.fn(),
  setRotation: jest.fn(),
};

// Mock the entire @dimforge/rapier3d-compat module BEFORE importing code that uses it
jest.mock('@dimforge/rapier3d-compat', () => {
  const actualRapier = jest.requireActual('@dimforge/rapier3d-compat');
  const mocked: any = {
    init: jest.fn(),
    World: jest.fn().mockImplementation(() => ({
      step: jest.fn(),
      createRigidBody: jest.fn(() => mockRigidBody),
      removeRigidBody: jest.fn(),
      createCollider: jest.fn(() => mockCollider),
      removeCollider: jest.fn(),
      gravity: { x: 0, y: -9.81, z: 0 },
      bodies: { get: jest.fn(() => mockRigidBody) },
      colliders: { get: jest.fn(() => mockCollider) },
    })),
    RigidBodyDesc: {
      dynamic: jest.fn(() => ({ build: jest.fn(() => mockRigidBody) })),
      fixed: jest.fn(() => ({ build: jest.fn(() => mockRigidBody) })),
    },
    ColliderDesc: {
      cuboid: jest.fn(() => ({ build: jest.fn(() => mockCollider) })),
      ball: jest.fn(() => ({ build: jest.fn(() => mockCollider) })),
    },
  };
  // Spread actual for any other usages, and provide default export compatibility
  return { __esModule: true, ...actualRapier, ...mocked, default: mocked };
});

describe('PhysicsEngine', () => {
  let physicsEngine: PhysicsEngine;
  let mockRapier: jest.Mocked<typeof RAPIER>;
  let mockRapierWorldInstance: any; // world instance shape is partial

  beforeEach(async () => {
    jest.clearAllMocks();
    mockRapier = RAPIER as jest.Mocked<typeof RAPIER>;
    physicsEngine = new PhysicsEngine();
    await physicsEngine.init();
    // Retrieve the world directly via the public API instead of relying on mock metadata
    mockRapierWorldInstance = physicsEngine.getWorld();
  });

  it('should be initialized', () => {
    expect(physicsEngine).toBeDefined();
    expect(physicsEngine.isInitialized()).toBe(true);
    expect(mockRapier.init).toHaveBeenCalled();
  });

  it('should create and remove rigid bodies', () => {
    const rigidBodyDesc = mockRapier.RigidBodyDesc.dynamic();
    const rigidBody = physicsEngine.addRigidBody(rigidBodyDesc);
    expect(mockRapierWorldInstance.createRigidBody).toHaveBeenCalledWith(rigidBodyDesc);
    expect(rigidBody).toBe(mockRigidBody);

    physicsEngine.removeRigidBody(rigidBody);
    expect(mockRapierWorldInstance.removeRigidBody).toHaveBeenCalledWith(rigidBody);
  });

  it('should create and remove colliders', () => {
    const colliderDesc = mockRapier.ColliderDesc.cuboid(0.5, 0.5, 0.5);
    const rigidBody = mockRigidBody as RAPIER.RigidBody; // Use the mocked rigid body
    const collider = physicsEngine.addCollider(colliderDesc, rigidBody);
    expect(mockRapierWorldInstance.createCollider).toHaveBeenCalledWith(colliderDesc, rigidBody.handle);
    expect(collider).toBe(mockCollider);

    physicsEngine.removeCollider(collider);
    expect(mockRapierWorldInstance.removeCollider).toHaveBeenCalledWith(collider);
  });

  it('should set and get gravity', () => {
    const newGravity = { x: 1, y: 2, z: 3 };
    physicsEngine.setGravity(newGravity);
    expect(physicsEngine.getGravity()).toEqual(newGravity);
    expect(mockRapierWorldInstance.gravity).toEqual(newGravity);
  });

  it('should set and get timestep', () => {
    const newTimestep = 1 / 30;
    physicsEngine.setTimestep(newTimestep);
    expect(physicsEngine.getTimestep()).toBe(newTimestep);
    // Note: Rapier's world.timestep is set directly in the step() method, not setTimestep
  });

  it('should call step on the physics world', () => {
    physicsEngine.step();
    expect(mockRapierWorldInstance.step).toHaveBeenCalled();
  });
});
