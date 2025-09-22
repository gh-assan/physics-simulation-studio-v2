import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { IGraphicsManager } from '../interfaces/IGraphicsManager';

export class GraphicsManager implements IGraphicsManager {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private cameraControls!: OrbitControls;
  private meshes: Map<string, THREE.Mesh> = new Map();
  private highlightedId: string | null = null;
  private originalMaterialCache: Map<string, THREE.Material | THREE.Material[]> = new Map();
  // Collision flash tracking
  private collisionFlash: Map<string, number> = new Map(); // id -> frames remaining
  private pendingCollisionFlash: Set<string> = new Set();
  // Track whether infrastructure has been ensured already to guarantee idempotency
  private infrastructureEnsured = false;

  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x202020);

    // Find the app container and append renderer
    const appContainer = document.getElementById('app');
    if (appContainer) {
      // Clear loading message
      appContainer.innerHTML = '';
      appContainer.appendChild(this.renderer.domElement);
    } else {
      document.body.appendChild(this.renderer.domElement);
    }

    // Set up camera controls
    this.setupCameraControls();

    // Set up basic lighting
    this.setupLighting();

    // Add grid helper
    this.setupGridHelper();

    // Position camera for better view
    this.camera.position.set(5, 5, 5);
    this.camera.lookAt(0, 0, 0);

    // Legacy static test objects removed (Phase 9): rendering now starts with empty scene for physics-driven objects
  }

  private setupCameraControls(): void {
    this.cameraControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.cameraControls.enableDamping = true;
    this.cameraControls.dampingFactor = 0.05;
    this.cameraControls.enableZoom = true;
    this.cameraControls.enableRotate = true;
    this.cameraControls.enablePan = true;
  }

  private setupLighting(): void {
    // Add ambient light for overall illumination
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    // Add directional light for shadows and definition
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 50, 50);
    directionalLight.castShadow = true;
    this.scene.add(directionalLight);
  }

  private setupGridHelper(): void {
    // Add grid helper for spatial reference
    const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
    this.scene.add(gridHelper);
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

  public getCameraControls(): OrbitControls {
    return this.cameraControls;
  }

  private animationFrameId: number | null = null;
  private renderCallbacks: ((deltaTime: number) => void)[] = [];

  public start(): void {
    if (this.animationFrameId !== null) {
      return; // Already running
    }

    const animate = () => {
      this.animationFrameId = requestAnimationFrame(animate);

      // Update camera controls
      this.cameraControls.update();

      // Calculate deltaTime (if needed, for now just pass a dummy value)
      const deltaTime = 1 / 60; // Assuming 60 FPS for now

      this.renderCallbacks.forEach(callback => callback(deltaTime));

      this.renderer.render(this.scene, this.camera);
    };

    animate();
  }

  public stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.cameraControls.dispose();
  }

  public addRenderCallback(callback: (deltaTime: number) => void): void {
    this.renderCallbacks.push(callback);
  }

  public removeRenderCallback(callback: (deltaTime: number) => void): void {
    this.renderCallbacks = this.renderCallbacks.filter(cb => cb !== callback);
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

  // New physics object management methods
  public removeTestObjects(): void {
    // Remove the static test objects
    const testCube = this.meshes.get('test-cube');
    const testSphere = this.meshes.get('test-sphere');

    if (testCube) {
      this.scene.remove(testCube);
      this.meshes.delete('test-cube');
    }

    if (testSphere) {
      this.scene.remove(testSphere);
      this.meshes.delete('test-sphere');
    }
  }

  public createPhysicsObject(id: string, type: 'cube' | 'sphere' | 'cylinder', position: { x: number; y: number; z: number }, size: any): THREE.Mesh {
    let geometry: THREE.BufferGeometry;

    switch (type) {
      case 'cube':
        geometry = new THREE.BoxGeometry(
          size.width || 1,
          size.height || 1,
          size.depth || 1
        );
        break;
      case 'sphere':
        geometry = new THREE.SphereGeometry(
          size.radius || 0.5,
          32,
          32
        );
        break;
      case 'cylinder':
        geometry = new THREE.CylinderGeometry(
          size.radius || 0.5,
          size.radius || 0.5,
          size.height || 1,
          32
        );
        break;
      default:
        throw new Error(`Unsupported physics object type: ${type}`);
    }

    // Create material with physics-appropriate appearance
    const material = new THREE.MeshLambertMaterial({
      color: this.getRandomColor(),
      transparent: false
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position.x, position.y, position.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    this.scene.add(mesh);
    this.meshes.set(id, mesh);

    return mesh;
  }

  public removePhysicsObject(id: string): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      this.scene.remove(mesh);
      this.meshes.delete(id);
    }
  }

  public updateObjectTransform(id: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      mesh.position.set(position.x, position.y, position.z);
      mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    }
  }

  public getMesh(id: string): THREE.Mesh | undefined {
    return this.meshes.get(id);
  }

  public highlightSelection(id: string | null): void {
    // Always clear any existing highlight first to ensure deterministic state
    if (this.highlightedId) {
      const prevId = this.highlightedId;
      const prevMesh = this.meshes.get(prevId);
      const original = this.originalMaterialCache.get(prevId);
      if (prevMesh && original) {
        prevMesh.material = original as any;
        (prevMesh.userData ||= {}).__highlighted = false;
      } else if (prevMesh) {
        // Fallback: even if original material missing, ensure flag cleared
        (prevMesh.userData ||= {}).__highlighted = false;
      }
      this.originalMaterialCache.delete(prevId);
      this.highlightedId = null;
    }

    if (!id) return; // nothing new to highlight
    const mesh = this.meshes.get(id);
    if (!mesh) return; // entity has no mesh yet

    // Cache original material (only if not already cached to avoid overwriting on re-select)
    if (!this.originalMaterialCache.has(id)) {
      this.originalMaterialCache.set(id, mesh.material);
    }
    const highlightMat = new THREE.MeshLambertMaterial({ color: 0xffff00, emissive: 0x333300 });
    mesh.material = highlightMat;
    (mesh.userData ||= {}).__highlighted = true;
    this.highlightedId = id;
  }

  /**
   * Trigger a temporary collision flash on the provided entity ids.
   * Each call resets the flash duration (1 frame) so consecutive events persist until a quiet frame.
   */
  public flashCollision(ids: string[]): void {
    ids.forEach(id => {
      const mesh = this.meshes.get(id);
      if (!mesh) {
        // Defer until mesh is available
        this.pendingCollisionFlash.add(id);
        return;
      }
      (mesh.userData ||= {}).__collisionFlash = true;
      this.collisionFlash.set(id, 2); // two decrement cycles => visible for one full frame after event
    });
  }

  /**
   * Called once per render update to decay collision flash flags.
   */
  public updateCollisionFlashes(): void {
    for (const [id, frames] of [...this.collisionFlash.entries()]) {
      const next = frames - 1;
      if (next <= 0) {
        const mesh = this.meshes.get(id);
        if (mesh && mesh.userData) {
          delete mesh.userData.__collisionFlash;
        }
        this.collisionFlash.delete(id);
      } else {
        this.collisionFlash.set(id, next);
      }
    }

    // Apply any pending flashes whose meshes now exist
    if (this.pendingCollisionFlash.size) {
      [...this.pendingCollisionFlash].forEach(id => {
        const mesh = this.meshes.get(id);
        if (mesh) {
          (mesh.userData ||= {}).__collisionFlash = true;
          this.collisionFlash.set(id, 2);
          this.pendingCollisionFlash.delete(id);
        }
      });
    }
  }

  private getRandomColor(): number {
    // Generate pleasant colors for physics objects
    const colors = [
      0xff6b6b, // Red
      0x4ecdc4, // Teal
      0x45b7d1, // Blue
      0x96ceb4, // Green
      0xffeaa7, // Yellow
      0xdda0dd, // Plum
      0xf39c12, // Orange
      0xe74c3c, // Dark red
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  public setBackgroundColor(hex: string): void {
    try {
      this.scene.background = new (THREE as any).Color(hex);
    } catch { /* ignore in non-Three test env */ }
  }

  public ensureInfrastructure(): { added: number; total: number } {
    if (this.infrastructureEnsured) {
      const totalExisting = this.scene.children.filter(c => ['AmbientLight', 'DirectionalLight', 'GridHelper'].includes((c as any).type)).length;
      return { added: 0, total: totalExisting };
    }
    let added = 0;
    try {
      const typesPresent = new Set(this.scene.children.map(c => (c as any).type));
      if (!typesPresent.has('AmbientLight')) {
        const ambient = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambient);
        added++;
      }
      if (!typesPresent.has('DirectionalLight')) {
        const dir = new THREE.DirectionalLight(0xffffff, 0.8);
        dir.position.set(50, 50, 50);
        this.scene.add(dir);
        added++;
      }
      if (!typesPresent.has('GridHelper')) {
        const grid = new THREE.GridHelper(20, 20, 0x444444, 0x444444);
        this.scene.add(grid);
        added++;
      }
    } catch { /* ignore if three unavailable */ }
    this.infrastructureEnsured = true; // mark as ensured regardless of partial adds
    const total = this.scene.children.filter(c => ['AmbientLight', 'DirectionalLight', 'GridHelper'].includes((c as any).type)).length;
    return { added, total };
  }
}
