jest.mock('three', () => {
  const originalThree = jest.requireActual('three');
  const mockThree: any = {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: (global as any).document?.createElement ? document.createElement('div') : { },
      render: jest.fn(),
      setPixelRatio: jest.fn(),
      setClearColor: jest.fn(),
      dispose: jest.fn(),
    })),
    Scene: jest.fn(() => {
      const children: any[] = [];
      const sceneObj: any = {
        children,
        add: jest.fn((obj: any) => { children.push(obj); obj.parent = sceneObj; }),
        remove: jest.fn((obj: any) => { const i = children.indexOf(obj); if (i >= 0) children.splice(i,1); }),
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
      position: { set: jest.fn() },
      castShadow: false,
    })),
    GridHelper: jest.fn(),
    BoxGeometry: jest.fn(() => ({})),
    SphereGeometry: jest.fn(() => ({})),
    CylinderGeometry: jest.fn(() => ({})),
    MeshLambertMaterial: jest.fn(() => ({})),
    MeshBasicMaterial: jest.fn(() => ({})),
    Mesh: jest.fn(() => ({
      position: { set: jest.fn(), x:0, y:0, z:0 },
      quaternion: { set: jest.fn() },
      castShadow: false,
      receiveShadow: false,
      userData: {},
    })),
    Raycaster: jest.fn(() => ({
      setFromCamera: jest.fn(),
      intersectObjects: jest.fn(() => []),
    })),
    Vector2: originalThree.Vector2,
  };
  // Provide global THREE to prevent library multi-instance warning triggers
  (global as any).THREE = mockThree;
  return mockThree;
});

jest.mock('three/examples/jsm/controls/OrbitControls', () => ({
  OrbitControls: jest.fn(() => ({
    enableDamping: true,
    dampingFactor: 0.05,
    update: jest.fn(),
    dispose: jest.fn(),
  })),
}));

// Filter & aggregate noisy known warnings while preserving meaningful ones
const originalWarn = console.warn;
const warnCounts: Record<string, number> = {};
const AGGREGATE_REPEAT_THRESHOLD = 3;
const suppressedPatterns: { test: (msg: string) => boolean; aggregate?: boolean }[] = [
  { test: m => m.includes('Multiple instances of Three.js being imported') },
  { test: m => m.includes('deprecated parameters for the initialization function') },
  // RigidBodyCreation fallback warnings can appear many times when Rapier is intentionally not initialized in tests
  { test: m => m.startsWith('RigidBodyCreation: real Rapier body creation failed'), aggregate: true },
];

console.warn = (...args: any[]) => {
  const first = args[0];
  if (typeof first === 'string') {
    const pattern = suppressedPatterns.find(p => p.test(first));
    if (pattern) {
      if (!pattern.aggregate) {
        // Fully suppress single (non-aggregated) noisy warning
        return;
      }
      // Aggregation path
      warnCounts[first] = (warnCounts[first] || 0) + 1;
      const count = warnCounts[first];
      if (process.env.SHOW_TEST_LOGS === '1') {
        // When explicitly showing logs, emit original every time
        return originalWarn(...args);
      }
      // Emit first few occurrences, then summarize
      if (count <= AGGREGATE_REPEAT_THRESHOLD) {
        return originalWarn(...args);
      } else if (count === AGGREGATE_REPEAT_THRESHOLD + 1) {
        return originalWarn(`${first} (repeated ${count - AGGREGATE_REPEAT_THRESHOLD} more times; further repeats suppressed)`);
      }
      // Beyond summary line: suppress
      return;
    }
  }
  originalWarn(...args);
};

// Conditional log silencing: keep errors and (filtered) warnings; silence info/debug/log unless SHOW_TEST_LOGS=1
if (process.env.SHOW_TEST_LOGS !== '1') {
  const noop = () => {};
  console.info = noop;
  console.debug = noop;
  // Allow opting-in to see generic console.log if needed with SHOW_TEST_LOGS
  console.log = noop;
}
