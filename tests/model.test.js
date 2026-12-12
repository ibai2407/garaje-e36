import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { buildCar } from '../js/model.js';

const variants = [
  ['sedan', 'classic', false],
  ['touring', 'mesh', true],
  ['coupe', 'sport', false],
  ['compact', 'classic', true],
  ['compact', 'radial', false],
  ['cabrio', 'mesh', false],
];

for (const [body, rims, lowered] of variants) {
  test(`Modelo E36 ${body} · llantas ${rims}`, () => {
    const color = '#582232';
    const model = buildCar({ body, rims, lowered, color });
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    // Se incluyen el tubo de escape y ambos retrovisores.
    const expectedLength = body === 'compact' ? 4.21 : 4.45;
    assert.ok(Math.abs(size.x - expectedLength) < 0.09);
    assert.ok(size.z > 1.8 && size.z < 2.15);
    assert.ok(size.y > 1.25 && size.y < 1.49);
    assert.ok(Math.abs(box.min.y) < 0.001, 'El neumático apoya en el suelo');

    const wheels = model.children.filter((g) => g.name === 'wheel');
    assert.equal(wheels.length, 4);
    for (const x of [-1.35, 1.35])
      for (const z of [-0.75, 0.75]) {
        assert.ok(wheels.some((g) => g.position.equals(new Vector3(x, 0.315, z))));
      }
    const geometries = new Set();
    let painted = false;
    model.traverse((node) => {
      if (!node.isMesh) return;
      geometries.add(node.geometry);
      painted ||= '#' + node.material.color.getHexString() === color;
    });
    assert.ok(painted);
    for (const g of geometries) {
      const { position, normal } = g.attributes;
      assert.ok(position.count > 0);
      assert.equal(position.count, normal.count);
      assert.ok(position.array.every(Number.isFinite));
      assert.ok(normal.array.every(Number.isFinite));
      assert.equal(g.index.count % 3, 0);
      assert.ok(g.index.array.every((i) => i < position.count));
    }

    assert.equal(model.userData.hinges.length, 3);
    for (const hinge of model.userData.hinges) {
      hinge.object.rotation[hinge.axis] = hinge.angle;
    }
    const open = new Box3().setFromObject(model);
    assert.ok(open.max.y > box.max.y + 0.3, 'El capó se eleva');
    assert.ok(open.max.z > box.max.z && open.min.z < box.min.z, 'Las dos puertas se abren');
  });
}
