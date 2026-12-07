import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, MeshTransmissionMaterial, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import WebGLErrorBoundary from '../ui/WebGLErrorBoundary';

const STAGE_PRESETS = [
  {
    coreColor: '#94a3b8',
    knotColor: '#e2e8f0',
    speed: 0.22,
    distort: 0.08,
    camPos: [0, 0.55, 5.9],
  },
  {
    coreColor: '#10b981',
    knotColor: '#d1fae5',
    speed: 0.44,
    distort: 0.24,
    camPos: [1.3, 0.45, 5.4],
  },
  {
    coreColor: '#06b6d4',
    knotColor: '#cffafe',
    speed: 0.34,
    distort: 0.14,
    camPos: [-1.1, 0.85, 5.5],
  },
  {
    coreColor: '#34d399',
    knotColor: '#ffffff',
    speed: 0.52,
    distort: 0.2,
    camPos: [0.3, 0.25, 5.1],
  },
];

const WAVE_COUNT = 1024;

function ShaderWaveField({ activeChapter = 0 }) {
  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(WAVE_COUNT * 3);
    const ph = new Float32Array(WAVE_COUNT);
    const grid = Math.floor(Math.sqrt(WAVE_COUNT));
    let idx = 0;

    for (let x = 0; x < grid; x++) {
      for (let z = 0; z < grid; z++) {
        if (idx >= WAVE_COUNT) break;
        const i3 = idx * 3;
        pos[i3] = (x / grid - 0.5) * 7.2;
        pos[i3 + 1] = -1.75;
        pos[i3 + 2] = (z / grid - 0.5) * 7.2;
        ph[idx] = x * 0.24 + z * 0.2;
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
    <points>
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
            float wave = sin(aPhase + uTime * (0.9 + uChapter * 0.25)) * 0.24;
            float ripple = cos(length(pos.xz) * 1.4 - uTime * 1.2) * 0.16;
            pos.y += wave + ripple;
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp(15.0 / -mvPosition.z, 1.4, 4.2);
            vAlpha = smoothstep(4.4, 0.5, length(pos.xz)) * 0.68;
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

function OrbitingSatellites({ color }) {
  const orbitRef = useRef(null);

  useFrame((state, delta) => {
    if (orbitRef.current) {
      orbitRef.current.rotation.y += delta * 0.38;
      orbitRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.4) * 0.18;
    }
  });

  return (
    <group ref={orbitRef}>
      <mesh rotation={[Math.PI / 2.6, 0.2, 0]}>
        <torusGeometry args={[2.05, 0.006, 12, 120]} />
        <meshBasicMaterial color={color} transparent opacity={0.32} />
      </mesh>
      <mesh rotation={[-Math.PI / 3.1, -0.35, 0]}>
        <torusGeometry args={[2.35, 0.005, 12, 120]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.18} />
      </mesh>
      <mesh position={[2.05, 0.25, 0]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[-1.7, -0.85, 1.15]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial color="#eef0f5" emissive="#eef0f5" emissiveIntensity={1.6} />
      </mesh>
    </group>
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
      coreRef.current.rotation.y -= delta * 0.6;
      coreRef.current.rotation.z += delta * 0.35;
    }
  });

  return (
    <Float speed={1.45} rotationIntensity={0.22} floatIntensity={0.32}>
      <group ref={groupRef}>
        <mesh>
          <torusKnotGeometry args={[1.0, 0.3, 200, 36, 2, 3]} />
          <MeshTransmissionMaterial
            samples={8}
            resolution={256}
            transmission={1}
            roughness={0.04}
            thickness={1.35}
            ior={1.52}
            chromaticAberration={0.14}
            anisotropy={0.3}
            distortion={preset.distort}
            distortionScale={0.32}
            temporalDistortion={0.18}
            color={preset.knotColor}
          />
        </mesh>

        <mesh ref={coreRef} scale={0.42}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={preset.coreColor}
            emissive={preset.coreColor}
            emissiveIntensity={1.8}
            wireframe
          />
        </mesh>

        <OrbitingSatellites color={preset.coreColor} />
      </group>
    </Float>
  );
}

function StageCameraRig({ activeChapter }) {
  const targetVec = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }, delta) => {
    const preset = STAGE_PRESETS[activeChapter] || STAGE_PRESETS[0];
    targetVec.set(...preset.camPos);
    camera.position.lerp(targetVec, Math.min(1, delta * 2.2));
    camera.lookAt(0, -0.05, 0);
  });
  return null;
}

export default function RefractiveManifoldStage({ activeChapter = 0, scrollProgressRef }) {
  const preset = STAGE_PRESETS[activeChapter] || STAGE_PRESETS[0];

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <WebGLErrorBoundary>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.55, 5.9], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#080a10']} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[6, 6, 5]} intensity={2.2} color="#ffffff" />
          <pointLight position={[-3, 2, 2]} intensity={3.8} color={preset.coreColor} distance={10} />
          <pointLight position={[3, -2, -2]} intensity={2.6} color="#06b6d4" distance={10} />

          <Environment preset="city" environmentIntensity={0.8} />

          <GlassSculpture activeChapter={activeChapter} scrollProgressRef={scrollProgressRef} />
          <ShaderWaveField activeChapter={activeChapter} />
          <StageCameraRig activeChapter={activeChapter} />

          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}

