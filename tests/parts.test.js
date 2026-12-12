import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS } from '../js/maintenance.js';
import { buildParts } from '../js/parts.js';

test('La mecánica ofrece una selección por pieza del plan, incluso tras renombrarla', () => {
  const parts = buildParts();
  const ids = new Set(parts.children.map((g) => g.name));
  assert.deepEqual(ids, new Set(DEFAULTS.map((d) => d.partId)));
  assert.equal(parts.children.length, ids.size);
  for (const g of parts.children) {
    assert.ok(g.userData.pin.length === 3 && g.userData.pin.every(Number.isFinite));
    assert.ok(g.children.length > 0);
    for (const mesh of g.children) {
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
    }
  }
});
