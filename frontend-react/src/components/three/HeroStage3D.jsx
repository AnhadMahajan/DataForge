import { Suspense, lazy, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import MonolithModel from './MonolithModel';
import DataManifoldParticles from './DataManifoldParticles';
import WebGLErrorBoundary from '../ui/WebGLErrorBoundary';

const Spline = lazy(() => import('@splinetool/react-spline'));
const SPLINE_URL = import.meta.env.VITE_SPLINE_SCENE_URL;

function CameraRig({ scrollProgressRef, pointerRef }) {
  useFrame(({ camera }, delta) => {
    const p = THREE.MathUtils.clamp(scrollProgressRef?.current ?? 0, 0, 1);
    const px = pointerRef?.current?.x ?? 0;
    const py = pointerRef?.current?.y ?? 0;

    // Choreographed camera fly-through across scroll chapters
    const targetX = THREE.MathUtils.lerp(0.25, -0.55, Math.sin(p * Math.PI)) + px * 0.35;
    const targetY = THREE.MathUtils.lerp(0.35, 1.05, p) + py * 0.25;
    const targetZ = THREE.MathUtils.lerp(6.4, 4.6, Math.sin(p * Math.PI * 0.85));

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, Math.min(1, delta * 3.5));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, Math.min(1, delta * 3.5));
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, Math.min(1, delta * 3.5));
    camera.lookAt(0.45, 0, 0);
  });
  return null;
}

export default function HeroStage3D({ scrollProgressRef }) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const splineAppRef = useRef(null);

  useEffect(() => {
    const onPointerMove = (e) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  if (SPLINE_URL) {
    return (
      <WebGLErrorBoundary>
        <Suspense
          fallback={
            <div style={{ width: '100%', height: '100%', background: '#07080d' }} />
          }
        >
          <Spline
            scene={SPLINE_URL}
            onLoad={(app) => {
              splineAppRef.current = app;
            }}
            style={{ width: '100%', height: '100%' }}
          />
        </Suspense>
      </WebGLErrorBoundary>
    );
  }

  return (
    <WebGLErrorBoundary>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0.25, 0.35, 6.4], fov: 42, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%' }}
      >
        <color attach="background" args={['#07080d']} />
        <fog attach="fog" args={['#07080d', 6, 16]} />

        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 6, 4]} intensity={1.8} color="#eef0f5" />
        <directionalLight position={[-5, -2, -4]} intensity={1.1} color="#10b981" />
        <pointLight position={[2.2, 1.5, 2.5]} intensity={1.4} color="#34d399" distance={9} />

        <Environment preset="city" environmentIntensity={0.45} />

        <MonolithModel scrollProgressRef={scrollProgressRef} pointerRef={pointerRef} />
        <DataManifoldParticles scrollProgressRef={scrollProgressRef} pointerRef={pointerRef} />
        <CameraRig scrollProgressRef={scrollProgressRef} pointerRef={pointerRef} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
