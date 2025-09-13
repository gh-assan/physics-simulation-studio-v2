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
}
