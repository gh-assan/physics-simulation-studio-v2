import { SafeSceneResetService } from '@core/SafeSceneResetService';

describe('SafeSceneResetService fallback behavior', () => {
  it('returns skippedInfra=true and does not throw when scene lacks add/remove', () => {
    const service = new SafeSceneResetService();
    const fakeScene: any = { children: [ { type: 'Mesh'}, { type: 'AmbientLight'} ] }; // no add/remove
    const summary = service.reset(fakeScene);
    expect(summary.skippedInfra).toBe(true);
    expect(summary.removed).toBeGreaterThanOrEqual(1);
    expect(summary.infraCount).toBe(0);
  });
});
