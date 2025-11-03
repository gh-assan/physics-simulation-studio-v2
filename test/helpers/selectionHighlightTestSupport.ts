import { Studio } from "@studio/Studio";

/**
 * Deterministic selection highlight helper for tests.
 * Guarantees meshes & userData objects exist and overrides highlightSelection.
 */
export function installSelectionHighlightTestSupport(studio: Studio, entityIds: string[]) {
  const registry: any = studio.rendering.registry;
  const selection: any = studio.rendering.selection;
  const meshMap: Map<string, any> = new Map();

  // Replace mock implementation to return consistent mesh references
  registry.get.mockImplementation((id: string) => {
    let mesh = meshMap.get(id);
    if (!mesh) {
      mesh = { userData: {}, id };
      meshMap.set(id, mesh);
    }
    // Ensure stable userData
    mesh.userData = mesh.userData || {};
    return mesh;
  });

  // Override selection behavior for testing
  const originalSelectImpl = selection.select.getMockImplementation?.() || (() => {});
  const originalDeselectImpl = selection.deselect.getMockImplementation?.() || (() => {});

  selection.select.mockImplementation((id: string) => {
    entityIds.forEach((eid) => {
      const mesh = registry.get(eid);
      if (mesh) {
        mesh.userData = mesh.userData || {};
        mesh.userData.__highlighted = eid === id;
      }
    });
    try {
      originalSelectImpl(id);
    } catch {
      /* ignore */
    }
  });

  selection.deselect.mockImplementation(() => {
    entityIds.forEach((eid) => {
      const mesh = registry.get(eid);
      if (mesh) {
        mesh.userData = mesh.userData || {};
        mesh.userData.__highlighted = false;
      }
    });
    try {
      originalDeselectImpl();
    } catch {
      /* ignore */
    }
  });

  function select(id: string | null) {
    if (id) {
      selection.select(id);
    } else {
      selection.deselect();
    }
  }

  function getMesh(id: string) {
    return registry.get(id);
  }

  return { select, getMesh };
}
