import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { MathUtils, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function Reflections() {
  const { gl, scene: stage } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const reflections = generator.fromScene(room, .035);
    stage.environment = reflections.texture;
    generator.dispose();
    room.dispose();
    return () => { stage.environment = null; reflections.dispose(); };
  }, [gl, stage]);
  return null;
}

function Instrument({ mode, input, wake, active }) {
  const { scene } = useGLTF('/instruments/' + mode + '.glb');
  const { size, camera, invalidate } = useThree();
  const model = useMemo(() => scene.clone(true), [scene]);
  const parts = useMemo(() => ({
    scanner: model.getObjectByName('Scanner'),
    sampler: model.getObjectByName('Sampler'),
    sheets: Array.from({ length: 5 }, (_, i) => model.getObjectByName('Sheet' + i)).filter(Boolean),
  }), [model]);
  const assembly = useRef(null);
  const pose = useRef({ x: 0, y: 0 });
  useEffect(() => {
    camera.zoom = Math.min(size.width / 5.55, size.height / 3.95);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [size, camera, invalidate]);
  useEffect(() => {
    wake.current = active ? invalidate : null;
    if (active) invalidate();
    return () => { wake.current = null; };
  }, [active, invalidate, wake]);

  useFrame((_, delta) => {
    if (!active) return;
    const target = input.current;
    const current = pose.current;
    const dt = Math.min(delta, .06);
    current.x = MathUtils.damp(current.x, target.x, 13, dt);
    current.y = MathUtils.damp(current.y, target.y, 11, dt);
    const { x, y } = current;
    assembly.current.rotation.set(y * .19, x * .30, 0);
    if (parts.scanner) parts.scanner.position.x = x * 1.9;
    if (parts.sampler) {
      parts.sampler.rotation.x = x * 2.2;
      parts.sampler.position.x = -.08 + .60 * x;
    }
    parts.sheets.forEach((sheet, i) => {
      const spread = (x + 1) / 2;
      sheet.position.set(i * spread * .18, -.55 + i * (.235 + .17 * spread), i * spread * .055);
      sheet.rotation.y = i * spread * .075;
    });
    if (Math.abs(x - target.x) + Math.abs(y - target.y) > .001) invalidate();
  });
  return <group ref={assembly}><primitive object={model} dispose={null}/></group>;
}

export default function SignatureScene({ active, mode, input, wake, poster }) {
  return <Canvas orthographic fallback={poster} frameloop="demand"
    camera={{ position: [3.8, 4.2, 6], near: .1, far: 40 }} dpr={[1, 1.35]}
    gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
    <hemisphereLight args={['#fff1d9', '#61726c', 1.1]} />
    <directionalLight position={[-3, 5, 3]} intensity={2.5} />
    <directionalLight position={[3, 2, -3]} intensity={2} color="#ffc394" />
    <Reflections/>
    <Instrument mode={mode} input={input} wake={wake} active={active}/>
  </Canvas>;
}
