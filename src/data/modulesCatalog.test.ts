import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { MODULES_CATALOG } from './modulesCatalog';

const VECTOR_PLATE_MODULES = new Set(['cube-cascade', 'marble-labyrinth']);

test('all 27 modules in catalog have either a real local artwork file or a bespoke SVG cover scene', () => {
  assert.equal(MODULES_CATALOG.length, 27);
  for (const mod of MODULES_CATALOG) {
    if (mod.image) {
      const diskPath = path.join(process.cwd(), mod.image.replace(/^\//, ''));
      assert.ok(
        fs.existsSync(diskPath),
        `Expected key-art file for ${mod.id} at ${diskPath}`
      );
    } else {
      assert.ok(
        VECTOR_PLATE_MODULES.has(mod.id),
        `Module ${mod.id} is missing both raster image and vector cover assignment`
      );
    }
  }
});
