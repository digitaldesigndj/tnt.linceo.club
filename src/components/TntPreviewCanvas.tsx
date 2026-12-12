import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Scissors } from 'lucide-react';
import { getReplicaVoxel, MAX_FILL_BLOCKS, TntConfig } from '../lib/tntCommands';

interface Props {
  config: TntConfig;
}

interface Voxel {
  x: number;
  y: number;
  z: number;
  colorTop: string;
  colorLeft: string;
  colorRight: string;
}

const BLOCK_PALETTE: Record<string, [string, string, string]> = {
  tnt: ['#DC2626', '#B91C1C', '#991B1B'],
  tnt_band: ['#F8FAFC', '#E2E8F0', '#CBD5E1'],
  tnt_text: ['#1E293B', '#0F172A', '#020617'],
  red_concrete: ['#DC2626', '#B91C1C', '#991B1B'],
  red_terracotta: ['#9A3412', '#7C2D12', '#64230D'],
  white_concrete: ['#F8FAFC', '#E2E8F0', '#CBD5E1'],
  black_concrete: ['#1E293B', '#0F172A', '#020617'],
  light_gray_concrete: ['#94A3B8', '#64748B', '#475569'],
  redstone_block: ['#EF4444', '#DC2626', '#7F1D1D'],
  rail: ['#94A3B8', '#64748B', '#475569'],
};

function buildPreviewVoxels(config: TntConfig, cutaway: boolean): {
  voxels: Voxel[];
  gridSize: number;
  caption: string;
} {
  const voxels: Voxel[] = [];

  if (config.mode === 'replica') {
    const N = 16;
    for (let y = 0; y < N; y++) {
      for (let z = 0; z < N; z++) {
        for (let x = 0; x < N; x++) {
          if (cutaway && x >= 8 && z >= 8 && y >= 4) continue;
          const block = getReplicaVoxel(x, y, z, config.replicaInterior);
          if (!block) continue;
          // Only render exposed surface voxels or cutaway faces for fast rendering
          const isExposed =
            x === 0 ||
            x === N - 1 ||
            y === 0 ||
            y === N - 1 ||
            z === 0 ||
            z === N - 1 ||
            (cutaway && (x === 7 || z === 7 || y === 3)) ||
            !getReplicaVoxel(x + 1, y, z, config.replicaInterior) ||
            !getReplicaVoxel(x - 1, y, z, config.replicaInterior) ||
            !getReplicaVoxel(x, y + 1, z, config.replicaInterior) ||
            !getReplicaVoxel(x, y - 1, z, config.replicaInterior) ||
            !getReplicaVoxel(x, y, z + 1, config.replicaInterior) ||
            !getReplicaVoxel(x, y, z - 1, config.replicaInterior);

          if (!isExposed) continue;
          const pal =
            block === 'tnt'
              ? ['#F59E0B', '#D97706', '#B45309']
              : BLOCK_PALETTE[block] || BLOCK_PALETTE.red_concrete;
          voxels.push({
            x: x - N / 2 + 0.5,
            y,
            z: z - N / 2 + 0.5,
            colorTop: pal[0],
            colorLeft: pal[1],
            colorRight: pal[2],
          });
        }
      }
    }
    const dim = 16 * config.replicaScale;
    return {
      voxels,
      gridSize: 18,
      caption: `${dim}×${dim}×${dim} scaled TNT statue (${config.replicaInterior.replace('_', ' ')})`,
    };
  }

  if (config.mode === 'sphere') {
    const realR = Math.max(2, Math.min(32, Math.round(config.sphereRadius)));
    const visR = Math.min(realR, 9);
    const rSq = (visR + 0.35) * (visR + 0.35);
    const innerSq = config.sphereHollow ? Math.max(0, (visR - 1.2) * (visR - 1.2)) : -1;

    const isFilled = (ix: number, iy: number, iz: number) => {
      const dx = ix - visR;
      const dy = iy - visR;
      const dz = iz - visR;
      const d = dx * dx + dy * dy + dz * dz;
      return d <= rSq && d > innerSq;
    };

    for (let y = 0; y <= 2 * visR; y++) {
      for (let z = 0; z <= 2 * visR; z++) {
        for (let x = 0; x <= 2 * visR; x++) {
          if (cutaway && x > visR && z > visR && y >= visR) continue;
          if (!isFilled(x, y, z)) continue;
          const exposed =
            !isFilled(x + 1, y, z) ||
            !isFilled(x - 1, y, z) ||
            !isFilled(x, y + 1, z) ||
            !isFilled(x, y - 1, z) ||
            !isFilled(x, y, z + 1) ||
            !isFilled(x, y, z - 1) ||
            (cutaway && (x === visR || z === visR || y === visR - 1));
          if (!exposed) continue;

          const isBand = y >= visR - 1 && y <= visR + 1;
          const pal = isBand ? BLOCK_PALETTE.tnt_band : BLOCK_PALETTE.tnt;
          voxels.push({
            x: x - visR,
            y,
            z: z - visR,
            colorTop: pal[0],
            colorLeft: pal[1],
            colorRight: pal[2],
          });
        }
      }
    }
    if (config.includeIgnite) {
      voxels.push({
        x: 0,
        y: 2 * visR + 1,
        z: 0,
        colorTop: '#EF4444',
        colorLeft: '#DC2626',
        colorRight: '#991B1B',
      });
    }
    return {
      voxels,
      gridSize: visR * 2 + 4,
      caption: `Sphere radius ${realR} (${config.sphereHollow ? 'hollow shell' : 'solid core'})`,
    };
  }

  if (config.mode === 'blast') {
    if (config.blastType === 'tnt_rain') {
      const g = config.rainGridSize;
      const half = Math.floor(g / 2);
      for (let gz = -half; gz <= half; gz++) {
        for (let gx = -half; gx <= half; gx++) {
          const pal = BLOCK_PALETTE.tnt;
          voxels.push({
            x: gx * 2,
            y: 6,
            z: gz * 2,
            colorTop: pal[0],
            colorLeft: pal[1],
            colorRight: pal[2],
          });
        }
      }
      return {
        voxels,
        gridSize: g * 2 + 4,
        caption: `${g}×${g} aerial primed TNT drop grid`,
      };
    }

    if (config.blastType === 'minecart_stack') {
      const stackVis = Math.min(8, Math.max(2, Math.round(config.minecartCount / 3)));
      voxels.push({
        x: 0,
        y: 0,
        z: 0,
        colorTop: BLOCK_PALETTE.rail[0],
        colorLeft: BLOCK_PALETTE.rail[1],
        colorRight: BLOCK_PALETTE.rail[2],
      });
      for (let i = 1; i <= stackVis; i++) {
        voxels.push({
          x: 0,
          y: i * 0.65,
          z: 0,
          colorTop: '#F8FAFC',
          colorLeft: '#475569',
          colorRight: '#DC2626',
        });
      }
      return {
        voxels,
        gridSize: 10,
        caption: `${config.minecartCount}× stacked TNT minecarts on single block`,
      };
    }

    // Fireball / Super TNT representation
    const isSuperTnt = config.blastType === 'super_tnt';
    const r = isSuperTnt ? 2 : 3;
    for (let y = 0; y <= r * 2; y++) {
      for (let z = 0; z <= r * 2; z++) {
        for (let x = 0; x <= r * 2; x++) {
          const dx = x - r;
          const dy = y - r;
          const dz = z - r;
          if (isSuperTnt || dx * dx + dy * dy + dz * dz <= r * r + 1) {
            const pal = isSuperTnt
              ? y === r
                ? BLOCK_PALETTE.tnt_band
                : BLOCK_PALETTE.tnt
              : ['#FDBA74', '#F97316', '#DC2626'];
            voxels.push({
              x: dx,
              y: y + (isSuperTnt ? 1 : 3),
              z: dz,
              colorTop: pal[0],
              colorLeft: pal[1],
              colorRight: pal[2],
            });
          }
        }
      }
    }
    return {
      voxels,
      gridSize: 12,
      caption: isSuperTnt
        ? `Primed TNT with explosion_power:${config.explosionPower}f (fuse:${config.fuseTicks}s)`
        : `Fireball ExplosionPower ${config.explosionPower} impact vector`,
    };
  }

  // Volume mode: represent proportional box up to 14 voxels per axis
  const maxDim = Math.max(config.width, config.height, config.depth, 1);
  const scale = maxDim > 14 ? 14 / maxDim : 1;
  const vw = Math.max(1, Math.round(config.width * scale));
  const vh = Math.max(1, Math.round(config.height * scale));
  const vd = Math.max(1, Math.round(config.depth * scale));
  const isHollow = config.fillType === 'hollow' || config.fillType === 'outline';

  for (let y = 0; y < vh; y++) {
    for (let z = 0; z < vd; z++) {
      for (let x = 0; x < vw; x++) {
        const onOuter =
          x === 0 || x === vw - 1 || y === 0 || y === vh - 1 || z === 0 || z === vd - 1;
        if (isHollow && !onOuter) continue;
        if (cutaway && x >= Math.floor(vw / 2) && z >= Math.floor(vd / 2) && y >= Math.floor(vh / 2)) {
          continue;
        }
        const onCutFace =
          cutaway &&
          (x === Math.floor(vw / 2) - 1 ||
            z === Math.floor(vd / 2) - 1 ||
            y === Math.floor(vh / 2) - 1);
        if (!onOuter && !onCutFace) continue;

        const isMiddleBand = vh >= 3 && y === Math.floor(vh / 2);
        const pal = isMiddleBand ? BLOCK_PALETTE.tnt_band : BLOCK_PALETTE.tnt;
        voxels.push({
          x: x - vw / 2 + 0.5,
          y,
          z: z - vd / 2 + 0.5,
          colorTop: pal[0],
          colorLeft: pal[1],
          colorRight: pal[2],
        });
      }
    }
  }

  if (config.includeIgnite) {
    voxels.push({
      x: -vw / 2 + 0.5,
      y: vh,
      z: -vd / 2 + 0.5,
      colorTop: '#F87171',
      colorLeft: '#EF4444',
      colorRight: '#991B1B',
    });
  }

  const vol = config.width * config.height * config.depth;
  return {
    voxels,
    gridSize: Math.max(vw, vh, vd) + 4,
    caption: `${config.width}×${config.height}×${config.depth} ${config.fillType} (${vol > MAX_FILL_BLOCKS ? 'auto-chunked' : 'single /fill'})`,
  };
}

export const TntPreviewCanvas: React.FC<Props> = ({ config }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [yaw, setYaw] = useState(0.68);
  const [pitch, setPitch] = useState(0.48);
  const [cutaway, setCutaway] = useState(false);
  const dragRef = useRef<{ active: boolean; x: number; y: number; yaw: number; pitch: number }>({
    active: false,
    x: 0,
    y: 0,
    yaw: 0.68,
    pitch: 0.48,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, rect.width);
    const height = Math.max(260, rect.height);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear canvas
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(0, 0, width, height);

    const { voxels, gridSize } = buildPreviewVoxels(config, cutaway);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const tileScale = Math.min(width, height) / (gridSize * 1.62);
    const cx = width / 2;
    const cy = height * 0.68;

    const project = (vx: number, vy: number, vz: number) => {
      // Rotate around Y (yaw)
      const rx = vx * cosY - vz * sinY;
      const rz = vx * sinY + vz * cosY;
      // Rotate around X (pitch)
      const py = vy * cosP - rz * sinP;
      const pz = vy * sinP + rz * cosP;
      return {
        sx: cx + rx * tileScale,
        sy: cy - py * tileScale,
        depth: pz,
      };
    };

    // Draw subtle ground grid
    const halfGrid = Math.ceil(gridSize / 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    for (let i = -halfGrid; i <= halfGrid; i += 2) {
      const a = project(i, 0, -halfGrid);
      const b = project(i, 0, halfGrid);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();

      const c = project(-halfGrid, 0, i);
      const d = project(halfGrid, 0, i);
      ctx.beginPath();
      ctx.moveTo(c.sx, c.sy);
      ctx.lineTo(d.sx, d.sy);
      ctx.stroke();
    }

    // Painter's algorithm sort back-to-front
    const sorted = voxels
      .map((v) => {
        const p = project(v.x, v.y + 0.5, v.z);
        return { v, depth: p.depth };
      })
      .sort((a, b) => a.depth - b.depth);

    const drawQuad = (
      pts: { sx: number; sy: number }[],
      fill: string,
      stroke: string
    ) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].sx, pts[0].sy);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].sx, pts[i].sy);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    };

    for (const { v } of sorted) {
      const h = 0.5;
      const x0 = v.x - h;
      const x1 = v.x + h;
      const y0 = v.y;
      const y1 = v.y + 1;
      const z0 = v.z - h;
      const z1 = v.z + h;

      // 8 corners
      const c000 = project(x0, y0, z0);
      const c100 = project(x1, y0, z0);
      const c110 = project(x1, y1, z0);
      const c010 = project(x0, y1, z0);
      const c001 = project(x0, y0, z1);
      const c101 = project(x1, y0, z1);
      const c111 = project(x1, y1, z1);
      const c011 = project(x0, y1, z1);

      const faces: {
        pts: { sx: number; sy: number }[];
        color: string;
        normalZ: number;
      }[] = [
        // Top (+Y)
        {
          pts: [c010, c110, c111, c011],
          color: v.colorTop,
          normalZ: sinP,
        },
        // Bottom (-Y)
        {
          pts: [c000, c001, c101, c100],
          color: v.colorRight,
          normalZ: -sinP,
        },
        // +Z face
        {
          pts: [c001, c011, c111, c101],
          color: v.colorLeft,
          normalZ: cosY * cosP,
        },
        // -Z face
        {
          pts: [c000, c100, c110, c010],
          color: v.colorLeft,
          normalZ: -cosY * cosP,
        },
        // +X face
        {
          pts: [c100, c101, c111, c110],
          color: v.colorRight,
          normalZ: -sinY * cosP,
        },
        // -X face
        {
          pts: [c000, c010, c011, c001],
          color: v.colorRight,
          normalZ: sinY * cosP,
        },
      ];

      for (const f of faces) {
        if (f.normalZ > 0.01) {
          drawQuad(f.pts, f.color, 'rgba(15, 23, 42, 0.16)');
        }
      }
    }
  }, [config, yaw, pitch, cutaway]);

  const { caption } = buildPreviewVoxels(config, cutaway);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Structure Preview</h2>
          <p className="text-xs text-slate-500 mt-0.5">{caption}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCutaway((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              cutaway
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{cutaway ? 'Full View' : 'Cutaway'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setYaw(0.68);
              setPitch(0.48);
            }}
            aria-label="Reset preview angle"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Angle</span>
          </button>
        </div>
      </div>

      <div className="relative select-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
            dragRef.current = {
              active: true,
              x: e.clientX,
              y: e.clientY,
              yaw,
              pitch,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.x;
            const dy = e.clientY - dragRef.current.y;
            setYaw(dragRef.current.yaw + dx * 0.009);
            setPitch(Math.max(0.08, Math.min(1.25, dragRef.current.pitch + dy * 0.007)));
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          className="w-full h-72 cursor-grab active:cursor-grabbing block touch-none"
        />
        <span className="pointer-events-none absolute bottom-2.5 right-3 text-xs text-slate-500">
          Drag to orbit
        </span>
      </div>
    </div>
  );
};
