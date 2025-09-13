import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

export interface IGraphicsManager {
  getScene(): THREE.Scene;
  getCamera(): THREE.Camera;
  getRenderer(): THREE.WebGLRenderer;
  getCameraControls(): OrbitControls;
  start(): void;
  stop(): void;
  addMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }, geometryType: 'cube' | 'sphere'): void;
  removeMesh(id: string): void;
  updateMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void;

  // Physics object management methods
  removeTestObjects(): void;
  createPhysicsObject(id: string, type: 'cube' | 'sphere' | 'cylinder', position: { x: number; y: number; z: number }, size: any): THREE.Mesh;
  removePhysicsObject(id: string): void;
  updateObjectTransform(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void;
  getMesh(id: string): THREE.Mesh | undefined;
  highlightSelection(id: string | null): void;
}
