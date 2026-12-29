'use strict';
const path = require('node:path');
const { loadImage } = require('@napi-rs/canvas');

// Original, uncolored ImageGen cutouts. Source dimensions are also used for
// measuring ground contact and skinning the two wing meshes.
const names = new WeakMap();
async function load(target, role, ids) {
  for (const id of ids) {
    const name = role + '-' + id;
    const image = await loadImage(path.join(__dirname, 'source', name + '.png'));
    names.set(image, name);
    target[id] = image;
  }
}
module.exports = { load, names };
