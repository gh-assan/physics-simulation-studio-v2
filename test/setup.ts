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
    PerspectiveCamera: jest.fn(),
    AmbientLight: jest.fn(),
    DirectionalLight: jest.fn(),
    GridHelper: jest.fn(),
  };
});

// Mock GraphicsManager
jest.mock('@core/GraphicsManager', () => {
  const mockScene = {
    add: jest.fn(),
    remove: jest.fn(),
    getObjectByName: jest.fn(),
  };
  return {
    GraphicsManager: jest.fn().mockImplementation(() => {
      return {
        getScene: jest.fn(() => mockScene),
        getCamera: jest.fn(),
        getRenderer: jest.fn(),
        start: jest.fn(),
        stop: jest.fn(),
        addMesh: jest.fn(),
        removeMesh: jest.fn(),
        updateMesh: jest.fn(),
      };
    }),
  };
});
