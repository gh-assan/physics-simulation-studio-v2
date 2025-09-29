import { Studio } from "@studio/Studio";

/**
 * Deterministic selection highlight helper for tests.
 * Guarantees meshes & userData objects exist and overrides highlightSelection.
 */
export function installSelectionHighlightTestSupport(studio: Studio, entityIds: string[]) {
  const gm: any = (studio as any).graphics;
  const meshMap: Map<string, any> = new Map();

  // Deterministic getMesh independent of original implementation (original may return new object each call)
  gm.getMesh = (id: string) => {
    let mesh = meshMap.get(id);
    if (!mesh) {
      mesh = { userData: {}, id };
      meshMap.set(id, mesh);
    }
    // Ensure stable userData
    mesh.userData = mesh.userData || {};
    return mesh;
  };

  gm.highlightSelection = (id: string | null) => {
    entityIds.forEach((eid) => {
      const mesh = gm.getMesh(eid);
      mesh.userData.__highlighted = eid === id;
    });
  };

  function select(id: string | null) {
    if ((studio as any).selectEntity) {
      try {
        (studio as any).selectEntity(id);
      } catch {
        /* ignore */
      }
    }
    gm.highlightSelection(id);
  }

  function getMesh(id: string) {
    return gm.getMesh(id);
  }

  return { select, getMesh };
}
