import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const POINT_COUNT = 1200;

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export default function DataManifoldParticles({ scrollProgressRef, pointerRef }) {
  const pointsRef = useRef(null);

  const { skewedPositions, balancedPositions, colors, currentPositions } = useMemo(() => {
    const rand = seededRandom(42);
    const skewed = new Float32Array(POINT_COUNT * 3);
    const balanced = new Float32Array(POINT_COUNT * 3);
    const col = new Float32Array(POINT_COUNT * 3);
    const curr = new Float32Array(POINT_COUNT * 3);

    const realColor = new THREE.Color('#a3a9b8');
    const synthColor = new THREE.Color('#10b981');
    const minorityColor = new THREE.Color('#d97706');

    for (let i = 0; i < POINT_COUNT; i++) {
      const i3 = i * 3;
      const isSynthetic = i % 3 === 0;

      // State 0: Skewed imbalanced ring + isolated minority pocket
      if (isSynthetic) {
        skewed[i3] = 2.1 + (rand() - 0.5) * 0.7;
        skewed[i3 + 1] = -0.9 + (rand() - 0.5) * 0.7;
        skewed[i3 + 2] = (rand() - 0.5) * 0.8;
      } else {
        const theta = rand() * Math.PI * 2;
        const r = 1.9 + (rand() - 0.5) * 0.55;
        skewed[i3] = Math.cos(theta) * r;
        skewed[i3 + 1] = (rand() - 0.5) * 0.45;
        skewed[i3 + 2] = Math.sin(theta) * r;
      }

      // State 1: Balanced Copula covariance torus manifold
      const u = (i / POINT_COUNT) * Math.PI * 2 * 6;
      const v = rand() * Math.PI * 2;
      const majorR = 2.45;
      const minorR = 0.52 + (isSynthetic ? 0.14 : 0);
      balanced[i3] = (majorR + minorR * Math.cos(v)) * Math.cos(u);
      balanced[i3 + 1] = minorR * Math.sin(v) + Math.sin(u * 2) * 0.25;
      balanced[i3 + 2] = (majorR + minorR * Math.cos(v)) * Math.sin(u);

      curr[i3] = skewed[i3];
      curr[i3 + 1] = skewed[i3 + 1];
      curr[i3 + 2] = skewed[i3 + 2];

      const c = isSynthetic ? synthColor : i % 11 === 0 ? minorityColor : realColor;
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }

    return {
      skewedPositions: skewed,
      balancedPositions: balanced,
      colors: col,
      currentPositions: curr,
    };
  }, []);

  useFrame((state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;

    const progress = THREE.MathUtils.clamp(scrollProgressRef?.current ?? 0, 0, 1);
    // Morph smoothly between chapters 1 and 3
    const morphT = THREE.MathUtils.smoothstep(progress, 0.12, 0.78);
    const posAttr = pts.geometry.attributes.position;
    const arr = posAttr.array;

    const time = state.clock.elapsedTime;
    for (let i = 0; i < POINT_COUNT; i++) {
      const i3 = i * 3;
      const tx = THREE.MathUtils.lerp(skewedPositions[i3], balancedPositions[i3], morphT);
      const ty =
        THREE.MathUtils.lerp(skewedPositions[i3 + 1], balancedPositions[i3 + 1], morphT) +
        Math.sin(time * 0.7 + i * 0.03) * 0.025;
      const tz = THREE.MathUtils.lerp(skewedPositions[i3 + 2], balancedPositions[i3 + 2], morphT);

      arr[i3] += (tx - arr[i3]) * Math.min(1, delta * 5);
      arr[i3 + 1] += (ty - arr[i3 + 1]) * Math.min(1, delta * 5);
      arr[i3 + 2] += (tz - arr[i3 + 2]) * Math.min(1, delta * 5);
    }
    posAttr.needsUpdate = true;

    const px = pointerRef?.current?.x ?? 0;
    const py = pointerRef?.current?.y ?? 0;
    pts.rotation.y += delta * 0.08;
    pts.rotation.x = THREE.MathUtils.lerp(pts.rotation.x, py * 0.14 + morphT * 0.25, delta * 3);
    pts.rotation.z = THREE.MathUtils.lerp(pts.rotation.z, -px * 0.1, delta * 3);
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={POINT_COUNT}
          array={currentPositions}
          itemSize={3}
        />
        <bufferAttribute attach="attributes-color" count={POINT_COUNT} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.045}
        vertexColors
        transparent
        opacity={0.86}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
