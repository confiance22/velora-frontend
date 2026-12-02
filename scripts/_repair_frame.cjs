/**
 * One-off repair for the exported hero model.
 *
 * The Blender glTF export collapsed the whole frame (head tube, top tube, down
 * tube, seat tube, chainstays, seatstays, dropouts, collars and welds) into a
 * single mesh whose Draco stream no longer decoded. This script rebuilds that
 * frame from the same hardpoints in blender/bike_params.py and patches the
 * uncompressed geometry straight into `velora.glb` for web and mobile.
 *
 * Blender is not available in this environment, so this is the documented
 * stand-in until the bike can be re-exported. Idempotent: running it again
 * after a successful repair is a no-op.
 */
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');

const MM = 0.001;
const FLOAT = 5126;
const USHORT = 5123;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;

// Blender mm (x forward, y rider-left, z up) -> glTF metres (x, z, -y).
const P = (x, y, z) => new THREE.Vector3(x * MM, z * MM, -y * MM);
const lerpPoint = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const HP = {
  RA: [-445, 0, 355],
  BB: [0, 0, 290],
  C: [451, 0, 714],
  HT: [396, 0, 864],
  ST_TOP: [-140, 0, 749],
  TTH: [405, 0, 841],
  TTS: [-126, 0, 701],
  SSJ: [-105, 0, 634],
  DTH: [439, 0, 747],
};
const STAY_SIDE = 40;
const RAIL_SIDE = 63;
const SSJ_SIDE = 16;

function addPart(parts, positions, indices) {
  if (indices.length === 0) return;
  parts.push({ positions, indices });
}

function loft(centers, sections, sides) {
  const ringVerts = [];
  for (let i = 0; i < centers.length; i += 1) {
    const center = centers[i];
    let tangent;
    if (i === 0) tangent = centers[1].clone().sub(centers[0]).normalize();
    else if (i === centers.length - 1) tangent = centers[i].clone().sub(centers[i - 1]).normalize();
    else tangent = centers[i + 1].clone().sub(centers[i - 1]).normalize();

    let lateral = new THREE.Vector3(0, 0, 1).addScaledVector(tangent, -tangent.z);
    if (lateral.lengthSq() < 1e-12) {
      lateral = new THREE.Vector3(1, 0, 0).addScaledVector(tangent, -tangent.x);
    }
    lateral.normalize();
    const inplane = tangent.clone().cross(lateral).normalize();

    const section = sections[Math.min(i, sections.length - 1)];
    const h = section[0] * MM;
    const w = section[1] * MM;
    const ring = [];
    for (let j = 0; j < sides; j += 1) {
      const angle = (2 * Math.PI * j) / sides;
      ring.push(
        center
          .clone()
          .addScaledVector(lateral, w * 0.5 * Math.cos(angle))
          .addScaledVector(inplane, h * 0.5 * Math.sin(angle)),
      );
    }
    ringVerts.push(ring);
  }

  const positions = [];
  const indices = [];
  for (const ring of ringVerts) {
    for (const vertex of ring) positions.push(vertex.x, vertex.y, vertex.z);
  }
  for (let i = 0; i < ringVerts.length - 1; i += 1) {
    for (let j = 0; j < sides; j += 1) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      const c = (i + 1) * sides + ((j + 1) % sides);
      const d = (i + 1) * sides + j;
      indices.push(a, b, c, a, c, d);
    }
  }

  const startCenter = centers[0];
  const endCenter = centers[centers.length - 1];
  const startCenterIndex = positions.length / 3;
  positions.push(startCenter.x, startCenter.y, startCenter.z);
  const endCenterIndex = positions.length / 3;
  positions.push(endCenter.x, endCenter.y, endCenter.z);
  for (let j = 0; j < sides; j += 1) {
    const a = j;
    const b = (j + 1) % sides;
    indices.push(startCenterIndex, b, a);
  }
  const last = (ringVerts.length - 1) * sides;
  for (let j = 0; j < sides; j += 1) {
    const a = last + j;
    const b = last + ((j + 1) % sides);
    indices.push(endCenterIndex, a, b);
  }
  return { positions, indices };
}

function sphere(center, radius, scale, segments = 12, rings = 6) {
  const positions = [];
  const indices = [];
  for (let r = 0; r <= rings; r += 1) {
    const phi = (Math.PI * r) / rings;
    const y = Math.cos(phi) * radius * scale.y;
    const sinPhi = Math.sin(phi);
    for (let s = 0; s <= segments; s += 1) {
      const theta = (2 * Math.PI * s) / segments;
      positions.push(
        center.x + Math.cos(theta) * sinPhi * radius * scale.x,
        center.y + y,
        center.z + Math.sin(theta) * sinPhi * radius * scale.z,
      );
    }
  }
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < segments; s += 1) {
      const a = r * (segments + 1) + s;
      const b = a + 1;
      const c = a + segments + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  return { positions, indices };
}

function box(center, size) {
  const [sx, sy, sz] = size;
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  const positions = [
    center.x - hx, center.y - hy, center.z - hz,
    center.x + hx, center.y - hy, center.z - hz,
    center.x + hx, center.y + hy, center.z - hz,
    center.x - hx, center.y + hy, center.z - hz,
    center.x - hx, center.y - hy, center.z + hz,
    center.x + hx, center.y - hy, center.z + hz,
    center.x + hx, center.y + hy, center.z + hz,
    center.x - hx, center.y + hy, center.z + hz,
  ];
  const indices = [
    0, 2, 1, 0, 3, 2,
    4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5,
    2, 3, 7, 2, 7, 6,
    3, 0, 4, 3, 4, 7,
  ];
  return { positions, indices };
}

function computeNormals(positions, indices) {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] * 3;
    const ib = indices[i + 1] * 3;
    const ic = indices[i + 2] * 3;
    const ax = positions[ia];
    const ay = positions[ia + 1];
    const az = positions[ia + 2];
    const bx = positions[ib] - ax;
    const by = positions[ib + 1] - ay;
    const bz = positions[ib + 2] - az;
    const cx = positions[ic] - ax;
    const cy = positions[ic + 1] - ay;
    const cz = positions[ic + 2] - az;
    const nx = by * cz - bz * cy;
    const ny = bz * cx - bx * cz;
    const nz = bx * cy - by * cx;
    normals[ia] += nx; normals[ia + 1] += ny; normals[ia + 2] += nz;
    normals[ib] += nx; normals[ib + 1] += ny; normals[ib + 2] += nz;
    normals[ic] += nx; normals[ic + 1] += ny; normals[ic + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= length;
    normals[i + 1] /= length;
    normals[i + 2] /= length;
  }
  return normals;
}

function buildFrameGeometry() {
  const parts = [];
  const { RA, BB, C, HT, ST_TOP, TTH, TTS, SSJ, DTH } = HP;

  addPart(parts, ...Object.values(loft([P(...C), P(...HT)], [[56, 56], [46, 46]], 28)));

  const axis = P(...HT).clone().sub(P(...C));
  const axisUnit = axis.clone().normalize();
  for (const t of [0.06, 0.94]) {
    const center = P(...C).clone().addScaledVector(axis, t);
    addPart(
      parts,
      ...Object.values(
        loft(
          [center.clone().addScaledVector(axisUnit, -0.006), center.clone().addScaledVector(axisUnit, 0.006)],
          [[62, 62], [62, 62]],
          32,
        ),
      ),
    );
  }

  const topMid = lerpPoint(TTH, TTS, 0.5);
  topMid[2] += 6;
  addPart(
    parts,
    ...Object.values(loft([P(...TTH), P(...topMid), P(...TTS)], [[52, 38], [48, 35], [40, 30]], 24)),
  );

  addPart(
    parts,
    ...Object.values(
      loft(
        [P(...DTH), P(...lerpPoint(DTH, BB, 0.4)), P(...lerpPoint(DTH, BB, 0.6)), P(...BB)],
        [[70, 56], [90, 64], [90, 64], [76, 66]],
        28,
      ),
    ),
  );

  addPart(parts, ...Object.values(loft([P(...BB), P(...ST_TOP)], [[36, 36], [36, 36]], 28)));

  for (const side of [-1, 1]) {
    const bb = [BB[0], side * STAY_SIDE, BB[2]];
    const ra = [RA[0], side * RAIL_SIDE, RA[2]];
    addPart(
      parts,
      ...Object.values(
        loft(
          [P(...bb), P(...lerpPoint(bb, ra, 0.5)), P(...ra)],
          [[30, 22], [25, 18], [20, 14]],
          18,
        ),
      ),
    );

    const ssj = [SSJ[0], side * SSJ_SIDE, SSJ[2]];
    addPart(
      parts,
      ...Object.values(
        loft(
          [P(...ssj), P(...lerpPoint(ssj, ra, 0.5)), P(...ra)],
          [[22, 12], [19, 11], [16, 10]],
          16,
        ),
      ),
    );

    addPart(parts, ...Object.values(box(P(RA[0], side * RAIL_SIDE, RA[2]), [0.04, 0.03, 0.008])));
  }

  const welds = [
    { point: TTH, scale: [1, 1, 1] },
    { point: TTS, scale: [1, 1, 1] },
    { point: DTH, scale: [1.1, 1, 1] },
    { point: C, scale: [1, 1, 1] },
    { point: BB, scale: [1.3, 1, 1.2] },
    { point: SSJ, scale: [0.9, 0.9, 0.9] },
  ];
  for (const weld of welds) {
    const center = P(...weld.point);
    const scale = new THREE.Vector3(weld.scale[0], weld.scale[2], weld.scale[1]);
    addPart(parts, ...Object.values(sphere(center, 0.034, scale)));
  }

  const positions = [];
  const indices = [];
  for (const part of parts) {
    const offset = positions.length / 3;
    positions.push(...part.positions);
    for (const index of part.indices) indices.push(index + offset);
  }

  if (positions.length / 3 > 65535) {
    throw new Error('Frame geometry exceeds 16-bit index range');
  }

  const positionsArray = new Float32Array(positions);
  const indicesArray = new Uint16Array(indices);
  const normalsArray = computeNormals(positionsArray, indicesArray);

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positionsArray.length; i += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positionsArray[i + axis];
      if (value < min[axis]) min[axis] = value;
      if (value > max[axis]) max[axis] = value;
    }
  }

  return {
    positions: positionsArray,
    normals: normalsArray,
    indices: indicesArray,
    triangles: indicesArray.length / 3,
    vertices: positionsArray.length / 3,
    min,
    max,
  };
}

function parseGlb(buffer) {
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
  const total = buffer.readUInt32LE(8);
  let offset = 12;
  let json = null;
  let bin = null;
  while (offset < total) {
    const length = buffer.readUInt32LE(offset);
    const type = buffer.readUInt32LE(offset + 4);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8'));
    if (type === 0x004e4942) bin = Buffer.from(data);
    offset += 8 + length;
  }
  if (!json || !bin) throw new Error('GLB missing JSON or BIN chunk');
  return { json, bin };
}

function align4(value) {
  return value + ((4 - (value % 4)) % 4);
}

function appendBufferView(json, binParts, byteLength, target) {
  const offset = align4(binParts.total);
  if (offset > binParts.total) binParts.chunks.push(Buffer.alloc(offset - binParts.total));
  binParts.total = offset;
  const bufferViewIndex = json.bufferViews.length;
  json.bufferViews.push({
    buffer: 0,
    byteOffset: offset,
    byteLength,
    ...(target ? { target } : {}),
  });
  return bufferViewIndex;
}

function patchGlb(inputPath, outputPaths) {
  const { json, bin } = parseGlb(fs.readFileSync(inputPath));
  const frame = buildFrameGeometry();

  const binParts = { chunks: [Buffer.from(bin)], total: bin.length };

  const positionView = appendBufferView(json, binParts, frame.positions.byteLength, ARRAY_BUFFER);
  binParts.chunks.push(Buffer.from(frame.positions.buffer, frame.positions.byteOffset, frame.positions.byteLength));
  binParts.total += frame.positions.byteLength;

  const normalView = appendBufferView(json, binParts, frame.normals.byteLength, ARRAY_BUFFER);
  binParts.chunks.push(Buffer.from(frame.normals.buffer, frame.normals.byteOffset, frame.normals.byteLength));
  binParts.total += frame.normals.byteLength;

  const indexView = appendBufferView(json, binParts, frame.indices.byteLength, ELEMENT_ARRAY_BUFFER);
  binParts.chunks.push(Buffer.from(frame.indices.buffer, frame.indices.byteOffset, frame.indices.byteLength));
  binParts.total += frame.indices.byteLength;

  const positionAccessor = json.accessors.length;
  json.accessors.push({
    bufferView: positionView,
    componentType: FLOAT,
    count: frame.vertices,
    type: 'VEC3',
    min: frame.min,
    max: frame.max,
  });

  const normalAccessor = json.accessors.length;
  json.accessors.push({
    bufferView: normalView,
    componentType: FLOAT,
    count: frame.vertices,
    type: 'VEC3',
  });

  const indexAccessor = json.accessors.length;
  json.accessors.push({
    bufferView: indexView,
    componentType: USHORT,
    count: frame.indices.length,
    type: 'SCALAR',
  });

  const mesh = json.meshes.find((entry) => entry.name === 'HeadTube_mesh');
  if (!mesh) throw new Error('HeadTube_mesh not found');

  const primitive = mesh.primitives[0];
  const repaired =
    primitive &&
    !primitive.extensions?.KHR_draco_mesh_compression &&
    primitive.attributes?.NORMAL != null;
  if (repaired) {
    return { skipped: true, reason: 'frame geometry already rebuilt', outputPaths };
  }

  mesh.primitives = [
    {
      attributes: {
        POSITION: positionAccessor,
        NORMAL: normalAccessor,
      },
      indices: indexAccessor,
      material: 3,
      mode: 4,
    },
  ];

  const binBuffer = Buffer.concat(binParts.chunks);
  json.buffers[0].byteLength = binBuffer.length;

  const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
  const jsonPadding = (4 - (jsonBuffer.length % 4)) % 4;
  const jsonChunk = Buffer.concat([jsonBuffer, Buffer.alloc(jsonPadding, 0x20)]);
  const binPadding = (4 - (binBuffer.length % 4)) % 4;
  const binChunk = Buffer.concat([binBuffer, Buffer.alloc(binPadding, 0)]);
  const total = 12 + 8 + jsonChunk.length + 8 + binChunk.length;

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binChunk.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  const output = Buffer.concat([header, jsonHeader, jsonChunk, binHeader, binChunk]);

  for (const target of outputPaths) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, output);
  }

  return {
    frameVertices: frame.vertices,
    frameTriangles: frame.triangles,
    min: frame.min,
    max: frame.max,
    oldBytes: fs.statSync(inputPath).size,
    newBytes: output.length,
    outputPaths,
  };
}

function main() {
  const root = path.join(__dirname, '..');
  const source = path.join(root, 'public', 'models', 'velora.glb');
  const mobile = path.join(root, '..', 'mobile', 'assets', 'models', 'velora.glb');
  const result = patchGlb(source, [source, mobile]);
  console.log(JSON.stringify(result, null, 2));
}

main();
