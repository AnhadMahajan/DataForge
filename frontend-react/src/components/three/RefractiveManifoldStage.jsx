import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, MeshTransmissionMaterial, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import WebGLErrorBoundary from '../ui/WebGLErrorBoundary';

const STAGE_PRESETS = [
  { coreColor: '#94a3b8', knotColor: '#e2e8f0', speed: 0.25, distort: 0.08, p: 1, q: 3 },
  { coreColor: '#10b981', knotColor: '#d1fae5', speed: 0.42, distort: 0.22, p: 2, q: 3 },
  { coreColor: '#06b6d4', knotColor: '#cffafe', speed: 0.32, distort: 0.14, p: 3, q: 5 },
  { coreColor: '#34d399', knotColor: '#ffffff', speed: 0.48, distort: 0.18, p: 2, q: 5 },
];

const WAVE_COUNT = 720;

function ShaderWaveField({ activeChapter = 0 }) {
  const pointsRef = useRef(null);

  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(WAVE_COUNT * 3);
    const ph = new Float32Array(WAVE_COUNT);
    const grid = Math.floor(Math.sqrt(WAVE_COUNT));
    let idx = 0;

    for (let x = 0; x < grid; x++) {
      for (let z = 0; z < grid; z++) {
        if (idx >= WAVE_COUNT) break;
        const i3 = idx * 3;
        pos[i3] = (x / grid - 0.5) * 6.5;
        pos[i3 + 1] = -1.65;
        pos[i3 + 2] = (z / grid - 0.5) * 6.5;
        ph[idx] = x * 0.28 + z * 0.22;
        idx++;
      }
    }
    return { positions: pos, phases: ph };
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uChapter: { value: 0 },
      uColor: { value: new THREE.Color('#10b981') },
    }),
    []
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uChapter.value = THREE.MathUtils.lerp(uniforms.uChapter.value, activeChapter, 0.06);
    const targetCol = new THREE.Color(STAGE_PRESETS[activeChapter]?.coreColor || '#10b981');
    uniforms.uColor.value.lerp(targetCol, 0.05);
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={WAVE_COUNT}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute attach="attributes-aPhase" count={WAVE_COUNT} array={phases} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          attribute float aPhase;
          uniform float uTime;
          uniform float uChapter;
          varying float vAlpha;
          void main() {
            vec3 pos = position;
            float wave = sin(aPhase + uTime * (0.9 + uChapter * 0.25)) * 0.22;
            float ripple = cos(length(pos.xz) * 1.4 - uTime * 1.2) * 0.14;
            pos.y += wave + ripple;
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp(16.0 / -mvPosition.z, 1.5, 4.5);
            vAlpha = smoothstep(4.2, 0.5, length(pos.xz)) * 0.65;
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.05, d);
            gl_FragColor = vec4(uColor, soft * vAlpha);
          }
        `}
      />
    </points>
  );
}

function GlassSculpture({ activeChapter = 0, scrollProgressRef }) {
  const groupRef = useRef(null);
  const coreRef = useRef(null);
  const preset = STAGE_PRESETS[activeChapter] || STAGE_PRESETS[0];

  useFrame((_, delta) => {
    const p = scrollProgressRef?.current ?? 0;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * preset.speed;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        Math.sin(p * Math.PI) * 0.45,
        Math.min(1, delta * 3)
      );
    }
    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * 0.55;
      coreRef.current.rotation.z += delta * 0.3;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.25} floatIntensity={0.35}>
      <group ref={groupRef}>
        <mesh>
          <torusKnotGeometry args={[1.05, 0.32, 200, 36, 2, 3]} />
          <MeshTransmissionMaterial
            samples={8}
            resolution={256}
            transmission={1}
            roughness={0.05}
            thickness={1.25}
            ior={1.5}
            chromaticAberration={0.11}
            anisotropy={0.25}
            distortion={preset.distort}
            distortionScale={0.3}
            temporalDistortion={0.18}
            color={preset.knotColor}
          />
        </mesh>

        <mesh ref={coreRef} scale={0.44}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={preset.coreColor}
            emissive={preset.coreColor}
            emissiveIntensity={1.6}
            wireframe
          />
        </mesh>
      </group>
    </Float>
  );
}

export default function RefractiveManifoldStage({ activeChapter = 0, scrollProgressRef }) {
  const preset = STAGE_PRESETS[activeChapter] || STAGE_PRESETS[0];

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <WebGLErrorBoundary>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.35, 5.6], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#090b12']} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[6, 6, 5]} intensity={2.2} color="#ffffff" />
          <pointLight position={[-3, 2, 2]} intensity={3.5} color={preset.coreColor} distance={9} />
          <pointLight position={[3, -2, -2]} intensity={2.5} color="#06b6d4" distance={9} />

          <Environment preset="city" environmentIntensity={0.75} />

          <GlassSculpture activeChapter={activeChapter} scrollProgressRef={scrollProgressRef} />
          <ShaderWaveField activeChapter={activeChapter} />

          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
