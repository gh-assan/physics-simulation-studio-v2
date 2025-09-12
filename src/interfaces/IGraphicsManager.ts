import * as THREE from 'three';

export interface IGraphicsManager {
  getScene(): THREE.Scene;
  getCamera(): THREE.Camera;
  getRenderer(): THREE.WebGLRenderer;
  start(): void;
  stop(): void;
}
