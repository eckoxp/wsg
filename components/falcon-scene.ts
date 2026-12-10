import * as THREE from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {gsap} from 'gsap';

interface Opening {layer:HTMLDivElement;anchor:HTMLElement;portrait:HTMLImageElement;signal:AbortSignal;ready:()=>void;done:()=>void;fail:()=>void}
const clamp=THREE.MathUtils.clamp;
const smooth=THREE.MathUtils.smoothstep;
const mix=THREE.MathUtils.lerp;
const BEAT={leave:.74,flare:5.58,touch:6.37,morph:7.25,seal:7.38,end:8.12};

function flightProgress(t:number){
  const x=clamp((t-BEAT.leave)/(BEAT.touch-BEAT.leave),0,1), edge=.17;
  // Integrated cosine ramps give smooth acceleration/braking; the two turns
  // share steady arc-length velocity in between.
  if(x<edge)return (x*.5-edge*Math.sin(Math.PI*x/edge)/(2*Math.PI))/(1-edge);
  if(x>1-edge){const tail=1-x;return 1-(tail*.5-edge*Math.sin(Math.PI*tail/edge)/(2*Math.PI))/(1-edge);}
  return (x-edge*.5)/(1-edge);
}
function wingClock(t:number){
  const brake=BEAT.flare-.32,duration=BEAT.touch-brake;
  if(t<=brake)return t;
  const p=clamp((t-brake)/duration,0,1);
  // Integrate a smooth 1 → 0 cadence. The wingbeat never rewinds or cuts off.
  return brake+duration*(p-p*p*p+.5*p*p*p*p);
}
const frame=(signal:AbortSignal)=>new Promise<void>(resolve=>{
  if(signal.aborted){resolve();return;}
  const end=()=>{signal.removeEventListener('abort',end);cancelAnimationFrame(id);resolve();};
  const id=requestAnimationFrame(end);signal.addEventListener('abort',end,{once:true});
});

export async function startFalconOpening({layer,anchor,portrait,signal,ready,done,fail}:Opening){
  if(signal.aborted)return;
  const scrim=layer.querySelector<HTMLElement>('[data-falcon-scrim]');
  const wordmark=layer.querySelector<HTMLImageElement>('[data-falcon-wordmark]');
  const seal=layer.querySelector<HTMLImageElement>('[data-falcon-seal]');
  const surface=layer.querySelector<HTMLElement>('[data-falcon-canvas]');
  if(!scrim||!wordmark||!seal||!surface){fail();return;}
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:window.innerWidth>680,depth:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
  if(!context){fail();return;}
  let renderer:THREE.WebGLRenderer|undefined, tl:gsap.core.Timeline|undefined, model:GLTF|undefined;
  const draco=new DRACOLoader().setDecoderPath('/falcon/').setWorkerLimit(1);
  const disposables:Array<{dispose:()=>void}>=[];
  let released=false;
  function disposeModel(){
    model?.scene.traverse(item=>{
      if(!(item instanceof THREE.Mesh))return;
      item.geometry.dispose();
      for(const mat of Array.isArray(item.material)?item.material:[item.material]){
        for(const value of Object.values(mat))if(value instanceof THREE.Texture)value.dispose();
        mat.dispose();
      }
      if(item instanceof THREE.SkinnedMesh)item.skeleton.dispose();
    });
  }
  function release(){
    if(released)return;released=true;
    delete layer.dataset.falconPhase;
    tl?.kill();canvas.removeEventListener('webglcontextlost',onLost);canvas.remove();
    window.removeEventListener('resize',onResize);
    draco.dispose();disposeModel();disposables.forEach(obj=>obj.dispose());
    renderer?.dispose();renderer?.forceContextLoss();
  }
  function onLost(event:Event){event.preventDefault();fail();}
  const camera=new THREE.PerspectiveCamera(33,1,.05,70);
  camera.position.z=8;
  let width=window.innerWidth,height=window.innerHeight, mobile=width<700;
  const scene=new THREE.Scene(), rig=new THREE.Group();
  const point=new THREE.Vector3(),maskCenter=new THREE.Vector3();
  const path=new THREE.CurvePath<THREE.Vector3>();
  const clock={time:0};
  let render=()=>{};
  function world(x:number,y:number,z:number,target=new THREE.Vector3()){
    const h=(camera.position.z-z)*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    return target.set((x/width*2-1)*h*camera.aspect,(1-y/height*2)*h,z);
  }
  const landing=()=>{const b=anchor.getBoundingClientRect();return {x:b.left+b.width*.5,y:b.top+b.height*.5,w:b.width,h:b.height};};
  const title=document.getElementById('landing-title');
  function measurePath(){
    const end=landing(), cx=width*.5, cy=height*.5;
    const rect=portrait.getBoundingClientRect();
    const shoulder=clamp(rect.top+rect.height*.23,height*.43,height*.62);
    const head=title?.getBoundingClientRect();
    const upper=clamp((head?.top??height*.20)-(mobile?13:22),mobile?79:92,height*.26);
    const textSide=clamp((head?.bottom??height*.3)+height*.027,upper+46,shoulder-12);
    const outer=width*(mobile?.35:.395),inner=Math.min(width*(mobile?.305:.275),365);
    const rise=Math.min(height*.115,100),fall=Math.min(height*.145,128);
    const knots=[
      world(cx,cy,.84),
      world(cx+outer*.34,textSide+44,2.64),
      world(cx+outer,textSide,1.16),
      world(cx+outer*.12,upper,-1.65),  // high, wide loop over the title
      world(cx-outer,textSide-3,-.26),
      world(cx-outer*.58,shoulder+rise*.60,1.90),
      world(cx+inner,shoulder+rise*.36,1.16),
      world(cx+inner*.27,shoulder-rise*.63,-2.02), // lower loop behind the guards
      world(cx-inner,shoulder+rise*.17,-.52),
      world(cx-inner*.43,Math.min(end.y-106,shoulder+fall),.83),
      world(end.x,end.y+3,2.52),
    ];
    // Shared end tangents keep all Bézier joins smooth, including front/back passes.
    const handles=knots.map((p,i)=>{
      const a=knots[Math.max(0,i-1)],b=knots[Math.min(knots.length-1,i+1)];
      return b.clone().sub(a).multiplyScalar(i===0||i===knots.length-1?.26:.165);
    });
    // Final approach is a single descending arc. The two inner controls keep
    // progressing inward and closer to the camera, so there is no overshoot.
    const final=knots.length-1,approach=knots[final-1],touchdown=knots[final];
    const lead=world(end.x-inner*.24,end.y-67,1.40);
    const settle=world(end.x-inner*.073,end.y-21,2.12);
    handles[final-1]=lead.sub(approach);handles[final]=touchdown.clone().sub(settle);
    path.curves.length=0;path.updateArcLengths();
    for(let i=0;i<knots.length-1;i++){
      const a=knots[i],b=knots[i+1];
      path.add(new THREE.CubicBezierCurve3(a,a.clone().add(handles[i]),b.clone().sub(handles[i+1]),b));
    }
  }
  function onResize(){
    width=window.innerWidth;height=window.innerHeight;mobile=width<700;
    camera.aspect=width/height;camera.updateProjectionMatrix();
    renderer?.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.25:1.55));
    renderer?.setSize(width,height,false);measurePath();render();
  }
  signal.addEventListener('abort',release,{once:true});
  canvas.addEventListener('webglcontextlost',onLost);
  try{
    renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:!mobile,powerPreference:'low-power'});
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.3;
    renderer.setClearColor(0x000000,0);
    surface.append(canvas);
    const fetchModel=fetch('/falcon/peregrine.glb?rig=ankles',{signal,cache:'force-cache'}).then(async r=>{
      if(!r.ok)throw Error('Falcon asset unavailable');
      const bytes=await r.arrayBuffer();
      if(signal.aborted)throw new DOMException('Opening cancelled','AbortError');
      draco.preload();
      return new GLTFLoader().setDRACOLoader(draco).parseAsync(bytes,'/falcon/').then(g=>{
        model=g;if(signal.aborted)disposeModel();return g;
      });
    });
    // Use the exact responsive portrait image already fetched by Next, not a second full-size image.
    const guardReady=portrait.decode().catch(()=>null);
    const guardBitmap=guardReady.then(async()=>{
      if(signal.aborted||!portrait.complete||!portrait.naturalWidth||!('createImageBitmap' in window))return null;
      try{return await createImageBitmap(portrait,{imageOrientation:'flipY'});}catch{return null;}
    });
    const [g,maskBitmap]=await Promise.all([fetchModel,guardBitmap,wordmark.decode(),seal.decode()]);
    if(maskBitmap){
      if(signal.aborted)maskBitmap.close();
      else disposables.push({dispose:()=>maskBitmap.close()});
    }
    if(signal.aborted)return;
    if(!g.animations.length)throw Error('Wingbeat animation missing');
    scene.add(rig);rig.add(g.scene);
    const fill=new THREE.HemisphereLight(0xd7e7ff,0x634123,2.15);
    const key=new THREE.DirectionalLight(0xffe3bc,2.6);
    key.position.set(-3,5,6);
    const rim=new THREE.DirectionalLight(0xf6bf65,2.85);rim.position.set(4,2,-5);
    const bounce=new THREE.DirectionalLight(0x9cbcff,1.0);bounce.position.set(3,-2,7);
    scene.add(fill,key,rim,bounce);
    const materials=new Set<THREE.MeshStandardMaterial>();
    const morph={value:0};
    let joints:THREE.Bone[]=[];
    const soleContacts:Array<{mesh:THREE.SkinnedMesh;vertex:number;y:number}[]>=[[],[]];
    g.scene.traverse(o=>{
      if(o instanceof THREE.SkinnedMesh){
        o.frustumCulled=false;
        if(!joints.length)joints=o.skeleton.bones;
        const a=o.geometry.attributes;
        if(a.skinIndex&&a.skinWeight&&a.position){
          for(let i=0;i<a.position.count;i++){
            const y=a.position.getY(i);
            if(y>-.151)continue;
            for(let j=0;j<4;j++){
              const joint=a.skinIndex.getComponent(i,j);
              if((joint===8||joint===9)&&a.skinWeight.getComponent(i,j)>.87){
                soleContacts[joint-8].push({mesh:o,vertex:i,y});break;
              }
            }
          }
        }
        const m=o.material as THREE.MeshStandardMaterial;
        m.transparent=true;
        m.depthWrite=true;
        m.forceSinglePass=true;
        m.onBeforeCompile=shader=>{
          shader.uniforms.brandMorph=morph;
          shader.fragmentShader='uniform float brandMorph;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            float sheen = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.9);
            float shade = .36 + max(0.,dot(normal,normalize(vec3(-.35,.69,.52))))*.69;
            vec3 brand = vec3(.89,.50,.15)*shade + vec3(.96,.69,.29)*sheen*.43;
            outgoingLight = mix(outgoingLight,brand,brandMorph);
            #include <opaque_fragment>
          `);
        };
        materials.add(m);
      }
    });
    soleContacts.forEach((points,i)=>{soleContacts[i]=points.sort((a,b)=>a.y-b.y).slice(0,90);});
    const mixer=new THREE.AnimationMixer(g.scene);
    const wing=mixer.clipAction(g.animations[0]).play();
    disposables.push({dispose:()=>{mixer.stopAllAction();mixer.uncacheRoot(g.scene);}});

    const maskTex=new THREE.Texture(maskBitmap??portrait);
    maskTex.flipY=!maskBitmap;
    maskTex.needsUpdate=portrait.complete&&portrait.naturalWidth>0;
    const maskGeo=new THREE.PlaneGeometry(1,1);
    const maskMat=new THREE.ShaderMaterial({
      uniforms:{portrait:{value:maskTex}},
      vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 tex; uniform sampler2D portrait; void main(){if(texture2D(portrait,tex).a*smoothstep(0.035,0.28,tex.y)<0.43) discard; gl_FragColor=vec4(0.);}',
      colorWrite:false,depthWrite:true, depthTest:true,side:THREE.DoubleSide,
    });
    const perchShadowMat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:false,
      uniforms:{strength:{value:0}},
      vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 tex;uniform float strength;void main(){vec2 p=(tex-.5)*2.;float a=exp(-4.7*dot(p,p))*max(0.,1.-length(p));gl_FragColor=vec4(.14,.18,.24,a*strength);}',
    });
    const perchShadow=new THREE.Mesh(maskGeo,perchShadowMat);
    scene.add(perchShadow);disposables.push(perchShadowMat);
    const occluder=new THREE.Mesh(maskGeo,maskMat);occluder.renderOrder=-5;
    scene.add(occluder);disposables.push(maskTex,maskGeo,maskMat);
    const particles=mobile?44:76, sparksGeo=new THREE.BufferGeometry();
    const sparkData=new Float32Array(particles*3);
    const seeds=Array.from({length:particles},(_,i)=>{const a=i*2.399963, r=.43+((i*317)%101)/177;return new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,((i*673)%97)/95-.5);});
    sparksGeo.setAttribute('position',new THREE.BufferAttribute(sparkData,3).setUsage(THREE.DynamicDrawUsage));
    const sparksMat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{energy:{value:0},dpr:{value:1}},
      vertexShader:'uniform float dpr; void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(20./-p.z,1.3,4.)*dpr;}',
      fragmentShader:'uniform float energy; void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.);gl_FragColor=vec4(1.,.71,.31,a*energy);}',
    });
    const sparks=new THREE.Points(sparksGeo,sparksMat);sparks.frustumCulled=false;sparks.renderOrder=3;
    scene.add(sparks);disposables.push(sparksGeo,sparksMat);
    const center=new THREE.Vector3(), previous=new THREE.Vector3(), next=new THREE.Vector3();
    const forward=new THREE.Vector3(), incoming=new THREE.Vector3(), outgoing=new THREE.Vector3();
    const bend=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
    const heading=new THREE.Matrix4(), rollAxis=new THREE.Vector3(0,0,1), zero=new THREE.Vector3();
    const pose=(x:number,y:number,z:number)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
    // Sweep each wing towards the tail, then roll the feather plane against
    // the flank. Yaw alone leaves the broad plume splayed sideways.
    const parked=[pose(0,0,0),pose(-1.15,1.71,-.11),pose(-.08,.10,.03),
      pose(-1.15,-1.71,.11),pose(-.08,-.10,-.03),pose(.59,0,0),pose(.47,0,-.012),pose(.47,0,.012),pose(-.71,.04,0),pose(-.71,-.04,0)];
    const wingRoots=[joints[1]?.position.clone(),joints[3]?.position.clone()];
    const legRoots=[joints[6]?.position.clone(),joints[7]?.position.clone()];
    const brake=[pose(0,0,0),pose(-.12,.20,.49),pose(.03,.31,.30),
      pose(-.12,-.20,-.49),pose(.03,-.31,-.30),pose(.23,0,0),pose(.44,0,0),pose(.44,0,0),pose(-.21,0,0),pose(-.21,0,0)];
    const standing=pose(-.68,.57,-.02);
    const crouch=pose(-.54,.47,.012);
    const stance=new THREE.Quaternion();
    const ankleRoots=[joints[8]?.position.clone(),joints[9]?.position.clone()];
    const toeWorld=new THREE.Vector3(),toeScreen=new THREE.Vector3();
    const shift=new THREE.Vector3(),localBase=new THREE.Vector3(),inverseParent=new THREE.Matrix4();
    const footScreen=[{x:0,y:0,z:0},{x:0,y:0,z:0}];

    const rect=wordmark.getBoundingClientRect();
    const crestW=rect.width*.335,crestH=crestW*184.45/163.51;
    const fromX=rect.right-crestW*.53,fromY=rect.top+rect.height*.50;
    const screenX=window.innerWidth*.5,screenY=window.innerHeight*.5;
    gsap.set(seal,{x:fromX-crestW/2,y:fromY-crestH/2,width:crestW,opacity:0});
    function draw(){
      const t=clock.time;
      const phase=t<BEAT.leave?"launch":t<BEAT.flare?"flight":t<BEAT.touch+.29?"touchdown":t<BEAT.morph?"perched":"seal";
      if(layer.dataset.falconPhase!==phase)layer.dataset.falconPhase=phase;
      const u=flightProgress(t),mark=landing();
      const flare=smooth(t,BEAT.flare,BEAT.touch-.10);
      const folded=smooth(t,BEAT.touch-.19,BEAT.touch+.30);
      const settle=smooth(t,BEAT.touch,BEAT.touch+.29);
      const flash=smooth(t,BEAT.morph,BEAT.morph+.42);
      const perchFocus=smooth(t,BEAT.flare+.16,BEAT.touch+.22);
      const perchScale=mix(1,mobile?2.05:2.16,perchFocus);
      path.getPoint(u,point);
      path.getPoint(Math.max(0,u-.013),previous);path.getPoint(Math.min(1,u+.013),next);
      forward.subVectors(next,previous).normalize();
      incoming.subVectors(point,previous).normalize();outgoing.subVectors(next,point).normalize();
      bend.crossVectors(incoming,outgoing);
      const landingBlend=smooth(u,.88,1);
      // The falcon's beak points along its local +Z. Pitch follows the tangent;
      // banking follows signed curvature, without moving its screen trajectory.
      forward.y=clamp(forward.y,-.62,.54);forward.normalize();
      heading.lookAt(forward,zero,up);rig.quaternion.setFromRotationMatrix(heading);
      const bank=clamp(-bend.y*2.6-bend.z*.48,-.62,.62)*(1-landingBlend);
      rig.rotateOnAxis(rollAxis,bank+.055*Math.sin(t*7.8)*(1-landingBlend));
      stance.slerpQuaternions(crouch,standing,settle);
      rig.quaternion.slerp(stance,flare*landingBlend);
      rig.position.copy(point);
      const projectedScale=(camera.position.z-point.z)*2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/height;
      const span=Math.min(width*(mobile?.70:.40),height*.60,510);
      const entry=mix(.24,1,smooth(u,0,.065));
      const depthScale=mix(.69,1.01,smooth(point.z,-2.25,2.6));
      const size=mix(span*entry*depthScale,mark.w*2.02,smooth(u,.90,1));
      const perchBob=settle*(1-folded)*3 + folded*Math.sin((t-BEAT.touch)*5.5)*.55;
      // Enlarge upwards from the perch, then return to the unchanged emblem footprint.
      rig.position.y+=projectedScale*(perchBob+(flare*.13+(perchScale-1)*.285+settle*.02)*(1-flash)*mark.h);
      rig.scale.setScalar(projectedScale*mix(size*perchScale,mark.w*1.39,flash));
      rig.visible=t>=.72&&t<BEAT.morph+.55;
      const alpha=smooth(t,.72,1.12)*(1-smooth(t,BEAT.morph+.09,BEAT.morph+.53));
      const asGold=(1-smooth(t,.91,1.52))*.92+flash*.94;
      morph.value=asGold;
      bounce.intensity=1+.36*perchFocus*(1-flash);
      materials.forEach(m=>{
        m.opacity=alpha;m.color.setRGB(1,.995-asGold*.23,.98-asGold*.47);
        m.emissive.setRGB(.13+asGold*.84,.12+asGold*.40,.11+asGold*.085);m.emissiveIntensity=.83+asGold*1.15;
      });
      // Use the embedded clip; ease into a glide and slow the wingbeat into the landing.
      const flying=wingClock(t);
      wing.time=(Math.max(0,flying-.71)*1.28-.39*smooth(t,1.8,2.51)-.40*smooth(t,3.0,3.7)-.37*smooth(t,4.25,4.96)+.045)%g.animations[0].duration;
      mixer.update(0);
      for(let i=1;i<Math.min(joints.length,parked.length);i++){
        joints[i].quaternion.slerp(brake[i],flare*(1-folded)).slerp(parked[i],folded);
      }
      wingRoots.forEach((base,index)=>{
        if(!base)return;
        const shoulder=joints[index===0?1:3];
        shoulder.position.copy(base);
        shoulder.position.x-=Math.sign(base.x)*.035*folded;
        shoulder.position.y-=.019*folded;
        shoulder.position.z+=.032*folded;
        // Closed primaries stack over each other instead of keeping the
        // full chord of an open wing from the supplied flight scan.
        shoulder.scale.set(mix(1,.66,folded),1,mix(1,.30,folded));
      });
      // Extend both shanks under the body as weight transfers onto the feet.
      // The toes keep their natural talon shape.
      legRoots.forEach((base,index)=>{
        if(!base)return;
        const leg=joints[6+index];
        leg.position.copy(base);
        leg.position.x+=Math.sign(base.x)*.003*settle;
        leg.position.z+=.007*settle;
        leg.scale.set(1,mix(1,1.08,settle),1);
      });
      const ground=mark.y+mark.h*.385,lock=settle*(1-flash);
      let shadowX=mark.x;
      ankleRoots.forEach((base,i)=>{if(base)joints[8+i].position.copy(base);});
      if(lock>0&&soleContacts.every(points=>points.length)){
        // Plant against the lowest actual toe vertices, not an assumed joint
        // origin. The farther foot gets a small independent correction.
        rig.updateMatrixWorld(true);
        soleContacts.forEach((points,i)=>{
          const contact=footScreen[i];contact.y=-Infinity;
          for(const {mesh,vertex} of points){
            mesh.getVertexPosition(vertex,toeWorld).applyMatrix4(mesh.matrixWorld);
            toeScreen.copy(toeWorld).project(camera);
            const y=(1-toeScreen.y)*height*.5;
            if(y>contact.y){contact.x=(1+toeScreen.x)*width*.5;contact.y=y;contact.z=toeWorld.z;}
          }
        });
        const y=(footScreen[0].y+footScreen[1].y)*.5;
        rig.position.y+=projectedScale*(y-ground)*lock;
        footScreen.forEach((contact,i)=>{
          const ankle=joints[8+i], parent=ankle.parent;
          if(!parent)return;
          const worldPixel=(camera.position.z-contact.z)*2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/height;
          inverseParent.copy(parent.matrixWorld).invert();
          localBase.set(0,0,0).applyMatrix4(inverseParent);
          shift.set(0,clamp(contact.y-y,-10,10)*worldPixel*lock,0).applyMatrix4(inverseParent).sub(localBase);
          ankle.position.add(shift);
        });
        shadowX=mix(mark.x,(footScreen[0].x+footScreen[1].x)*.5,lock);
      }
      perchShadow.visible=t>BEAT.touch-.52&&t<BEAT.morph+.46;
      if(perchShadow.visible){
        world(shadowX,ground+1,2.19,perchShadow.position);
        perchShadow.scale.set(projectedScale*mark.w*.89*perchScale,projectedScale*mark.h*.133,1);
        perchShadowMat.uniforms.strength.value=.44*smooth(t,BEAT.touch-.48,BEAT.touch)*(1-flash);
      }
      const photo=portrait.getBoundingClientRect();
      occluder.visible=t>1.45&&photo.width>1&&portrait.naturalWidth>0;
      if(occluder.visible){
        world(photo.left+photo.width*.5,photo.top+photo.height*.5,0,maskCenter);occluder.position.copy(maskCenter);
        const h=camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*2/height;
        occluder.scale.set(photo.width*h,photo.height*h,1);
      }
      const out=smooth(t,.69,1.46), into=smooth(t,BEAT.morph,BEAT.morph+.56);
      const burst=(1-out)*smooth(t,.57,.79),end=(1-smooth(t,BEAT.morph+.43,BEAT.end))*into;
      sparks.visible=burst+end>.008;
      if(sparks.visible){
        const target=landing();
        if(burst>end)world(width*.5,height*.5,1.4,center);else world(target.x,target.y,1.74,center);
        const radius=burst>end?.16+out*.95:.86-into*.62;
        const skew=burst>end?out*.44:0;
        seeds.forEach((v,i)=>{
          sparkData[i*3]=center.x+v.x*radius+skew;
          sparkData[i*3+1]=center.y+v.y*radius; sparkData[i*3+2]=center.z+v.z*radius;
        });
        sparksGeo.attributes.position.needsUpdate=true;
        sparksMat.uniforms.energy.value=(burst+end)*1.55;
        sparksMat.uniforms.dpr.value=renderer!.getPixelRatio();
      }
      renderer!.render(scene,camera);
    }
    // Cold shader compilation happens before the time line starts.
    measurePath();onResize();
    rig.position.copy(world(screenX,screenY,1));rig.scale.setScalar(1);
    occluder.visible=true;
    renderer.compile(scene,camera);
    await frame(signal);
    if(signal.aborted)return;
    ready();
    layer.dataset.falconState='playing';
    render=draw;window.addEventListener('resize',onResize,{passive:true});
    gsap.set(surface,{opacity:1});
    tl=gsap.timeline({onComplete:()=>{
      anchor.dataset.falconLanding='landed';
      gsap.set(seal,{opacity:0});
      done();
    }});
    const moveSealToAnchor=()=>{
      const a=landing();
      gsap.set(seal,{x:a.x-a.w*.5,y:a.y-a.h*.5,width:a.w});
    };
    tl.to(clock,{time:BEAT.end,duration:BEAT.end,ease:'none',onUpdate:draw},0)
      .to(wordmark,{opacity:0,duration:.42,ease:'sine.inOut'},.12)
      .to(seal,{opacity:1,duration:.31,ease:'sine.inOut'},.14)
      .to(seal,{x:screenX-crestW/2,y:screenY-crestH/2,duration:.58,ease:'power2.inOut'},.16)
      .to(seal,{opacity:0,filter:'drop-shadow(0 0 30px #ffcc68) blur(2px)',duration:.43,ease:'sine.inOut'},.7)
      .to(scrim,{opacity:0,duration:1.03,ease:'sine.inOut',onComplete:()=>{scrim.style.pointerEvents='none';}},.79)
      .call(()=>{gsap.set(seal,{filter:'drop-shadow(0 0 12px #ffd98c)'});moveSealToAnchor();},[],BEAT.seal-.02)
      .to(seal,{opacity:1,duration:.44,ease:'sine.inOut',onUpdate:moveSealToAnchor},BEAT.seal)
      .to(seal,{filter:'drop-shadow(0 0 5px #bd8e3b62)',duration:.41,ease:'power2.out'},BEAT.end-.41);
  }catch(error){
    release();
    if(!signal.aborted){console.warn('[Falcon opening] using the static mark',error);fail();}
  }
}
