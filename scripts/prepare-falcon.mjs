// Re-rig the supplied static photogrammetry asset and package it for the web.
import fs from 'node:fs/promises';
import sharp from 'sharp';
import draco3d from 'draco3d';

const input=process.argv[2];
if(!input)throw Error('Usage: node scripts/prepare-falcon.mjs original.glb');
const raw=await fs.readFile(input),length=raw.readUInt32LE(12);
const src=JSON.parse(raw.subarray(20,20+length)),bin=raw.subarray(28+length);
const d=await draco3d.createEncoderModule({});
const g={asset:{version:'2.0',extras:{...src.asset.extras,alterations:'Wing rig and flight cycle added; geometry normalized; textures re-encoded for web.'}},extensionsUsed:['KHR_draco_mesh_compression','EXT_texture_webp'],extensionsRequired:['KHR_draco_mesh_compression','EXT_texture_webp'],scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Peregrine',children:[1,2,3]},{name:'Body',children:[4,6,8,9,10]},{name:'Falcon A',mesh:0,skin:0},{name:'Falcon B',mesh:1,skin:0}],accessors:[],bufferViews:[],buffers:[],images:[],textures:[],meshes:[],materials:[],skins:[],animations:[]};
let size=0;const blocks=[];
function view(data){
  const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength),n=g.bufferViews.length;
  g.bufferViews.push({buffer:0,byteOffset:size,byteLength:b.length});
  const padding=Buffer.alloc((4-b.length%4)%4);blocks.push(b,padding);size+=b.length+padding.length;return n;
}
function accessor(data,componentType,type,count,meta={},embed=true){
  const n=g.accessors.length;g.accessors.push({...embed?{bufferView:view(data)}:{},componentType,type,count,...meta});return n;
}
function bytes(i){const v=src.bufferViews[i];return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);}
function read(i){
  const a=src.accessors[i],v=src.bufferViews[a.bufferView],dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type], T={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const result=new T(a.count*dims),step=T.BYTES_PER_ELEMENT,stride=v.byteStride??step*dims,b=bytes(a.bufferView),offset=a.byteOffset??0;
  for(let n=0;n<a.count;n++)for(let k=0;k<dims;k++){const at=offset+n*stride+k*step;result[n*dims+k]=a.componentType===5126?b.readFloatLE(at):a.componentType===5125?b.readUInt32LE(at):b.readUInt16LE(at);}
  return result;
}
const mat=src.materials[0], map=mat.pbrMetallicRoughness;
const slots=[map.baseColorTexture,map.metallicRoughnessTexture,mat.emissiveTexture,mat.normalTexture];
for(let i=0;i<slots.length;i++){
  const image=src.images[src.textures[slots[i].index].source];
  const p=sharp(bytes(image.bufferView)).resize({width:i===0?1536:1024,withoutEnlargement:true});
  const data=await p.webp(i===0?{quality:88,alphaQuality:95}:i===3?{nearLossless:true,quality:68,effort:5}:{lossless:true,effort:4}).toBuffer();
  g.images.push({bufferView:view(data),mimeType:'image/webp'});
  g.textures.push({extensions:{EXT_texture_webp:{source:i}}});
}
g.materials.push({name:'Peregrine plumage',doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0,texCoord:0},metallicRoughnessTexture:{index:1,texCoord:1},metallicFactor:.06,roughnessFactor:.92},normalTexture:{index:3,texCoord:3,scale:.64},emissiveTexture:{index:2,texCoord:2},emissiveFactor:[.16,.16,.16]});
const smooth=(lo,hi,x)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
const pivots=[[0,0,0],[.095,.035,.015],[.28,.048,.008],[-.095,.035,.015],[-.28,.048,.008],[0,.005,-.119],[.034,-.077,-.074],[-.034,-.077,-.074],[.033,-.145,-.088],[-.033,-.145,-.088]];
g.nodes.push({name:'Right shoulder',translation:pivots[1],children:[5]},{name:'Right wrist',translation:pivots[2].map((x,i)=>x-pivots[1][i])},{name:'Left shoulder',translation:pivots[3],children:[7]},{name:'Left wrist',translation:pivots[4].map((x,i)=>x-pivots[3][i])},{name:'Tail',translation:pivots[5]},{name:'Right shank',translation:pivots[6],children:[11]},
  {name:'Left shank',translation:pivots[7],children:[12]},
  {name:'Right ankle',translation:pivots[8].map((v,i)=>v-pivots[6][i])},
  {name:'Left ankle',translation:pivots[9].map((v,i)=>v-pivots[7][i])});
const inverse=new Float32Array(pivots.length*16);
pivots.forEach(([x,y,z],i)=>{inverse.set([1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1],i*16);});
g.skins.push({name:'Peregrine flight rig',skeleton:1,joints:[1,4,5,6,7,8,9,10,11,12],inverseBindMatrices:accessor(inverse,5126,'MAT4',pivots.length)});

for(const mesh of src.meshes){
  const p=mesh.primitives[0], a=p.attributes, pos=read(a.POSITION),n=pos.length/3,indices=read(p.indices);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity], joints=new Uint16Array(4*n),weights=new Float32Array(4*n);
  for(let i=0;i<n;i++){
    const xyz=[(pos[3*i]-8188)/16383,(pos[3*i+1]-3010)/16383,(pos[3*i+2]-4460)/16383];
    xyz.forEach((x,k)=>{pos[3*i+k]=x;min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);});
    const [x,y,z]=xyz,w=smooth(.057,.145,Math.abs(x)),o=smooth(.205,.36,Math.abs(x)),tail=(1-w)*.91*(1-smooth(-.22,-.104,z));
    // Foot influence affects only the trailing talons, not the belly or tail.
    const foot=mesh===src.meshes[1]?(1-smooth(-.124,-.080,y))*smooth(-.122,-.107,z)*(1-smooth(-.040,-.025,z))*smooth(.010,.018,Math.abs(x)):0;
    if(foot>0){
      const toes=1-smooth(-.154,-.137,y);
      joints.set([0,x>=0?6:7,x>=0?8:9,0],i*4);
      weights.set([1-foot,foot*(1-toes),foot*toes,0],i*4);
    }
    else {joints.set([0,x>=0?1:3,x>=0?2:4,5],i*4);weights.set([1-w-tail,w*(1-o),w*o,tail],i*4);}
  }
  const builder=new d.MeshBuilder(), dm=new d.Mesh(), encoder=new d.Encoder(), out=new d.DracoInt8Array(), attrs={},ids={};
  builder.AddFacesToMesh(dm,indices.length/3,new Uint32Array(indices));
  function attribute(k, values, semantic,dim, type=5126, meta={}){
    const id=type===5123?builder.AddUInt16Attribute(dm,semantic,n,dim,values):builder.AddFloatAttributeToMesh(dm,semantic,n,dim,values);
    if(id<0)throw Error('Invalid Draco attribute '+k);ids[k]=id;attrs[k]=accessor(values,type,'VEC'+dim,n,meta,false);
  }
  attribute('POSITION',pos,d.POSITION,3,5126,{min,max});attribute('NORMAL',read(a.NORMAL),d.NORMAL,3);
  // Sketchfab stores its UV atlas in a narrow [0, 1/16] range with a per-map transform.
  const uvBySlot=slots.map((slot)=>{
    const uv=read(a['TEXCOORD_'+(slot.texCoord??0)]),transform=slot.extensions?.KHR_texture_transform;
    if(transform)for(let i=0;i<uv.length;i++)uv[i]=uv[i]*(transform.scale?.[i%2]??1)+(transform.offset?.[i%2]??0);
    return uv;
  });
  const shared=uvBySlot.every(uv=>uv.every((v,i)=>Math.abs(v-uvBySlot[0][i])<1e-7));
  if(shared){
    attribute('TEXCOORD_0',uvBySlot[0],d.TEX_COORD,2);
    const m=g.materials[0];
    for(const tex of [m.pbrMetallicRoughness.baseColorTexture,m.pbrMetallicRoughness.metallicRoughnessTexture,m.emissiveTexture,m.normalTexture])tex.texCoord=0;
  }else for(let i=0;i<4;i++)attribute('TEXCOORD_'+i,uvBySlot[i],d.TEX_COORD,2);
  attribute('JOINTS_0',joints,d.GENERIC,4,5123);attribute('WEIGHTS_0',weights,d.GENERIC,4);
  encoder.SetEncodingMethod(d.MESH_EDGEBREAKER_ENCODING);
  encoder.SetSpeedOptions(6,6);encoder.SetAttributeQuantization(d.POSITION,14);encoder.SetAttributeQuantization(d.NORMAL,10);encoder.SetAttributeQuantization(d.TEX_COORD,14);
  const count=encoder.EncodeMeshToDracoBuffer(dm,out);if(count<=0)throw Error('Draco failed');
  const compressed=new Uint8Array(count);for(let i=0;i<count;i++)compressed[i]=out.GetValue(i);
  g.meshes.push({primitives:[{attributes:attrs,indices:accessor(indices,indices.BYTES_PER_ELEMENT===2?5123:5125,'SCALAR',indices.length,{},false),material:0,extensions:{KHR_draco_mesh_compression:{bufferView:view(compressed),attributes:ids}}}]});
  [builder,dm,encoder,out].forEach(v=>d.destroy(v));
}
const frames=32,times=Float32Array.from({length:frames+1},(_,i)=>i/frames*.72), time=accessor(times,5126,'SCALAR',times.length,{min:[0],max:[times.at(-1)]});
const anim={name:'Peregrine Wingbeat',samplers:[],channels:[]};
const beat=[.14,.73,.95,.64,.06,-.67,-.83,-.42,.14], fold=[-.06,-.18,-.24,-.08,.12,.235,.17,.035,-.06];
const sample=(arr,phase)=>{const t=((phase%1)+1)%1*(arr.length-1),i=Math.floor(t),f=t-i;const a=arr[(i+arr.length-2)%(arr.length-1)],b=arr[i],c=arr[i+1],e=arr[(i+2)%(arr.length-1)];return .5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-e)*f*f+(-a+3*b-3*c+e)*f*f*f);};
function rotation(x,y,z){const c1=Math.cos(x/2),c2=Math.cos(y/2),c3=Math.cos(z/2),s1=Math.sin(x/2),s2=Math.sin(y/2),s3=Math.sin(z/2);return [s1*c2*c3+c1*s2*s3,c1*s2*c3-s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3];}
for(const n of [4,5,6,7,8,9,10,11,12]){
  const e=new Float32Array((frames+1)*4);
  for(let i=0;i<=frames;i++){const t=i/frames,sign=n<6?1:-1,outer=n===5||n===7;
    const qs=n>=9?rotation(0,0,0):n===8?rotation(.085*Math.sin(2*Math.PI*t-.45),0,0):rotation(.036*Math.cos(t*2*Math.PI),sign*sample(fold,t)*(outer?.7:1),sign*(outer?.39*sample(beat,t-.067)+.045:sample(beat,t)));
    e.set(qs,i*4);
  }
  anim.channels.push({sampler:anim.samplers.length,target:{node:n,path:'rotation'}});anim.samplers.push({input:time,output:accessor(e,5126,'VEC4',frames+1),interpolation:'LINEAR'});
}
g.animations.push(anim);g.buffers.push({byteLength:size});
const json=Buffer.from(JSON.stringify(g)), pad=Buffer.alloc((4-json.length%4)%4,0x20);
const head=Buffer.alloc(20),tail=Buffer.alloc(8);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+pad.length+size,8);head.writeUInt32LE(json.length+pad.length,12);head.write('JSON',16);tail.writeUInt32LE(size);tail.write('BIN\0',4);
await fs.writeFile('public/falcon/peregrine.glb',Buffer.concat([head,json,pad,tail,...blocks]));
console.log('Rigged Falcon:',(size/1048576).toFixed(2),'MiB (Draco + WebP)');
