// Things for the general patterns of posts (materials, tools, parts, community). draw-machine-shapes.mjs puts this text
// into drawings.js, so it uses the building blocks from there: kasten, prisma, zyl, zug, kegel, rohr, poly, strich.
// Shapes standing upright are outlines [x, z] drawn along y; their front is at the larger y.
{
  const stand = (outline, depth, front) => zug(outline, 'y', 0, depth, HELL, false, () => front?.(AY(depth)));
  // Without an edge at every point of the outline, for smooth ones.
  const smooth = (outline, depth, front) => zug(outline, 'y', 0, depth, HELL, true, () => front?.(AY(depth)));
  const roundStand = (r, z, y0, y1, front) => zug(kreis(0, z, r, 44), 'y', y0, y1, HELL, true, () => front?.(AY(y1)));
  const ring = (f, x, z, r, w = 1) => poly(f, kreis(x, z, r, 36), w);
  const arc = (x, z, r, from, to, n = 24) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
      return [x + r * Math.cos(a), z + r * Math.sin(a)];
    });
  const star = (r, s, z, n = 5) =>
    Array.from({ length: 2 * n }, (_, i) => {
      const a = Math.PI / 2 + (i * Math.PI) / n;
      return [(i % 2 ? s : r) * Math.cos(a), z + (i % 2 ? s : r) * Math.sin(a)];
    });
  const gear = (r, z, n) =>
    Array.from({ length: n }, (_, i) =>
      [[-0.28, 0.8], [-0.17, 1], [0.17, 1], [0.28, 0.8]].map(([o, k]) => {
        const a = ((i + o) * 2 * Math.PI) / n;
        return [r * k * Math.cos(a), z + r * k * Math.sin(a)];
      }),
    ).flat(); // prettier-ignore
  const hexagon = (r) => kreis(0, 0, r, 6);
  const heart = Array.from({ length: 48 }, (_, i) => {
    const a = (i * 2 * Math.PI) / 48;
    return [
      3.4 * 16 * Math.sin(a) ** 3,
      62 + 3.4 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
    ];
  });

  const things = {
    // Materials
    spool: () => [
      roundStand(60, 60, 0, 7),
      roundStand(48, 60, 7, 41),
      roundStand(60, 60, 41, 48, (f) => {
        ring(f, 0, 60, 50);
        for (let i = 0; i < 3; i++) ring(f, ...arc(0, 60, 34, 90 + i * 120, 91 + i * 120, 1)[0], 9);
        ring(f, 0, 60, 17);
        ring(f, 0, 60, 11);
      }),
    ],
    cone: () => [
      zyl(0, 0, 42, 0, 8, HELL),
      mit(kegel(0, 0, 38, 17, 8, 112, HELL), () => {
        for (let i = 0; i < 9; i++) {
          const z = 18 + i * 10;
          const r = 38 - ((z - 8) * 21) / 104;
          const half = (k) => arc(0, 0, r, 45 - yawDegrees() + k, 135 - yawDegrees() + k, 14);
          linie(
            half(0).map(([x, y], j) => pr(x, y, z + (j - 7) * (i % 2 ? 0.9 : -0.9))),
            INK,
            0.8,
          );
        }
      }),
      zyl(0, 0, 9, 112, 126, HELL),
    ],
    sheets: () =>
      [0, 1, 2, 3].map((i) =>
        kasten(-60 + i * 4, -45 + i * 5, i * 13, 60 + i * 2, 45 + i * 3, i * 13 + 11, HELL, () => {
          if (i < 3) return;
          const f = AZ(50);
          for (const y of [-14, 8, 32])
            strich(
              f,
              Array.from({ length: 21 }, (_, j) => [-40 + j * 4.6, y + 4 * Math.sin(j / 3 + y)]),
              0.8,
            );
        }),
      ),
    roll: () => [
      kasten(-58, 0, 0, 58, 92, 2, HELL, () => {
        const f = AZ(2);
        poly(
          f,
          star(20, 9, 62).map(([x, y]) => [x - 26, y]),
          1,
        );
        ring(f, 26, 62, 17);
      }),
      zug(kreis(0, 26, 26, 40), 'x', -58, 58, HELL, true, () => {
        ring(AX(58), 0, 26, 17, 0.9);
        ring(AX(58), 0, 26, 9);
      }),
    ],
    shirt: () => [
      stand(
        [[-34, 0], [34, 0], [34, 66], [52, 54], [68, 76], [36, 108], [16, 110], ...arc(0, 110, 16, 0, -180, 10), [-16, 110], [-36, 108], [-68, 76], [-52, 54], [-34, 66]],
        9,
        (f) => {
          poly(f, gear(17, 56, 9), 1);
          ring(f, 0, 56, 6);
          strich(f, arc(0, 110, 21, -8, -172), 0.8);
        },
      ),
    ], // prettier-ignore
    mug: () => [
      { b: [30, -4, 10, 70, 4, 80], mal() {
        rohr([arc(34, 45, 25, -88, 88).map(([x, z]) => pr(x, 0, z))], 10);
      } },
      mit(zyl(0, 0, 38, 0, 90, HELL), () => {
        ring(AZ(90), 0, 0, 31);
        const f = (x, z) => { const a = Math.PI / 2 - (yaw - 0.785) - 0.785 + x / 38; return pr(38 * Math.cos(a), 38 * Math.sin(a), z); };
        poly(f, heart.map(([x, z]) => [-x * 0.36, 26 + z * 0.36]), 1);
      }),
    ], // prettier-ignore
    // Tools
    hammer: () => [
      smooth(rund(-8, 0, 8, 62, 7, 4), 14, (f) => { for (const z of [12, 20, 28, 36]) strich(f, [[-5, z], [5, z]], 0.8); }),
      stand([[-6, 62], [6, 62], [6, 112], [-6, 112]], 12),
      stand([[-26, 110], [22, 110], [22, 104], [40, 104], [40, 144], [22, 144], [22, 138], [-20, 140], [-58, 122], [-56, 117]], 18, (f) => strich(f, [[22, 110], [22, 138]], 1)),
    ], // prettier-ignore
    screwdriver: () => [
      stand([[-3, 0], [3, 0], [5, 8], [4, 18], [-4, 18], [-5, 8]], 5),
      zyl(0, 2, 4, 18, 74, HELL),
      zyl(0, 2, 9, 74, 82, HELL),
      zug(rund(-14, 82, 14, 146, 8, 5), 'y', -12, 14, HELL, false, () => { for (const x of [-5, 5]) strich(AY(14), [[x, 92], [x, 136]], 1); }),
    ], // prettier-ignore
    wrench: () => [
      smooth([
        ...arc(0, 14, 16, 60, -240, 26),
        ...arc(0, 128, 24, 236, 128, 12), [-9, 128], [0, 118], [9, 128],
        ...arc(0, 128, 24, 52, -56, 12),
      ], 9, (f) => { poly(f, kreis(0, 14, 8, 6), 1); poly(f, rund(-4, 42, 4, 92, 4, 4), 0.9); }),
    ], // prettier-ignore
    square: () => [
      stand([[-66, 0], [66, 0], [0, 66]], 6, (f) => {
        poly(f, [[-36, 14], [36, 14], [0, 48]], 1);
        for (let x = -52; x <= 52; x += 8) strich(f, [[x, 0], [x, x % 16 ? 5 : 9]], 0.8);
      }),
    ], // prettier-ignore
    saw: () => [
      stand([[-78, 34], ...Array.from({ length: 29 }, (_, i) => [-76 + i * 4, i % 2 ? 30 : 24]), [38, 24], [38, 62], [-78, 44]], 4),
      zug([[30, 16], [58, 10], [74, 20], [70, 40], [76, 62], [62, 74], [34, 68]], 'y', -5, 9, HELL, false, () => { poly(AY(9), rund(45, 26, 61, 58, 7, 5), 1); ring(AY(9), 37, 34, 2.5); ring(AY(9), 37, 56, 2.5); }),
    ], // prettier-ignore
    caliper: () => [
      stand([[-70, 40], [80, 40], [80, 56], [-54, 56], [-60, 74], [-66, 56], [-78, 56], [-78, 30], [-64, 0], [-60, 0], [-60, 40]], 5, (f) => {
        for (let i = 0; i < 12; i++) strich(f, [[8 + i * 6, 40], [8 + i * 6, i % 2 ? 44 : 48]], 0.8);
      }),
      zug([[-30, 34], [-34, 0], [-30, 0], [-16, 32], [6, 32], [6, 62], [-20, 62], [-25, 76], [-30, 62]], 'y', 2, 12, HELL, false, () => poly(AY(12), rund(-22, 42, 0, 56, 2, 3), 1)),
    ], // prettier-ignore
    tape: () => [
      kasten(38, 10, 0, 92, 24, 3, HELL, () => { for (let i = 0; i < 7; i++) strich(AZ(3), [[46 + i * 6, 24], [46 + i * 6, i % 2 ? 20 : 17]], 0.8); }),
      kasten(92, 9, -5, 95, 25, 5, HELL),
      zug([[-42, 0], [42, 0], [42, 34], ...arc(6, 40, 36, 0, 90, 10), ...arc(-10, 44, 32, 90, 180, 10)], 'y', 0, 34, HELL, true, () => { ring(AY(34), 0, 38, 25); ring(AY(34), 0, 38, 17); }),
    ], // prettier-ignore
    // Parts
    gear: () => [
      stand(gear(60, 60, 12), 20, (f) => {
        ring(f, 0, 60, 36);
        ring(f, 0, 60, 14);
      }),
    ],
    nut: () => [
      mit(prisma(hexagon(52), 0, 40, HELL), () => {
        ring(AZ(40), 0, 0, 36);
        ring(AZ(40), 0, 0, 28);
      }),
    ],
    bolt: () => [
      mit(zyl(0, 0, 17, 0, 92, HELL), () => {
        for (let z = 6; z < 60; z += 7)
          linie(
            arc(0, 0, 17, 45 - yawDegrees(), 135 - yawDegrees(), 14).map(([x, y], j) => pr(x, y, z + j * 0.35)),
            INK,
            0.9,
          );
      }),
      prisma(hexagon(33), 92, 116, HELL),
    ],
    bearing: () => [
      roundStand(56, 56, 0, 28, (f) => {
        ring(f, 0, 56, 45);
        ring(f, 0, 56, 26);
        for (let i = 0; i < 9; i++) ring(f, ...arc(0, 56, 35.5, i * 40, i * 40 + 1, 1)[0], 7);
        ring(f, 0, 56, 17);
      }),
    ],
    spring: () => [
      { b: [-34, -34, 0, 34, 34, 130], mal() {
        const at = (i) => { const a = (i * Math.PI) / 18; return pr(28 * Math.cos(a), 28 * Math.sin(a), 6 + i * 0.62); };
        const turns = 6 * 36;
        // The far half of each turn first, then the near one over it.
        for (const near of [false, true])
          for (let i = 0; i < turns; i += 1) {
            const a = ((i + 0.5) * Math.PI) / 18;
            if ((tiefe(Math.cos(a), Math.sin(a)) > 0) !== near) continue;
            let end = i;
            while (end < turns && (tiefe(Math.cos(((end + 0.5) * Math.PI) / 18), Math.sin(((end + 0.5) * Math.PI) / 18)) > 0) === near) end++;
            rohr([Array.from({ length: end - i + 1 }, (_, j) => at(i + j))], 7);
            i = end;
          }
      } },
    ], // prettier-ignore
    bracket: () => [
      kasten(-45, 0, 0, 45, 70, 9, HELL, () => { for (const x of [-22, 22]) ring(AZ(9), x, 44, 8); }),
      kasten(-45, -9, 0, 45, 0, 84, HELL, () => { for (const x of [-22, 22]) ring(AY(0), x, 60, 8); }),
      zug([[0, 9], [34, 9], [0, 43]], 'x', -4, 4, HELL),
    ], // prettier-ignore
    // Community
    bubble: () => [
      smooth([...rund(-60, 26, 60, 104, 18, 6).slice(0, 18), [-34, 26], [-38, 0], [-8, 26], ...rund(-60, 26, 60, 104, 18, 6).slice(18)], 12, (f) => { for (const x of [-28, 0, 28]) ring(f, x, 65, 8); }),
    ], // prettier-ignore
    calendar: () => [
      smooth(rund(-52, 0, 52, 96, 7, 4), 12, (f) => {
        strich(f, [[-52, 72], [52, 72]], 1);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) poly(f, vier(-41 + k * 22, 10 + r * 20, -25 + k * 22, 23 + r * 20), 1);
        strich(f, [[5, 37], [10, 32], [18, 42]], 1.2);
      }),
      ...[-28, 28].map((x) => smooth(rund(x - 4, 84, x + 4, 108, 4, 3), 18)),
    ], // prettier-ignore
    heart: () => [smooth(heart, 18, (f) => strich(f, arc(-26, 78, 17, 170, 95, 8), 1.1))],
    star: () => [stand(star(62, 29, 58), 16, (f) => poly(f, star(40, 19, 58), 1))],
    bulb: () => [
      smooth([...arc(0, 88, 40, -52, 232, 34), [-16, 40], [-16, 34], [16, 34], [16, 40]], 12, (f) => {
        strich(f, [[-8, 40], [-14, 80], [-5, 72], [0, 82], [5, 72], [14, 80], [8, 40]], 1.1);
        strich(f, [[-16, 40], [16, 40]], 1);
      }),
      stand(rund(-15, 8, 15, 34, 4, 3), 12, (f) => { for (const z of [17, 26]) strich(f, [[-15, z], [15, z]], 1); }),
      stand([[-8, 0], [8, 0], [8, 8], [-8, 8]], 11),
    ], // prettier-ignore
    key: () => [
      smooth([...arc(0, 116, 30, -74, 254, 34), [-8, 0], [0, -8], [8, 0], [8, 10], [22, 10], [22, 22], [8, 22], [8, 32], [18, 32], [18, 44], [8, 44]], 9, (f) => { ring(f, 0, 122, 11); strich(f, [[0, 8], [0, 78]], 0.9); }),
    ], // prettier-ignore
    gift: () => [
      kasten(-42, -42, 0, 42, 42, 58, HELL, () => { for (const x of [-8, 8]) { strich(AY(42), [[x, 0], [x, 58]], 1); strich(AX(42), [[x, 0], [x, 58]], 1); } }),
      kasten(-47, -47, 58, 47, 47, 76, HELL, () => {
        for (const x of [-8, 8]) { strich(AY(47), [[x, 58], [x, 76]], 1); strich(AX(47), [[x, 58], [x, 76]], 1); strich(AZ(76), [[x, -47], [x, 47]], 1); strich(AZ(76), [[-47, x], [47, x]], 1); }
      }),
      { b: [-34, -4, 76, 34, 4, 110], mal() { for (const k of [-1, 1]) rohr([bez([0, 0, 77], [k * 20, 0, 122], [k * 52, 0, 98], [0, 0, 77]).map((q) => pr(...q))], 6); } },
    ], // prettier-ignore
  };
  // How far the view is turned, in degrees; near sides of round things lie around 90 minus this.
  function yawDegrees() {
    return (yaw * 180) / Math.PI;
  }
  for (const [name, make] of Object.entries(things)) KACHEL[name] = [() => ({ T: make() }), -0.42, 0, 0.5];
}
