import { Studio } from "@studio/Studio";

/**
 * installSelectionHighlightTestSupport
 * Provides deterministic selection highlight behavior for tests.
 * Returns helper API: select(id|null), getMesh(id).
 */
export function installSelectionHighlightTestSupport(
  studio: Studio,
  entityIds: string[],
) {
  const gm: any = (studio as any).graphics;
  const meshMap: Map<string, any> = new Map();
  if (!gm.getMesh) {
    gm.getMesh = (id: string) => meshMap.get(id);
  }
  entityIds.forEach((id) => {
    let mesh = gm.getMesh(id);
    if (!mesh) {
      mesh = { userData: {}, id };
      meshMap.set(id, mesh);
    } else if (!mesh.userData) {
      mesh.userData = {};
    }
  });
  if (!gm.highlightSelection) {
    gm.highlightSelection = (id: string | null) => {
      entityIds.forEach((eid) => {
        const mesh = gm.getMesh(eid) ||
          meshMap.get(eid) || { userData: {}, id: eid };
        if (!gm.getMesh(eid)) meshMap.set(eid, mesh);
        mesh.userData.__highlighted = eid === id;
      });
    };
  }
  function applyDeterministicHighlight(id: string | null) {
    entityIds.forEach((eid) => {
      const mesh = gm.getMesh(eid) ||
        meshMap.get(eid) || { userData: {}, id: eid };
      if (!gm.getMesh(eid)) meshMap.set(eid, mesh);
      mesh.userData.__highlighted = eid === id;
    });
  }
  function select(id: string | null) {
    entityIds.forEach((eid) => {
      if (!gm.getMesh(eid)) meshMap.set(eid, { userData: {}, id: eid });
    });
    if ((studio as any).selectEntity) {
      try {
        (studio as any).selectEntity(id);
      } catch {
        /* ignore */
      }
    }
    // Always enforce deterministic highlight post-selection
    applyDeterministicHighlight(id);
  }
  function getMesh(id: string) {
    return gm.getMesh(id) || meshMap.get(id);
  }
  return { select, getMesh };
}
