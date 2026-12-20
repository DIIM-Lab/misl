"use strict";

// Search one material and one orientation. The evaluator already has the part
// measurements, so even a full search only varies the four print settings.
function communitySearch(cfg, settings, evaluate) {
  const {region, objective, material, recipe} = settings;
  const keys = ["layer_mm", "infill_pct", "speed_mm_s", "wall_count"];
  if (!["ON", "QC"].includes(region) || !["PLA", "ABS", "PETG"].includes(material))
    throw Error("Choose an available region and material.");

  const metrics = [region + "_total_gCO2e", "time_s", "filament_g", "layer_mm"];
  const goal = ["carbon", "time", "filament"].indexOf(objective);
  if (goal < 0 && objective !== "balanced") {
    const category = cfg.lcia.categories.find(c => c.key === objective);
    if (!category || category.screen_only)
      throw Error("Choose an impact category available for optimization.");
    if (material === "PETG") throw Error("TRACI optimization requires a resin inventory for this material.");
    metrics.push(region + "_" + category.key);
  }

  function number(value) {
    if (typeof value === "string" && value.trim()) value = Number(value);
    if (!Number.isFinite(value)) throw Error("Use finite numbers for recipe settings and limits.");
    return value;
  }
  function parameter(key, raw) {
    const v = number(raw);
    const [min, max] = cfg.bounds[key];
    if (v < min || v > max || (key === "wall_count" && !Number.isInteger(v)))
      throw Error("Use values within the recipe ranges and a whole number of walls.");
    return v;
  }

  const limits = {};
  const axes = keys.map(key => {
    const min = "min_" + key, max = "max_" + key;
    const lo = limits[min] = parameter(key, settings[min] ?? cfg.limits[min]);
    const hi = limits[max] = parameter(key, settings[max] ?? cfg.limits[max]);
    if (lo > hi) throw Error("A lower recipe limit exceeds its upper limit.");
    // Always try both user boundaries, even for a range narrower than one step.
    const values = new Set([lo, hi]);
    const [start, end] = cfg.bounds[key], step = cfg.search_steps[key];
    for (let i = 0; i <= Math.round((end - start) / step); i++) {
      const v = +(start + i * step).toFixed(10);
      if (lo <= v && v <= hi) values.add(v);
    }
    return [...values];
  });
  for (const key of ["max_time_min", "max_filament_g"]) {
    const value = settings[key];
    limits[key] = value == null || value === "" ? null : number(value);
    if (limits[key] !== null && limits[key] <= 0) throw Error("Use positive time and filament limits.");
  }

  const current = recipe === "custom" ? keys.map(k => parameter(k, settings[k])) : cfg.recipes[recipe];
  if (!Array.isArray(current)) throw Error("Choose one baseline recipe.");
  const names = new Map(Object.entries(cfg.recipes).map(([id, p]) => [p.join(), id]));
  const candidates = new Map();
  for (const layer of axes[0]) for (const infill of axes[1])
    for (const speed of axes[2]) for (const walls of axes[3]) {
      const p = [layer, infill, speed, walls];
      candidates.set(p.join(), p);
    }
  for (const p of [...Object.values(cfg.recipes), current]) {
    if (keys.every((k, i) => limits["min_" + k] <= p[i] && p[i] <= limits["max_" + k]))
      candidates.set(p.join(), p);
  }

  const baseKey = current.join();
  const baseline = evaluate(names.get(baseKey) ?? "custom", current);
  const optimization = {
    objective, region, limits, evaluated: candidates.size, feasible: 0,
    pareto_count: 0, baseline, baseline_feasible: false
  };
  const feasible = [];
  const low = metrics.map(() => Infinity), high = metrics.map(() => -Infinity);
  for (const [key, profile] of candidates) {
    const row = key === baseKey ? baseline : evaluate(names.get(key) ?? "custom", profile);
    const values = metrics.map(field => row[field]);
    if (!values.every(Number.isFinite)) throw Error("An estimate is unavailable for this objective.");
    if (limits.max_time_min !== null && row.time_s / 60 > limits.max_time_min) continue;
    if (limits.max_filament_g !== null && row.filament_g > limits.max_filament_g) continue;
    if (key === baseKey) optimization.baseline_feasible = true;
    values.forEach((v, i) => {
      low[i] = Math.min(low[i], v);
      high[i] = Math.max(high[i], v);
    });
    feasible.push({profile, values, row});
  }
  optimization.feasible = feasible.length;
  if (!feasible.length) return {rows: [], optimization};

  function compare(a, b) {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  }
  function dominates(a, b) {
    let better = false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] > b[i]) return false;
      if (a[i] < b[i]) better = true;
    }
    return better;
  }
  // Sorting best-first on every metric means no later candidate can eliminate
  // an earlier one. Equal outcomes remain available when recipes differ.
  const frontier = [];
  feasible.sort((a, b) => compare(a.values, b.values) || compare(a.profile, b.profile));
  for (const point of feasible) {
    if (frontier.some(p => dominates(p.values, point.values))) continue;
    point.scaled = point.values.map((v, i) => (v - low[i]) / (high[i] - low[i] || 1));
    point.balance = point.scaled.slice(0, 4).reduce((sum, v) => sum + v * v, 0);
    point.score = objective === "balanced" ? point.balance : point.values[goal < 0 ? 4 : goal];
    frontier.push(point);
  }
  optimization.pareto_count = frontier.length;
  frontier.sort((a, b) => a.score - b.score);

  // Keep the winner, individual minima and compromise, then cover gaps between them.
  const bestBy = score => frontier.reduce((a, b) => score(b) < score(a) ? b : a);
  const picks = new Set([frontier[0], bestBy(p => p.balance)]);
  metrics.forEach((_, i) => picks.add(bestBy(p => p.values[i])));
  function separation(point) {
    let nearest = Infinity;
    for (const p of picks) {
      const d = point.scaled.reduce((sum, v, i) => sum + (v - p.scaled[i]) ** 2, 0);
      nearest = Math.min(nearest, d);
    }
    return nearest;
  }
  while (picks.size < Math.min(8, frontier.length)) {
    picks.add(bestBy(p => picks.has(p) ? Infinity : -separation(p)));
  }
  const rows = frontier.filter(p => picks.has(p))
    .map((p, i) => ({...p.row, rank: i + 1, pareto: true}));
  return {rows, optimization};
}
