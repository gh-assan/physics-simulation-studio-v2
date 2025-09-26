import { GraphicsManager } from '@core/GraphicsManager';
import { World as ECSWorld } from '@core/World'; // Renamed to avoid conflict with Rapier's World
import { World as RapierWorld } from '@dimforge/rapier3d-compat';
import { IRenderer } from '@interfaces/IRenderer';
import * as THREE from 'three';
import { PhysicsBody } from './components/PhysicsBody';
import { Position } from './components/Position';
import { Rotation } from './components/Rotation';

// Helper function to select physics object colors (extracted from GraphicsManager)
function selectPhysicsColor(): number {
  const colors = [
    0xff6b6b, // Red
    0x4ecdc4, // Teal
    0x45b7d1, // Blue
    0x96ceb4, // Green (but not 0x00ff00)
    0xffeaa7, // Yellow
    0xdda0dd, // Plum
    0xf39c12, // Orange
    0xe74c3c, // Dark red
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

export class RigidBodyRenderer implements IRenderer {
  private created: Set<string> = new Set();
  private warned: Set<string> = new Set(); // avoid spamming logs (if logger provided later)
  private colors: Map<string, string> = new Map(); // Task17: mass-based coloring cache

  // Test hook (added by Task 17). Returns hex color string if present.
  public __test_getColor = (id: string): string | undefined => this.colors.get(id);

  constructor(private graphicsManager: GraphicsManager, private world: ECSWorld) { }

  update(rapierWorld: RapierWorld, scene: THREE.Scene, deltaTime: number): void {
    const entities = this.world.getEntities();

    // Fallback: ensure any entities missing meshes are created (addresses studio tests that
    // rely on meshes existing immediately after buildTower() without an explicit prior update cycle)
    for (const entity of entities) {
      if (this.created.has(entity.id)) continue;
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      if (!position || !rotation) continue;
      if ((entity as any).__rbGround) continue;

      // Reconciliation: Check if mesh already exists in GraphicsManager
      if (this.graphicsManager.hasMesh(entity.id)) {
        // Mesh already exists, mark as created without adding duplicate
        this.created.add(entity.id);
        continue;
      }

      // Invariant enforcement: In test mode, double-check for duplicates
      if (typeof process !== 'undefined' && process?.env?.NODE_ENV === 'test') {
        if (this.graphicsManager.hasMesh(entity.id)) {
          throw new Error(`RigidBodyRenderer invariant violation: Attempted to create duplicate mesh for entity ${entity.id} in fallback`);
        }
      }

      this.graphicsManager.addMesh(
        entity.id,
        { x: position.x, y: position.y, z: position.z },
        { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
        'cube'
      );
      this.created.add(entity.id);
    }

    // Task17: Mass-based color gradient (flag RB_MASS_COLORING)
    let massColoring = false;
    if (typeof process !== 'undefined' && process?.env?.RB_MASS_COLORING === '1') {
      massColoring = true;
    }
    let minMass = Infinity, maxMass = -Infinity;
    if (massColoring) {
      for (const e of entities) {
        const pb: any = e.getComponent?.(PhysicsBody as any);
        if (pb && typeof pb.mass === 'number' && isFinite(pb.mass) && pb.mass !== Infinity) {
          if (pb.mass < minMass) minMass = pb.mass;
          if (pb.mass > maxMass) maxMass = pb.mass;
        }
      }
      if (!(maxMass > minMass)) {
        // Fallback to disable if insufficient variance
        massColoring = false;
      }
    }

    const baseColor = '#aaaaaa';
    function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
    function toHex(v: number) { return v.toString(16).padStart(2, '0'); }
    function gradient(t: number) {
      // Low mass: light blue (128,170,255), High mass: orange (255,120,60)
      const r = Math.round(lerp(128, 255, t));
      const g = Math.round(lerp(170, 120, t));
      const b = Math.round(lerp(255, 60, t));
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }
    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      if (!position || !rotation) continue;

      // Skip ground plane (tagged) from standard cube rendering to avoid center green cube clutter
      if ((entity as any).__rbGround) continue;

      // Derive color (store even if mesh already created so tests can inspect)
      if (massColoring) {
        const pb: any = (entity as any).getComponent?.(PhysicsBody as any);
        if (pb && typeof pb.mass === 'number' && isFinite(pb.mass) && pb.mass !== Infinity) {
          const norm = (pb.mass - minMass) / (maxMass - minMass);
          this.colors.set(entity.id, gradient(Math.min(1, Math.max(0, norm))));
        } else {
          this.colors.set(entity.id, baseColor);
        }
      } else if (!this.colors.has(entity.id)) {
        this.colors.set(entity.id, baseColor);
      }

      if (!this.created.has(entity.id)) {
        // Reconciliation: Check if mesh already exists
        if (this.graphicsManager.hasMesh(entity.id)) {
          // Mesh already exists, mark as created without adding duplicate
          this.created.add(entity.id);
        } else {
          // Invariant enforcement: In test mode, throw on duplicate attempts
          if (typeof process !== 'undefined' && process?.env?.NODE_ENV === 'test') {
            if (this.graphicsManager.hasMesh(entity.id)) {
              throw new Error(`RigidBodyRenderer invariant violation: Attempted to create duplicate mesh for entity ${entity.id}`);
            }
          }

          // Production warning (single warning per ID)
          if (this.graphicsManager.hasMesh(entity.id) && !this.warned.has(entity.id)) {
            this.warned.add(entity.id);
            console.warn(`RigidBodyRenderer: Duplicate mesh creation attempt for entity ${entity.id}`);
          }

          // Guard: ensure addMesh only runs once per id
          if (!this.graphicsManager.hasMesh(entity.id)) {
            this.graphicsManager.addMesh(
              entity.id,
              { x: position.x, y: position.y, z: position.z },
              { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
              'cube'
            );
          }
          this.created.add(entity.id);
        }
      } else {
        this.graphicsManager.updateMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }
        );
      }
    }

    // Cleanup stale references: remove tracking for entities that no longer exist
    const entityIds = new Set(entities.map(e => e.id));
    const staleIds = Array.from(this.created).filter(id => !entityIds.has(id));
    for (const id of staleIds) {
      this.removeEntityTracking(id);
    }
  }

  clear(): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      if (this.created.has(entity.id)) {
        this.graphicsManager.removeMesh(entity.id);
        this.created.delete(entity.id);
      }
    }
  }

  /**
   * Remove entity ID from tracking to prevent stale references.
   * Called when entities are removed from the world.
   */
  public removeEntityTracking(entityId: string): void {
    this.created.delete(entityId);
    this.warned.delete(entityId);
    this.colors.delete(entityId);
  }

  dispose(): void {
    this.clear();
    // Any other cleanup if necessary
  }
}
