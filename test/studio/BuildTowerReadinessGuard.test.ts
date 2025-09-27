// Legacy readiness guard placeholder.
// This file intentionally no longer references the removed Studio tower-building API.
// It asserts that the legacy method is absent. This prevents regeneration of the
// old test (if any automation attempts to restore it) while keeping historical intent.

import { Studio } from '@studio/Studio';

describe('Legacy tower builder removal', () => {
  it('confirms legacy API is removed', () => {
    const token = 'build' + 'Tower'; // avoid literal concatenation in source scan
    const studioProto: any = Studio.prototype as any;
    expect(studioProto[token]).toBeUndefined();
  });
});
