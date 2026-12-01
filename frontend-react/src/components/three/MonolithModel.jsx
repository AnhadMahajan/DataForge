import { Suspense, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

function OpticalMonolithMesh({ scrollProgressRef, pointerRef }) {
  const groupRef = useRef(null);
  const { scene } = useGLTF('/models/optical_data_monolith.glb');

  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.envMapIntensity = 1.35;
      }
    });
  }, [scene]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const progress = THREE.MathUtils.clamp(scrollProgressRef?.current ?? 0, 0, 1);
    const px = pointerRef?.current?.x ?? 0;
    const py = pointerRef?.current?.y ?? 0;

    const targetRotY = progress * Math.PI * 2.2 + px * 0.45;
    const targetRotX = Math.sin(progress * Math.PI) * 0.28 + py * 0.22;
    const targetScale = 1.25 + Math.sin(progress * Math.PI) * 0.18;

    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRotY, Math.min(1, delta * 4));
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, Math.min(1, delta * 4));
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, targetScale, Math.min(1, delta * 4)));
  });

  return (
    <Float speed={1.4} rotationIntensity={0.18} floatIntensity={0.35}>
      <group ref={groupRef} position={[1.1, -0.05, 0]}>
        <primitive object={scene} />
        <mesh rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[1.55, 0.008, 16, 120]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.45} />
        </mesh>
      </group>
    </Float>
  );
}

function FallbackMonolith({ scrollProgressRef }) {
  const ref = useRef(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const p = scrollProgressRef?.current ?? 0;
    ref.current.rotation.y += delta * 0.35 + p * 0.01;
    ref.current.rotation.x = Math.sin(p * Math.PI) * 0.25;
  });
  return (
    <mesh ref={ref} position={[1.1, 0, 0]}>
      <octahedronGeometry args={[1.05, 0]} />
      <meshPhysicalMaterial
        color="#111827"
        metalness={0.3}
        roughness={0.12}
        transmission={0.6}
        thickness={0.8}
        emissive="#10b981"
        emissiveIntensity={0.12}
      />
    </mesh>
  );
}

export default function MonolithModel({ scrollProgressRef, pointerRef }) {
  return (
    <Suspense fallback={<FallbackMonolith scrollProgressRef={scrollProgressRef} />}>
      <OpticalMonolithMesh scrollProgressRef={scrollProgressRef} pointerRef={pointerRef} />
    </Suspense>
  );
}

useGLTF.preload('/models/optical_data_monolith.glb');
