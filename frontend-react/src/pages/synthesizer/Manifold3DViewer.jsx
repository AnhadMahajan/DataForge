import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import WebGLErrorBoundary from '../../components/ui/WebGLErrorBoundary';

function extractPairedPoints(synthRows, realRows, headers) {
  if (!Array.isArray(synthRows) || synthRows.length === 0) {
    return { syntheticPoints: [], realPoints: [], selectedCols: [] };
  }
  const isMatrix = Array.isArray(synthRows[0]);
  const cols = isMatrix ? headers : Object.keys(synthRows[0]);
  if (!cols || cols.length < 3) {
    return { syntheticPoints: [], realPoints: [], selectedCols: cols || [] };
  }

  const numericCols = cols
    .filter((col, idx) => {
      const sampleVal = isMatrix ? synthRows[0][idx] : synthRows[0][col];
      return typeof sampleVal === 'number' && !Number.isNaN(sampleVal);
    })
    .slice(0, 3);

  const selectedCols = numericCols.length >= 3 ? numericCols : cols.slice(0, 3);
  const colIndices = selectedCols.map((c) => cols.indexOf(c));

  const getVal = (row, colPos, colName) => {
    const raw = Array.isArray(row) ? row[colPos] : row?.[colName];
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
  };

  const limitedSynth = synthRows.slice(0, 120);
  const limitedReal = Array.isArray(realRows) ? realRows.slice(0, 120) : [];
  const combined = [...limitedSynth, ...limitedReal];

  const ranges = selectedCols.map((colName, dim) => {
    const pos = colIndices[dim];
    const vals = combined.map((r) => getVal(r, pos, colName));
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return { min, span: max - min || 1, pos, colName };
  });

  const project = (rows) =>
    rows.map((r) =>
      ranges.map(({ min, span, pos, colName }) => {
        const v = getVal(r, pos, colName);
        return ((v - min) / span) * 3.2 - 1.6;
      })
    );

  return {
    syntheticPoints: project(limitedSynth),
    realPoints: project(limitedReal),
    selectedCols,
  };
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
          <sphereGeometry args={[0.06, 12, 12]} />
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

export default function Manifold3DViewer({
  rows = [],
  realRows = [],
  headers = [],
  algorithm = 'copula',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const { syntheticPoints, realPoints, selectedCols } = useMemo(
    () => extractPairedPoints(rows, realRows, headers),
    [rows, realRows, headers]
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
        <span>
          3D feature manifold ({algorithm})
          {selectedCols.length === 3 ? ` · ${selectedCols.join(' / ')}` : ''} — drag to orbit
        </span>
        <span className="mono" style={{ color: 'var(--text-muted)' }}>
          {hoveredIdx !== null
            ? `Synthetic #${hoveredIdx + 1}`
            : `${syntheticPoints.length} synth · ${realPoints.length} real`}
        </span>
      </div>

      <div style={{ height: '300px', width: '100%' }}>
        {syntheticPoints.length === 0 ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              fontSize: '13px',
            }}
          >
            At least 3 features are required for 3D projection.
          </div>
        ) : (
          <WebGLErrorBoundary>
            <Canvas camera={{ position: [3.2, 2.2, 3.6], fov: 44 }} dpr={[1, 2]}>
              <color attach="background" args={['#07080d']} />
              <ambientLight intensity={0.6} />
              <directionalLight position={[4, 5, 3]} intensity={1.2} />

              <mesh>
                <boxGeometry args={[3.5, 3.5, 3.5]} />
                <meshBasicMaterial color="#1f2937" wireframe transparent opacity={0.35} />
              </mesh>

              {realPoints.length > 0 && <SampleCloud points={realPoints} color="#64748b" />}
              <SampleCloud
                points={syntheticPoints}
                color="#10b981"
                onHoverIndex={setHoveredIdx}
              />

              <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.5} />
            </Canvas>
          </WebGLErrorBoundary>
        )}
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
          Synthetic samples ({syntheticPoints.length})
        </span>
        {realPoints.length > 0 && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#64748b',
              }}
            />
            Real dataset slice ({realPoints.length})
          </span>
        )}
      </div>
    </div>
  );
}
