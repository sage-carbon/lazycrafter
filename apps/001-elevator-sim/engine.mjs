// Pure-core discrete-event 30-floor elevator simulator (zero DOM / zero I/O).
// Runs identically in browser ES modules and Node.js unit tests.

export const FLOORS = 30;
export const FLOOR_HEIGHT_M = 3.6;

export const ALGORITHMS = {
  naive: {
    id: "naive",
    name: "就近傻瓜派梯",
    shortName: "就近派梯",
    tagline: "谁离得近派谁，早高峰极易全员扎堆",
  },
  scan: {
    id: "scan",
    name: "传统上下键 (SCAN)",
    shortName: "传统 SCAN",
    tagline: "顺路扫楼，老写字楼标配，满载时中层容易被甩站",
  },
  zoned: {
    id: "zoned",
    name: "高峰分区停靠",
    shortName: "分区停靠",
    tagline: "硬切低/中/高三区，大幅减少每趟停靠次数",
  },
  dcs: {
    id: "dcs",
    name: "目的层派梯 (DCS)",
    shortName: "目的层派梯",
    tagline: "进梯前先刷目标楼层，把去邻近楼层的人凑进同一台梯",
  },
};

export const SCENARIOS = {
  morning: {
    id: "morning",
    name: "早高峰 08:50",
    badge: "90% 从 1F 上楼",
    defaultRatePerMin: 56,
    startClockMin: 8 * 60 + 50,
  },
  lunch: {
    id: "lunch",
    name: "午高峰 12:05",
    badge: "双向抢饭混战",
    defaultRatePerMin: 46,
    startClockMin: 12 * 60 + 5,
  },
  evening: {
    id: "evening",
    name: "晚高峰 18:10",
    badge: "85% 回 1F 撤退",
    defaultRatePerMin: 54,
    startClockMin: 18 * 60 + 10,
  },
  offpeak: {
    id: "offpeak",
    name: "日常平峰 15:00",
    badge: "跨层开会互访",
    defaultRatePerMin: 24,
    startClockMin: 15 * 60,
  },
};

/** Deterministic Mulberry32 PRNG so A/B PK towers receive the exact same passenger stream. */
export function createRng(seed = 20261225) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Floor zone ranges for `zoned` mode across `shaftCount` shafts. */
export function computeShaftZones(shaftCount, floors = FLOORS) {
  const zones = [];
  const bands = shaftCount >= 6 ? 3 : shaftCount >= 4 ? 2 : 1;
  const bandRanges =
    bands === 3
      ? [
          [2, 11],
          [12, 21],
          [22, floors],
        ]
      : bands === 2
        ? [
            [2, 15],
            [16, floors],
          ]
        : [[2, floors]];

  for (let i = 0; i < shaftCount; i++) {
    const bandIdx = Math.min(bands - 1, Math.floor((i * bands) / shaftCount));
    const [minF, maxF] = bandRanges[bandIdx];
    zones.push({
      bandIdx,
      minFloor: minF,
      maxFloor: maxF,
      label: bands === 1 ? "全区" : bands === 2 ? (bandIdx === 0 ? "低区" : "高区") : bandIdx === 0 ? "低区" : bandIdx === 1 ? "中区" : "高区",
    });
  }
  return zones;
}

function canShaftServeTrip(shaft, origin, dest, algorithm) {
  if (algorithm !== "zoned") return true;
  const z = shaft.zone;
  if (origin === 1) return dest >= z.minFloor && dest <= z.maxFloor;
  if (dest === 1) return origin >= z.minFloor && origin <= z.maxFloor;
  return origin >= z.minFloor && origin <= z.maxFloor;
}

/** Generate a realistic Chinese office trip (origin, dest) given scenario & RNG. */
export function sampleTrip(scenarioId, rng, floors = FLOORS) {
  const randFloor = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pickOfficeFloor = () => {
    const u = rng();
    if (u < 0.22) return randFloor(2, 9);
    if (u < 0.72) return randFloor(10, 23);
    return randFloor(24, floors);
  };

  if (scenarioId === "morning") {
    const r = rng();
    if (r < 0.9) return { origin: 1, dest: pickOfficeFloor() };
    const o = pickOfficeFloor();
    let d = pickOfficeFloor();
    while (d === o) d = pickOfficeFloor();
    return { origin: o, dest: d };
  }
  if (scenarioId === "evening") {
    const r = rng();
    if (r < 0.85) return { origin: pickOfficeFloor(), dest: 1 };
    if (r < 0.93) return { origin: 1, dest: pickOfficeFloor() };
    const o = pickOfficeFloor();
    let d = pickOfficeFloor();
    while (d === o) d = pickOfficeFloor();
    return { origin: o, dest: d };
  }
  if (scenarioId === "lunch") {
    const r = rng();
    if (r < 0.44) return { origin: pickOfficeFloor(), dest: 1 };
    if (r < 0.84) return { origin: 1, dest: pickOfficeFloor() };
    const o = pickOfficeFloor();
    let d = pickOfficeFloor();
    while (d === o) d = pickOfficeFloor();
    return { origin: o, dest: d };
  }
  const r = rng();
  if (r < 0.28) return { origin: 1, dest: pickOfficeFloor() };
  if (r < 0.56) return { origin: pickOfficeFloor(), dest: 1 };
  const o = pickOfficeFloor();
  let d = pickOfficeFloor();
  while (d === o) d = pickOfficeFloor();
  return { origin: o, dest: d };
}

export class ElevatorTowerSim {
  constructor(options = {}) {
    this.floors = options.floors ?? FLOORS;
    this.shaftCount = options.shaftCount ?? 6;
    this.capacity = options.capacity ?? 14;
    this.algorithm = options.algorithm ?? "scan";
    this.scenario = options.scenario ?? "morning";
    this.ratePerMin = options.ratePerMin ?? SCENARIOS[this.scenario].defaultRatePerMin;
    this.seed = options.seed ?? 20261225;
    this.cruiseSpeedFloorsPerSec = options.speedFloorsPerSec ?? 0.92;
    this.doorBaseSec = 2.0;
    this.doorPerPersonSec = 0.55;
    this.reset();
  }

  reset(overrides = {}) {
    if (overrides.algorithm) this.algorithm = overrides.algorithm;
    if (overrides.scenario) {
      this.scenario = overrides.scenario;
      if (overrides.ratePerMin == null) {
        this.ratePerMin = SCENARIOS[this.scenario].defaultRatePerMin;
      }
    }
    if (overrides.shaftCount != null) this.shaftCount = overrides.shaftCount;
    if (overrides.ratePerMin != null) this.ratePerMin = overrides.ratePerMin;
    if (overrides.seed != null) this.seed = overrides.seed;

    this.rng = createRng(this.seed);
    this.time = 0;
    this.nextPassengerId = 1;

    this.waitingByFloor = new Map();
    for (let f = 1; f <= this.floors; f++) this.waitingByFloor.set(f, []);

    const zones = computeShaftZones(this.shaftCount, this.floors);
    this.cars = [];
    for (let i = 0; i < this.shaftCount; i++) {
      const initFloor =
        this.scenario === "morning"
          ? 1
          : this.scenario === "evening"
            ? Math.min(this.floors, zones[i].minFloor + Math.floor((zones[i].maxFloor - zones[i].minFloor) * 0.6))
            : i % 2 === 0
              ? 1
              : Math.round((zones[i].minFloor + zones[i].maxFloor) / 2);

      this.cars.push({
        id: i,
        name: `${String.fromCharCode(65 + i)}`,
        zone: zones[i],
        floorPos: initFloor,
        targetFloor: null,
        dir: 0,
        state: "idle",
        doorTimer: 0,
        doorDuration: 0,
        doorOpenRatio: 0,
        passengers: [],
        assignedHallFloors: new Set(),
        stopsCount: 0,
        distanceFloors: 0,
      });
    }

    this.completedWaits = [];
    this.completedJourneys = [];
    this.totalSpawned = 0;
    this.totalCompleted = 0;
    this.bypassCount = 0;
    this.history = [];
    this.lastHistorySample = -5;
  }

  spawnBurst(originFloor, count = 12, targetFloor = null) {
    for (let i = 0; i < count; i++) {
      let dest = targetFloor;
      if (dest == null || dest === originFloor) {
        if (originFloor === 1) {
          dest = 2 + Math.floor(this.rng() * (this.floors - 1));
        } else if (this.scenario === "evening" || this.rng() < 0.75) {
          dest = 1;
        } else {
          dest = 2 + Math.floor(this.rng() * (this.floors - 1));
          if (dest === originFloor) dest = originFloor === this.floors ? 1 : originFloor + 1;
        }
      }
      this._enqueuePassenger(originFloor, dest);
    }
  }

  _enqueuePassenger(origin, dest) {
    const dir = dest > origin ? 1 : -1;
    const p = {
      id: this.nextPassengerId++,
      origin,
      dest,
      dir,
      spawnTime: this.time,
      boardTime: null,
      arriveTime: null,
      assignedCarId: null,
      bypassed: false,
    };

    if (this.algorithm === "dcs") {
      p.assignedCarId = this._assignDcsCar(p);
    } else if (this.algorithm === "zoned") {
      p.assignedCarId = this._assignZonedCar(p);
    } else if (this.algorithm === "naive") {
      p.assignedCarId = this._assignNaiveCar(p);
    }

    this.waitingByFloor.get(origin).push(p);
    this.totalSpawned++;
    return p;
  }

  _assignNaiveCar(p) {
    let bestId = 0;
    let bestScore = Infinity;
    for (const car of this.cars) {
      const dist = Math.abs(car.floorPos - p.origin);
      const loadPenalty = car.passengers.length >= this.capacity ? 35 : 0;
      const score = dist + loadPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestId = car.id;
      }
    }
    this.cars[bestId].assignedHallFloors.add(p.origin);
    return bestId;
  }

  _assignZonedCar(p) {
    const eligible = this.cars.filter((c) => canShaftServeTrip(c, p.origin, p.dest, "zoned"));
    const pool = eligible.length ? eligible : this.cars;
    let bestId = pool[0].id;
    let bestScore = Infinity;
    for (const car of pool) {
      const dist = Math.abs(car.floorPos - p.origin);
      const movingToward =
        car.dir === 0 ||
        (car.dir === 1 && car.floorPos <= p.origin && p.dir === 1) ||
        (car.dir === -1 && car.floorPos >= p.origin && p.dir === -1);
      const score = dist + (movingToward ? 0 : 18) + car.passengers.length * 1.4;
      if (score < bestScore) {
        bestScore = score;
        bestId = car.id;
      }
    }
    return bestId;
  }

  _assignDcsCar(p) {
    let bestId = 0;
    let bestScore = Infinity;

    for (const car of this.cars) {
      const assignedWaiting = this._countWaitingForCar(car.id, p.origin);
      const projectedLoad = car.passengers.length + assignedWaiting;
      if (projectedLoad >= this.capacity) {
        const fallbackScore = 500 + projectedLoad * 10;
        if (fallbackScore < bestScore) {
          bestScore = fallbackScore;
          bestId = car.id;
        }
        continue;
      }

      let eta = Math.abs(car.floorPos - p.origin) / this.cruiseSpeedFloorsPerSec;
      if (car.state === "doors") eta += car.doorTimer;

      const carDests = new Set();
      for (const op of car.passengers) carDests.add(op.dest);
      for (const wp of this.waitingByFloor.get(p.origin)) {
        if (wp.assignedCarId === car.id) carDests.add(wp.dest);
      }

      let dirPenalty = 0;
      if (car.dir !== 0 && car.dir !== p.dir) {
        dirPenalty = 24;
      } else if (car.dir === 1 && car.floorPos > p.origin + 0.5) {
        dirPenalty = 26;
      } else if (car.dir === -1 && car.floorPos < p.origin - 0.5) {
        dirPenalty = 26;
      }

      let stopPenalty = 0;
      if (carDests.has(p.dest)) {
        stopPenalty = -14;
      } else if (carDests.size > 0) {
        let minDestGap = Infinity;
        for (const d of carDests) minDestGap = Math.min(minDestGap, Math.abs(d - p.dest));
        stopPenalty = minDestGap <= 3 ? minDestGap * 1.6 : 9 + minDestGap * 0.9 + carDests.size * 2.2;
      } else {
        const idealBand = 1 + ((car.id + 0.5) / this.shaftCount) * (this.floors - 1);
        stopPenalty = Math.abs(p.dest - idealBand) * 0.35;
      }

      const loadBalance = projectedLoad * 0.9;
      const score = eta + dirPenalty + stopPenalty + loadBalance;
      if (score < bestScore) {
        bestScore = score;
        bestId = car.id;
      }
    }

    this.cars[bestId].assignedHallFloors.add(p.origin);
    return bestId;
  }

  _countWaitingForCar(carId, floor) {
    let n = 0;
    for (const wp of this.waitingByFloor.get(floor)) {
      if (wp.assignedCarId === carId) n++;
    }
    return n;
  }

  step(dt) {
    const maxSub = 0.1;
    let remaining = dt;
    while (remaining > 1e-6) {
      const h = Math.min(maxSub, remaining);
      this._substep(h);
      remaining -= h;
    }
  }

  _substep(dt) {
    this.time += dt;
    const prob = (this.ratePerMin / 60) * dt;
    if (this.rng() < prob) {
      const { origin, dest } = sampleTrip(this.scenario, this.rng, this.floors);
      this._enqueuePassenger(origin, dest);
    }

    for (const car of this.cars) {
      this._updateCar(car, dt);
    }

    if (this.time - this.lastHistorySample >= 5) {
      this.lastHistorySample = this.time;
      const snap = this.getMetrics();
      this.history.push({
        t: this.time,
        avgWait: snap.avgWait,
        p90Wait: snap.p90Wait,
        waitingCount: snap.waitingNow,
      });
      if (this.history.length > 90) this.history.shift();
    }
  }

  _updateCar(car, dt) {
    if (car.state === "doors") {
      car.doorTimer -= dt;
      const elapsed = car.doorDuration - Math.max(0, car.doorTimer);
      if (elapsed < 0.6) car.doorOpenRatio = elapsed / 0.6;
      else if (car.doorTimer < 0.6) car.doorOpenRatio = Math.max(0, car.doorTimer / 0.6);
      else car.doorOpenRatio = 1;

      if (car.doorTimer <= 0) {
        car.doorTimer = 0;
        car.doorOpenRatio = 0;
        car.state = "idle";
        this._chooseNextTarget(car);
      }
      return;
    }

    if (car.state === "idle") {
      this._chooseNextTarget(car);
      if (car.targetFloor == null) return;
    }

    const diff = car.targetFloor - car.floorPos;
    const stepDist = this.cruiseSpeedFloorsPerSec * dt;

    if (Math.abs(diff) <= stepDist) {
      car.distanceFloors += Math.abs(diff);
      car.floorPos = car.targetFloor;
      this._arriveAtFloor(car, car.targetFloor);
    } else {
      const dir = diff > 0 ? 1 : -1;
      car.dir = dir;
      car.floorPos += dir * stepDist;
      car.distanceFloors += stepDist;

      const nextIntFloor = dir > 0 ? Math.ceil(car.floorPos - 1e-6) : Math.floor(car.floorPos + 1e-6);
      if (
        nextIntFloor !== car.targetFloor &&
        Math.abs(nextIntFloor - car.floorPos) <= stepDist * 1.1 &&
        this._shouldStopEnRoute(car, nextIntFloor)
      ) {
        car.targetFloor = nextIntFloor;
      }
    }
  }

  _shouldStopEnRoute(car, floor) {
    if (car.passengers.some((p) => p.dest === floor)) return true;
    if (car.passengers.length >= this.capacity) return false;
    const q = this.waitingByFloor.get(floor);
    if (!q || q.length === 0) return false;

    if (this.algorithm === "dcs") {
      return q.some((p) => car.dir === 0 || p.dir === car.dir);
    }
    if (this.algorithm === "zoned") {
      return q.some((p) => canShaftServeTrip(car, p.origin, p.dest, "zoned") && (car.dir === 0 || p.dir === car.dir));
    }
    if (this.algorithm === "scan") {
      return q.some((p) => car.dir === 0 || p.dir === car.dir);
    }
    return car.assignedHallFloors.has(floor);
  }

  _arriveAtFloor(car, floor) {
    car.stopsCount++;
    car.assignedHallFloors.delete(floor);

    let alighted = 0;
    const staying = [];
    for (const p of car.passengers) {
      if (p.dest === floor) {
        p.arriveTime = this.time;
        this.completedJourneys.push(p.arriveTime - p.spawnTime);
        this.totalCompleted++;
        alighted++;
      } else {
        staying.push(p);
      }
    }
    car.passengers = staying;

    const queue = this.waitingByFloor.get(floor);
    if (car.passengers.length === 0) {
      car.dir = this._peekBestDirectionFromFloor(car, floor);
    }

    let boarded = 0;
    let stillWaiting = [];
    if (this.algorithm === "dcs") {
      const dirEligible = queue.filter((p) => car.dir === 0 || p.dir === car.dir);
      const others = queue.filter((p) => !(car.dir === 0 || p.dir === car.dir));
      if (dirEligible.length > 0 && car.passengers.length < this.capacity) {
        const slots = this.capacity - car.passengers.length;
        const anchorDest = car.passengers.length > 0 ? car.passengers[0].dest : dirEligible[0].dest;
        const ranked = dirEligible
          .map((p, idx) => ({
            p,
            score: Math.abs(p.dest - anchorDest) * 3.4 - (this.time - p.spawnTime) * 0.22 + idx * 0.01,
          }))
          .sort((a, b) => a.score - b.score);
        const chosenIds = new Set(ranked.slice(0, slots).map((x) => x.p.id));
        for (const p of dirEligible) {
          if (chosenIds.has(p.id)) {
            p.boardTime = this.time;
            p.assignedCarId = car.id;
            this.completedWaits.push(p.boardTime - p.spawnTime);
            car.passengers.push(p);
            boarded++;
          } else {
            if (!p.bypassed && car.passengers.length >= this.capacity) {
              p.bypassed = true;
              this.bypassCount++;
            }
            stillWaiting.push(p);
          }
        }
        stillWaiting.push(...others);
      } else {
        stillWaiting = queue.slice();
      }
    } else {
      for (const p of queue) {
        const eligible = this._canPassengerBoard(car, p);
        if (eligible && car.passengers.length < this.capacity) {
          p.boardTime = this.time;
          this.completedWaits.push(p.boardTime - p.spawnTime);
          car.passengers.push(p);
          boarded++;
        } else {
          if (eligible && car.passengers.length >= this.capacity && !p.bypassed) {
            p.bypassed = true;
            this.bypassCount++;
          }
          stillWaiting.push(p);
        }
      }
    }
    this.waitingByFloor.set(floor, stillWaiting);

    const totalTransfers = alighted + boarded;
    if (totalTransfers > 0 || car.state === "moving") {
      car.state = "doors";
      car.doorDuration = this.doorBaseSec + totalTransfers * this.doorPerPersonSec;
      car.doorTimer = car.doorDuration;
      car.doorOpenRatio = 0.2;
      car.targetFloor = null;
    } else {
      car.state = "idle";
      car.targetFloor = null;
    }
  }

  _canPassengerBoard(car, p) {
    if (this.algorithm === "dcs") {
      return p.assignedCarId === car.id && (car.dir === 0 || p.dir === car.dir);
    }
    if (this.algorithm === "zoned") {
      return canShaftServeTrip(car, p.origin, p.dest, "zoned") && (car.dir === 0 || p.dir === car.dir);
    }
    return car.dir === 0 || p.dir === car.dir;
  }

  _peekBestDirectionFromFloor(car, floor) {
    const q = this.waitingByFloor.get(floor);
    const matching = q.filter((p) => {
      if (this.algorithm === "dcs") return p.assignedCarId === car.id;
      if (this.algorithm === "zoned") return canShaftServeTrip(car, p.origin, p.dest, "zoned");
      return true;
    });
    if (matching.length > 0) {
      if (car.dir !== 0 && matching.some((p) => p.dir === car.dir)) return car.dir;
      return matching[0].dir;
    }
    return 0;
  }

  _chooseNextTarget(car) {
    const cur = Math.round(car.floorPos);

    if (car.passengers.length > 0) {
      const dests = car.passengers.map((p) => p.dest);
      const aheadUp = dests.filter((f) => f > cur).sort((a, b) => a - b);
      const aheadDown = dests.filter((f) => f < cur).sort((a, b) => b - a);
      if (car.dir >= 0 && aheadUp.length > 0) {
        car.dir = 1;
        car.targetFloor = aheadUp[0];
        car.state = "moving";
        return;
      }
      if (car.dir <= 0 && aheadDown.length > 0) {
        car.dir = -1;
        car.targetFloor = aheadDown[0];
        car.state = "moving";
        return;
      }
      if (aheadUp.length > 0) {
        car.dir = 1;
        car.targetFloor = aheadUp[0];
        car.state = "moving";
        return;
      }
      if (aheadDown.length > 0) {
        car.dir = -1;
        car.targetFloor = aheadDown[0];
        car.state = "moving";
        return;
      }
    }

    const candidateFloors = [];
    for (let f = 1; f <= this.floors; f++) {
      const q = this.waitingByFloor.get(f);
      if (!q.length) continue;
      let relevant = false;
      if (this.algorithm === "dcs") {
        const carsHeading = this.cars.filter(
          (other) => other.id !== car.id && other.targetFloor === f && other.passengers.length < this.capacity
        ).length;
        relevant = f === 1 ? q.length > carsHeading * 8 : carsHeading === 0 || q.length > 6;
      } else if (this.algorithm === "zoned") {
        relevant = q.some((p) => canShaftServeTrip(car, p.origin, p.dest, "zoned"));
      } else if (this.algorithm === "naive") {
        relevant = car.assignedHallFloors.has(f) || q.some((p) => p.assignedCarId === car.id);
      } else {
        const carsAlreadyHeading = this.cars.filter(
          (other) => other.id !== car.id && other.targetFloor === f && other.passengers.length < this.capacity
        ).length;
        relevant = f === 1 ? q.length > carsAlreadyHeading * 6 : carsAlreadyHeading === 0 || q.length > 8;
      }
      if (relevant) {
        const oldestWait = this.time - q[0].spawnTime;
        candidateFloors.push({ floor: f, count: q.length, oldestWait });
      }
    }

    if (candidateFloors.length > 0) {
      const here = candidateFloors.find((c) => c.floor === cur);
      if (here) {
        this._arriveAtFloor(car, cur);
        return;
      }

      if (this.algorithm === "scan" || this.algorithm === "zoned") {
        const up = candidateFloors.filter((c) => c.floor > cur).sort((a, b) => a.floor - b.floor);
        const down = candidateFloors.filter((c) => c.floor < cur).sort((a, b) => b.floor - a.floor);
        let chosen = null;
        if (car.dir === 1 && up.length) chosen = up[0];
        else if (car.dir === -1 && down.length) chosen = down[0];
        else {
          candidateFloors.sort(
            (a, b) =>
              b.oldestWait * 0.8 + b.count * 4 - Math.abs(b.floor - cur) * 1.1 -
              (a.oldestWait * 0.8 + a.count * 4 - Math.abs(a.floor - cur) * 1.1)
          );
          chosen = candidateFloors[0];
        }
        car.targetFloor = chosen.floor;
        car.dir = chosen.floor > cur ? 1 : -1;
        car.state = "moving";
        return;
      }

      candidateFloors.sort((a, b) => Math.abs(a.floor - cur) - Math.abs(b.floor - cur));
      car.targetFloor = candidateFloors[0].floor;
      car.dir = car.targetFloor > cur ? 1 : -1;
      car.state = "moving";
      return;
    }

    if ((this.algorithm === "dcs" || this.algorithm === "zoned") && this.scenario === "morning" && cur !== 1) {
      car.targetFloor = 1;
      car.dir = -1;
      car.state = "moving";
      return;
    }

    car.dir = 0;
    car.targetFloor = null;
    car.state = "idle";
  }

  getMetrics() {
    let waitingNow = 0;
    let maxCurrentWait = 0;
    let lobbyWaiting = 0;
    for (let f = 1; f <= this.floors; f++) {
      const q = this.waitingByFloor.get(f);
      waitingNow += q.length;
      if (f === 1) lobbyWaiting = q.length;
      for (const p of q) {
        const w = this.time - p.spawnTime;
        if (w > maxCurrentWait) maxCurrentWait = w;
      }
    }

    const allWaits = this.completedWaits.slice();
    for (let f = 1; f <= this.floors; f++) {
      for (const p of this.waitingByFloor.get(f)) {
        const w = this.time - p.spawnTime;
        if (w > 3) allWaits.push(w);
      }
    }

    let avgWait = 0;
    let p90Wait = 0;
    if (allWaits.length > 0) {
      let sum = 0;
      for (const w of allWaits) sum += w;
      avgWait = sum / allWaits.length;
      const sorted = allWaits.slice().sort((a, b) => a - b);
      p90Wait = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))];
    }

    const totalStops = this.cars.reduce((acc, c) => acc + c.stopsCount, 0);
    const onboardNow = this.cars.reduce((acc, c) => acc + c.passengers.length, 0);
    const throughputPerHour = this.time > 10 ? Math.round((this.totalCompleted / this.time) * 3600) : 0;

    return {
      time: this.time,
      avgWait: Math.round(avgWait * 10) / 10,
      p90Wait: Math.round(p90Wait * 10) / 10,
      maxCurrentWait: Math.round(maxCurrentWait),
      waitingNow,
      lobbyWaiting,
      onboardNow,
      totalSpawned: this.totalSpawned,
      totalCompleted: this.totalCompleted,
      bypassCount: this.bypassCount,
      totalStops,
      throughputPerHour,
    };
  }
}

export function formatSimClock(scenarioId, elapsedSec) {
  const baseMin = SCENARIOS[scenarioId]?.startClockMin ?? 8 * 60 + 50;
  const totalSec = Math.floor(baseMin * 60 + elapsedSec);
  const hh = Math.floor(totalSec / 3600) % 24;
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}
