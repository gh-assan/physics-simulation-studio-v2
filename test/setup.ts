jest.mock("three", () => {
  const originalThree = jest.requireActual("three");
  const mockThree: any = {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: (global as any).document?.createElement ? document.createElement("div") : {},
      render: jest.fn(),
      setPixelRatio: jest.fn(),
      setClearColor: jest.fn(),
      dispose: jest.fn(),
    })),
    Scene: jest.fn(() => {
      const children: any[] = [];
      const sceneObj: any = {
        children,
        add: jest.fn((obj: any) => {
          children.push(obj);
          obj.parent = sceneObj;
        }),
        remove: jest.fn((obj: any) => {
          const i = children.indexOf(obj);
          if (i >= 0) children.splice(i, 1);
        }),
        getObjectByName: jest.fn(),
      };
      return sceneObj;
    }),
    PerspectiveCamera: jest.fn(() => ({
      position: { set: jest.fn() },
      lookAt: jest.fn(),
    })),
    AmbientLight: jest.fn(),
    DirectionalLight: jest.fn(() => ({
      type: "DirectionalLight",
      position: { set: jest.fn(), x: 0, y: 0, z: 0 },
      target: { position: { x: 0, y: 0, z: 0 }, updateMatrixWorld: jest.fn() },
      castShadow: false,
    })),
    GridHelper: jest.fn(),
    // Geometry mocks with dispose method
    BoxGeometry: jest.fn(() => {
      const geom = Object.create(originalThree.BufferGeometry.prototype);
      Object.assign(geom, {
        dispose: jest.fn(),
      });
      return geom;
    }),
    SphereGeometry: jest.fn(() => {
      const geom = Object.create(originalThree.BufferGeometry.prototype);
      Object.assign(geom, {
        dispose: jest.fn(),
      });
      return geom;
    }),
    CylinderGeometry: jest.fn(() => {
      const geom = Object.create(originalThree.BufferGeometry.prototype);
      Object.assign(geom, {
        dispose: jest.fn(),
      });
      return geom;
    }),
    BufferGeometry: originalThree.BufferGeometry,
    // Create proper material class mocks with prototype chains
    Material: originalThree.Material,
    Color: originalThree.Color,
  };

  // Create material constructors with proper prototype inheritance
  mockThree.MeshLambertMaterial = jest.fn(function MeshLambertMaterial(this: any, props: any = {}) {
    const mat = Object.create(mockThree.MeshLambertMaterial.prototype);
    Object.assign(mat, {
      color: new originalThree.Color(props.color ?? 0xffffff),
      emissive: new originalThree.Color(props.emissive ?? 0x000000),
      emissiveIntensity: props.emissiveIntensity ?? 0,
      transparent: props.transparent ?? false,
      opacity: props.opacity ?? 1,
      userData: props.userData || {},
      isMeshLambertMaterial: true,
      dispose: jest.fn(),
      clone: jest.fn(function (this: any) {
        return new mockThree.MeshLambertMaterial({ ...this });
      }),
    });
    return mat;
  });
  mockThree.MeshLambertMaterial.prototype = Object.create(originalThree.Material.prototype);
  mockThree.MeshLambertMaterial.prototype.constructor = mockThree.MeshLambertMaterial;

  mockThree.MeshBasicMaterial = jest.fn(function MeshBasicMaterial(this: any, props: any = {}) {
    const mat = Object.create(mockThree.MeshBasicMaterial.prototype);
    Object.assign(mat, {
      color: new originalThree.Color(props.color ?? 0xffffff),
      transparent: props.transparent ?? false,
      opacity: props.opacity ?? 1,
      userData: props.userData || {},
      dispose: jest.fn(),
      clone: jest.fn(function (this: any) {
        return new mockThree.MeshBasicMaterial({ ...this });
      }),
    });
    return mat;
  });
  mockThree.MeshBasicMaterial.prototype = Object.create(originalThree.Material.prototype);
  mockThree.MeshBasicMaterial.prototype.constructor = mockThree.MeshBasicMaterial;

  mockThree.MeshPhongMaterial = jest.fn(function MeshPhongMaterial(this: any, props: any = {}) {
    const mat = Object.create(mockThree.MeshPhongMaterial.prototype);
    Object.assign(mat, {
      color: new originalThree.Color(props.color ?? 0xffffff),
      emissive: new originalThree.Color(props.emissive ?? 0x000000),
      emissiveIntensity: props.emissiveIntensity ?? 0,
      transparent: props.transparent ?? false,
      opacity: props.opacity ?? 1,
      userData: props.userData || {},
      dispose: jest.fn(),
      clone: jest.fn(function (this: any) {
        return new mockThree.MeshPhongMaterial({ ...this });
      }),
    });
    return mat;
  });
  mockThree.MeshPhongMaterial.prototype = Object.create(originalThree.Material.prototype);
  mockThree.MeshPhongMaterial.prototype.constructor = mockThree.MeshPhongMaterial;

  mockThree.MeshStandardMaterial = jest.fn(function MeshStandardMaterial(this: any, props: any = {}) {
    const mat = Object.create(mockThree.MeshStandardMaterial.prototype);
    Object.assign(mat, {
      color: new originalThree.Color(props.color ?? 0xffffff),
      emissive: new originalThree.Color(props.emissive ?? 0x000000),
      emissiveIntensity: props.emissiveIntensity ?? 0,
      metalness: props.metalness ?? 0,
      roughness: props.roughness ?? 1,
      transparent: props.transparent ?? false,
      opacity: props.opacity ?? 1,
      userData: props.userData || {},
      dispose: jest.fn(),
      clone: jest.fn(function (this: any) {
        return new mockThree.MeshStandardMaterial({ ...this });
      }),
    });
    return mat;
  });
  mockThree.MeshStandardMaterial.prototype = Object.create(originalThree.Material.prototype);
  mockThree.MeshStandardMaterial.prototype.constructor = mockThree.MeshStandardMaterial;

  mockThree.MeshPhysicalMaterial = jest.fn(function MeshPhysicalMaterial(this: any, props: any = {}) {
    const mat = Object.create(mockThree.MeshPhysicalMaterial.prototype);
    Object.assign(mat, {
      color: new originalThree.Color(props.color ?? 0xffffff),
      emissive: new originalThree.Color(props.emissive ?? 0x000000),
      emissiveIntensity: props.emissiveIntensity ?? 0,
      metalness: props.metalness ?? 0,
      roughness: props.roughness ?? 1,
      transparent: props.transparent ?? false,
      opacity: props.opacity ?? 1,
      userData: props.userData || {},
      dispose: jest.fn(),
      clone: jest.fn(function (this: any) {
        return new mockThree.MeshPhysicalMaterial({ ...this });
      }),
    });
    return mat;
  });
  mockThree.MeshPhysicalMaterial.prototype = Object.create(originalThree.Material.prototype);
  mockThree.MeshPhysicalMaterial.prototype.constructor = mockThree.MeshPhysicalMaterial;

  // Add remaining mock properties
  mockThree.Mesh = jest.fn(() => ({
    position: { set: jest.fn(), x: 0, y: 0, z: 0 },
    quaternion: { set: jest.fn() },
    castShadow: false,
    receiveShadow: false,
    userData: {},
  }));

  mockThree.Raycaster = jest.fn(() => ({
    setFromCamera: jest.fn(),
    intersectObjects: jest.fn(() => []),
  }));

  mockThree.Vector2 = originalThree.Vector2;

  // Provide global THREE to prevent library multi-instance warning triggers
  (global as any).THREE = mockThree;
  return mockThree;
});

jest.mock("three/examples/jsm/controls/OrbitControls", () => ({
  OrbitControls: jest.fn(() => ({
    enableDamping: true,
    dampingFactor: 0.05,
    update: jest.fn(),
    dispose: jest.fn(),
  })),
}));

// Filter & aggregate noisy known warnings while preserving meaningful ones
const originalWarn = console.warn;
const _warnCounts: Record<string, number> = {};
const _AGGREGATE_REPEAT_THRESHOLD = 3;
const suppressedPatterns: {
  test: (msg: string) => boolean;
  aggregate?: boolean;
  full?: boolean;
}[] = [
  {
    test: (m) => m.includes("Multiple instances of Three.js being imported"),
    full: true,
  },
  {
    test: (m) => m.includes("deprecated parameters for the initialization function"),
    full: true,
  },
  // Fully suppress RigidBodyCreation fallback spam (still debuggable with SHOW_TEST_LOGS=1)
  {
    test: (m) => m.startsWith("RigidBodyCreation: real Rapier body creation failed"),
    full: true,
  },
  // Suppress TypeScript estree unsupported version warning (common noise; controlled by dependency alignment)
  {
    test: (m) => m.includes("@typescript-eslint/typescript-estree") && m.includes("not officially supported"),
    full: true,
  },
];

console.warn = (...args: any[]) => {
  const first = args[0];
  if (typeof first === "string") {
    const pattern = suppressedPatterns.find((p) => p.test(first));
    if (pattern) {
      if (process.env.SHOW_TEST_LOGS === "1") {
        return originalWarn(...args);
      }
      // Full suppression path (no aggregation)
      if (pattern.full) return;
      // (Currently no aggregate patterns after refinement; keep logic for future use)
    }
  }
  originalWarn(...args);
};

// Patch console.error for synthetic test errors pattern if not showing logs.
// We'll allow real errors (with stack traces that do not match our simple tokens) to pass through.
const originalError = console.error;
console.error = (...args: any[]) => {
  if (process.env.SHOW_TEST_LOGS === "1") return originalError(...args);
  const first = args[0];
  if (typeof first === "string") {
    if (/^Test error [0-9]+$/.test(first) || first === "This error should not be counted") {
      // Swallow synthetic noise
      return;
    }
  }
  originalError(...args);
};

// Conditional log silencing: keep errors and (filtered) warnings; silence info/debug/log unless SHOW_TEST_LOGS=1
if (process.env.SHOW_TEST_LOGS !== "1") {
  const noop = () => {};
  console.info = noop;
  console.debug = noop;
  // Allow opting-in to see generic console.log if needed with SHOW_TEST_LOGS
  console.log = noop;
}
