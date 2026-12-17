import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GAMES_CATALOG } from './gamesCatalog';

const VECTOR_PLATE_GAMES = new Set(['cube-cascade', 'marble-labyrinth']);

test('all 24 games in catalog have either a real local artwork file or a bespoke SVG cover scene', () => {
  assert.equal(GAMES_CATALOG.length, 24);
  for (const game of GAMES_CATALOG) {
    if (game.image) {
      const diskPath = path.join(process.cwd(), game.image.replace(/^\//, ''));
      assert.ok(
        fs.existsSync(diskPath),
        `Expected key-art file for ${game.id} at ${diskPath}`
      );
    } else {
      assert.ok(
        VECTOR_PLATE_GAMES.has(game.id),
        `Game ${game.id} is missing both raster image and vector cover assignment`
      );
    }
  }
});
