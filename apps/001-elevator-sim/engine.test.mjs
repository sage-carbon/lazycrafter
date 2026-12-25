import test from "node:test";
import assert from "node:assert/strict";
import {
  ElevatorTowerSim,
  FLOORS,
  computeShaftZones,
  formatSimClock,
} from "./engine.mjs";

test("deterministic PRNG produces identical passenger counts and metrics across twin runs", () => {
  const a = new ElevatorTowerSim({ algorithm: "scan", scenario: "morning", seed: 777, ratePerMin: 50 });
  const b = new ElevatorTowerSim({ algorithm: "scan", scenario: "morning", seed: 777, ratePerMin: 50 });
  a.step(300);
  b.step(300);
  assert.deepEqual(a.getMetrics(), b.getMetrics());
  assert.ok(a.getMetrics().totalSpawned > 180, "should spawn realistic morning crowd");
});

test("conservation of passengers and car capacity invariant hold across all 4 algorithms", () => {
  for (const algo of ["naive", "scan", "zoned", "dcs"]) {
    const sim = new ElevatorTowerSim({ algorithm: algo, scenario: "morning", seed: 42, ratePerMin: 60 });
    for (let s = 0; s < 240; s++) {
      sim.step(1);
      for (const car of sim.cars) {
        assert.ok(
          car.passengers.length <= sim.capacity,
          `${algo}: car ${car.name} exceeded capacity (${car.passengers.length} > ${sim.capacity})`
        );
        assert.ok(car.floorPos >= 1 - 1e-6 && car.floorPos <= FLOORS + 1e-6);
      }
      const m = sim.getMetrics();
      assert.equal(
        m.waitingNow + m.onboardNow + m.totalCompleted,
        m.totalSpawned,
        `${algo}: passenger conservation broken at t=${s}`
      );
    }
  }
});

test("zoned dispatch isolates shafts strictly to lobby + their assigned floor bands", () => {
  const zones = computeShaftZones(6, 30);
  assert.equal(zones.length, 6);
  const sim = new ElevatorTowerSim({ algorithm: "zoned", scenario: "morning", seed: 99, ratePerMin: 55 });
  sim.step(300);
  for (const car of sim.cars) {
    for (const p of car.passengers) {
      if (p.origin === 1) {
        const ok = p.dest >= car.zone.minFloor && p.dest <= car.zone.maxFloor;
        assert.ok(ok, `car ${car.name} (${car.zone.label}) carried lobby passenger to out-of-zone floor ${p.dest}`);
      }
    }
  }
  assert.ok(sim.getMetrics().maxCurrentWait < 200, "no cross-zone inter-floor passenger should be stranded");
});

test("morning peak 600s benchmark: DCS and Zoned measurably outperform Naive and SCAN", () => {
  const results = {};
  for (const algo of ["naive", "scan", "zoned", "dcs"]) {
    const sim = new ElevatorTowerSim({ algorithm: algo, scenario: "morning", seed: 2026, ratePerMin: 60 });
    sim.step(600);
    results[algo] = sim.getMetrics();
  }
  console.log("Morning 10-min benchmark (60 pax/min, 6 shafts):", results);
  assert.ok(
    results.dcs.p90Wait < results.naive.p90Wait,
    `Expected DCS P90 (${results.dcs.p90Wait}s) < Naive P90 (${results.naive.p90Wait}s)`
  );
  assert.ok(
    results.zoned.p90Wait < results.naive.p90Wait,
    `Expected Zoned P90 (${results.zoned.p90Wait}s) < Naive P90 (${results.naive.p90Wait}s)`
  );
  assert.ok(
    results.dcs.avgWait < results.scan.avgWait,
    `Expected DCS avg (${results.dcs.avgWait}s) < SCAN avg (${results.scan.avgWait}s)`
  );
});

test("interactive spawnBurst injects passengers and formatSimClock formats cleanly", () => {
  const sim = new ElevatorTowerSim({ algorithm: "dcs", scenario: "evening", seed: 12 });
  sim.spawnBurst(15, 10, 1);
  assert.equal(sim.waitingByFloor.get(15).length, 10);
  assert.equal(formatSimClock("morning", 75), "08:51:15");
});
