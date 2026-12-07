import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import WebGLErrorBoundary from '../ui/WebGLErrorBoundary';

const GRID_SEGMENTS = 42;

function DynamicMathSurface({ engine = 'copula', intensity = 0.65 }) {
  const meshRef = useRef(null);
  const pointsRef = useRef(null);

  const baseCoords = useMemo(() => {
    const geom = new THREE.PlaneGeometry(5.2, 5.2, GRID_SEGMENTS, GRID_SEGMENTS);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position.array;
    const initialXZ = new Float32Array((GRID_SEGMENTS + 1) * (GRID_SEGMENTS + 1) * 2);
    for (let i = 0; i < pos.length / 3; i++) {
      initialXZ[i * 2] = pos[i * 3];
      initialXZ[i * 2 + 1] = pos[i * 3 + 2];
    }
    return { geom, initialXZ };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const posAttr = baseCoords.geom.attributes.position;
    const count = posAttr.count;

    for (let i = 0; i < count; i++) {
      const x = baseCoords.initialXZ[i * 2];
      const z = baseCoords.initialXZ[i * 2 + 1];
      let targetY = 0;

      if (engine === 'copula') {
        const rho = 0.75 * intensity;
        const twist = Math.sin(x * 1.15 + z * rho * 1.4 + t * 0.9);
        const envelope = Math.exp(-(x * x + z * z) * 0.08);
        targetY = twist * envelope * 1.15 + Math.cos(x * z * 0.45 - t * 0.6) * 0.22;
      } else if (engine === 'kde') {
        const peak1 = Math.exp(
          -((x + 1.05) ** 2 + (z + 0.65) ** 2) * (0.55 / Math.max(0.35, intensity))
        );
        const peak2 = Math.exp(
          -((x - 1.1) ** 2 + (z - 0.75) ** 2) * (0.75 / Math.max(0.35, intensity))
        );
        const ripple = Math.sin(Math.hypot(x, z) * 2.4 - t * 1.4) * 0.08;
        targetY = peak1 * 1.75 + peak2 * 1.35 + ripple - 0.35;
      } else {
        const wave = Math.sin(x * 1.8 + t * 0.8) * Math.cos(z * 1.8 - t * 0.6);
        targetY = Math.tanh(wave * 1.8 * intensity) * 0.75;
      }

      const prevY = posAttr.getY(i);
      posAttr.setY(i, THREE.MathUtils.lerp(prevY, targetY, 0.08));
    }

    posAttr.needsUpdate = true;
    baseCoords.geom.computeVertexNormals();

    if (meshRef.current) {
      meshRef.current.rotation.y = Math.sin(t * 0.22) * 0.18;
    }
    if (pointsRef.current) {
      pointsRef.current.rotation.y = Math.sin(t * 0.22) * 0.18;
    }
  });

  const wireColor = engine === 'copula' ? '#10b981' : engine === 'kde' ? '#06b6d4' : '#34d399';

  return (
    <group position={[0, -0.15, 0]}>
      <mesh ref={meshRef} geometry={baseCoords.geom}>
        <meshBasicMaterial color={wireColor} wireframe transparent opacity={0.32} />
      </mesh>
      <points ref={pointsRef} geometry={baseCoords.geom}>
        <pointsMaterial color="#eef0f5" size={0.032} transparent opacity={0.55} sizeAttenuation />
      </points>
    </group>
  );
}

function SmoteVectorLattice({ visible }) {
  const groupRef = useRef(null);

  const { lineGeom, synthNodes } = useMemo(() => {
    const anchors = [
      [-1.4, 0.5, -0.8],
      [-0.7, 0.95, 0.2],
      [-1.1, 0.2, 1.1],
      [0.2, 0.85, -0.5],
      [0.9, 0.4, 0.7],
      [1.35, 1.0, -0.4],
      [0.45, -0.25, 1.2],
      [-0.35, 0.15, -1.2],
    ];
    const verts = [];
    const midpoints = [];
    for (let i = 0; i < anchors.length; i++) {
      for (let j = i + 1; j < anchors.length; j++) {
        if ((i + j) % 2 === 0) {
          const a = anchors[i];
          const b = anchors[j];
          verts.push(...a, ...b);
          midpoints.push([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    return { lineGeom: g, synthNodes: midpoints };
  }, []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.25;
    }
  });

  if (!visible) return null;

  return (
    <group ref={groupRef}>
      <lineSegments geometry={lineGeom}>
        <lineBasicMaterial color="#10b981" transparent opacity={0.55} />
      </lineSegments>
      {synthNodes.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={1.6} />
        </mesh>
      ))}
    </group>
  );
}

export default function EngineSurface3D({ engine = 'copula', intensity = 0.65 }) {
  return (
    <div style={{ width: '100%', height: '100%', minHeight: '380px' }}>
      <WebGLErrorBoundary>
        <Canvas dpr={[1, 2]} camera={{ position: [3.6, 2.5, 4.1], fov: 42 }}>
          <color attach="background" args={['#07090f']} />
          <ambientLight intensity={0.5} />
          <pointLight position={[3, 4, 3]} intensity={1.8} color="#10b981" />

          <DynamicMathSurface engine={engine} intensity={intensity} />
          <SmoteVectorLattice visible={engine === 'smote'} />

          <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.35} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
