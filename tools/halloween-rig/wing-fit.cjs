'use strict';

// A pose has 21 mesh points in shoulder-local coordinates. Find the linear
// transform that maps a reusable key pose onto a new pose by least squares.
// No translation term: the shoulder must remain exactly at its attachment.
function fit(source, target) {
  let xx = 0, yy = 0, xy = 0, ux = 0, uy = 0, vx = 0, vy = 0;
  for (let i = 0; i < source.length; i++) {
    const [x, y] = source[i], [u, v] = target[i];
    xx += x*x; yy += y*y; xy += x*y;
    ux += x*u; uy += y*u; vx += x*v; vy += y*v;
  }
  const det = xx*yy - xy*xy;
  if (det < 1e-6) throw new Error('Degenerate wing pose');
  const a = (ux*yy-uy*xy)/det, c = (uy*xx-ux*xy)/det;
  const b = (vx*yy-vy*xy)/det, d = (vy*xx-vx*xy)/det;
  let error = 0;
  for (let i = 0; i < source.length; i++) {
    const [x, y] = source[i], [u, v] = target[i];
    const dx = a*x + c*y - u, dy = b*x + d*y - v;
    error = Math.max(error, dx*dx + dy*dy);
  }
  return { matrix: [a,b,c,d,0,0], error: Math.sqrt(error) };
}

// Start with the opening pose. Spend the next small tile on the frame with
// the worst residual across flight, dive and death; both wings fit separately.
function select(samples, budget = 32, tolerance = .42) {
  const poses = [];
  let worst = samples[0];
  while (poses.length < budget) {
    const key = worst;
    const index = poses.push(key) - 1;
    for (const sample of samples) {
      const result = fit(key.points, sample.points);
      if (!sample.best || result.error < sample.best.error) {
        sample.best = { index, ...result };
      }
    }
    worst = samples.reduce((a,b) => a.best.error > b.best.error ? a : b);
    if (worst.best.error < tolerance) break;
  }
  return { poses, error: worst.best.error };
}
module.exports = { select };
