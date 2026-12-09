import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { Box3, MathUtils, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sparkles, Eye } from 'lucide-react';
import WebGLErrorBoundary from './ui/WebGLErrorBoundary';

export const AUTH_SPECIMENS = [
  {
    id: 'holdout',
    tab: 'Holdout Vault',
    title: 'Quarantined Split Chamber',
    code: 'FIG. 01 · HOLDOUT',
    glb: '/specimens/holdout.glb',
    poster: '/specimens/holdout.svg',
    desc: 'Stepped real-vs-holdout partition mesh ensuring evaluation splits remain isolated.',
  },
  {
    id: 'distribution',
    tab: 'Copula Manifold',
    code: 'FIG. 02 · COPULA',
    glb: '/specimens/distribution.glb',
    poster: '/specimens/distribution.svg',
    desc: 'Layered density contour slices preserving rank correlations across continuous margins.',
  },
  {
    id: 'matrix',
    tab: 'Density Lattice',
    code: 'FIG. 03 · LATTICE',
    glb: '/specimens/matrix.glb',
    poster: '/specimens/matrix.svg',
    desc: 'Extruded bimodal feature relief capturing synthetic support across sparse clusters.',
  },
  {
    id: 'loom',
    tab: 'Pattern Loom',
    code: 'FIG. 04 · LOOM',
    glb: '/engine/pattern-loom.glb',
    poster: '/engine/pattern-loom.webp',
    desc: 'Interlocking multivariate generation die weaving synthetic trajectories inside bounds.',
  },
];

function StudioReflections() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const envRT = generator.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    generator.dispose();
    room.dispose();
    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene]);
  return null;
}

function NormalizedModel({ glbPath, pointer, isTypingBoost }) {
  const { scene } = useGLTF(glbPath);
  const groupRef = useRef(null);
  const ringRef = useRef(null);

  const { cloned, scale, offset } = useMemo(() => {
    const copy = scene.clone(true);
    const box = new Box3().setFromObject(copy);
    const size = new Vector3();
    const center = new Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const fitScale = 2.45 / maxDim;
    return {
      cloned: copy,
      scale: fitScale,
      offset: [-center.x * fitScale, -center.y * fitScale, -center.z * fitScale],
    };
  }, [scene]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      const spinSpeed = isTypingBoost ? 0.55 : 0.22;
      const targetRotY = t * spinSpeed + pointer.current.x * 0.48;
      const targetRotX = 0.14 + pointer.current.y * 0.28 + Math.sin(t * 0.8) * 0.04;
      groupRef.current.rotation.y = MathUtils.damp(groupRef.current.rotation.y, targetRotY, 4.5, dt);
      groupRef.current.rotation.x = MathUtils.damp(groupRef.current.rotation.x, targetRotX, 4.5, dt);
      groupRef.current.position.y = Math.sin(t * 1.35) * 0.06;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.12;
      ringRef.current.rotation.x = Math.PI / 2.25 + pointer.current.y * 0.14;
    }
  });

  return (
    <>
      <group ref={groupRef}>
        <group position={offset} scale={scale}>
          <primitive object={cloned} dispose={null} />
        </group>
      </group>
      <mesh ref={ringRef} position={[0, -0.15, 0]}>
        <torusGeometry args={[1.95, 0.012, 12, 96]} />
        <meshBasicMaterial color="#d6f885" transparent opacity={0.32} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.25, 0]}>
        <ringGeometry args={[1.4, 2.2, 64]} />
        <meshBasicMaterial color="#58634d" wireframe transparent opacity={0.22} />
      </mesh>
    </>
  );
}

export default function AuthSpecimenStage({ activeTab = 'login', isInteracting = false }) {
  const [selectedId, setSelectedId] = useState('holdout');
  const [stillMode, setStillMode] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const pointer = useRef({ x: 0, y: 0 });

  // Gently mirror Login vs Signup switch with fitting specimens if desired on mount/tab switch
  useEffect(() => {
    setSelectedId((prev) => {
      if (activeTab === 'signup' && prev === 'holdout') return 'distribution';
      if (activeTab === 'login' && prev === 'distribution') return 'holdout';
      return prev;
    });
  }, [activeTab]);

  const activeSpecimen =
    AUTH_SPECIMENS.find((item) => item.id === selectedId) || AUTH_SPECIMENS[0];

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
    };
  };

  const handlePointerLeave = () => {
    pointer.current = { x: 0, y: 0 };
  };

  const posterFallback = (
    <img
      src={activeSpecimen.poster}
      alt={activeSpecimen.title}
      className="auth-specimen-poster"
    />
  );

  return (
    <figure className="auth-specimen-card">
      <div className="auth-specimen-topbar">
        <span className="auth-specimen-code">
          <span className="auth-specimen-pulse" aria-hidden="true" />
          {activeSpecimen.code}
        </span>
        <button
          type="button"
          className="auth-specimen-mode-btn"
          aria-pressed={stillMode}
          onClick={() => setStillMode((prev) => !prev)}
        >
          {stillMode ? <Sparkles size={12} /> : <Eye size={12} />}
          <span>{stillMode ? 'Enable 3D' : 'Still plate'}</span>
        </button>
      </div>

      <div
        className="auth-specimen-viewport"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {stillMode ? (
          posterFallback
        ) : (
          <WebGLErrorBoundary fallback={posterFallback}>
            <Suspense fallback={posterFallback}>
              <Canvas
                dpr={[1, 1.75]}
                camera={{ position: [3.2, 2.2, 4.1], fov: 36 }}
                gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
              >
                <hemisphereLight args={['#f6f0dc', '#242c24', 0.72]} />
                <directionalLight position={[4, 6, 4]} intensity={1.35} color="#fff7e2" />
                <directionalLight position={[-4, 3, -3]} intensity={1.15} color="#d6f885" />
                <directionalLight position={[0, -4, 3]} intensity={0.95} color="#ffad76" />
                <StudioReflections />
                <NormalizedModel
                  glbPath={activeSpecimen.glb}
                  pointer={pointer}
                  isTypingBoost={isInteracting}
                />
                <OrbitControls
                  enablePan={false}
                  enableZoom={false}
                  enableDamping
                  dampingFactor={0.08}
                />
              </Canvas>
            </Suspense>
          </WebGLErrorBoundary>
        )}
      </div>

      <figcaption className="auth-specimen-caption">
        <div>
          <strong className="auth-specimen-title">{activeSpecimen.title}</strong>
          <p className="auth-specimen-desc">{activeSpecimen.desc}</p>
        </div>
        <span className="auth-specimen-hint">Drag 360°</span>
      </figcaption>

      <div className="auth-specimen-tabs" role="tablist" aria-label="3D Studio Specimens">
        {AUTH_SPECIMENS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === activeSpecimen.id}
            className={`auth-specimen-tab ${item.id === activeSpecimen.id ? 'active' : ''}`}
            onClick={() => setSelectedId(item.id)}
          >
            {item.tab}
          </button>
        ))}
      </div>
    </figure>
  );
}
