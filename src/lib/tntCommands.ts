export type MinecraftEdition = 'java_26' | 'java_legacy' | 'bedrock';
export type GeneratorMode = 'volume' | 'replica' | 'sphere' | 'blast';
export type VolumeFillType = 'solid' | 'hollow' | 'outline' | 'replace' | 'keep';
export type CoordAnchor = 'relative_front' | 'relative_centered' | 'absolute';
export type ReplicaInterior = 'hollow' | 'tnt_core' | 'solid';
export type BlastType = 'super_tnt' | 'fireball' | 'minecart_stack' | 'tnt_rain';

export interface TntConfig {
  edition: MinecraftEdition;
  mode: GeneratorMode;
  anchor: CoordAnchor;
  originX: number;
  originY: number;
  originZ: number;
  // Volume settings
  width: number;
  height: number;
  depth: number;
  fillType: VolumeFillType;
  replaceTarget: string;
  useMaxBlockGamerule: boolean;
  includeIgnite: boolean;
  // Replica settings
  replicaScale: 1 | 2 | 3 | 4;
  replicaInterior: ReplicaInterior;
  // Sphere settings
  sphereRadius: number;
  sphereHollow: boolean;
  // Blast settings
  blastType: BlastType;
  explosionPower: number;
  fuseTicks: number;
  minecartCount: number;
  rainGridSize: 3 | 5 | 7;
  rainSpacing: number;
}

export interface GeneratedCommand {
  id: string;
  label: string;
  command: string;
  blockCount: number;
  category: 'fill' | 'summon' | 'ignite' | 'gamerule';
}

export interface GenerationResult {
  commands: GeneratedCommand[];
  totalBlocks: number;
  fillChunkCount: number;
  exceedsSingleFill: boolean;
  warnings: string[];
  mcfunctionText: string;
}

export interface PresetItem {
  id: string;
  name: string;
  summary: string;
  config: Partial<TntConfig>;
}

export const MAX_FILL_BLOCKS = 32768;

export const DEFAULT_CONFIG: TntConfig = {
  edition: 'java_26',
  mode: 'volume',
  anchor: 'relative_front',
  originX: 0,
  originY: 64,
  originZ: 0,
  width: 32,
  height: 32,
  depth: 32,
  fillType: 'solid',
  replaceTarget: 'air',
  useMaxBlockGamerule: false,
  includeIgnite: false,
  replicaScale: 1,
  replicaInterior: 'tnt_core',
  sphereRadius: 10,
  sphereHollow: false,
  blastType: 'super_tnt',
  explosionPower: 64,
  fuseTicks: 80,
  minecartCount: 25,
  rainGridSize: 5,
  rainSpacing: 4,
};

export const PRESETS: PresetItem[] = [
  {
    id: 'max-single-cube',
    name: 'Max Default /fill Cube (32×32×32)',
    summary: '32,768 TNT blocks in one command',
    config: {
      mode: 'volume',
      width: 32,
      height: 32,
      depth: 32,
      fillType: 'solid',
      anchor: 'relative_front',
      useMaxBlockGamerule: false,
      includeIgnite: false,
    },
  },
  {
    id: 'mega-64-cube',
    name: 'Mega 64×64×64 TNT Cube',
    summary: '262,144 blocks auto-chunked into 8 commands',
    config: {
      mode: 'volume',
      width: 64,
      height: 64,
      depth: 64,
      fillType: 'solid',
      anchor: 'relative_front',
      useMaxBlockGamerule: false,
      includeIgnite: false,
    },
  },
  {
    id: 'super-tnt-entity',
    name: 'Super TNT Entity (Java 26.1+)',
    summary: 'Single primed TNT with explosion_power:80',
    config: {
      mode: 'blast',
      blastType: 'super_tnt',
      explosionPower: 80,
      fuseTicks: 80,
      edition: 'java_26',
    },
  },
  {
    id: 'replica-16',
    name: 'Giant 16×16×16 TNT Block Statue',
    summary: 'Pixel-accurate TNT block with live TNT core',
    config: {
      mode: 'replica',
      replicaScale: 1,
      replicaInterior: 'tnt_core',
      anchor: 'relative_front',
      includeIgnite: false,
    },
  },
  {
    id: 'replica-32',
    name: 'Colossal 32×32×32 TNT Statue',
    summary: '2× scaled TNT block replica with hollow core',
    config: {
      mode: 'replica',
      replicaScale: 2,
      replicaInterior: 'hollow',
      anchor: 'relative_front',
      includeIgnite: false,
    },
  },
  {
    id: 'sky-carpet',
    name: 'Sky Carpet Sheet (100×1×100)',
    summary: '10,000 TNT sheet for aerial demolition',
    config: {
      mode: 'volume',
      width: 100,
      height: 1,
      depth: 100,
      fillType: 'solid',
      anchor: 'relative_centered',
      includeIgnite: true,
    },
  },
  {
    id: 'tnt-sphere-12',
    name: 'TNT Sphere (Radius 12)',
    summary: 'Layered spherical TNT mass',
    config: {
      mode: 'sphere',
      sphereRadius: 12,
      sphereHollow: false,
      anchor: 'relative_front',
    },
  },
  {
    id: 'nuke-fireball',
    name: 'Max Power 127 Fireball',
    summary: 'Massive single-blast crater entity (Java)',
    config: {
      mode: 'blast',
      blastType: 'fireball',
      explosionPower: 127,
      edition: 'java_26',
    },
  },
];

function formatCoord(
  val: number,
  axis: 'x' | 'y' | 'z',
  config: TntConfig
): string {
  if (config.anchor === 'absolute') {
    const base =
      axis === 'x'
        ? config.originX
        : axis === 'y'
          ? config.originY
          : config.originZ;
    return `${base + val}`;
  }
  const n = val;
  if (n === 0) return '~';
  return `~${n}`;
}

function getBoxOffsets(
  w: number,
  h: number,
  d: number,
  config: TntConfig
): { x0: number; y0: number; z0: number } {
  if (config.anchor === 'relative_centered') {
    return {
      x0: -Math.floor(w / 2),
      y0: 0,
      z0: -Math.floor(d / 2),
    };
  }
  if (config.anchor === 'relative_front') {
    return {
      x0: 2,
      y0: 0,
      z0: 2,
    };
  }
  return { x0: 0, y0: 0, z0: 0 };
}

function formatBlockId(id: string, edition: MinecraftEdition): string {
  if (edition === 'bedrock') {
    return id.replace(/^minecraft:/, '');
  }
  return id.startsWith('minecraft:') ? id : `minecraft:${id}`;
}

function buildFillCommand(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  block: string,
  config: TntConfig,
  suffix?: string
): string {
  const c1 = `${formatCoord(x1, 'x', config)} ${formatCoord(y1, 'y', config)} ${formatCoord(z1, 'z', config)}`;
  const c2 = `${formatCoord(x2, 'x', config)} ${formatCoord(y2, 'y', config)} ${formatCoord(z2, 'z', config)}`;
  const blockId = formatBlockId(block, config.edition);
  return suffix
    ? `/fill ${c1} ${c2} ${blockId} ${suffix}`
    : `/fill ${c1} ${c2} ${blockId}`;
}

interface Box3D {
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  block: string;
  label?: string;
}

/**
 * Splits any 3D axis-aligned box into sub-boxes each containing <= 32,768 blocks.
 */
function chunkBoxToFillLimit(box: Box3D): Box3D[] {
  const dx = box.x2 - box.x1 + 1;
  const dy = box.y2 - box.y1 + 1;
  const dz = box.z2 - box.z1 + 1;

  if (dx * dy * dz <= MAX_FILL_BLOCKS) {
    return [box];
  }

  const maxChunkY = Math.min(dy, 32);
  const maxChunkZ = Math.min(dz, Math.max(1, Math.floor(MAX_FILL_BLOCKS / maxChunkY)));
  const chunkZ = Math.min(dz, Math.min(maxChunkZ, 32));
  const chunkX = Math.min(
    dx,
    Math.max(1, Math.floor(MAX_FILL_BLOCKS / (maxChunkY * chunkZ)))
  );

  const chunks: Box3D[] = [];
  for (let y = box.y1; y <= box.y2; y += maxChunkY) {
    const ye = Math.min(box.y2, y + maxChunkY - 1);
    for (let z = box.z1; z <= box.z2; z += chunkZ) {
      const ze = Math.min(box.z2, z + chunkZ - 1);
      for (let x = box.x1; x <= box.x2; x += chunkX) {
        const xe = Math.min(box.x2, x + chunkX - 1);
        chunks.push({
          x1: x,
          y1: y,
          z1: z,
          x2: xe,
          y2: ye,
          z2: ze,
          block: box.block,
          label: box.label,
        });
      }
    }
  }
  return chunks;
}

/**
 * Generates exact outer-shell boxes when hollow/outline exceeds 32,768 blocks
 * so chunking never creates unwanted interior walls.
 */
function decomposeHollowShell(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  block: string
): Box3D[] {
  const dx = x2 - x1 + 1;
  const dy = y2 - y1 + 1;
  const dz = z2 - z1 + 1;
  if (dx <= 2 || dy <= 2 || dz <= 2) {
    return [{ x1, y1, z1, x2, y2, z2, block, label: 'Shell' }];
  }
  return [
    { x1, y1, z1, x2, y2: y1, z2, block, label: 'Bottom face' },
    { x1, y1: y2, z1, x2, y2, z2, block, label: 'Top face' },
    { x1, y1: y1 + 1, z1, x2, y2: y2 - 1, z2: z1, block, label: 'North wall' },
    { x1, y1: y1 + 1, z1: z2, x2, y2: y2 - 1, z2, block, label: 'South wall' },
    {
      x1,
      y1: y1 + 1,
      z1: z1 + 1,
      x2: x1,
      y2: y2 - 1,
      z2: z2 - 1,
      block,
      label: 'West wall',
    },
    {
      x1: x2,
      y1: y1 + 1,
      z1: z1 + 1,
      x2,
      y2: y2 - 1,
      z2: z2 - 1,
      block,
      label: 'East wall',
    },
  ];
}

const LETTER_GLYPHS: Record<'T' | 'N', number[][]> = {
  T: [
    [1, 1, 1],
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
    [0, 1, 0],
  ],
  N: [
    [1, 0, 0, 1],
    [1, 1, 0, 1],
    [1, 0, 1, 1],
    [1, 0, 0, 1],
    [1, 0, 0, 1],
  ],
};

function getSidePixelBlock(u: number, v: number): string {
  if (v >= 5 && v <= 10) {
    if (v >= 6 && v <= 10) {
      const row = 10 - v;
      if (u >= 2 && u <= 4 && LETTER_GLYPHS.T[row][u - 2] === 1) {
        return 'black_concrete';
      }
      if (u >= 6 && u <= 9 && LETTER_GLYPHS.N[row][u - 6] === 1) {
        return 'black_concrete';
      }
      if (u >= 11 && u <= 13 && LETTER_GLYPHS.T[row][u - 11] === 1) {
        return 'black_concrete';
      }
    }
    return 'white_concrete';
  }
  if (u % 3 === 1) {
    return 'red_terracotta';
  }
  return 'red_concrete';
}

function getTopPixelBlock(u: number, w: number): string {
  if (u === 0 || u === 15 || w === 0 || w === 15) {
    return 'red_concrete';
  }
  const du = u - 7.5;
  const dw = w - 7.5;
  const distSq = du * du + dw * dw;
  if (distSq <= 4.5) {
    return 'black_concrete';
  }
  if (distSq <= 16) {
    return 'light_gray_concrete';
  }
  return (u + w) % 2 === 0 ? 'red_concrete' : 'red_terracotta';
}

export function getReplicaVoxel(
  x: number,
  y: number,
  z: number,
  interior: ReplicaInterior
): string | null {
  const onXEdge = x === 0 || x === 15;
  const onYEdge = y === 0 || y === 15;
  const onZEdge = z === 0 || z === 15;

  if (onYEdge) {
    return getTopPixelBlock(x, z);
  }
  if (onZEdge) {
    return getSidePixelBlock(x, y);
  }
  if (onXEdge) {
    return getSidePixelBlock(z, y);
  }

  if (interior === 'hollow') return null;
  if (interior === 'tnt_core') return 'tnt';
  return 'red_concrete';
}

function generateReplicaBoxes(
  scale: 1 | 2 | 3 | 4,
  interior: ReplicaInterior
): Box3D[] {
  const N = 16;
  const grid: (string | null)[][][] = Array.from({ length: N }, (_, x) =>
    Array.from({ length: N }, (_, y) =>
      Array.from({ length: N }, (_, z) => getReplicaVoxel(x, y, z, interior))
    )
  );
  const visited: boolean[][][] = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => Array(N).fill(false))
  );

  const boxes: Box3D[] = [];

  for (let y = 0; y < N; y++) {
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const block = grid[x][y][z];
        if (!block || visited[x][y][z]) continue;

        let ex = x;
        while (ex + 1 < N && !visited[ex + 1][y][z] && grid[ex + 1][y][z] === block) {
          ex++;
        }

        let ez = z;
        outerZ: while (ez + 1 < N) {
          for (let ix = x; ix <= ex; ix++) {
            if (visited[ix][y][ez + 1] || grid[ix][y][ez + 1] !== block) {
              break outerZ;
            }
          }
          ez++;
        }

        let ey = y;
        outerY: while (ey + 1 < N) {
          for (let iz = z; iz <= ez; iz++) {
            for (let ix = x; ix <= ex; ix++) {
              if (visited[ix][ey + 1][iz] || grid[ix][ey + 1][iz] !== block) {
                break outerY;
              }
            }
          }
          ey++;
        }

        for (let iy = y; iy <= ey; iy++) {
          for (let iz = z; iz <= ez; iz++) {
            for (let ix = x; ix <= ex; ix++) {
              visited[ix][iy][iz] = true;
            }
          }
        }

        boxes.push({
          x1: x * scale,
          y1: y * scale,
          z1: z * scale,
          x2: (ex + 1) * scale - 1,
          y2: (ey + 1) * scale - 1,
          z2: (ez + 1) * scale - 1,
          block,
        });
      }
    }
  }

  return boxes;
}

function generateSphereBoxes(radius: number, hollow: boolean): Box3D[] {
  const r = Math.max(2, Math.min(32, Math.round(radius)));
  const rSq = (r + 0.35) * (r + 0.35);
  const innerSq = hollow ? Math.max(0, (r - 1.15) * (r - 1.15)) : -1;
  const boxes: Box3D[] = [];

  for (let y = 0; y <= 2 * r; y++) {
    const dy = y - r;
    const grid: boolean[][] = Array.from({ length: 2 * r + 1 }, (_, x) =>
      Array.from({ length: 2 * r + 1 }, (_, z) => {
        const dx = x - r;
        const dz = z - r;
        const distSq = dx * dx + dy * dy + dz * dz;
        return distSq <= rSq && distSq > innerSq;
      })
    );

    const visited: boolean[][] = Array.from({ length: 2 * r + 1 }, () =>
      Array(2 * r + 1).fill(false)
    );

    for (let z = 0; z <= 2 * r; z++) {
      for (let x = 0; x <= 2 * r; x++) {
        if (!grid[x][z] || visited[x][z]) continue;
        let ex = x;
        while (ex + 1 <= 2 * r && grid[ex + 1][z] && !visited[ex + 1][z]) {
          ex++;
        }
        let ez = z;
        outer: while (ez + 1 <= 2 * r) {
          for (let ix = x; ix <= ex; ix++) {
            if (!grid[ix][ez + 1] || visited[ix][ez + 1]) break outer;
          }
          ez++;
        }
        for (let iz = z; iz <= ez; iz++) {
          for (let ix = x; ix <= ex; ix++) {
            visited[ix][iz] = true;
          }
        }
        boxes.push({
          x1: x,
          y1: y,
          z1: z,
          x2: ex,
          y2: y,
          z2: ez,
          block: 'tnt',
          label: `Layer Y=${y}`,
        });
      }
    }
  }

  return boxes;
}

export function generateCommands(config: TntConfig): GenerationResult {
  const commands: GeneratedCommand[] = [];
  const warnings: string[] = [];
  let totalBlocks = 0;

  if (config.mode === 'volume') {
    const w = Math.max(1, Math.min(256, Math.round(config.width)));
    const h = Math.max(1, Math.min(256, Math.round(config.height)));
    const d = Math.max(1, Math.min(256, Math.round(config.depth)));
    const off = getBoxOffsets(w, h, d, config);
    const x1 = off.x0;
    const y1 = off.y0;
    const z1 = off.z0;
    const x2 = off.x0 + w - 1;
    const y2 = off.y0 + h - 1;
    const z2 = off.z0 + d - 1;

    const boundingVolume = w * h * d;
    const isShell = config.fillType === 'hollow' || config.fillType === 'outline';
    const canBypassLimit =
      config.useMaxBlockGamerule && config.edition !== 'bedrock' && boundingVolume > MAX_FILL_BLOCKS;

    if (boundingVolume <= MAX_FILL_BLOCKS || canBypassLimit) {
      const suffix =
        config.fillType === 'solid'
          ? undefined
          : config.fillType === 'replace'
            ? `replace ${formatBlockId(config.replaceTarget || 'air', config.edition)}`
            : config.fillType;

      const actualCount =
        isShell && w > 2 && h > 2 && d > 2
          ? boundingVolume - (w - 2) * (h - 2) * (d - 2)
          : boundingVolume;
      totalBlocks = actualCount;

      if (canBypassLimit) {
        const ruleName =
          config.edition === 'java_26'
            ? 'max_block_modifications'
            : 'commandModificationBlockLimit';
        commands.push({
          id: 'gamerule-limit',
          label: `Raise block cap (${config.edition === 'java_26' ? 'Java 26.1+ snake_case' : 'Legacy gamerule'})`,
          command: `/gamerule ${ruleName} ${boundingVolume}`,
          blockCount: 0,
          category: 'gamerule',
        });
      }

      commands.push({
        id: 'fill-1',
        label: `TNT ${w}×${h}×${d} (${config.fillType})`,
        command: buildFillCommand(x1, y1, z1, x2, y2, z2, 'tnt', config, suffix),
        blockCount: actualCount,
        category: 'fill',
      });
    } else {
      if (isShell) {
        const shellFaces = decomposeHollowShell(x1, y1, z1, x2, y2, z2, 'tnt');
        const chunked = shellFaces.flatMap((face) => chunkBoxToFillLimit(face));
        chunked.forEach((box, idx) => {
          const cnt =
            (box.x2 - box.x1 + 1) * (box.y2 - box.y1 + 1) * (box.z2 - box.z1 + 1);
          totalBlocks += cnt;
          commands.push({
            id: `fill-${idx + 1}`,
            label: `${box.label || 'Shell'} · Chunk ${idx + 1}/${chunked.length}`,
            command: buildFillCommand(
              box.x1,
              box.y1,
              box.z1,
              box.x2,
              box.y2,
              box.z2,
              'tnt',
              config
            ),
            blockCount: cnt,
            category: 'fill',
          });
        });
        if (config.fillType === 'hollow') {
          warnings.push(
            'Hollow mode on volumes above 32,768 blocks builds the 6 outer walls directly without clearing pre-existing terrain inside.'
          );
        }
      } else {
        const suffix =
          config.fillType === 'replace'
            ? `replace ${formatBlockId(config.replaceTarget || 'air', config.edition)}`
            : config.fillType === 'keep'
              ? 'keep'
              : undefined;
        const chunks = chunkBoxToFillLimit({
          x1,
          y1,
          z1,
          x2,
          y2,
          z2,
          block: 'tnt',
        });
        chunks.forEach((box, idx) => {
          const cnt =
            (box.x2 - box.x1 + 1) * (box.y2 - box.y1 + 1) * (box.z2 - box.z1 + 1);
          totalBlocks += cnt;
          commands.push({
            id: `fill-${idx + 1}`,
            label: `Chunk ${idx + 1} of ${chunks.length}`,
            command: buildFillCommand(
              box.x1,
              box.y1,
              box.z1,
              box.x2,
              box.y2,
              box.z2,
              'tnt',
              config,
              suffix
            ),
            blockCount: cnt,
            category: 'fill',
          });
        });
      }
    }

    if (config.includeIgnite) {
      commands.push({
        id: 'ignite-1',
        label: 'Place redstone block detonator',
        command: `/setblock ${formatCoord(x1, 'x', config)} ${formatCoord(y2 + 1, 'y', config)} ${formatCoord(z1, 'z', config)} ${formatBlockId('redstone_block', config.edition)}`,
        blockCount: 1,
        category: 'ignite',
      });
    }

    if (totalBlocks >= 50000) {
      warnings.push(
        `Detonating ${totalBlocks.toLocaleString()} TNT blocks simultaneously can freeze or crash clients. Consider hollow mode or a Super TNT entity instead.`
      );
    }
  } else if (config.mode === 'replica') {
    const dim = 16 * config.replicaScale;
    const off = getBoxOffsets(dim, dim, dim, config);
    const rawBoxes = generateReplicaBoxes(config.replicaScale, config.replicaInterior);
    const chunkedBoxes = rawBoxes.flatMap((box) =>
      chunkBoxToFillLimit({
        ...box,
        x1: box.x1 + off.x0,
        y1: box.y1 + off.y0,
        z1: box.z1 + off.z0,
        x2: box.x2 + off.x0,
        y2: box.y2 + off.y0,
        z2: box.z2 + off.z0,
      })
    );

    chunkedBoxes.forEach((box, idx) => {
      const cnt =
        (box.x2 - box.x1 + 1) * (box.y2 - box.y1 + 1) * (box.z2 - box.z1 + 1);
      totalBlocks += cnt;
      commands.push({
        id: `replica-${idx + 1}`,
        label: `${box.block.replace(/_/g, ' ')} (${cnt.toLocaleString()} blocks)`,
        command: buildFillCommand(
          box.x1,
          box.y1,
          box.z1,
          box.x2,
          box.y2,
          box.z2,
          box.block,
          config
        ),
        blockCount: cnt,
        category: 'fill',
      });
    });

    if (config.includeIgnite && config.replicaInterior === 'tnt_core') {
      const cx = off.x0 + Math.floor(dim / 2);
      const cy = off.y0 + Math.floor(dim / 2);
      const cz = off.z0 + Math.floor(dim / 2);
      commands.push({
        id: 'ignite-core',
        label: 'Ignite TNT statue core',
        command: `/setblock ${formatCoord(cx, 'x', config)} ${formatCoord(cy, 'y', config)} ${formatCoord(cz, 'z', config)} ${formatBlockId('redstone_block', config.edition)}`,
        blockCount: 1,
        category: 'ignite',
      });
    }
  } else if (config.mode === 'sphere') {
    const r = Math.max(2, Math.min(32, Math.round(config.sphereRadius)));
    const dim = 2 * r + 1;
    const off = getBoxOffsets(dim, dim, dim, config);
    const sphereBoxes = generateSphereBoxes(r, config.sphereHollow);
    const chunked = sphereBoxes.flatMap((box) =>
      chunkBoxToFillLimit({
        ...box,
        x1: box.x1 + off.x0,
        y1: box.y1 + off.y0,
        z1: box.z1 + off.z0,
        x2: box.x2 + off.x0,
        y2: box.y2 + off.y0,
        z2: box.z2 + off.z0,
      })
    );

    chunked.forEach((box, idx) => {
      const cnt =
        (box.x2 - box.x1 + 1) * (box.y2 - box.y1 + 1) * (box.z2 - box.z1 + 1);
      totalBlocks += cnt;
      commands.push({
        id: `sphere-${idx + 1}`,
        label: `${box.label || 'Slice'} (${cnt.toLocaleString()} blocks)`,
        command: buildFillCommand(
          box.x1,
          box.y1,
          box.z1,
          box.x2,
          box.y2,
          box.z2,
          'tnt',
          config
        ),
        blockCount: cnt,
        category: 'fill',
      });
    });

    if (config.includeIgnite) {
      commands.push({
        id: 'ignite-sphere',
        label: 'Place redstone block at apex',
        command: `/setblock ${formatCoord(off.x0 + r, 'x', config)} ${formatCoord(off.y0 + 2 * r + 1, 'y', config)} ${formatCoord(off.z0 + r, 'z', config)} ${formatBlockId('redstone_block', config.edition)}`,
        blockCount: 1,
        category: 'ignite',
      });
    }
  } else if (config.mode === 'blast') {
    const cx = formatCoord(0, 'x', config);
    const cy = formatCoord(2, 'y', config);
    const cz = formatCoord(0, 'z', config);

    if (config.blastType === 'super_tnt') {
      const pwr = Math.max(4, Math.min(127, Math.round(config.explosionPower)));
      const fuse = Math.max(0, Math.min(200, Math.round(config.fuseTicks)));

      if (config.edition === 'java_26') {
        commands.push({
          id: 'super-tnt-26',
          label: `Super TNT (explosion_power:${pwr}f, fuse:${fuse}s)`,
          command: `/summon minecraft:tnt ${cx} ${formatCoord(1, 'y', config)} ${cz} {explosion_power:${pwr}.0f,fuse:${fuse}s}`,
          blockCount: 1,
          category: 'summon',
        });
        totalBlocks = 1;
      } else if (config.edition === 'java_legacy') {
        warnings.push(
          'The explosion_power tag on tnt entities was added in Java 1.21.4 (and works in 26.1+). On Java 1.13–1.20, use a Fireball instead for large single-command craters.'
        );
        commands.push({
          id: 'legacy-fireball-fallback',
          label: `Fireball equivalent (ExplosionPower:${pwr})`,
          command: `/summon minecraft:fireball ${cx} ${cy} ${cz} {ExplosionPower:${pwr},Motion:[0.0,-1.0,0.0]}`,
          blockCount: 1,
          category: 'summon',
        });
        totalBlocks = 1;
      } else {
        warnings.push(
          'Bedrock Edition does not support custom explosion_power SNBT tags on /summon tnt. Spawning standard primed TNT.'
        );
        commands.push({
          id: 'bedrock-tnt',
          label: 'Summon primed TNT',
          command: `/summon tnt ${cx} ${formatCoord(1, 'y', config)} ${cz}`,
          blockCount: 1,
          category: 'summon',
        });
        totalBlocks = 1;
      }
    } else if (config.blastType === 'fireball') {
      const pwr = Math.max(1, Math.min(127, Math.round(config.explosionPower)));
      if (config.edition === 'bedrock') {
        warnings.push(
          'Bedrock Edition does not support custom SNBT ExplosionPower tags on fireballs. Generating a primed TNT summon instead.'
        );
        commands.push({
          id: 'bedrock-tnt',
          label: 'Summon primed TNT',
          command: `/summon tnt ${cx} ${cy} ${cz}`,
          blockCount: 1,
          category: 'summon',
        });
        totalBlocks = 1;
      } else {
        commands.push({
          id: 'fireball-nuke',
          label: `Mega Fireball (ExplosionPower:${pwr})`,
          command: `/summon minecraft:fireball ${cx} ${cy} ${cz} {ExplosionPower:${pwr},Motion:[0.0,-1.0,0.0]}`,
          blockCount: 1,
          category: 'summon',
        });
        totalBlocks = 1;
      }
    } else if (config.blastType === 'minecart_stack') {
      const count = Math.max(2, Math.min(60, Math.round(config.minecartCount)));
      if (config.edition === 'bedrock') {
        commands.push({
          id: 'mc-bedrock',
          label: `Place activator rail`,
          command: `/setblock ${cx} ${formatCoord(0, 'y', config)} ${cz} activator_rail`,
          blockCount: 1,
          category: 'fill',
        });
        for (let i = 0; i < Math.min(count, 10); i++) {
          commands.push({
            id: `mc-${i + 1}`,
            label: `TNT Minecart #${i + 1}`,
            command: `/summon tnt_minecart ${cx} ${formatCoord(0, 'y', config)} ${cz}`,
            blockCount: 1,
            category: 'summon',
          });
        }
        totalBlocks = Math.min(count, 10);
        if (count > 10) {
          warnings.push(
            'Bedrock cannot stack Passenger arrays in a single summon. Showing first 10 rail minecart commands; put one in a repeating command block.'
          );
        }
      } else {
        const innerPassengers = Array.from(
          { length: count - 1 },
          () => `{id:"minecraft:tnt_minecart"}`
        ).join(',');
        commands.push({
          id: 'mc-stack',
          label: `${count}× Stacked TNT Minecarts (Single Command)`,
          command: `/summon minecraft:tnt_minecart ${cx} ${formatCoord(1, 'y', config)} ${cz} {Passengers:[${innerPassengers}]}`,
          blockCount: count,
          category: 'summon',
        });
        totalBlocks = count;
      }
    } else if (config.blastType === 'tnt_rain') {
      const grid = config.rainGridSize;
      const half = Math.floor(grid / 2);
      const spacing = Math.max(1, Math.min(16, Math.round(config.rainSpacing)));
      const fuse = Math.max(0, Math.min(200, Math.round(config.fuseTicks)));
      const yDrop = formatCoord(15, 'y', config);
      const pwr = Math.max(4, Math.min(127, Math.round(config.explosionPower)));

      for (let gz = -half; gz <= half; gz++) {
        for (let gx = -half; gx <= half; gx++) {
          const sx = formatCoord(gx * spacing, 'x', config);
          const sz = formatCoord(gz * spacing, 'z', config);
          let cmd = `/summon tnt ${sx} ${yDrop} ${sz}`;
          if (config.edition === 'java_26') {
            cmd =
              pwr > 4
                ? `/summon minecraft:tnt ${sx} ${yDrop} ${sz} {fuse:${fuse}s,explosion_power:${pwr}.0f}`
                : `/summon minecraft:tnt ${sx} ${yDrop} ${sz} {fuse:${fuse}s}`;
          } else if (config.edition === 'java_legacy') {
            cmd = `/summon minecraft:tnt ${sx} ${yDrop} ${sz} {Fuse:${fuse}s}`;
          }
          commands.push({
            id: `rain-${gx}-${gz}`,
            label: `Drop (${gx * spacing}, +15, ${gz * spacing})`,
            command: cmd,
            blockCount: 1,
            category: 'summon',
          });
        }
      }
      totalBlocks = grid * grid;
    }
  }

  const fillChunks = commands.filter((c) => c.category === 'fill').length;
  const mcfunctionText = commands
    .map((c) => c.command.replace(/^\//, ''))
    .join('\n');

  return {
    commands,
    totalBlocks,
    fillChunkCount: fillChunks,
    exceedsSingleFill:
      config.mode === 'volume' &&
      !config.useMaxBlockGamerule &&
      config.width * config.height * config.depth > MAX_FILL_BLOCKS,
    warnings,
    mcfunctionText,
  };
}
