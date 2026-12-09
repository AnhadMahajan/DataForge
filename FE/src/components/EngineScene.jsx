import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { AnimationMixer, Vector3, LoopOnce } from 'three';

const shots = [
  [0, -.1,.3,2.55,5.8], [.17,0,.32,2.65,6.2], [.33,1.5,.4,2.8,7.6],
  [.55,0,.4,-.7,6.8], [.77,0,.4,-2.45,5.9], [1,1,.2,.25,11.4]
];
function Assembly({progress, compare}) {
  const {scene,animations}=useGLTF('/engine/holdout-engine.glb');
  const mixer=useMemo(()=>new AnimationMixer(scene),[scene]);
  const {camera,size,invalidate}=useThree();
  useEffect(()=>{
    const actions=animations.map(clip=>mixer.clipAction(clip));
    actions.forEach(action=>{action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play()});
    return ()=>{mixer.stopAllAction();mixer.uncacheRoot(scene)};
  },[animations,mixer,scene]);
  useEffect(()=>{
    const t=progress, next=shots.findIndex(s=>s[0]>t);
    const b=shots[next<0?shots.length-1:next],a=shots[Math.max(0,(next<0?shots.length-1:next)-1)];
    const u=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0]))),v=u*u*(3-2*u);
    const blend=k=>a[k]+(b[k]-a[k])*v;
    const target=new Vector3(blend(1),blend(2),blend(3));
    camera.position.copy(target).add(new Vector3(7,6,5));camera.lookAt(target);
    camera.zoom=Math.min(size.width/blend(4),size.height/(blend(4)*.73));
    camera.updateProjectionMatrix();
    const inspection=t>=.68&&t<.84;
    const frame=inspection&&compare!==null?81+compare*18:1+t*120;
    // Reset clamped actions when scrubbing back from the last frame.
    for(const clip of animations) mixer.clipAction(clip).paused=false;
    mixer.setTime((frame-1)/24);invalidate();
  },[progress,compare,mixer,camera,size,invalidate,animations]);
  return <primitive object={scene}/>;
}
export default function EngineScene(props){
  return <Canvas orthographic dpr={[1,1.5]} frameloop="demand" camera={{position:[7,6,5],near:.1,far:80}}>
    <ambientLight intensity={1.15}/><hemisphereLight args={['#fcf3db','#71858a',1.6]}/>
    <directionalLight position={[-3,8,5]} intensity={3.2}/><directionalLight position={[5,5,-3]} color="#c5e1ff" intensity={2.8}/>
    <Assembly {...props}/>
  </Canvas>
}
