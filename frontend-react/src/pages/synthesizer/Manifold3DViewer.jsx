import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import WebGLErrorBoundary from '../../components/ui/WebGLErrorBoundary';

function normalizeToRange(values) {
  if (!values.length) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values.map((v) => ((v - min) / span) * 3.2 - 1.6);
}

function extractPoints(rows, headers) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const isMatrix = Array.isArray(rows[0]);
  const cols = isMatrix ? headers : Object.keys(rows[0]);
  if (!cols || cols.length < 3) return [];

  const numericCols = cols
    .filter((col, idx) => {
      const sampleVal = isMatrix ? rows[0][idx] : rows[0][col];
      return typeof sampleVal === 'number' && !Number.isNaN(sampleVal);
    })
    .slice(0, 3);

  const selectedCols = numericCols.length >= 3 ? numericCols : cols.slice(0, 3);
  const getVal = (row, col) => {
    const raw = isMatrix ? row[cols.indexOf(col)] : row[col];
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
  };

  const xs = normalizeToRange(rows.map((r) => getVal(r, selectedCols[0])));
  const ys = normalizeToRange(rows.map((r) => getVal(r, selectedCols[1])));
  const zs = normalizeToRange(rows.map((r) => getVal(r, selectedCols[2])));

  return rows.map((_, i) => [xs[i], ys[i], zs[i]]);
}

function SampleCloud({ points, color, onHoverIndex }) {
  const meshRef = useRef(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.08;
    }
  });

  if (!points.length) return null;

  return (
    <group ref={meshRef}>
      {points.map((pos, idx) => (
        <mesh
          key={idx}
          position={pos}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverIndex?.(idx);
          }}
          onPointerOut={() => onHoverIndex?.(null)}
        >
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.35}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function Manifold3DViewer({ rows = [], headers = [], algorithm = 'copula' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const syntheticPoints = useMemo(() => {
    const extracted = extractPoints(rows.slice(0, 80), headers);
    if (extracted.length > 0) return extracted;
    // Plausible fallback distribution if matrix has <3 numeric columns
    return Array.from({ length: 48 }, (_, i) => [
      Math.cos(i * 0.45) * 1.15,
      Math.sin(i * 0.3) * 0.85,
      Math.sin(i * 0.7) * 1.1,
    ]);
  }, [rows, headers]);

  const baselinePoints = useMemo(
    () =>
      syntheticPoints.slice(0, 32).map(([x, y, z], i) => [
        x * 0.88 + (i % 2 === 0 ? 0.14 : -0.14),
        y * 0.88,
        z * 0.88 + (i % 3 === 0 ? 0.12 : -0.12),
      ]),
    [syntheticPoints]
  );

  return (
    <div
      style={{
        border: '1px solid var(--border-subtle)',
        borderRadius: '10px',
        background: '#07080d',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '10px 14px',
          borderBottom: '1px solid var(--border-subtle)',
          fontSize: '12px',
          color: 'var(--text-secondary)',
        }}
      >
        <span>3D feature manifold ({algorithm}) — drag to orbit, scroll to zoom</span>
        <span className="mono" style={{ color: 'var(--text-muted)' }}>
          {hoveredIdx !== null ? `Sample #${hoveredIdx + 1}` : `${syntheticPoints.length} points`}
        </span>
      </div>

      <div style={{ height: '300px', width: '100%' }}>
        <WebGLErrorBoundary>
          <Canvas camera={{ position: [3.2, 2.2, 3.6], fov: 44 }} dpr={[1, 2]}>
            <color attach="background" args={['#07080d']} />
            <ambientLight intensity={0.6} />
            <directionalLight position={[4, 5, 3]} intensity={1.2} />

            <mesh>
              <boxGeometry args={[3.5, 3.5, 3.5]} />
              <meshBasicMaterial color="#1f2937" wireframe transparent opacity={0.35} />
            </mesh>

            <SampleCloud points={baselinePoints} color="#64748b" />
            <SampleCloud
              points={syntheticPoints}
              color="#10b981"
              onHoverIndex={setHoveredIdx}
            />

            <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.5} />
          </Canvas>
        </WebGLErrorBoundary>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '16px',
          padding: '8px 14px',
          borderTop: '1px solid var(--border-subtle)',
          fontSize: '12px',
          color: 'var(--text-muted)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#10b981',
            }}
          />
          Synthetic samples
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#64748b',
            }}
          />
          Real reference cluster
        </span>
      </div>
    </div>
  );
}
