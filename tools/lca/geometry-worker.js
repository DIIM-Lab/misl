"use strict";

// STL processing runs off the main thread. Only the numeric geometry summary
// goes into a prediction. The file and its digest stay in the browser.
const MAX_FILE = 12 * 1024 * 1024;
const MAX_CELLS = 20_000_000;
const MAX_CANDIDATES = 2_000_000;

function readMesh(data) {
  if (!(data instanceof ArrayBuffer) || !data.byteLength) throw new Error("The STL file is empty.");
  if (data.byteLength > MAX_FILE) throw new Error("The STL exceeds 12 MiB. Choose a smaller file.");
  const view = new DataView(data);
  if (data.byteLength >= 84 && 84 + 50 * view.getUint32(80, true) === data.byteLength) {
    if (data.byteLength === 84) throw new Error("Empty binary STL.");
    const points = new Float64Array(9 * view.getUint32(80, true));
    // Skip each stored normal (often zero) and derive it from the winding.
    for (let pos = 96, i = 0; pos < data.byteLength; pos += 50) {
      for (let k = 0; k < 9; k++) points[i++] = view.getFloat32(pos + 4*k, true);
    }
    return points;
  }

  const text = new TextDecoder().decode(data);
  if (!/^\s*solid/i.test(text)) throw new Error("Expected a complete binary or ASCII STL.");
  // A valid ASCII facet occupies more bytes than a binary facet.
  const points = new Float64Array(9 * Math.floor(data.byteLength / 50));
  const decimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
  let next = "solid", used = 0;
  for (const [line] of text.matchAll(/[^\r\n]+/g)) {
    const fields = line.trim().toLowerCase().split(/\s+/, 5);
    const tag = fields[0];
    if (!tag) continue;
    if (next === "facet" && tag === "endsolid") { next = "solid"; continue; }
    if (tag !== next) throw new Error("Malformed ASCII STL, expected " + next + ".");
    if (tag === "solid") next = "facet";
    else if (tag === "facet") next = "outer";
    else if (tag === "outer" && fields.length === 2 && fields[1] === "loop") next = "vertex";
    else if (tag === "vertex" && fields.length === 4) {
      for (let i = 1; i <= 3; i++) {
        if (!decimal.test(fields[i])) throw new Error("Invalid ASCII STL coordinate.");
        points[used++] = Number(fields[i]);
      }
      if (used % 9 === 0) next = "endloop";
    } else if (tag === "endloop") next = "endfacet";
    else if (tag === "endfacet") next = "facet";
    else throw new Error("Malformed ASCII STL.");
  }
  if (next !== "solid" || !used) throw new Error("Incomplete or empty ASCII STL.");
  return points.subarray(0, used);
}

function orient(points, pose) {
  if (!["as_is", "side", "tilt"].includes(pose)) throw new Error("Choose a valid part orientation.");
  const minimum = [Infinity, Infinity, Infinity];
  const dims = [0, 0, 0];
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i+1], z = points[i+2];
    if (pose === "side") {
      points[i+1] = -z;
      points[i+2] = y;
    } else if (pose === "tilt") {
      points[i] = (x+z) / Math.SQRT2;
      points[i+2] = (z-x) / Math.SQRT2;
    }
    for (let j = 0; j < 3; j++) {
      if (!Number.isFinite(points[i+j])) throw new Error("Non-finite STL coordinates.");
      minimum[j] = Math.min(minimum[j], points[i+j]);
    }
  }
  for (let i = 0; i < points.length; i++) {
    const axis = i % 3;
    points[i] -= minimum[axis];
    dims[axis] = Math.max(dims[axis], points[i]);
  }
  if (dims.some(d => !Number.isFinite(d) || d <= 0))
    throw new Error("A solid must have three finite, positive dimensions.");
  if (dims.some((d, i) => d > (i === 0 ? 250 : 210)))
    throw new Error("The oriented part exceeds the 250 × 210 × 210 mm build volume. Check units and orientation.");
  if (dims.reduce((n, d) => n * Math.ceil(d / .4), 1) > MAX_CELLS)
    throw new Error("This orientation exceeds the model's 20 million cell limit. Use Cura for this part.");
  return dims;
}

function checkEdges(points) {
  // Give identical coordinates a shared vertex ID without allocating strings.
  const n = points.length / 3, ids = new Uint32Array(n), order = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  const compare = (a, b) => points[3*a] - points[3*b] ||
    points[3*a+1] - points[3*b+1] || points[3*a+2] - points[3*b+2];
  order.sort(compare);
  let count = 1;
  for (let i = 1; i < n; i++) {
    if (compare(order[i], order[i-1])) count++;
    ids[order[i]] = count-1;
  }
  // Encode the unordered pair and one direction bit. IDs fit exactly in
  // 53 bits at the file limit. Each edge must occur once in each direction.
  const edges = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = ids[i], b = ids[i % 3 === 2 ? i-2 : i+1];
    edges[i] = a < b ? 2 * (a*count+b) : 2 * (b*count+a) + 1;
  }
  edges.sort();
  for (let i = 0; i < n; i += 2) {
    if (edges[i] % 2 || edges[i+1] !== edges[i]+1)
      throw new Error("Open, non-manifold or inconsistently wound STL edges.");
  }
}

function surfaces(p, dims, direction) {
  const [x_mm, y_mm, z_mm] = dims;
  const g = {x_mm, y_mm, z_mm, triangles:p.length/9, volume_cm3:0, area_cm2:0,
    bed_mm2:0, overhang_mm2:0, horizontal_mm2:0, vertical_mm2:0, wall_mm2:0, skin_mm2:0};
  const threshold = -Math.sin(50 * Math.PI / 180);
  let area = 0, volume = 0;
  for (let i = 0; i < p.length; i += 9) {
    const x = p[i], y = p[i+1], z = p[i+2];
    const ux = p[i+3]-x, uy = p[i+4]-y, uz = p[i+5]-z;
    const vx = p[i+6]-x, vy = p[i+7]-y, vz = p[i+8]-z;
    const a = uy*vz - uz*vy, b = uz*vx - ux*vz, c = ux*vy - uy*vx;
    const norm = Math.sqrt(a*a + b*b + c*c);
    if (norm < 1e-8) throw new Error("Degenerate STL triangle.");
    const face = norm/2, nz = c/norm, nxy = Math.hypot(a,b)/norm;
    const bed = Math.max(z,p[i+5],p[i+8]) <= 1e-5;
    const overhang = nz < threshold && !bed;
    // Rays enter through -1 (or -2 for an overhang) and exit through +1.
    direction[i/9] = Math.abs(nz) <= 1e-10 ? 0 : overhang ? -2 : Math.sign(nz);
    area += face;
    volume += x*a + y*b + z*c;
    if (bed) g.bed_mm2 += face;
    if (overhang) g.overhang_mm2 -= face*nz;
    g.wall_mm2 += face*nxy;
    g.skin_mm2 += face*Math.abs(nz);
    if (nxy < 1e-5) g.horizontal_mm2 += face;
    if (Math.abs(nz) < 1e-5) g.vertical_mm2 += face;
  }
  checkEdges(p);
  if (volume <= 0) throw new Error("STL volume must be positive with outward face winding.");
  g.volume_cm3 = volume/6000;
  g.area_cm2 = area/100;
  return g;
}

function bound(axis, value, upper = false) {
  let lo = 0, hi = axis.length;
  while (lo < hi) {
    const mid = (lo+hi) >>> 1;
    if (axis[mid] < value || (upper && axis[mid] === value)) lo = mid+1;
    else hi = mid;
  }
  return lo;
}

function crossings(p, dims, direction, nx, ny) {
  let budget = 0;
  for (let i = 0; i < p.length; i += 9) {
    if (!direction[i/9]) continue;
    const w = Math.max(p[i],p[i+3],p[i+6]) - Math.min(p[i],p[i+3],p[i+6]);
    const h = Math.max(p[i+1],p[i+4],p[i+7]) - Math.min(p[i+1],p[i+4],p[i+7]);
    budget += (Math.ceil(w*nx/dims[0])+1) * (Math.ceil(h*ny/dims[1])+1);
    if (budget > MAX_CANDIDATES)
      throw new Error("This mesh is too complex in this orientation. Simplify the STL and retry.");
  }
  // Offset ray centres by a fraction of a cell to break shared-edge ties.
  const dx = dims[0]/nx, dy = dims[1]/ny;
  const xs = Float64Array.from({length:nx}, (_,i) => (i+.500071)*dx);
  const ys = Float64Array.from({length:ny}, (_,i) => (i+.499873)*dy);
  const ray = new Uint32Array(budget), z = new Float64Array(budget), sign = new Int8Array(budget);
  let n = 0;
  for (let i = 0; i < p.length; i += 9) {
    if (!direction[i/9]) continue;
    const ax = p[i], ay = p[i+1], az = p[i+2];
    const left = bound(xs, Math.min(ax,p[i+3],p[i+6]));
    const right = bound(xs, Math.max(ax,p[i+3],p[i+6]), true);
    const bottom = bound(ys, Math.min(ay,p[i+4],p[i+7]));
    const top = bound(ys, Math.max(ay,p[i+4],p[i+7]), true);
    const ux = p[i+3]-ax, uy = p[i+4]-ay, uz = p[i+5]-az;
    const vx = p[i+6]-ax, vy = p[i+7]-ay, vz = p[i+8]-az;
    const det = ux*vy - vx*uy;
    for (let j = bottom; j < top; j++) {
      const y = ys[j]-ay;
      for (let k = left; k < right; k++) {
        const x = xs[k]-ax;
        const s = (x*vy - y*vx)/det, t = (y*ux - x*uy)/det;
        if (s >= 0 && t >= 0 && s+t <= 1) {
          ray[n] = j*nx + k;
          z[n] = az + s*uz + t*vz;
          sign[n++] = direction[i/9];
        }
      }
    }
  }
  if (!n) throw new Error("STL has no resolved XY projection.");
  const order = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  order.sort((a,b) => ray[a]-ray[b] || z[a]-z[b]);
  for (let i = 0; i < n; i += 2) {
    const a = order[i], b = order[i+1];
    if (ray[a] !== ray[b] || sign[a] >= 0 || sign[b] <= 0)
      throw new Error("Inconsistent ray crossings, check mesh winding and intersections.");
  }
  return {ray, z, sign, order};
}

function projection(g, p, dims, direction) {
  const [nx,ny] = dims.map(d => Math.max(24, Math.min(384, Math.ceil(d/.2))));
  const {ray,z,sign,order} = crossings(p, dims, direction, nx, ny);
  let rays = 0, gap = 0, last = -1, top = 0;
  for (let i = 0; i < order.length; i += 2) {
    const k = order[i];
    if (last !== ray[k]) {
      rays++;
      last = ray[k];
      top = 0;
    }
    if (sign[k] === -2) gap += z[k]-top;
    top = z[order[i+1]];
  }
  const cell = (dims[0]/nx) * (dims[1]/ny);
  g.projected_mm2 = rays * cell;
  g.void_cm3 = gap * cell / 1000;
}

function grid(p, dims, direction) {
  const [nx, ny, levels] = dims.map(d => Math.ceil(d/.4));
  const {ray,z,order} = crossings(p, dims, direction, nx, ny);
  const dz = dims[2]/levels;
  const centers = Float64Array.from({length:levels}, (_,i) => (i+.5)*dz);
  // Pad XY with one empty cell on each side for neighbourhood checks.
  const stride = nx+2, plane = stride*(ny+2), cells = new Uint8Array(levels*plane);
  let occupied = 0;
  for (let i = 0; i < order.length; i += 2) {
    const pixel = ray[order[i]];
    const xy = (Math.floor(pixel/nx)+1)*stride + 1 + pixel%nx;
    const start = bound(centers,z[order[i]]), end = bound(centers,z[order[i+1]]);
    for (let k = start; k < end; k++) cells[k*plane+xy] = 1;
    occupied += end-start;
  }
  if (!occupied) throw new Error("No interior resolved at the pilot line width of 0.4 mm.");
  return {cells, nx, ny, stride, plane, levels, occupied};
}

function support(g, {cells, nx, ny, stride, plane, levels}) {
  const raw = new Uint8Array(plane), expanded = new Uint8Array(plane);
  const seeds = new Uint8Array(plane), a = new Uint8Array(plane), b = new Uint8Array(plane);
  let gap = 0, shadow = 0;
  for (let z = levels-2; z >= 0; z--) {
    const base = z*plane;
    let any = false;
    // An unsupported cell has no solid immediately beneath it or one step to a side.
    for (let j = 1; j <= ny; j++) {
      for (let i = j*stride+1; i <= j*stride+nx; i++) {
        const p = base+i;
        seeds[i] = cells[p+plane] && !(cells[p] || cells[p-1] || cells[p+1] ||
          cells[p-stride] || cells[p+stride]);
        if (seeds[i]) any = true;
      }
    }
    // Dilate new islands by five XY steps before tracing both shadows down.
    let halo = seeds;
    if (any) {
      for (let k = 0; k < 5; k++) {
        const next = k % 2 ? b : a;
        for (let j = 1; j <= ny; j++) {
          for (let i = j*stride+1; i <= j*stride+nx; i++)
            next[i] = halo[i] | halo[i-1] | halo[i+1] | halo[i-stride] | halo[i+stride];
        }
        halo = next;
      }
    }
    for (let i = 0; i < plane; i++) {
      raw[i] = cells[base+i] ? 0 : raw[i] | seeds[i];
      expanded[i] = cells[base+i] ? 0 : expanded[i] | halo[i];
      gap += raw[i];
      shadow += expanded[i];
    }
  }
  const volume = g.x_mm*g.y_mm*g.z_mm / (1000*nx*ny*levels);
  g.raw_gap_cm3 = gap * volume;
  g.shadow_cm3 = shadow * volume;
}

function shells(g, {cells, nx, ny, stride, plane, levels, occupied}) {
  let next = new Uint8Array(cells.length);
  for (let w = 1; w <= 4; w++) {
    let remaining = 0, core = 0;
    for (let level = 0; level < levels; level++) {
      for (let j = 1; j <= ny; j++) {
        const row = level*plane + j*stride;
        for (let i = row+1; i <= row+nx; i++) {
          // Intersect the four axial neighbours, excluding the diagonals.
          next[i] = cells[i] & cells[i-1] & cells[i+1] & cells[i-stride] & cells[i+stride];
          remaining += next[i];
          // Five consecutive occupied layers leave one cell after removing two skins.
          if (w >= 2 && level >= 4)
            core += next[i] & next[i-plane] & next[i-2*plane] & next[i-3*plane] & next[i-4*plane];
        }
      }
    }
    g["wall_"+w] = 1 - remaining/occupied;
    if (w >= 2) g["core_"+w] = core/occupied;
    [cells,next] = [next,cells];
  }
}

function describe(data, pose) {
  const points = readMesh(data), dims = orient(points,pose);
  const direction = new Int8Array(points.length/9);
  const g = surfaces(points, dims, direction);
  projection(g, points, dims, direction);
  const voxels = grid(points, dims, direction);
  support(g, voxels);
  shells(g, voxels);
  g.specific_area = g.area_cm2/g.volume_cm3;
  g.void_ratio = g.void_cm3/g.volume_cm3;
  if (!Object.values(g).every(Number.isFinite)) throw new Error("Check the STL dimensions and units.");
  return g;
}

self.onmessage = async ({data:{id, data, pose}}) => {
  try {
    const geometry = describe(data, pose);
    const digest = await crypto.subtle.digest("SHA-256", data);
    const sha256 = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
    self.postMessage({id, geometry, sha256});
  } catch (err) {
    self.postMessage({id, error:err.message || "Could not read this STL."});
  }
};
