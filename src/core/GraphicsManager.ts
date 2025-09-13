import * as THREE from 'three';
import { IGraphicsManager } from '../interfaces/IGraphicsManager';

export class GraphicsManager implements IGraphicsManager {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private meshes: Map<string, THREE.Mesh> = new Map();

  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(this.renderer.domElement);
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public getCamera(): THREE.Camera {
    return this.camera;
  }

  public getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  public start(): void {
    // No-op for now
  }

  public stop(): void {
    // No-op for now
  }

  public addMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }, geometryType: 'cube' | 'sphere'): void {
    let geometry: THREE.BufferGeometry;
    if (geometryType === 'cube') {
      geometry = new THREE.BoxGeometry();
    } else {
      geometry = new THREE.SphereGeometry();
    }
    const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position.x, position.y, position.z);
    mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    this.scene.add(mesh);
    this.meshes.set(id, mesh);
  }

  public removeMesh(id: string): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      this.scene.remove(mesh);
      this.meshes.delete(id);
    }
  }

  public updateMesh(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      mesh.position.set(position.x, position.y, position.z);
      mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    }
  }
}
