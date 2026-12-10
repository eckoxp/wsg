'use client';

import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useEffect,useMemo,useRef,Component,type ReactNode,type RefObject} from 'react';
import {DoubleSide,EdgesGeometry,ExtrudeGeometry,Group,MathUtils,Shape,ShapeGeometry} from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {securityGlyphs,type SecurityGlyph} from './security-glyphs';

type MotionProps={glyph:SecurityGlyph;host:RefObject<HTMLDivElement|null>;active:boolean;onReady:(ready:boolean)=>void};
class SceneBoundary extends Component<{children:ReactNode;onUnavailable:()=>void},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onUnavailable();}
  render(){return this.state.failed?null:this.props.children;}
}
const clamp=(value:number)=>MathUtils.clamp(value,-1,1);

function buildShield(){
  const outer=new Shape();
  outer.moveTo(0,1.32);outer.lineTo(1.04,.90);outer.lineTo(1.04,.15);outer.bezierCurveTo(1.04,-.5,.5,-.96,0,-1.3);
  outer.bezierCurveTo(-.5,-.96,-1.04,-.5,-1.04,.15);outer.lineTo(-1.04,.90);outer.closePath();
  const mark=new Shape();
  mark.moveTo(-.52,-.02);mark.lineTo(-.26,-.32);mark.lineTo(.53,.5);mark.lineTo(.58,.38);
  mark.lineTo(-.26,-.52);mark.lineTo(-.61,-.12);mark.closePath();
  const plate=new ExtrudeGeometry(outer,{depth:.17,bevelEnabled:true,bevelSegments:2,bevelSize:.055,bevelThickness:.06,curveSegments:14});
  return {plate,edges:new EdgesGeometry(plate,27),mark:new ShapeGeometry(mark)};
}

function buildGlyph(glyph:Exclude<SecurityGlyph,'check'>){
  const svg='<svg xmlns="http://www.w3.org/2000/svg">'+securityGlyphs[glyph].map(d=>'<path fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65" d="'+d+'"/>').join('')+'</svg>';
  return new SVGLoader().parse(svg).paths.flatMap(path=>
    path.subPaths.flatMap(sub=>{
      const shape=SVGLoader.pointsToStroke(sub.getPoints(32),SVGLoader.getStrokeStyle(1.65,'#c8a24a','round','round'));
      if(!shape)return [];
      shape.translate(-12,-12,0);
      shape.rotateX(Math.PI);
      shape.scale(.058,.058,1);
      return [shape];
    }));
}
function ShapeScene({glyph,host,active,onReady}:MotionProps){
  const group=useRef<Group>(null);
  const geometry=useMemo(()=>buildShield(),[]);
  const glyphGeometry=useMemo(()=>glyph==='check'?[]:buildGlyph(glyph),[glyph]);
  const invalidate=useThree(state=>state.invalidate);
  const canvas=useThree(state=>state.gl.domElement);
  const pose=useRef({x:0,y:0,scroll:0});
  const painted=useRef(false),lost=useRef(false),publishFrame=useRef(0);

  useEffect(()=>()=>{glyphGeometry.forEach(shape=>shape.dispose());},[glyphGeometry]);
  useEffect(()=>()=>{geometry.edges.dispose();geometry.plate.dispose();geometry.mark.dispose();},[geometry]);

  useEffect(()=>{
    const contextLost=(event:Event)=>{
      event.preventDefault();
      lost.current=true;
      painted.current=false;
      if(publishFrame.current)cancelAnimationFrame(publishFrame.current);
      onReady(false);
    };
    const contextRestored=()=>{lost.current=false;invalidate();};
    canvas.addEventListener('webglcontextlost',contextLost);
    canvas.addEventListener('webglcontextrestored',contextRestored);
    return()=>{
      canvas.removeEventListener('webglcontextlost',contextLost);
      canvas.removeEventListener('webglcontextrestored',contextRestored);
      if(publishFrame.current)cancelAnimationFrame(publishFrame.current);
    };
  },[canvas,invalidate,onReady]);

  useEffect(()=>{
    const el=host.current;
    if(!active||!el)return;
    const pointerPose=pose.current;
    let rect=el.getBoundingClientRect();
    let frame=0;
    const measure=()=>{
      rect=el.getBoundingClientRect();
      const next=clamp((window.innerHeight/2-rect.top-rect.height/2)/(window.innerHeight*.72));
      if(Math.abs(next-pointerPose.scroll)>.0015){pointerPose.scroll=next;invalidate();}
    };
    const scrolling=()=>{
      if(frame)return;
      frame=requestAnimationFrame(()=>{frame=0;measure();});
    };
    const move=(event:PointerEvent)=>{
      if(event.pointerType==='touch')return;
      pointerPose.x=clamp((event.clientX-rect.left)/(rect.width||1)*2-1);
      pointerPose.y=clamp((event.clientY-rect.top)/(rect.height||1)*2-1);
      invalidate();
    };
    const reset=()=>{
      pointerPose.x=0;
      pointerPose.y=0;
      invalidate();
    };
    measure();
    invalidate();
    el.addEventListener('pointerenter',measure);
    el.addEventListener('pointermove',move,{passive:true});
    el.addEventListener('pointerleave',reset);
    window.addEventListener('scroll',scrolling,{passive:true});
    window.addEventListener('resize',scrolling,{passive:true});
    return()=>{
      if(frame)cancelAnimationFrame(frame);
      pointerPose.x=0;pointerPose.y=0;
      el.removeEventListener('pointerenter',measure);
      el.removeEventListener('pointermove',move);
      el.removeEventListener('pointerleave',reset);
      window.removeEventListener('scroll',scrolling);
      window.removeEventListener('resize',scrolling);
    };
  },[active,host,invalidate]);

  useFrame((_,delta)=>{
    const target=group.current;
    if(!target||lost.current)return;
    if(!painted.current){
      painted.current=true;
      publishFrame.current=requestAnimationFrame(()=>{publishFrame.current=0;if(!lost.current)onReady(true);});
    }
    if(!active)return;
    const {x,y,scroll}=pose.current,dt=MathUtils.clamp(delta,1/240,1/25);
    const yaw=-.17+x*.29+scroll*.10;
    const pitch=.07-y*.22-scroll*.065;
    const lift=scroll*.085;
    target.rotation.y=MathUtils.damp(target.rotation.y,yaw,7,dt);
    target.rotation.x=MathUtils.damp(target.rotation.x,pitch,7,dt);
    target.position.y=MathUtils.damp(target.position.y,lift,7,dt);
    if(Math.abs(target.rotation.y-yaw)+Math.abs(target.rotation.x-pitch)+Math.abs(target.position.y-lift)>.0025)invalidate();
  });

  return <group ref={group} rotation={[.07,-.17,0]}>
    <mesh geometry={geometry.plate}><meshStandardMaterial color="#263f60" metalness={.56} roughness={.39}/></mesh>
    <lineSegments geometry={geometry.edges}><lineBasicMaterial color="#5ccefa" transparent opacity={.86}/></lineSegments>
    {(glyph==='check'?[geometry.mark]:glyphGeometry).map((mark,i)=><mesh key={i} position={[0,0,.238]} geometry={mark}><meshStandardMaterial color="#c8a24a" metalness={.3} roughness={.38} side={DoubleSide}/></mesh>)}
  </group>;
}

export default function ShieldScene({live,...motion}:MotionProps&{live:boolean}){
  return <SceneBoundary onUnavailable={()=>motion.onReady(false)}>
    <div className="shield-canvas" style={{opacity:live?1:0,transition:'opacity .26s ease'}}>
      <Canvas frameloop={motion.active?'demand':'never'} dpr={[1,1.25]} camera={{position:[0,0,5.9],fov:37}}
        gl={{alpha:true,powerPreference:'low-power',antialias:window.devicePixelRatio<2}}>
        <ambientLight intensity={.84}/>
        <directionalLight position={[2,3,5]} intensity={2.8} color="#fff2d1"/>
        <directionalLight position={[-4,-1,2]} intensity={1.05} color="#91acd4"/>
        <ShapeScene {...motion}/>
      </Canvas>
    </div>
  </SceneBoundary>;
}
