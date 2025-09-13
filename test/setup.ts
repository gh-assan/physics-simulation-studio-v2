jest.mock('three', () => {
  const originalThree = jest.requireActual('three');
  return {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: document.createElement('div'),
      render: jest.fn(), // Add render method to mock
      setPixelRatio: jest.fn(), // Add setPixelRatio method to mock
      setClearColor: jest.fn(), // Add setClearColor method to mock
      dispose: jest.fn(), // Add dispose method to mock
    })),
    Scene: jest.fn(() => ({
      add: jest.fn(),
      remove: jest.fn(),
      getObjectByName: jest.fn(), // Add getObjectByName method to mock
    })),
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
          position: { set: jest.fn() },
          quaternion: { set: jest.fn() },
          castShadow: false,
          receiveShadow: false,
        })),
  };
});

jest.mock('three/examples/jsm/controls/OrbitControls', () => ({
  OrbitControls: jest.fn(() => ({
    enableDamping: true,
    dampingFactor: 0.05,
    update: jest.fn(),
    dispose: jest.fn(),
  })),
}));
