import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SLOW_LIGHT_KMH,
  SPEED_OF_LIGHT_REAL_KMH,
  WALK_PRESETS,
  aberrationAngle,
  buildCozyTownScene,
  buildPresetComparisonTable,
  computeBeta,
  computeCommuteMetrics,
  dopplerFactorFromCosTheta,
  dopplerFactorFromPerceivedCos,
  forwardHemisphereWorldAngleDeg,
  lorentzGamma,
  shiftColorRelativistic,
  subdivideQuad,
  transformLightConePoint,
  wavelengthToRgb,
} from "./engine.mjs";

test("Lorentz gamma and beta clamping match exact analytical values", () => {
  assert.equal(computeBeta(0, 5), 0);
  assert.equal(lorentzGamma(0), 1);

  // beta = 0.6 -> gamma = 1 / 0.8 = 1.25 exactly
  const b06 = computeBeta(3.0, 5.0);
  assert.ok(Math.abs(b06 - 0.6) < 1e-12);
  assert.ok(Math.abs(lorentzGamma(b06) - 1.25) < 1e-12);

  // beta = 0.8 -> gamma = 5/3
  assert.ok(Math.abs(lorentzGamma(0.8) - 5 / 3) < 1e-12);

  // beta = 0.99 -> gamma ~ 7.088812
  assert.ok(Math.abs(lorentzGamma(0.99) - 1 / Math.sqrt(1 - 0.99 * 0.99)) < 1e-12);

  // Exceeding light speed must clamp safely below c (no NaN/Infinity)
  const clamped = computeBeta(999, 5.0);
  assert.ok(clamped < 1 && Number.isFinite(lorentzGamma(clamped)));
});

test("Past light-cone Lorentz transform preserves null-cone norm and aberration identity", () => {
  const samples = [
    { x: 7.2, y: 2.0, z: 15.0 },
    { x: -7.2, y: 3.5, z: -6.0 }, // geometrically behind walker!
    { x: 5.0, y: 0.0, z: 0.0 },   // geometrically 90 deg to the side
  ];
  for (const beta of [0, 0.6, 0.9, 0.99]) {
    const gamma = lorentzGamma(beta);
    for (const pt of samples) {
      const res = transformLightConePoint(pt, beta);
      // Exact null-cone invariance: x'^2 + y'^2 + z'^2 == (gamma * (r + beta * z))^2
      const norm = Math.hypot(res.x, res.y, res.z);
      const expectedRPrime = gamma * (res.r + beta * pt.z);
      assert.ok(Math.abs(norm - expectedRPrime) < 1e-9, `norm mismatch at beta=${beta}`);
      assert.ok(Math.abs(res.rPrime - expectedRPrime) < 1e-9);

      // Aberration consistency: cos(theta') == (cos(theta) + beta) / (1 + beta * cos(theta))
      const expectedCosPrime = (res.cosTheta + beta) / (1 + beta * res.cosTheta);
      assert.ok(Math.abs(res.cosThetaPrime - expectedCosPrime) < 1e-9);

      // Dual Doppler formulas must match identically
      const dWorld = dopplerFactorFromCosTheta(res.cosTheta, beta);
      const dObs = dopplerFactorFromPerceivedCos(res.cosThetaPrime, beta);
      assert.ok(Math.abs(dWorld - dObs) < 1e-9, `Doppler dual mismatch: ${dWorld} vs ${dObs}`);
      assert.ok(Math.abs(res.doppler - dWorld) < 1e-9);
    }
  }
});

test("Relativistic aberration swings rear landmarks into forward hemisphere at high beta", () => {
  // At beta = 0.90, cos(theta) = -0.90 -> theta = 154.158 deg appears at 90 deg (in front!)
  const sweep90 = forwardHemisphereWorldAngleDeg(0.9);
  assert.ok(sweep90 > 154.1 && sweep90 < 154.2);

  // A rear building at (x=7.2, y=0, z=-6.0) has cos(theta) = -0.640 > -0.90,
  // so at beta = 0.90 its apparent z' MUST become positive (visible ahead!).
  const rearPt = { x: 7.2, y: 0, z: -6.0 };
  const rest = transformLightConePoint(rearPt, 0);
  const fast = transformLightConePoint(rearPt, 0.9);
  assert.ok(rest.z < 0, "at rest rear building is behind walker");
  assert.ok(fast.z > 0, "at 0.90c rear building swings in front of walker");

  // A landmark at 90 deg side swings forward to ~25.84 deg at beta = 0.90
  const sideDeg = (aberrationAngle(Math.PI / 2, 0.9) * 180) / Math.PI;
  assert.ok(Math.abs(sideDeg - 25.8419) < 0.01);
});

test("Doppler factor satisfies forward blueshift, rear redshift, and transverse time-dilation redshift", () => {
  const beta = 0.6;
  // Forward: sqrt((1+0.6)/(1-0.6)) = sqrt(4) = 2.0 exactly
  assert.ok(Math.abs(dopplerFactorFromCosTheta(1, beta) - 2.0) < 1e-12);
  // Rear: sqrt((1-0.6)/(1+0.6)) = 0.5 exactly
  assert.ok(Math.abs(dopplerFactorFromCosTheta(-1, beta) - 0.5) < 1e-12);
  // Transverse in observer frame (theta' = 90 deg): D = 1 / gamma = 0.8 (pure time dilation redshift)
  assert.ok(Math.abs(dopplerFactorFromPerceivedCos(0, beta) - 0.8) < 1e-12);
});

test("Spectral color shift preserves exact palette at D=1 and shifts blue ahead / red behind", () => {
  const warmGold = [240, 190, 80];
  // At D = 1, color must be untouched
  assert.deepEqual(shiftColorRelativistic(warmGold, 1.0), warmGold);

  // Moving toward a green leaf (D = 1.35) shifts energy toward shorter blue/cyan wavelengths
  const leaf = [96, 172, 86];
  const blueShifted = shiftColorRelativistic(leaf, 1.35, { beaming: false });
  assert.ok(blueShifted[2] > leaf[2], `expected blue channel increase: ${blueShifted} vs ${leaf}`);

  // Moving away from a green leaf (D = 0.82) shifts energy toward longer red/orange wavelengths
  const redShifted = shiftColorRelativistic(leaf, 0.82, { beaming: false });
  assert.ok(redShifted[0] > leaf[0], `expected red channel increase: ${redShifted} vs ${leaf}`);

  // Visible wavelength edge safety
  assert.deepEqual(wavelengthToRgb(100), [0, 0, 0]);
  assert.deepEqual(wavelengthToRgb(1200), [0, 0, 0]);
  const greenPeak = wavelengthToRgb(535);
  assert.ok(greenPeak[1] > 0.9);
});

test("100m commute twin-clock and length contraction reconcile identically", () => {
  // 3.0 km/h when c = 5.0 km/h: v = 0.83333 m/s -> streetClock = 120s, gamma = 1.25 -> walkerClock = 96s
  const m06 = computeCommuteMetrics(3.0, DEFAULT_SLOW_LIGHT_KMH, 100);
  assert.ok(Math.abs(m06.streetClockSec - 120.0) < 1e-9);
  assert.ok(Math.abs(m06.walkerClockSec - 96.0) < 1e-9);
  assert.ok(Math.abs(m06.timeSavedSec - 24.0) < 1e-9);
  assert.ok(Math.abs(m06.contractedLengthM - 80.0) < 1e-9);

  // Self-consistency identity: contractedLength / v_ms === walkerClockSec
  const m09 = computeCommuteMetrics(4.5, DEFAULT_SLOW_LIGHT_KMH, 100);
  const vMs09 = 4.5 / 3.6;
  assert.ok(Math.abs(m09.contractedLengthM / vMs09 - m09.walkerClockSec) < 1e-9);
  assert.ok(Math.abs(m09.streetClockSec - 80.0) < 1e-9);
  assert.ok(Math.abs(m09.timeSavedSec - 45.128) < 0.01);

  // Real speed of light: virtually zero relativistic effect
  const mReal = computeCommuteMetrics(4.5, SPEED_OF_LIGHT_REAL_KMH, 100);
  assert.ok(mReal.beta < 1e-8);
  assert.ok(mReal.timeSavedSec < 1e-12);
  assert.ok(Math.abs(mReal.contractedLengthM - 100) < 1e-10);
});

test("Quad subdivision produces exact count and boundary coverage for hyperbolic walls", () => {
  const wall = [
    { x: -7, y: 5, z: 10 },
    { x: -7, y: 5, z: 22 },
    { x: -7, y: 0, z: 22 },
    { x: -7, y: 0, z: 10 },
  ];
  const subs = subdivideQuad(wall, 6, 3);
  assert.equal(subs.length, 18);
  // First sub-quad starts at original p0; last sub-quad ends at original p2
  assert.deepEqual(subs[0][0], wall[0]);
  assert.deepEqual(subs[subs.length - 1][2], wall[2]);
});

test("Cozy town scene and 5-preset comparison table are complete and monotonic", () => {
  const scene = buildCozyTownScene();
  assert.ok(scene.shops.length >= 10, "should include both forward and rear shops");
  assert.ok(scene.shops.some((s) => s.z1 < 0), "must include shops behind walker for aberration demo");
  assert.ok(scene.villagers.length >= 5);

  const table = buildPresetComparisonTable(100);
  assert.equal(table.length, WALK_PRESETS.length);
  // Check gamma increases monotonically across stand -> stroll -> brisk -> sprint
  for (let i = 1; i <= 3; i++) {
    assert.ok(table[i].metrics.gamma > table[i - 1].metrics.gamma);
    assert.ok(table[i].metrics.dopplerFront > table[i - 1].metrics.dopplerFront);
  }
});
