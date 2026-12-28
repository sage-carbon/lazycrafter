/**
 * Warm-wood Storybook ("Stardew Valley x Animal Crossing") Relativistic Street Renderer
 * - Pure Canvas 2D (zero WebGL driver risk, 100% crisp in WeChat mobile & desktop)
 * - Exact past light-cone transformation + subdivided hyperbolic walls + Terrell-Penrose back-walls
 * - Split-screen Newtonian vs Relativistic mode + 180-deg rearview look-back
 * - Top-down Light-Cone & Twin-Clock Minimap + 1-click PNG Experiment Card Exporter
 */

import {
  buildPresetComparisonTable,
  computeCommuteMetrics,
  dopplerFactorFromCosTheta,
  shiftColorRelativistic,
  subdivideQuad,
  transformLightConePoint,
} from "./engine.mjs";

const EYE_HEIGHT = 1.68;
const NEAR_Z = 0.42;

function rgbStr(rgb, alpha = 1) {
  if (alpha >= 0.999) return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
}

function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Clip a 3D camera-space polygon against the near plane z >= NEAR_Z.
 */
function clipPolyNear(pts) {
  if (!pts.length) return [];
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const aIn = a.zc >= NEAR_Z;
    const bIn = b.zc >= NEAR_Z;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = (NEAR_Z - a.zc) / (b.zc - a.zc);
      out.push({
        xc: a.xc + (b.xc - a.xc) * t,
        yc: a.yc + (b.yc - a.yc) * t,
        zc: NEAR_Z,
      });
    } else if (!aIn && bIn) {
      const t = (NEAR_Z - a.zc) / (b.zc - a.zc);
      out.push({
        xc: a.xc + (b.xc - a.xc) * t,
        yc: a.yc + (b.yc - a.yc) * t,
        zc: NEAR_Z,
      });
      out.push(b);
    }
  }
  return out;
}

/**
 * Transform a world-space point into camera coordinates (xc, yc, zc),
 * applying exact past light-cone Lorentz transform and optional 180-deg lookBack.
 */
function worldToCamera(pt, walkerZ, beta, opts) {
  const rel = {
    x: pt.x,
    y: pt.y - EYE_HEIGHT,
    z: pt.z - walkerZ,
  };
  const tr = transformLightConePoint(rel, beta, { aberration: opts.aberration });
  if (opts.lookBack) {
    return {
      xc: -tr.x,
      yc: tr.y,
      zc: -tr.z,
      doppler: tr.doppler,
      rPrime: tr.rPrime,
    };
  }
  return {
    xc: tr.x,
    yc: tr.y,
    zc: tr.z,
    doppler: tr.doppler,
    rPrime: tr.rPrime,
  };
}

/**
 * Render a single viewport slice (either full canvas or half of split-screen)
 * into ctx inside rect {x, y, w, h}.
 */
function renderViewport(ctx, rect, state, scene, overrideBeta = null, labelText = "") {
  const beta = overrideBeta !== null ? overrideBeta : state.beta;
  const walkerZ = state.walkerZ;
  const opts = {
    aberration: overrideBeta === 0 ? false : state.effects.aberration,
    doppler: overrideBeta === 0 ? false : state.effects.doppler,
    beaming: overrideBeta === 0 ? false : state.effects.beaming,
    includeIrUv: state.effects.includeIrUv,
    lookBack: state.lookBack,
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  const cx = rect.x + rect.w * 0.5;
  const horizonY = rect.y + rect.h * 0.45;
  const focal = Math.min(rect.w * 0.72, rect.h * 1.08);
  const lookDir = opts.lookBack ? -1 : 1;

  const project = (cPt) => ({
    sx: cx + (cPt.xc / cPt.zc) * focal,
    sy: horizonY - (cPt.yc / cPt.zc) * focal,
  });

  // 1. Cozy Sky with physical angle-dependent Relativistic Doppler + Beaming radial gradient
  const skyTopBase = [110, 182, 232];
  const skyMidBase = [166, 218, 242];
  const skyHorBase = [248, 240, 214];
  const dCenter = dopplerFactorFromCosTheta(lookDir * 1.0, beta);
  const dEdge = dopplerFactorFromCosTheta(lookDir * 0.55, beta);
  const dFar = dopplerFactorFromCosTheta(lookDir * 0.15, beta);

  const skyCenterCol = shiftColorRelativistic(skyHorBase, dCenter, opts);
  const skyMidCol = shiftColorRelativistic(skyMidBase, dEdge, opts);
  const skyOuterCol = shiftColorRelativistic(skyTopBase, dFar, opts);

  if (beta > 0.02 && (opts.doppler || opts.beaming)) {
    const grad = ctx.createRadialGradient(cx, horizonY - rect.h * 0.04, rect.w * 0.04, cx, horizonY, Math.max(rect.w, rect.h) * 0.92);
    grad.addColorStop(0, rgbStr(skyCenterCol));
    grad.addColorStop(0.42, rgbStr(skyMidCol));
    grad.addColorStop(1, rgbStr(skyOuterCol));
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, horizonY + 12);
    grad.addColorStop(0, rgbStr(skyTopBase));
    grad.addColorStop(0.62, rgbStr(skyMidBase));
    grad.addColorStop(1, rgbStr(skyHorBase));
    ctx.fillStyle = grad;
  }
  ctx.fillRect(rect.x, rect.y, rect.w, horizonY - rect.y + 18);

  // Warm Meadow Ground backdrop under horizon
  const meadowBase = [148, 198, 124];
  const meadowNearCol = shiftColorRelativistic([126, 178, 108], dopplerFactorFromCosTheta(lookDir * 0.35, beta), opts);
  const meadowFarCol = shiftColorRelativistic(meadowBase, dopplerFactorFromCosTheta(lookDir * 0.95, beta), opts);
  const groundGrad = ctx.createLinearGradient(rect.x, horizonY, rect.x, rect.y + rect.h);
  groundGrad.addColorStop(0, rgbStr(meadowFarCol));
  groundGrad.addColorStop(1, rgbStr(meadowNearCol));
  ctx.fillStyle = groundGrad;
  ctx.fillRect(rect.x, horizonY, rect.w, rect.y + rect.h - horizonY);

  // 2. Relativistic Sun & Fluffy Storybook Clouds in Sky
  const sunWorld = { x: 26, y: 38, z: walkerZ + lookDir * 115 };
  const sunCam = worldToCamera(sunWorld, walkerZ, beta, opts);
  if (sunCam.zc > 1) {
    const sp = project(sunCam);
    const sunCol = shiftColorRelativistic([255, 232, 148], sunCam.doppler, opts);
    const sunR = Math.max(12, Math.min(34, (1900 / sunCam.zc) * (rect.w / 720)));
    const halo = ctx.createRadialGradient(sp.sx, sp.sy, sunR * 0.25, sp.sx, sp.sy, sunR * 2.5);
    halo.addColorStop(0, rgbStr(sunCol, 0.95));
    halo.addColorStop(0.45, rgbStr(sunCol, 0.38));
    halo.addColorStop(1, rgbStr(sunCol, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sp.sx, sp.sy, sunR * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgbStr(sunCol);
    ctx.beginPath();
    ctx.arc(sp.sx, sp.sy, sunR, 0, Math.PI * 2);
    ctx.fill();
  }

  const cloudSeeds = [
    { x: -34, y: 26, z: 75, s: 1.1 },
    { x: -12, y: 30, z: 105, s: 1.25 },
    { x: 18, y: 24, z: 88, s: 0.95 },
    { x: 40, y: 28, z: 65, s: 1.05 },
    { x: -24, y: 23, z: -45, s: 0.9 },
    { x: 24, y: 25, z: -55, s: 1.0 },
  ];
  for (const cl of cloudSeeds) {
    const cCam = worldToCamera({ x: cl.x, y: cl.y, z: cl.z }, walkerZ, beta, opts);
    if (cCam.zc > 4 && cCam.zc < 450) {
      const cp = project(cCam);
      const sc = Math.max(0.25, Math.min(1.6, (55 / cCam.zc) * cl.s * (rect.w / 620)));
      const cCol = shiftColorRelativistic([255, 252, 244], cCam.doppler, opts);
      ctx.fillStyle = rgbStr(cCol, 0.88);
      ctx.beginPath();
      ctx.arc(cp.sx, cp.sy, 18 * sc, 0, Math.PI * 2);
      ctx.arc(cp.sx - 15 * sc, cp.sy + 4 * sc, 13 * sc, 0, Math.PI * 2);
      ctx.arc(cp.sx + 16 * sc, cp.sy + 4 * sc, 14 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rolling Cozy Hills along Horizon
  const hillCol = shiftColorRelativistic([116, 174, 108], dopplerFactorFromCosTheta(lookDir * 0.85, beta), opts);
  ctx.fillStyle = rgbStr(hillCol, 0.78);
  ctx.beginPath();
  ctx.moveTo(rect.x, horizonY + 2);
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const hx = rect.x + u * rect.w;
    const wave = Math.sin(u * Math.PI * 3.2 + 0.6) * 14 + Math.cos(u * Math.PI * 6.0) * 6;
    ctx.lineTo(hx, horizonY - 12 - Math.max(0, wave));
  }
  ctx.lineTo(rect.x + rect.w, horizonY + 2);
  ctx.closePath();
  ctx.fill();

  // 3. Collect all 3D drawables (road strips, sidewalks, subdivided shop walls/roofs/awnings/windows, trees, lamps, villagers)
  const drawables = [];

  const pushQuad = (quad3d, baseColor, strokeColor = null, lineWidth = 1, priorityBias = 0) => {
    const cPts = quad3d.map((p) => worldToCamera(p, walkerZ, beta, opts));
    if (cPts.every((p) => p.zc < NEAR_Z)) return;
    const clipped = clipPolyNear(cPts);
    if (clipped.length < 3) return;

    let avgZ = 0;
    let avgD = 0;
    let avgR = 0;
    for (const p of cPts) {
      avgZ += p.zc;
      avgD += p.doppler;
      avgR += p.rPrime;
    }
    avgZ /= cPts.length;
    avgD /= cPts.length;
    avgR /= cPts.length;

    const pts2d = clipped.map(project);
    // Quick viewport frustum cull
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts2d) {
      if (p.sx < minX) minX = p.sx;
      if (p.sx > maxX) maxX = p.sx;
      if (p.sy < minY) minY = p.sy;
      if (p.sy > maxY) maxY = p.sy;
    }
    if (maxX < rect.x - 40 || minX > rect.x + rect.w + 40 || maxY < rect.y - 40 || minY > rect.y + rect.h + 40) {
      return;
    }

    const fillCol = shiftColorRelativistic(baseColor, avgD, opts);
    const stCol = strokeColor ? shiftColorRelativistic(strokeColor, avgD, opts) : null;

    drawables.push({
      depth: avgR + priorityBias,
      draw: () => {
        ctx.beginPath();
        ctx.moveTo(pts2d[0].sx, pts2d[0].sy);
        for (let i = 1; i < pts2d.length; i++) ctx.lineTo(pts2d[i].sx, pts2d[i].sy);
        ctx.closePath();
        ctx.fillStyle = rgbStr(fillCol);
        ctx.fill();
        if (stCol) {
          ctx.strokeStyle = rgbStr(stCol, 0.72);
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        }
      },
    });
  };

  // Road & Sidewalk strips (-18m to 108m, 4m segments so hyperbolic curve renders smoothly)
  const roadStep = 4;
  for (let z = -18; z < 108; z += roadStep) {
    const z0 = z;
    const z1 = z + roadStep;
    const alt = Math.abs(Math.floor(z / roadStep)) % 2 === 0;
    // Cobblestone road
    pushQuad(
      [
        { x: -4.2, y: 0, z: z0 },
        { x: 4.2, y: 0, z: z0 },
        { x: 4.2, y: 0, z: z1 },
        { x: -4.2, y: 0, z: z1 },
      ],
      alt ? [220, 206, 180] : [212, 198, 171],
      [182, 166, 140],
      0.7,
      1000 // ground always behind buildings
    );
    // Warm wooden/cream sidewalks
    pushQuad(
      [
        { x: -7.1, y: 0.08, z: z0 },
        { x: -4.2, y: 0.08, z: z0 },
        { x: -4.2, y: 0.08, z: z1 },
        { x: -7.1, y: 0.08, z: z1 },
      ],
      alt ? [238, 224, 196] : [231, 217, 188],
      [188, 162, 128],
      0.7,
      998
    );
    pushQuad(
      [
        { x: 4.2, y: 0.08, z: z0 },
        { x: 7.1, y: 0.08, z: z0 },
        { x: 7.1, y: 0.08, z: z1 },
        { x: 4.2, y: 0.08, z: z1 },
      ],
      alt ? [238, 224, 196] : [231, 217, 188],
      [188, 162, 128],
      0.7,
      998
    );
    // Dashed cream centerline
    if (alt) {
      pushQuad(
        [
          { x: -0.14, y: 0.02, z: z0 + 0.6 },
          { x: 0.14, y: 0.02, z: z0 + 0.6 },
          { x: 0.14, y: 0.02, z: z1 - 0.6 },
          { x: -0.14, y: 0.02, z: z1 - 0.6 },
        ],
        [255, 250, 236],
        null,
        0,
        995
      );
    }
    // Zebra crosswalk every 24m
    if (z >= 0 && z % 24 === 4) {
      for (let sx = -3.4; sx <= 3.0; sx += 1.15) {
        pushQuad(
          [
            { x: sx, y: 0.03, z: z0 + 0.5 },
            { x: sx + 0.62, y: 0.03, z: z0 + 0.5 },
            { x: sx + 0.62, y: 0.03, z: z0 + 2.8 },
            { x: sx, y: 0.03, z: z0 + 2.8 },
          ],
          [255, 251, 240],
          null,
          0,
          994
        );
      }
    }
  }

  // 4. Cozy Timber-Frame Shops (Subdivided for true hyperbolic curvature & Terrell-Penrose rotation!)
  const woodTrim = [138, 86, 52];
  const windowGlow = [255, 236, 162];
  const doorColor = [166, 102, 58];

  for (const shop of scene.shops) {
    const xFront = shop.side * 7.2;
    const xBack = shop.side * 14.2;
    const xMid = (xFront + xBack) * 0.5;
    const h = shop.height;
    const rTop = h + shop.roofH;
    const z0 = shop.z0;
    const z1 = shop.z1;
    const zMid = (z0 + z1) * 0.5;

    // Street-facing main wall (subdivided 5x2 along Z and Y)
    const mainWall = [
      { x: xFront, y: h, z: z0 },
      { x: xFront, y: h, z: z1 },
      { x: xFront, y: 0, z: z1 },
      { x: xFront, y: 0, z: z0 },
    ];
    for (const sq of subdivideQuad(mainWall, 5, 2)) {
      pushQuad(sq, shop.wallColor, woodTrim, 0.9);
    }

    // Near side gable wall (at z0)
    const nearWall = [
      { x: xFront, y: h, z: z0 },
      { x: xBack, y: h, z: z0 },
      { x: xBack, y: 0, z: z0 },
      { x: xFront, y: 0, z: z0 },
    ];
    for (const sq of subdivideQuad(nearWall, 2, 2)) {
      pushQuad(sq, shop.sideColor, woodTrim, 0.9);
    }
    // Near gable triangle
    pushQuad(
      [
        { x: xFront, y: h, z: z0 },
        { x: xMid, y: rTop, z: z0 },
        { x: xBack, y: h, z: z0 },
      ],
      shop.sideColor,
      woodTrim,
      1.0
    );

    // Far/Back side gable wall (at z1) — becomes visibly rotated into view via Terrell-Penrose effect!
    const farWall = [
      { x: xFront, y: h, z: z1 },
      { x: xBack, y: h, z: z1 },
      { x: xBack, y: 0, z: z1 },
      { x: xFront, y: 0, z: z1 },
    ];
    for (const sq of subdivideQuad(farWall, 2, 2)) {
      // Distinct slightly warmer tint so Terrell-Penrose rotated back wall reads unmistakably
      pushQuad(sq, [Math.max(0, shop.sideColor[0] - 14), Math.max(0, shop.sideColor[1] - 16), Math.max(0, shop.sideColor[2] - 16)], woodTrim, 0.9);
    }
    pushQuad(
      [
        { x: xFront, y: h, z: z1 },
        { x: xMid, y: rTop, z: z1 },
        { x: xBack, y: h, z: z1 },
      ],
      shop.sideColor,
      woodTrim,
      1.0
    );

    // Pitched Cozy Roof (subdivided 5x2)
    const roofSlope = [
      { x: xFront - shop.side * 0.45, y: h - 0.15, z: z0 - 0.3 },
      { x: xFront - shop.side * 0.45, y: h - 0.15, z: z1 + 0.3 },
      { x: xMid, y: rTop, z: z1 + 0.3 },
      { x: xMid, y: rTop, z: z0 - 0.3 },
    ];
    for (const sq of subdivideQuad(roofSlope, 5, 2)) {
      pushQuad(sq, shop.roofColor, [96, 52, 34], 0.9);
    }

    // Striped Shop Awning (6 stripes along Z)
    const awnYTop = 3.15;
    const awnYBot = 2.45;
    const awnXOut = xFront - shop.side * 1.18;
    const stripes = 6;
    for (let s = 0; s < stripes; s++) {
      const sz0 = z0 + 0.6 + ((z1 - z0 - 1.2) * s) / stripes;
      const sz1 = z0 + 0.6 + ((z1 - z0 - 1.2) * (s + 1)) / stripes;
      pushQuad(
        [
          { x: xFront - shop.side * 0.05, y: awnYTop, z: sz0 },
          { x: xFront - shop.side * 0.05, y: awnYTop, z: sz1 },
          { x: awnXOut, y: awnYBot, z: sz1 },
          { x: awnXOut, y: awnYBot, z: sz0 },
        ],
        s % 2 === 0 ? shop.awningA : shop.awningB,
        woodTrim,
        0.8,
        -0.35
      );
    }

    // Cozy Warm Windows & Wooden Door (slightly proud of wall to avoid overlap)
    const wX = xFront - shop.side * 0.07;
    // Door
    pushQuad(
      [
        { x: wX, y: 2.2, z: zMid - 0.75 },
        { x: wX, y: 2.2, z: zMid + 0.75 },
        { x: wX, y: 0.05, z: zMid + 0.75 },
        { x: wX, y: 0.05, z: zMid - 0.75 },
      ],
      doorColor,
      woodTrim,
      1.1,
      -0.25
    );
    // Upper & side glowing windows
    const winZones = [
      [z0 + 1.2, z0 + 3.2, 0.85, 2.15],
      [z1 - 3.2, z1 - 1.2, 0.85, 2.15],
      [z0 + 1.5, z0 + 3.5, 3.65, 4.75],
      [z1 - 3.5, z1 - 1.5, 3.65, 4.75],
    ];
    for (const [wz0, wz1, wy0, wy1] of winZones) {
      if (wy1 > h - 0.25) continue;
      pushQuad(
        [
          { x: wX, y: wy1, z: wz0 },
          { x: wX, y: wy1, z: wz1 },
          { x: wX, y: wy0, z: wz1 },
          { x: wX, y: wy0, z: wz0 },
        ],
        windowGlow,
        woodTrim,
        1.2,
        -0.25
      );
    }

    // Hanging Wooden Signboard (crisp readable label only when comfortably visible and not clipped by HUD)
    const signCam = worldToCamera({ x: xFront - shop.side * 0.25, y: 3.58, z: zMid }, walkerZ, beta, opts);
    if (signCam.zc > 4.2 && signCam.zc < 56) {
      const sp = project(signCam);
      const scale = Math.min(1.25, Math.max(0.45, (15 / signCam.zc) * (rect.w / 620)));
      const padX = 7 * scale;
      const fontSize = Math.round(13.5 * scale);
      if (fontSize >= 8 && sp.sy > rect.y + 44 && sp.sy < rect.y + rect.h - 24 && sp.sx > rect.x + 28 && sp.sx < rect.x + rect.w - 28) {
        const bgCol = shiftColorRelativistic(shop.signBg, signCam.doppler, opts);
        const fgCol = shiftColorRelativistic([255, 248, 230], signCam.doppler, opts);
        const bdCol = shiftColorRelativistic([243, 190, 75], signCam.doppler, opts);
        drawables.push({
          depth: signCam.rPrime - 0.5,
          draw: () => {
            ctx.save();
            ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
            const tw = ctx.measureText(shop.sign).width;
            const bw = tw + padX * 2;
            const bh = fontSize + 8 * scale;
            drawRoundRect(ctx, sp.sx - bw / 2, sp.sy - bh / 2, bw, bh, 5 * scale);
            ctx.fillStyle = rgbStr(bgCol, 0.94);
            ctx.fill();
            ctx.strokeStyle = rgbStr(bdCol, 0.9);
            ctx.lineWidth = Math.max(1, 1.5 * scale);
            ctx.stroke();
            ctx.fillStyle = rgbStr(fgCol);
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(shop.sign, sp.sx, sp.sy + 0.5);
            ctx.restore();
          },
        });
      }
    }
  }

  // 5. Storybook Trees & Warm Streetlamps
  for (const tree of scene.trees) {
    const baseCam = worldToCamera({ x: tree.x, y: 0.08, z: tree.z }, walkerZ, beta, opts);
    const topCam = worldToCamera({ x: tree.x, y: 3.9, z: tree.z }, walkerZ, beta, opts);
    if (baseCam.zc < NEAR_Z || topCam.zc < NEAR_Z || baseCam.zc > 140) continue;
    const bp = project(baseCam);
    const tp = project(topCam);
    if (bp.sx < rect.x - 60 || bp.sx > rect.x + rect.w + 60) continue;
    const hPx = Math.max(6, bp.sy - tp.sy);
    const trunkW = Math.max(2, hPx * 0.14);
    const crownR = Math.max(5, hPx * 0.36);
    const trunkCol = shiftColorRelativistic([136, 86, 52], baseCam.doppler, opts);
    const crownCol = shiftColorRelativistic(tree.crownColor, topCam.doppler, opts);
    const crownHi = shiftColorRelativistic(
      [Math.min(255, tree.crownColor[0] + 34), Math.min(255, tree.crownColor[1] + 28), Math.min(255, tree.crownColor[2] + 18)],
      topCam.doppler,
      opts
    );
    const outlineCol = shiftColorRelativistic([54, 92, 54], topCam.doppler, opts);
    drawables.push({
      depth: baseCam.rPrime - 0.15,
      draw: () => {
        ctx.fillStyle = rgbStr(trunkCol);
        ctx.fillRect(bp.sx - trunkW / 2, tp.sy + hPx * 0.42, trunkW, hPx * 0.58);
        ctx.fillStyle = rgbStr(crownCol);
        ctx.strokeStyle = rgbStr(outlineCol, 0.7);
        ctx.lineWidth = Math.max(1, hPx * 0.025);
        ctx.beginPath();
        ctx.arc(tp.sx, tp.sy + crownR * 0.45, crownR, 0, Math.PI * 2);
        ctx.arc(tp.sx - crownR * 0.58, tp.sy + crownR * 0.82, crownR * 0.72, 0, Math.PI * 2);
        ctx.arc(tp.sx + crownR * 0.58, tp.sy + crownR * 0.82, crownR * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Sunlit highlight puff
        ctx.fillStyle = rgbStr(crownHi, 0.75);
        ctx.beginPath();
        ctx.arc(tp.sx - crownR * 0.2, tp.sy + crownR * 0.25, crownR * 0.44, 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }

  for (const lamp of scene.lamps) {
    const baseCam = worldToCamera({ x: lamp.x, y: 0.08, z: lamp.z }, walkerZ, beta, opts);
    const topCam = worldToCamera({ x: lamp.x, y: 3.45, z: lamp.z }, walkerZ, beta, opts);
    if (baseCam.zc < NEAR_Z || topCam.zc < NEAR_Z || baseCam.zc > 120) continue;
    const bp = project(baseCam);
    const tp = project(topCam);
    if (bp.sx < rect.x - 30 || bp.sx > rect.x + rect.w + 30) continue;
    const hPx = Math.max(5, bp.sy - tp.sy);
    const postCol = shiftColorRelativistic([78, 62, 48], baseCam.doppler, opts);
    const bulbCol = shiftColorRelativistic([255, 226, 130], topCam.doppler, opts);
    drawables.push({
      depth: baseCam.rPrime - 0.1,
      draw: () => {
        ctx.strokeStyle = rgbStr(postCol);
        ctx.lineWidth = Math.max(1.5, hPx * 0.045);
        ctx.beginPath();
        ctx.moveTo(bp.sx, bp.sy);
        ctx.lineTo(tp.sx, tp.sy);
        ctx.stroke();
        const r = Math.max(2.5, hPx * 0.11);
        const glow = ctx.createRadialGradient(tp.sx, tp.sy, r * 0.2, tp.sx, tp.sy, r * 2.6);
        glow.addColorStop(0, rgbStr(bulbCol, 0.92));
        glow.addColorStop(1, rgbStr(bulbCol, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(tp.sx, tp.sy, r * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgbStr(bulbCol);
        ctx.beginPath();
        ctx.arc(tp.sx, tp.sy, r, 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }

  // 6. Cute Q-Style Villagers lining the sidewalk (with lively bobbing & safe compact bubbles)
  const bobPhase = state.animTick || 0;
  for (const vil of scene.villagers) {
    const baseCam = worldToCamera({ x: vil.x, y: 0.08, z: vil.z }, walkerZ, beta, opts);
    const headCam = worldToCamera({ x: vil.x, y: 1.55, z: vil.z }, walkerZ, beta, opts);
    if (baseCam.zc < NEAR_Z + 0.5 || headCam.zc < NEAR_Z + 0.5 || baseCam.zc > 85) continue;
    const bp = project(baseCam);
    const hp = project(headCam);
    if (bp.sx < rect.x - 30 || bp.sx > rect.x + rect.w + 30) continue;
    const hPx = Math.max(8, bp.sy - hp.sy);
    const headR = Math.max(3.5, hPx * 0.28);
    const bob = Math.sin(bobPhase * 0.08 + vil.z) * Math.min(2.2, hPx * 0.04);
    const shirtCol = shiftColorRelativistic(vil.shirt, baseCam.doppler, opts);
    const hatCol = shiftColorRelativistic(vil.hat, headCam.doppler, opts);
    const skinCol = shiftColorRelativistic([255, 224, 192], headCam.doppler, opts);
    const inkCol = shiftColorRelativistic([59, 39, 25], headCam.doppler, opts);
    drawables.push({
      depth: baseCam.rPrime - 0.2,
      draw: () => {
        // Ground shadow
        ctx.fillStyle = "rgba(42,30,18,0.22)";
        ctx.beginPath();
        ctx.ellipse(bp.sx, bp.sy, headR * 1.15, Math.max(2, headR * 0.35), 0, 0, Math.PI * 2);
        ctx.fill();
        // Rounded chubby body
        ctx.fillStyle = rgbStr(shirtCol);
        ctx.strokeStyle = rgbStr(inkCol, 0.85);
        ctx.lineWidth = Math.max(1, hPx * 0.035);
        drawRoundRect(ctx, bp.sx - headR * 0.9, hp.sy + headR * 0.9 + bob, headR * 1.8, hPx * 0.56, headR * 0.55);
        ctx.fill();
        ctx.stroke();
        // Round Q head
        ctx.fillStyle = rgbStr(skinCol);
        ctx.beginPath();
        ctx.arc(hp.sx, hp.sy + headR * 0.25 + bob, headR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cozy cap / beret
        ctx.fillStyle = rgbStr(hatCol);
        ctx.beginPath();
        ctx.arc(hp.sx, hp.sy - headR * 0.1 + bob, headR * 0.95, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Eyes when close enough
        if (headR >= 6) {
          ctx.fillStyle = rgbStr(inkCol);
          ctx.beginPath();
          ctx.arc(hp.sx - headR * 0.32, hp.sy + headR * 0.3 + bob, Math.max(1.2, headR * 0.11), 0, Math.PI * 2);
          ctx.arc(hp.sx + headR * 0.32, hp.sy + headR * 0.3 + bob, Math.max(1.2, headR * 0.11), 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });
  }

  // Painter's sort: farthest first
  drawables.sort((a, b) => b.depth - a.depth);
  for (const item of drawables) {
    item.draw();
  }

  // 7. Relativistic Headlight Tunnel Vignette + Crisp Minimal HUD Pill (guaranteed zero overlap!)
  if (beta >= 0.35 && opts.beaming && !opts.lookBack) {
    const vigAlpha = Math.min(0.42, (beta - 0.3) * 0.56);
    const vig = ctx.createRadialGradient(cx, horizonY, rect.w * 0.16, cx, horizonY, Math.max(rect.w, rect.h) * 0.78);
    vig.addColorStop(0, "rgba(215, 244, 255, 0.08)");
    vig.addColorStop(0.55, "rgba(18, 32, 48, 0)");
    vig.addColorStop(1, `rgba(22, 18, 30, ${vigAlpha.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }

  // Top-left compact wooden pill inside viewport
  if (labelText) {
    const isCompact = rect.w < 260;
    const fs = isCompact ? 11 : 12.5;
    ctx.font = `800 ${fs}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
    const tw = ctx.measureText(labelText).width;
    const pw = tw + (isCompact ? 14 : 20);
    const ph = isCompact ? 22 : 26;
    const px = rect.x + 10;
    const py = rect.y + 10;
    drawRoundRect(ctx, px, py, pw, ph, ph / 2);
    ctx.fillStyle = overrideBeta === 0 ? "rgba(255, 251, 240, 0.92)" : "rgba(44, 30, 18, 0.86)";
    ctx.fill();
    ctx.strokeStyle = overrideBeta === 0 ? "#8f5b38" : "#f3be4b";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = overrideBeta === 0 ? "#3b2719" : "#fffbf0";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(labelText, px + (isCompact ? 7 : 10), py + ph / 2 + 0.5);
  }

  ctx.restore();
}

/**
 * Render main first-person street canvas (full relativistic or split-screen comparison).
 */
export function renderStreetView(canvas, state, scene) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || 720;
  const cssH = canvas.clientHeight || 400;
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(dpr, dpr);
  drawStreetIntoContext(ctx, cssW, cssH, state, scene);
  ctx.restore();
}

export function drawStreetIntoContext(ctx, w, h, state, scene) {
  if (state.splitMode) {
    const half = Math.floor(w / 2);
    renderViewport(ctx, { x: 0, y: 0, w: half, h }, state, scene, 0, "日常牛顿眼 (v/c≈0)");
    renderViewport(
      ctx,
      { x: half, y: 0, w: w - half, h },
      state,
      scene,
      null,
      `慢光速眼 (${state.beta.toFixed(2)}c)`
    );
    // Crisp warm-wood center split divider
    ctx.fillStyle = "#8f5b38";
    ctx.fillRect(half - 2, 0, 4, h);
    ctx.fillStyle = "#fffbf0";
    ctx.fillRect(half - 1, 0, 2, h);
  } else {
    const dirTag = state.lookBack ? "回头看 · " : "";
    const pill =
      state.beta < 0.001
        ? `${dirTag}正常日常视界 · β = 0`
        : `${dirTag}${state.vKmh.toFixed(2)} km/h · β = ${state.beta.toFixed(2)}c · γ = ${state.metrics.gamma.toFixed(2)}×`;
    renderViewport(ctx, { x: 0, y: 0, w, h }, state, scene, null, pill);
  }
}

/**
 * Render top-down 100m Town Map + Relativistic Aberration Cone + Animated Q-Walker + Twin Wooden Clocks.
 * Carefully laid out with explicit non-overlapping zones so 390px mobile portrait has ZERO text collisions.
 */
export function renderSpacetimeMinimap(canvas, state, scene) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || 640;
  const cssH = canvas.clientHeight || 204;
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(dpr, dpr);

  const w = cssW;
  const h = cssH;
  const compact = w < 440;

  // Warm cream sketchbook background
  ctx.fillStyle = "#fffbf0";
  ctx.fillRect(0, 0, w, h);
  // Subtle grid dots
  ctx.fillStyle = "rgba(143, 91, 56, 0.1)";
  for (let gx = 12; gx < w; gx += 16) {
    for (let gy = 12; gy < h; gy += 16) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  // Reserve explicit top header zone (0..32) and right/bottom twin-clock zone
  const headerH = 30;
  const clockPanelW = compact ? 0 : 210;
  const mapX0 = 14;
  const mapW = w - mapX0 - 14 - clockPanelW - (compact ? 0 : 12);
  const mapY0 = headerH + 4;
  const mapH = compact ? 106 : h - mapY0 - 14;

  // Header strip (single clean line, never collides with map)
  ctx.font = `800 ${compact ? 11.5 : 13}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
  ctx.fillStyle = "#3b2719";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    compact
      ? `俯视光锥图 · 背后 ${state.metrics.forwardSweepDeg.toFixed(1)}° 甩到眼前`
      : `俯视 100m 商店街光锥 · 背后 ${state.metrics.forwardSweepDeg.toFixed(1)}° 街景被光行差甩进前方视野`,
    14,
    17
  );

  // Map wooden frame
  drawRoundRect(ctx, mapX0, mapY0, mapW, mapH, 10);
  ctx.fillStyle = "#e8f3e2";
  ctx.fill();
  ctx.strokeStyle = "#8f5b38";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Clip inside map frame
  ctx.save();
  drawRoundRect(ctx, mapX0 + 1, mapY0 + 1, mapW - 2, mapH - 2, 9);
  ctx.clip();

  const roadCy = mapY0 + mapH * 0.54;
  const roadH = Math.max(20, mapH * 0.24);
  const mapZToX = (z) => mapX0 + 18 + ((z + 16) / 122) * (mapW - 36);

  // Road band
  ctx.fillStyle = "#ded0b4";
  ctx.fillRect(mapX0, roadCy - roadH / 2, mapW, roadH);
  ctx.strokeStyle = "#fffbf0";
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(mapX0 + 8, roadCy);
  ctx.lineTo(mapX0 + mapW - 8, roadCy);
  ctx.stroke();
  ctx.setLineDash([]);

  // Mini shop roofs along top & bottom of road
  for (const shop of scene.shops) {
    const sx0 = mapZToX(shop.z0);
    const sx1 = mapZToX(shop.z1);
    const sw = Math.max(8, sx1 - sx0);
    const sh = Math.max(10, mapH * 0.16);
    const sy = shop.side < 0 ? roadCy - roadH / 2 - sh - 5 : roadCy + roadH / 2 + 5;
    drawRoundRect(ctx, sx0, sy, sw, sh, 3);
    ctx.fillStyle = rgbStr(shop.roofColor);
    ctx.fill();
    ctx.strokeStyle = "#5c3921";
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Walker position & Relativistic Aberration Forward-Hemisphere Fan!
  const wx = mapZToX(state.walkerZ);
  const wy = roadCy;
  const sweepRad = (state.metrics.forwardSweepDeg * Math.PI) / 180;
  const fanR = Math.min(mapW * 0.34, mapH * 0.68);

  // Rear redshift arc
  ctx.fillStyle = "rgba(218, 92, 64, 0.22)";
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.arc(wx, wy, fanR * 0.72, sweepRad, Math.PI * 2 - sweepRad);
  ctx.closePath();
  ctx.fill();

  // Forward blueshift aberration fan (sweeps from -sweepRad to +sweepRad around +X!)
  ctx.fillStyle = state.beta > 0.05 ? "rgba(74, 152, 224, 0.30)" : "rgba(58, 139, 92, 0.22)";
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.arc(wx, wy, fanR, -sweepRad, sweepRad);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = state.beta > 0.05 ? "#2e78be" : "#3a8b5c";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(wx, wy, fanR, -sweepRad, sweepRad);
  ctx.stroke();

  // Cute Q-Character Walker on minimap
  const bob = Math.sin((state.animTick || 0) * 0.14) * (state.vKmh > 0 ? 1.5 : 0);
  ctx.fillStyle = "#f3be4b";
  ctx.strokeStyle = "#3b2719";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(wx, wy + bob, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Tiny facing dot
  ctx.fillStyle = "#3b2719";
  ctx.beginPath();
  ctx.arc(wx + (state.lookBack ? -3 : 3), wy - 1 + bob, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // 0m & 100m wooden mileposts (fixed bottom corners inside map, never collide)
  ctx.font = `700 10px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillStyle = "#5c432e";
  ctx.textAlign = "left";
  ctx.fillText("0m 起点", mapX0 + 8, mapY0 + mapH - 9);
  ctx.textAlign = "right";
  ctx.fillText(`100m 终点 (你眼里 ${state.metrics.contractedLengthM.toFixed(1)}m)`, mapX0 + mapW - 8, mapY0 + mapH - 9);

  ctx.restore(); // end map clip

  // Twin Wooden Clocks Zone (right side on desktop, cleanly below map on 390px mobile — ZERO overlap!)
  const clkX0 = compact ? 14 : mapX0 + mapW + 12;
  const clkY0 = compact ? mapY0 + mapH + 10 : mapY0;
  const clkW = compact ? w - 28 : clockPanelW;
  const clkH = compact ? h - clkY0 - 10 : mapH;

  drawRoundRect(ctx, clkX0, clkY0, clkW, clkH, 10);
  ctx.fillStyle = "#f9f1df";
  ctx.fill();
  ctx.strokeStyle = "#8f5b38";
  ctx.lineWidth = 2;
  ctx.stroke();

  const drawClockMini = (cx, cy, r, secVal, title, accent, subText) => {
    // Dial
    ctx.fillStyle = "#fffbf0";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hand angle
    const ang = -Math.PI / 2 + ((secVal || 0) / 60) * Math.PI * 2;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * (r * 0.72), cy + Math.sin(ang) * (r * 0.72));
    ctx.stroke();
    ctx.fillStyle = "#3b2719";
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#765c47";
    ctx.font = `700 ${compact ? 10.5 : 11}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText(title, cx, cy + r + 13);
    ctx.fillStyle = accent;
    ctx.font = `800 ${compact ? 12.5 : 13.5}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(subText, cx, cy + r + 28);
  };

  const streetT = state.metrics.streetClockSec !== null ? state.metrics.streetClockSec : 0;
  const walkerT = state.metrics.walkerClockSec !== null ? state.metrics.walkerClockSec : 0;
  const streetLabel = state.metrics.streetClockSec !== null ? `${streetT.toFixed(1)}s` : "静止";
  const walkerLabel = state.metrics.walkerClockSec !== null ? `${walkerT.toFixed(1)}s` : "静止";

  if (compact) {
    // Horizontal layout inside bottom panel on 390px mobile
    const r = 15;
    const cy = clkY0 + 24;
    drawClockMini(clkX0 + clkW * 0.21, cy, r, streetT, "街边时钟", "#c85a3a", streetLabel);
    drawClockMini(clkX0 + clkW * 0.53, cy, r, walkerT, "你的手表", "#2e78be", walkerLabel);
    // Time-saved badge on right
    ctx.textAlign = "center";
    ctx.fillStyle = "#765c47";
    ctx.font = `700 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText("100m 少老", clkX0 + clkW * 0.84, clkY0 + 30);
    ctx.fillStyle = "#2b7a4b";
    ctx.font = `800 15px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(
      state.metrics.timeSavedSec >= 0.05 ? `-${state.metrics.timeSavedSec.toFixed(1)}s` : "0.0s",
      clkX0 + clkW * 0.84,
      clkY0 + 54
    );
  } else {
    // Desktop right-side wooden twin-clock panel
    ctx.textAlign = "center";
    ctx.fillStyle = "#3b2719";
    ctx.font = `800 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText("走完 100 米双时钟实测", clkX0 + clkW / 2, clkY0 + 18);

    const r = 24;
    const cy = clkY0 + 58;
    drawClockMini(clkX0 + clkW * 0.28, cy, r, streetT, "街边时钟", "#c85a3a", streetLabel);
    drawClockMini(clkX0 + clkW * 0.72, cy, r, walkerT, "你的手表", "#2e78be", walkerLabel);

    // Bottom highlight pill
    const pillY = clkY0 + clkH - 30;
    drawRoundRect(ctx, clkX0 + 12, pillY, clkW - 24, 22, 11);
    ctx.fillStyle = state.metrics.timeSavedSec >= 0.1 ? "#dff3e4" : "#efe5cf";
    ctx.fill();
    ctx.fillStyle = state.metrics.timeSavedSec >= 0.1 ? "#24663f" : "#765c47";
    ctx.font = `800 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText(
      state.metrics.timeSavedSec >= 0.1
        ? `你的手表少走了 ${state.metrics.timeSavedSec.toFixed(1)} 秒`
        : "速度为 0 或真实光速 · 无时间差",
      clkX0 + clkW / 2,
      pillY + 11.5
    );
  }

  ctx.restore();
}

/**
 * Render a crisp 1080x1180 warm-wood Experiment Result Card PNG directly in browser Canvas.
 */
export function renderExperimentCardCanvas(state, scene) {
  const W = 1080;
  const H = 1180;
  const cvs = document.createElement("canvas");
  cvs.width = W;
  cvs.height = H;
  const ctx = cvs.getContext("2d");

  // Meadow dot background
  ctx.fillStyle = "#e7f1e3";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(82, 130, 88, 0.16)";
  for (let gx = 16; gx < W; gx += 22) {
    for (let gy = 16; gy < H; gy += 22) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Main wooden card
  drawRoundRect(ctx, 36, 36, W - 72, H - 72, 24);
  ctx.fillStyle = "#fffbf0";
  ctx.fill();
  ctx.strokeStyle = "#8f5b38";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Awning top stripe inside card
  ctx.save();
  drawRoundRect(ctx, 38, 38, W - 76, 22, 18);
  ctx.clip();
  for (let sx = 36; sx < W - 36; sx += 44) {
    ctx.fillStyle = ((sx - 36) / 44) % 2 === 0 ? "#3a8b5c" : "#f3be4b";
    ctx.fillRect(sx, 36, 44, 24);
  }
  ctx.restore();

  // Eyebrow pill & Title
  drawRoundRect(ctx, 72, 82, 184, 38, 19);
  ctx.fillStyle = "#f3be4b";
  ctx.fill();
  ctx.strokeStyle = "#b56c10";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#46260b";
  ctx.font = `800 20px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("懒人手工 · #004", 164, 102);

  ctx.textAlign = "left";
  ctx.fillStyle = "#3b2719";
  ctx.font = `800 40px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
  ctx.fillText("如果光速只有 5 km/h · 街道实测成绩单", 72, 160);

  const m = state.metrics;
  ctx.fillStyle = "#765c47";
  ctx.font = `600 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
  ctx.fillText(
    `当前实验档位：步行 ${m.vKmh.toFixed(2)} km/h ｜ 光速 ${m.cKmh > 1000 ? "30万 km/s" : `${m.cKmh.toFixed(1)} km/h`} ｜ β = ${m.beta.toFixed(2)}c`,
    72,
    204
  );

  // Side-by-side Live Street Comparison Canvas (Left: Newtonian, Right: Relativistic)
  const viewY = 236;
  const viewH = 330;
  const viewW = W - 144;
  ctx.save();
  drawRoundRect(ctx, 72, viewY, viewW, viewH, 16);
  ctx.clip();
  ctx.translate(72, viewY);
  drawStreetIntoContext(
    ctx,
    viewW,
    viewH,
    { ...state, splitMode: true, lookBack: false },
    scene
  );
  ctx.restore();
  drawRoundRect(ctx, 72, viewY, viewW, viewH, 16);
  ctx.strokeStyle = "#8f5b38";
  ctx.lineWidth = 4;
  ctx.stroke();

  // 4 Big Metric Tiles
  const tiles = [
    { label: "洛伦兹因子 γ", value: `${m.gamma.toFixed(2)}×`, sub: `β = ${m.beta.toFixed(2)}c`, color: "#2e78be" },
    { label: "100m 街道在你眼里", value: `${m.contractedLengthM.toFixed(1)} m`, sub: `收缩掉 ${(100 - m.contractedLengthM).toFixed(1)} 米`, color: "#3a8b5c" },
    {
      label: "走完 100m 手表少走",
      value: m.timeSavedSec >= 0.05 ? `${m.timeSavedSec.toFixed(1)} 秒` : "0.0 秒",
      sub: m.streetClockSec ? `路人 ${m.streetClockSec.toFixed(1)}s vs 你 ${m.walkerClockSec.toFixed(1)}s` : "原地静止",
      color: "#c85a3a",
    },
    {
      label: "背后甩到眼前的视角",
      value: `${m.forwardSweepDeg.toFixed(1)}°`,
      sub: `前方蓝移 ${m.dopplerFront.toFixed(2)}×`,
      color: "#b56c10",
    },
  ];
  const tileW = (viewW - 36) / 4;
  const tileY = viewY + viewH + 28;
  const tileH = 148;
  tiles.forEach((t, idx) => {
    const tx = 72 + idx * (tileW + 12);
    drawRoundRect(ctx, tx, tileY, tileW, tileH, 14);
    ctx.fillStyle = "#f9f1df";
    ctx.fill();
    ctx.strokeStyle = "#d4bc96";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#765c47";
    ctx.font = `700 17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText(t.label, tx + 16, tileY + 30);
    ctx.fillStyle = t.color;
    ctx.font = `800 34px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(t.value, tx + 16, tileY + 78);
    ctx.fillStyle = "#5c432e";
    ctx.font = `600 15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.fillText(t.sub, tx + 16, tileY + 118);
  });

  // Benchmark Table (4 key walk speeds at c = 5 km/h)
  const tblY = tileY + tileH + 34;
  ctx.fillStyle = "#3b2719";
  ctx.font = `800 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
  ctx.fillText("光速 = 5 km/h 下的四档步行相对论实测对照", 72, tblY);

  const rows = buildPresetComparisonTable(100).slice(0, 4);
  const rowY0 = tblY + 26;
  const rowH = 54;
  const cols = [
    { label: "步行档位", x: 88, align: "left" },
    { label: "速度比 β", x: 410, align: "right" },
    { label: "收缩后街长", x: 560, align: "right" },
    { label: "100m 少老", x: 705, align: "right" },
    { label: "前方蓝移", x: 845, align: "right" },
    { label: "视野覆盖角", x: 986, align: "right" },
  ];
  // Table header
  drawRoundRect(ctx, 72, rowY0, viewW, 44, 10);
  ctx.fillStyle = "#3b2719";
  ctx.fill();
  ctx.fillStyle = "#fffbf0";
  ctx.font = `700 17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
  for (const c of cols) {
    ctx.textAlign = c.align;
    ctx.fillText(c.label, c.x, rowY0 + 23);
  }

  rows.forEach((r, i) => {
    const ry = rowY0 + 48 + i * rowH;
    const isCurrent = Math.abs(r.vKmh - m.vKmh) < 0.08 && m.cKmh < 100;
    drawRoundRect(ctx, 72, ry, viewW, rowH - 6, 10);
    ctx.fillStyle = isCurrent ? "#dff3e4" : i % 2 === 0 ? "#fbf5e6" : "#f5ecda";
    ctx.fill();
    if (isCurrent) {
      ctx.strokeStyle = "#3a8b5c";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    const rm = r.metrics;
    const vDisp = r.vKmh === 0 ? "0" : r.vKmh.toFixed(r.vKmh % 1 === 0 ? 1 : 2);
    const vals = [
      `${r.name} (${vDisp} km/h)`,
      `${rm.beta.toFixed(2)}c`,
      `${rm.contractedLengthM.toFixed(1)} m`,
      rm.timeSavedSec > 0 ? `-${rm.timeSavedSec.toFixed(1)} s` : "0.0 s",
      `${rm.dopplerFront.toFixed(2)}×`,
      `${rm.forwardSweepDeg.toFixed(1)}°`,
    ];
    ctx.font = `700 17px ui-monospace, SFMono-Regular, Menlo, "PingFang SC", monospace`;
    vals.forEach((val, ci) => {
      ctx.textAlign = cols[ci].align;
      ctx.fillStyle = ci === 3 && rm.timeSavedSec > 0 ? "#24663f" : "#3b2719";
      ctx.fillText(val, cols[ci].x, ry + 25);
    });
  });

  // Footer
  ctx.textAlign = "left";
  ctx.fillStyle = "#765c47";
  ctx.font = `600 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
  ctx.fillText("懒人手工日志 · 纯前端狭义相对论光锥与普朗克多普勒光谱引擎本地实算", 72, H - 72);
  ctx.textAlign = "right";
  ctx.fillStyle = "#3a8b5c";
  ctx.font = `700 18px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText("sage-carbon.github.io/lazycrafter", W - 72, H - 72);

  return cvs;
}
