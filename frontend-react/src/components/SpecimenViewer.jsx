import { Canvas } from '@react-three/fiber';
import { OrbitControls, Center, useGLTF } from '@react-three/drei';
function Model({name}){const {scene}=useGLTF('/specimens/'+name+'.glb');return <Center><primitive object={scene}/></Center>}
export default function SpecimenViewer({name}){
  return <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[4,3.5,5],fov:36}}><ambientLight intensity={1.4}/><directionalLight position={[3,6,4]} intensity={3}/><directionalLight position={[-4,2,-2]} intensity={1.6}/><Model name={name}/><OrbitControls enablePan={false} enableZoom={false} enableDamping={false}/></Canvas>
}
