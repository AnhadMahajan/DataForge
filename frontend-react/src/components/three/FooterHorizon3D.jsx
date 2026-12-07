import { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import WebGLErrorBoundary from '../ui/WebGLErrorBoundary';

function HorizonWavePlane() {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#10b981') },
    }),
    []
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh rotation={[-Math.PI / 2.25, 0, 0]} position={[0, -0.9, -1]}>
      <planeGeometry args={[18, 12, 48, 32]} />
      <shaderMaterial
        wireframe
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          varying float vFade;
          void main() {
            vec3 pos = position;
            pos.z += sin(pos.x * 0.65 + uTime * 0.7) * 0.28 + cos(pos.y * 0.8 - uTime * 0.5) * 0.22;
            vFade = smoothstep(6.0, -2.0, pos.y);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          varying float vFade;
          void main() {
            gl_FragColor = vec4(uColor, vFade * 0.16);
          }
        `}
      />
    </mesh>
  );
}

export default function FooterHorizon3D() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        WebkitMaskImage:
          'linear-gradient(180deg, transparent 0%, #000 35%, #000 85%, transparent 100%)',
        maskImage:
          'linear-gradient(180deg, transparent 0%, #000 35%, #000 85%, transparent 100%)',
      }}
    >
      <WebGLErrorBoundary fallback={null}>
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.2, 4.5], fov: 50 }}>
          <HorizonWavePlane />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
