/**
 * Pure zero-DOM Special Relativity & Light-Cone Street Simulation Engine
 * for「懒人手工 · #004」如果光速只有每小时 5 公里，你走在街上会看到什么？
 *
 * All physics formulas follow exact Special Relativity:
 * - Lorentz factor: gamma = 1 / sqrt(1 - beta^2), beta = v / c
 * - Past light-cone emission event (retarded time t_ret = -r / c):
 *     x' = x, y' = y, z' = gamma * (z + beta * r), r' = gamma * (r + beta * z)
 *   which simultaneously produces Relativistic Aberration and Terrell-Penrose Rotation.
 * - Relativistic Doppler factor:
 *     D = gamma * (1 + beta * cos(theta)) = 1 / (gamma * (1 - beta * cos(theta')))
 * - Physical 3-band + IR/UV tail spectral wavelength shifting (lambda_obs = lambda_emit / D)
 * - Relativistic beaming / headlight brightness factor
 * - 100m street commute proper-time vs street-clock twin-clock calculation
 */

export const SPEED_OF_LIGHT_REAL_KMH = 1079252848.8; // 299,792.458 km/s * 3600
export const DEFAULT_SLOW_LIGHT_KMH = 5.0;
export const STREET_LENGTH_M = 100.0;
export const MAX_BETA = 0.995;

export const WALK_PRESETS = [
  {
    id: "stand",
    name: "原地站立",
    shortName: "站立 0",
    badge: "日常对照",
    vKmh: 0.0,
    cKmh: DEFAULT_SLOW_LIGHT_KMH,
    mood: "calm",
    bubble: "街景笔直正常",
    desc: "v = 0，街道、树荫和招牌颜色完全遵循日常牛顿直觉。",
  },
  {
    id: "stroll",
    name: "饭后散步",
    shortName: "散步 3.0",
    badge: "0.60c",
    vKmh: 3.0,
    cKmh: DEFAULT_SLOW_LIGHT_KMH,
    mood: "curious",
    bubble: "前面变蓝了！",
    desc: "达到 0.60 倍光速，前方招牌微微蓝移，路边咖啡馆开始向视野中央聚拢。",
  },
  {
    id: "brisk",
    name: "早高峰快走",
    shortName: "快走 4.5",
    badge: "0.90c",
    vKmh: 4.5,
    cKmh: DEFAULT_SLOW_LIGHT_KMH,
    mood: "amazed",
    bubble: "手表变慢了！",
    desc: "0.90 倍光速，背后 154° 的街景被光行差甩到眼前，走完 100 米少老 45.1 秒。",
  },
  {
    id: "sprint",
    name: "赶地铁冲刺",
    shortName: "冲刺 4.95",
    badge: "0.99c",
    vKmh: 4.95,
    cKmh: DEFAULT_SLOW_LIGHT_KMH,
    mood: "whoa",
    bubble: "时空隧道！！",
    desc: "0.99 倍光速，前方缩成耀眼蓝白光束，100 米商店街在你眼里缩成 14.1 米。",
  },
  {
    id: "real_c",
    name: "还原真实光速",
    shortName: "真实宇宙",
    badge: "30万km/s",
    vKmh: 4.5,
    cKmh: SPEED_OF_LIGHT_REAL_KMH,
    mood: "calm",
    bubble: "肉眼零察觉",
    desc: "同样 4.5 km/h 快走，放回真实光速下 β 仅 4.17×10⁻⁹，时间差不到一纳秒。",
  },
];

export function clampBeta(beta) {
  if (!Number.isFinite(beta) || beta <= 0) return 0;
  return Math.min(beta, MAX_BETA);
}

export function computeBeta(vKmh, cKmh = DEFAULT_SLOW_LIGHT_KMH) {
  if (!Number.isFinite(vKmh) || !Number.isFinite(cKmh) || cKmh <= 0 || vKmh <= 0) {
    return 0;
  }
  return clampBeta(vKmh / cKmh);
}

export function lorentzGamma(beta) {
  const b = clampBeta(beta);
  return 1 / Math.sqrt(1 - b * b);
}

/**
 * Relativistic aberration angle (radians from forward +Z axis).
 * Given world angle theta in [0, pi], returns perceived angle theta' in [0, pi].
 */
export function aberrationAngle(thetaRad, beta) {
  const b = clampBeta(beta);
  if (b === 0) return thetaRad;
  const cosT = Math.cos(thetaRad);
  const cosPrime = (cosT + b) / (1 + b * cosT);
  return Math.acos(Math.max(-1, Math.min(1, cosPrime)));
}

/**
 * Maximum world angle behind the walker (degrees from forward +Z)
 * that still appears in the forward hemisphere (theta' <= 90 deg, i.e. cos(theta) >= -beta).
 */
export function forwardHemisphereWorldAngleDeg(beta) {
  const b = clampBeta(beta);
  return (Math.acos(-b) * 180) / Math.PI;
}

/**
 * Exact Doppler factor D = f_obs / f_emit = lambda_emit / lambda_obs
 * given cosine of world-frame angle from forward +Z axis.
 * cosTheta = +1 -> directly ahead (blueshift, D > 1)
 * cosTheta = -1 -> directly behind (redshift, D < 1)
 */
export function dopplerFactorFromCosTheta(cosTheta, beta) {
  const b = clampBeta(beta);
  if (b === 0) return 1;
  const c = Math.max(-1, Math.min(1, cosTheta));
  return lorentzGamma(b) * (1 + b * c);
}

/**
 * Exact Doppler factor from perceived observer-frame angle cos(theta').
 */
export function dopplerFactorFromPerceivedCos(cosThetaPrime, beta) {
  const b = clampBeta(beta);
  if (b === 0) return 1;
  const cp = Math.max(-1, Math.min(1, cosThetaPrime));
  return 1 / (lorentzGamma(b) * (1 - b * cp));
}

/**
 * Exact past light-cone Lorentz transform of a stationary street point
 * relative to the walker at origin (0, 0, 0) moving along +Z at speed beta * c.
 *
 * @param {{x:number, y:number, z:number}} relPt - Point relative to walker in street frame S
 * @param {number} beta - v / c in [0, MAX_BETA]
 * @param {{aberration?:boolean}} opts
 * @returns {{x:number, y:number, z:number, r:number, rPrime:number, cosTheta:number, cosThetaPrime:number, doppler:number, beaming:number}}
 */
export function transformLightConePoint(relPt, beta, opts = {}) {
  const b = clampBeta(beta);
  const useAberration = opts.aberration !== false;
  const x = relPt.x;
  const y = relPt.y;
  const z = relPt.z;
  const r = Math.hypot(x, y, z);

  if (r < 1e-9) {
    return {
      x: 0,
      y: 0,
      z: 0,
      r: 0,
      rPrime: 0,
      cosTheta: 1,
      cosThetaPrime: 1,
      doppler: 1,
      beaming: 1,
    };
  }

  const cosTheta = z / r;
  if (b === 0) {
    return {
      x,
      y,
      z,
      r,
      rPrime: r,
      cosTheta,
      cosThetaPrime: cosTheta,
      doppler: 1,
      beaming: 1,
    };
  }

  const gamma = lorentzGamma(b);
  const doppler = gamma * (1 + b * cosTheta);
  // Exact past light-cone spatial position in observer rest frame S'
  const zPrime = gamma * (z + b * r);
  const rPrime = gamma * (r + b * z);
  const cosThetaPrime = rPrime > 1e-9 ? Math.max(-1, Math.min(1, zPrime / rPrime)) : cosTheta;
  // Specific intensity invariance scales bolometric flux ~ D^3..D^4; return D^3 as physical flux ratio
  const beaming = doppler * doppler * doppler;

  if (!useAberration) {
    return {
      x,
      y,
      z,
      r,
      rPrime: r,
      cosTheta,
      cosThetaPrime: cosTheta,
      doppler,
      beaming,
    };
  }

  return {
    x,
    y,
    z: zPrime,
    r,
    rPrime,
    cosTheta,
    cosThetaPrime,
    doppler,
    beaming,
  };
}

/**
 * Smooth CIE-inspired visible wavelength (nm) -> linear RGB basis [0..1].
 * Visible window: 380nm (violet) .. 750nm (deep red).
 */
export function wavelengthToRgb(nm) {
  if (!Number.isFinite(nm) || nm < 375 || nm > 760) {
    return [0, 0, 0];
  }
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    b = 1.0;
  } else if (nm >= 440 && nm < 490) {
    g = (nm - 440) / (490 - 440);
    b = 1.0;
  } else if (nm >= 490 && nm < 510) {
    g = 1.0;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1.0;
  } else if (nm >= 580 && nm < 645) {
    r = 1.0;
    g = -(nm - 645) / (645 - 580);
  } else if (nm >= 645 && nm <= 755) {
    r = 1.0;
  }

  // Smooth visual rolloff near 380nm and 750nm edges
  let factor = 1.0;
  if (nm < 420) {
    factor = Math.max(0, 0.25 + 0.75 * ((nm - 375) / 45));
  } else if (nm > 690) {
    factor = Math.max(0, 0.2 + 0.8 * ((760 - nm) / 70));
  }
  return [r * factor, g * factor, b * factor];
}

/**
 * Apply physical Relativistic Doppler spectral shift + tone-mapped headlight beaming
 * to an sRGB color [0..255, 0..255, 0..255].
 *
 * Uses 5 spectral anchor bands:
 * - Deep IR (1350nm & 920nm): ambient solar/thermal reflection that blueshifts into visible at high D
 * - Visible R (625nm), G (535nm), B (462nm)
 * - Near UV (330nm & 240nm): solar UV tail that redshifts into visible when receding
 */
export function shiftColorRelativistic(rgb, doppler, options = {}) {
  const useDoppler = options.doppler !== false;
  const useBeaming = options.beaming !== false;
  const includeIrUv = options.includeIrUv !== false;

  const r0 = Math.max(0, Math.min(255, rgb[0])) / 255;
  const g0 = Math.max(0, Math.min(255, rgb[1])) / 255;
  const b0 = Math.max(0, Math.min(255, rgb[2])) / 255;

  const D = Number.isFinite(doppler) && doppler > 0.02 ? doppler : 1;

  let outR = r0;
  let outG = g0;
  let outB = b0;

  if (useDoppler && Math.abs(D - 1) > 1e-4) {
    // Relativistic Planck blackbody theorem (T_obs = D * T_sun) + continuous Gaussian material reflectance
    const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
    const gauss = (x, mu, sig) => {
      const z = (x - mu) / sig;
      return Math.exp(-0.5 * z * z);
    };
    // Relative Planck spectral radiance B(lambda_nm, T_K) normalized against 550nm
    const planckRel = (wlNm, tempK) => {
      const c2 = 1.438776877e7; // hc/k_B in nm*K
      const t = Math.max(900, Math.min(120000, tempK));
      const x = Math.min(60, c2 / (wlNm * t));
      const xRef = Math.min(60, c2 / (550 * t));
      return Math.pow(550 / wlNm, 5) * (Math.expm1(xRef) / Math.max(1e-9, Math.expm1(x)));
    };
    const tSun = 5778;
    const tObs = tSun * D;
    const materialSpectrum = (wlEmit) => {
      let val =
        r0 * gauss(wlEmit, 625, 58) +
        g0 * gauss(wlEmit, 535, 52) +
        b0 * gauss(wlEmit, 460, 48);
      if (includeIrUv) {
        // Smooth broadband IR/UV albedo continuum so boosted solar photons stay visible
        if (wlEmit > 670) {
          val += (lum * 0.72 + r0 * 0.15) * Math.min(1, (wlEmit - 670) / 120);
        }
        if (wlEmit < 440) {
          val += (lum * 0.65 + b0 * 0.15) * Math.min(1, (440 - wlEmit) / 90);
        }
      }
      return val;
    };

    const sampleWls = [415, 445, 475, 505, 535, 565, 595, 625, 655, 685];
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let wr = 0;
    let wg = 0;
    let wb = 0;
    for (const wlObs of sampleWls) {
      const [cr, cg, cb] = wavelengthToRgb(wlObs);
      const illumRest = planckRel(wlObs, tSun);
      const illumShift = includeIrUv ? planckRel(wlObs, tObs) : planckRel(wlObs, tSun);
      const reflShift = materialSpectrum(wlObs * D);
      const wShifted = reflShift * illumShift;
      sr += cr * wShifted;
      sg += cg * wShifted;
      sb += cb * wShifted;
      wr += cr * illumRest;
      wg += cg * illumRest;
      wb += cb * illumRest;
    }

    let specR = wr > 1e-6 ? sr / wr : 0;
    let specG = wg > 1e-6 ? sg / wg : 0;
    let specB = wb > 1e-6 ? sb / wb : 0;

    if (includeIrUv) {
      const specLum = Math.max(0.05, 0.299 * specR + 0.587 * specG + 0.114 * specB);
      const targetLum = Math.max(0.02, lum);
      const gainLum = Math.min(2.4, targetLum / specLum);
      specR *= gainLum;
      specG *= gainLum;
      specB *= gainLum;
    }

    const shiftStrength = Math.min(1, Math.abs(Math.log(D)) / 0.14);
    outR = r0 * (1 - shiftStrength) + specR * shiftStrength;
    outG = g0 * (1 - shiftStrength) + specG * shiftStrength;
    outB = b0 * (1 - shiftStrength) + specB * shiftStrength;
  }

  if (useBeaming && Math.abs(D - 1) > 1e-4) {
    // Perceptual tone-mapped relativistic beaming (headlight effect)
    // Forward (D > 1) brightens toward sunlit glow; rear/side (D < 1) dims smoothly
    let gain;
    if (D >= 1) {
      const boost = 1 + Math.log(D) * 0.16;
      gain = Math.min(1.36, boost);
    } else {
      gain = Math.max(0.52, Math.pow(D, 0.36));
    }
    outR *= gain;
    outG *= gain;
    outB *= gain;

    // Soft highlight rolloff preserving timber-frame & roof detail under strong blueshift
    const softClip = (v) => (v <= 0.84 ? Math.max(0, v) : Math.min(0.98, 0.84 + 0.14 * Math.tanh((v - 0.84) / 0.42)));
    outR = softClip(outR);
    outG = softClip(outG);
    outB = softClip(outB);
  } else {
    outR = Math.max(0, Math.min(1, outR));
    outG = Math.max(0, Math.min(1, outG));
    outB = Math.max(0, Math.min(1, outB));
  }

  return [Math.round(outR * 255), Math.round(outG * 255), Math.round(outB * 255)];
}

/**
 * Compute full commute & physical telemetry for walking a 100m town street
 * at walking speed vKmh under speed-of-light cKmh.
 */
export function computeCommuteMetrics(vKmh, cKmh = DEFAULT_SLOW_LIGHT_KMH, streetLengthM = STREET_LENGTH_M) {
  const safeC = Math.max(0.5, Number(cKmh) || DEFAULT_SLOW_LIGHT_KMH);
  const safeV = Math.max(0, Math.min(Number(vKmh) || 0, safeC * MAX_BETA));
  const beta = computeBeta(safeV, safeC);
  const gamma = lorentzGamma(beta);

  const vMs = safeV / 3.6;
  const contractedLengthM = streetLengthM / gamma;
  const streetClockSec = vMs > 1e-6 ? streetLengthM / vMs : null;
  const walkerClockSec = streetClockSec !== null ? streetClockSec / gamma : null;
  const timeSavedSec =
    streetClockSec !== null && walkerClockSec !== null ? streetClockSec - walkerClockSec : 0;

  const dopplerFront = dopplerFactorFromCosTheta(1, beta);
  const dopplerRear = dopplerFactorFromCosTheta(-1, beta);
  const dopplerSide = dopplerFactorFromPerceivedCos(0, beta); // 1/gamma transverse redshift
  const forwardSweepDeg = forwardHemisphereWorldAngleDeg(beta);
  // Perceived angle of a landmark that is geometrically 90 deg to your side in the street
  const sidePerceivedDeg = (aberrationAngle(Math.PI / 2, beta) * 180) / Math.PI;
  // Headlight flux ratio (front vs rear = D_front^3 / D_rear^3 = ((1+b)/(1-b))^3)
  const headlightRatio = Math.pow(dopplerFront / Math.max(1e-6, dopplerRear), 3);

  // Shift of a 550nm warm green leaf directly ahead and directly behind
  const greenAheadNm = 550 / dopplerFront;
  const greenBehindNm = 550 / dopplerRear;

  return {
    vKmh: safeV,
    cKmh: safeC,
    beta,
    gamma,
    streetLengthM,
    contractedLengthM,
    streetClockSec,
    walkerClockSec,
    timeSavedSec,
    dopplerFront,
    dopplerRear,
    dopplerSide,
    forwardSweepDeg,
    sidePerceivedDeg,
    headlightRatio,
    greenAheadNm,
    greenBehindNm,
  };
}

/**
 * Compare all 5 built-in presets in a deterministic benchmark table.
 */
export function buildPresetComparisonTable(streetLengthM = STREET_LENGTH_M) {
  return WALK_PRESETS.map((preset) => ({
    ...preset,
    metrics: computeCommuteMetrics(preset.vKmh, preset.cKmh, streetLengthM),
  }));
}

/**
 * Subdivide a 3D quad [p0, p1, p2, p3] into uSegs x vSegs smaller quads so that
 * relativistic light-cone transformation renders true hyperbolic curvature
 * instead of straight-line corner artifacts.
 */
export function subdivideQuad(quad, uSegs = 6, vSegs = 3) {
  const [p0, p1, p2, p3] = quad;
  const lerp = (a, b, t) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  });
  const bilerp = (u, v) => {
    const top = lerp(p0, p1, u);
    const bot = lerp(p3, p2, u);
    return lerp(top, bot, v);
  };
  const out = [];
  for (let iu = 0; iu < uSegs; iu++) {
    const u0 = iu / uSegs;
    const u1 = (iu + 1) / uSegs;
    for (let iv = 0; iv < vSegs; iv++) {
      const v0 = iv / vSegs;
      const v1 = (iv + 1) / vSegs;
      out.push([bilerp(u0, v0), bilerp(u1, v0), bilerp(u1, v1), bilerp(u0, v1)]);
    }
  }
  return out;
}

/**
 * Build the cozy "Stardew x Animal Crossing" 100-meter town street world.
 * Coordinates (meters):
 *   x: left (-) / right (+), road width -4.2 .. +4.2, sidewalks to +-7.0, shops at x = +-7.2 .. +-14.5
 *   y: height above road (eye height = 1.65m)
 *   z: along the street (-24m behind start .. +132m ahead, tiled cleanly)
 */
export function buildCozyTownScene() {
  const shops = [
    {
      id: "bakery",
      side: -1,
      z0: 8,
      z1: 18,
      height: 5.4,
      roofH: 2.3,
      wallColor: [248, 232, 198],
      sideColor: [232, 211, 172],
      roofColor: [204, 96, 68],
      awningA: [222, 92, 64],
      awningB: [255, 248, 232],
      sign: "蜂蜜面包屋",
      signBg: [118, 70, 38],
    },
    {
      id: "cafe",
      side: 1,
      z0: 14,
      z1: 25,
      height: 5.8,
      roofH: 2.5,
      wallColor: [245, 236, 212],
      sideColor: [224, 212, 184],
      roofColor: [64, 134, 92],
      awningA: [58, 138, 92],
      awningB: [252, 246, 226],
      sign: "橡果咖啡馆",
      signBg: [50, 96, 66],
    },
    {
      id: "florist",
      side: -1,
      z0: 27,
      z1: 37,
      height: 5.0,
      roofH: 2.2,
      wallColor: [252, 238, 218],
      sideColor: [234, 216, 190],
      roofColor: [224, 166, 56],
      awningA: [240, 186, 68],
      awningB: [255, 250, 236],
      sign: "向日葵花铺",
      signBg: [148, 92, 34],
    },
    {
      id: "post",
      side: 1,
      z0: 34,
      z1: 45,
      height: 6.2,
      roofH: 2.6,
      wallColor: [236, 242, 226],
      sideColor: [212, 222, 198],
      roofColor: [74, 134, 178],
      awningA: [72, 132, 176],
      awningB: [255, 250, 238],
      sign: "铃兰小邮局",
      signBg: [44, 86, 122],
    },
    {
      id: "bookshop",
      side: -1,
      z0: 46,
      z1: 57,
      height: 5.7,
      roofH: 2.4,
      wallColor: [246, 226, 192],
      sideColor: [226, 204, 168],
      roofColor: [184, 86, 62],
      awningA: [194, 88, 62],
      awningB: [255, 248, 230],
      sign: "松果旧书店",
      signBg: [112, 60, 34],
    },
    {
      id: "market",
      side: 1,
      z0: 54,
      z1: 66,
      height: 5.4,
      roofH: 2.4,
      wallColor: [250, 240, 214],
      sideColor: [228, 216, 188],
      roofColor: [216, 142, 54],
      awningA: [66, 142, 92],
      awningB: [244, 194, 78],
      sign: "青蛙杂货铺",
      signBg: [64, 108, 62],
    },
    {
      id: "clocktower",
      side: -1,
      z0: 68,
      z1: 79,
      height: 7.4,
      roofH: 3.1,
      wallColor: [242, 232, 208],
      sideColor: [222, 210, 184],
      roofColor: [68, 120, 148],
      awningA: [218, 96, 68],
      awningB: [252, 245, 228],
      sign: "小镇钟楼",
      signBg: [56, 78, 96],
    },
    {
      id: "tea",
      side: 1,
      z0: 76,
      z1: 88,
      height: 5.5,
      roofH: 2.3,
      wallColor: [248, 236, 212],
      sideColor: [228, 214, 188],
      roofColor: [188, 98, 64],
      awningA: [228, 168, 62],
      awningB: [255, 250, 238],
      sign: "晚风茶点屋",
      signBg: [122, 74, 38],
    },
    // Shops behind start so high-beta aberration dramatically swings rear buildings into view!
    {
      id: "rear_left",
      side: -1,
      z0: -14,
      z1: -3,
      height: 5.4,
      roofH: 2.2,
      wallColor: [246, 232, 204],
      sideColor: [224, 208, 178],
      roofColor: [210, 114, 62],
      awningA: [218, 108, 58],
      awningB: [255, 248, 232],
      sign: "街角水果摊",
      signBg: [132, 72, 34],
    },
    {
      id: "rear_right",
      side: 1,
      z0: -12,
      z1: -1,
      height: 5.6,
      roofH: 2.4,
      wallColor: [242, 238, 216],
      sideColor: [220, 214, 190],
      roofColor: [64, 138, 96],
      awningA: [64, 138, 96],
      awningB: [255, 250, 234],
      sign: "木工手作坊",
      signBg: [52, 92, 62],
    },
  ];

  // Trees & warm streetlamps lining both sidewalks every 12m
  const trees = [];
  const lamps = [];
  const villagers = [
    { id: "v1", x: -5.4, z: 12.5, shirt: [224, 96, 72], hat: [243, 190, 75], label: "早安!" },
    { id: "v2", x: 5.5, z: 22.0, shirt: [74, 146, 102], hat: [255, 248, 226], label: "热拿铁" },
    { id: "v3", x: -5.3, z: 33.5, shirt: [84, 140, 196], hat: [246, 198, 86], label: "新鲜花" },
    { id: "v4", x: 5.4, z: 48.0, shirt: [232, 162, 64], hat: [198, 88, 64], label: "慢光速" },
    { id: "v5", x: -5.5, z: -6.0, shirt: [196, 92, 118], hat: [244, 200, 92], label: "在身后" },
  ];

  for (let z = -16; z <= 104; z += 12) {
    trees.push({ x: -6.1, z, crownColor: z % 24 === 0 ? [92, 164, 88] : [114, 178, 86], radius: 1.45 });
    trees.push({ x: 6.1, z: z + 6, crownColor: z % 24 === 0 ? [116, 178, 84] : [86, 158, 92], radius: 1.4 });
    lamps.push({ x: -4.55, z: z + 3 });
    lamps.push({ x: 4.55, z: z + 9 });
  }

  return { shops, trees, lamps, villagers, streetLengthM: STREET_LENGTH_M };
}
