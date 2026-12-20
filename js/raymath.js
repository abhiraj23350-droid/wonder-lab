/* raymath.js: the physics of one sunbeam inside one raindrop (no drawing here).
   The drop is a circle of radius 1. Sunlight travels to the right (+x).
   Path: the ray bends going IN (refraction), bounces off the back wall (reflection),
   and bends again going OUT. How much it bends depends on the colour (the refractive index n). */
(function (root) {
  const dot = (a, b) => a.x * b.x + a.y * b.y;

  /* Snell's law in vector form. d = direction of travel, nrm = surface normal facing against d,
     eta = (n of the side the light comes from) / (n of the side it enters). */
  function refract(d, nrm, eta) {
    const cosi = -dot(nrm, d), k = 1 - eta * eta * (1 - cosi * cosi);
    if (k < 0) return null;                                // total internal reflection
    const t = eta * cosi - Math.sqrt(k);
    return { x: eta * d.x + t * nrm.x, y: eta * d.y + t * nrm.y };
  }
  function reflect(d, nrm) { const k = 2 * dot(d, nrm); return { x: d.x - k * nrm.x, y: d.y - k * nrm.y }; }

  /* u = how high above the centre the ray comes in (0 = middle, 1 = very top edge).
     Returns the 4 corner points of the path and psi = the angle (in degrees) between
     the light leaving the drop and "straight back toward the sun". */
  function trace(u, n) {
    const P1 = { x: -Math.sqrt(1 - u * u), y: -u };        // where it enters (y points down on screen)
    const d0 = { x: 1, y: 0 };
    const t1 = refract(d0, P1, 1 / n);                      // air -> water (bends toward the normal)
    const s1 = -2 * dot(t1, P1), P2 = { x: P1.x + t1.x * s1, y: P1.y + t1.y * s1 };   // hits the back wall
    const d2 = reflect(t1, P2);                             // bounces off the inside
    const s2 = -2 * dot(d2, P2), P3 = { x: P2.x + d2.x * s2, y: P2.y + d2.y * s2 };   // reaches the front again
    const d3 = refract(d2, { x: -P3.x, y: -P3.y }, n);     // water -> air
    if (!d3) return null;
    const turned = Math.acos(Math.max(-1, Math.min(1, dot(d0, d3)))) * 180 / Math.PI;
    return { P1, P2, P3, d3, psi: 180 - turned };
  }

  /* the biggest psi any ray can make for this colour, and which ray makes it */
  function peak(n) {
    let best = 0, bu = 0;
    for (let u = 0.3; u < 0.9995; u += 0.0005) { const r = trace(u, n); if (r && r.psi > best) { best = r.psi; bu = u; } }
    return { psi: best, u: bu };
  }

  /* refractive index of water for each colour of light (red bends least, violet most) */
  const COLORS = [
    { name: 'Red',    hex: '#ff3b3b', n: 1.3311 },
    { name: 'Orange', hex: '#ff9a2e', n: 1.3317 },
    { name: 'Yellow', hex: '#ffe14a', n: 1.3330 },
    { name: 'Green',  hex: '#2ee66b', n: 1.3353 },
    { name: 'Blue',   hex: '#3aa8ff', n: 1.3385 },
    { name: 'Indigo', hex: '#5b4bff', n: 1.3410 },
    { name: 'Violet', hex: '#b05cff', n: 1.3435 }
  ];
  const WHITE_N = 1.333;

  root.RayMath = { trace, peak, COLORS, WHITE_N };
})(typeof window !== 'undefined' ? window : globalThis);
