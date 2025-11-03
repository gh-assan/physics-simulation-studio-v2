import * as THREE from "three";

/**
 * Light configuration types
 * These are shared between RenderingContext infrastructure and plugins for consistent lighting API.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface DirectionalLightConfig {
  type: "directional";
  color: number;
  intensity: number;
  position: Vec3;
  target: Vec3;
  castShadow?: boolean;
  shadow?: {
    mapSize: { width: number; height: number };
    camera: {
      left: number;
      right: number;
      top: number;
      bottom: number;
      near: number;
      far: number;
    };
  };
}

export interface AmbientLightConfig {
  type: "ambient";
  color: number;
  intensity: number;
}

export interface PointLightConfig {
  type: "point";
  color: number;
  intensity: number;
  position: Vec3;
  distance?: number;
  decay?: number;
  castShadow?: boolean;
  shadow?: {
    mapSize: { width: number; height: number };
    camera: {
      near: number;
      far: number;
    };
  };
}

export type LightConfig = DirectionalLightConfig | AmbientLightConfig | PointLightConfig;

export type AppearancePolicy = "core-default" | "neutral";
export type InfrastructureMode = "studio-default" | "minimal" | "none";

export interface MeshObserver {
  onAdded?: (id: string, mesh: THREE.Mesh) => void;
  onRemoved?: (id: string) => void;
}
