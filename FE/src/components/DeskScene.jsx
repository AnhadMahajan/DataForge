import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Reflections } from './SignatureScene';

function Mechanism({ instrument, aim, playing, onReady }) {
  const { scene } = useGLTF('/instruments/desk-' + instrument + '.glb');
  const model = useMemo(() => scene.clone(true), [scene]);
  const parts = useMemo(() => {
    const named = {};
    model.traverse(node => { named[node.name] = node; });
    return named;
  }, [model]);
  const { camera, size, invalidate } = useThree();
  const assembly = useRef(null);
  const elapsed = useRef(0);
  const timer = useRef(null);
  useEffect(() => {
    camera.zoom = Math.min(size.width / 4.7, size.height / 3.25);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);
  useEffect(() => { onReady(true); }, [onReady]);
  useEffect(() => {
    invalidate();
    return () => clearTimeout(timer.current);
  }, [playing, invalidate]);
  useFrame((_, dt) => {
    if (!playing) return;
    const t = elapsed.current += Math.min(dt, .08);
    const pose = assembly.current.rotation;
    pose.y += (.13 * Math.sin(t*.37) + aim.current.x*.38 - pose.y)*.12;
    pose.x += (aim.current.y*.19 - pose.x)*.12;
    if (parts.Rotor) parts.Rotor.rotation.x = t*.75;
    if (parts.Probe) parts.Probe.position.x = 1.47*Math.sin(t*.65);
    if (parts.Caliper) parts.Caliper.position.x = 1.30*Math.sin(t*.81);
    if (parts.Index) {
      parts.Index.rotation.y = t*.70;
      parts.Index.scale.x = 1 / Math.hypot(Math.cos(t*.70), 1.66*Math.sin(t*.70));
    }
    if (parts.Roller) parts.Roller.rotation.z = -t*.9;
    if (parts.Ribbon) parts.Ribbon.rotation.z = .026*Math.sin(t*2.2);
    if (parts.Keyway) {
      for (let i=0; i<12; i++) {
        const blade = parts['Blade'+String(i).padStart(2,'0')];
        const a = i*Math.PI/6;
        const opening = .13*(1+Math.sin(t*1.1));
        blade.rotation.y = opening*.7;
        blade.position.set(opening*Math.cos(a),0,-opening*Math.sin(a));
      }
      parts.Dial.rotation.y = -.09*Math.sin(t*1.1);
      parts.Encoder.rotation.y = t*.34;
      parts.Keyway.rotation.y = -t*.62;
      parts.Keyway.position.y = .08*Math.sin(t*1.1);
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(invalidate, 1000/30);
  });
  return <group ref={assembly}><primitive object={model} dispose={null}/></group>;
}

export default function DeskScene(props) {
  return <Canvas orthographic frameloop="demand" dpr={[1,1.35]}
    camera={{position:[3.2,4.1,6.8],near:.1,far:30}}
    gl={{alpha:true,antialias:true,powerPreference:'low-power'}}>
    <hemisphereLight args={['#fff2d9','#63756a',1.6]}/>
    <directionalLight position={[-4,6,4]} intensity={2.7}/>
    <directionalLight position={[2,2,-4]} intensity={2.3} color="#ffc08d"/>
    <Reflections/><Mechanism {...props}/>
  </Canvas>;
}
