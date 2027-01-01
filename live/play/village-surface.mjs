// The station's sun is fixed relative to the valley. Rasterise the static
// structures into one light-space depth field once, then let every material
// sample it. The moving train never requires a second moving-camera pass.
import * as T from 'three';
import {seeded} from './village-kit.mjs?v=2027010112';

function original(asset,key,wake){
  const img=new Image(),map=new T.Texture(img);
  map.colorSpace=T.SRGBColorSpace;
  if(key==='sky')map.wrapS=T.MirroredRepeatWrapping;
  if(['forest','rice'].includes(key))map.wrapS=map.wrapT=T.RepeatWrapping;
  img.onload=()=>{map.needsUpdate=true;wake();};
  map.addEventListener('dispose',()=>{img.onload=null;});
  img.src=asset('/art/hualien/'+key+'.webp');
  return map;
}

// Three periodic noise bands in a single sampler. The large stains and
// small grains stay fixed to each surface, including on a departing train.
function grainTexture(){
  const n=256,data=new Uint8Array(n*n*4),rand=seeded(24238);
  for(let k=0;k<3;k++){
    const steps=[8,51,256][k],grid=Float32Array.from({length:steps*steps},()=>rand());
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i*steps/n,y=j*steps/n,X=x|0,Y=y|0;
      const a=X,b=(X+1)%steps,c=Y*steps,d=(Y+1)%steps*steps;
      const tx=(x-X)**2*(3-2*(x-X)),ty=(y-Y)**2*(3-2*(y-Y));
      data[(j*n+i)*4+k]=255*((grid[a+c]*(1-tx)+grid[b+c]*tx)*(1-ty)+(grid[a+d]*(1-tx)+grid[b+d]*tx)*ty);
      data[(j*n+i)*4+3]=255;
    }
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const width=1024,height=2048,px=width/36,pz=height/76;
function depthField(){
  const data=new Uint8Array(width*height);
  const map=new T.DataTexture(data,width,height,T.RedFormat);
  const v=new T.Vector3(),matrix=new T.Matrix4();
  function point(pos,i){
    v.fromBufferAttribute(pos,i).applyMatrix4(matrix);
    return [(v.x+v.y*1.18+16)*px,(v.z+v.y*.86+38)*pz,Math.round((v.y+1)*28)];
  }
  function triangle([a,b,c],[d,e,f],[g,h,i]){
    if(Math.max(c,f,i)<31)return;
    const x0=Math.max(0,Math.ceil(Math.min(a,d,g))),x1=Math.min(width-1,Math.max(a,d,g));
    const z0=Math.max(0,Math.ceil(Math.min(b,e,h))),z1=Math.min(height-1,Math.max(b,e,h));
    const det=(d-a)*(h-b)-(g-a)*(e-b);
    if(Math.abs(det)<.0001)return;
    const u=(h-b)/det,r=(a-g)/det,w=(b-e)/det,t=(d-a)/det;
    for(let y=z0;y<=z1;y++){
      let j=(x0-a)*u+(y-b)*r,k=(x0-a)*w+(y-b)*t;
      for(let x=x0;x<=x1;x++,j+=u,k+=w){
        if(j<0||k<0||j+k>1)continue;
        const n=y*width+x;
        data[n]=Math.max(data[n],Math.round(c+j*(f-c)+k*(i-c)));
      }
    }
  }
  function bake(station){
    for(const mesh of station.children){
      if(!mesh.isInstancedMesh||mesh.material.transparent||!mesh.geometry.index)continue;
      const pos=mesh.geometry.attributes.position,index=mesh.geometry.index.array;
      const pts=new Array(pos.count);
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        const x=matrix.elements[12],y=matrix.elements[13],z=matrix.elements[14];
        if(y<0||y>7||x< -16||x>16||Math.abs(z)>42)continue;
        for(let j=0;j<pos.count;j++)pts[j]=point(pos,j);
        for(let k=0;k<index.length;k+=3)triangle(pts[index[k]],pts[index[k+1]],pts[index[k+2]]);
      }
    }
    // Filtered sprays of light through broadleaf crowns next to the fence.
    const random=seeded(1781);
    for(const [x,z,r] of [[-2.8,33,3.1],[-3.3,37,3.2],[-4.6,28,2.7],[-4.8,14,2.3],[-2.7,-23,3.1]]){
      for(let j=0;j<192;j++){
        const a=random()*Math.PI*2,d=random()**.57*r;
        const u=(x+16+d*Math.sin(a))*px,v=(z+38+d*Math.cos(a))*pz;
        for(let k=0;k<14;k++){
          const b=random()*Math.PI*2,s=random()*13;
          const ox=Math.round(u+Math.sin(b)*s),oz=Math.round(v+Math.cos(b)*s);
          if(ox<4||ox>width-5||oz<4||oz>height-5)continue;
          for(let m=-3;m<=3;m++)for(let n=-3;n<=3;n++){
            if(m*m+n*n*.62>5.4)continue;
            const at=ox+m+(oz+n)*width;
            data[at]=Math.max(data[at],157);
          }
        }
      }
    }
    map.needsUpdate=true;
  }
  return {map,bake};
}

const vertex=`
  #include <project_vertex>
  vec4 local=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    local=instanceMatrix*local;
  #endif
  siteLocal=local.xyz;
  siteWorld=(modelMatrix*local).xyz;
  siteNormal=inverseTransformDirection(transformedNormal,viewMatrix);
  siteUV=uv;
`;
const varyings=`
  varying vec3 siteLocal;
  varying vec3 siteWorld;
  varying vec3 siteNormal;
  varying vec2 siteUV;
`;
const helpers=`
  uniform sampler2D siteDepth;
  uniform sampler2D siteGrain;
  uniform sampler2D siteSky;
  uniform sampler2D siteForest;
  uniform vec4 siteLight;
  uniform vec3 siteAmbient;
  uniform vec3 siteSun;
  float sunOcclusion(vec3 p,vec3 n){
    vec3 q=p+n*.043;
    vec2 coord=(q.xz+q.y*vec2(1.18,.86)+vec2(16.,38.))/vec2(36.,76.);
    if(any(lessThan(coord,vec2(0.)))||any(greaterThan(coord,vec2(1.)))||p.y<-.9)return 0.;
    vec2 off=vec2(1./1024.,1./2048.);
    float ref=(q.y+1.063)*28./255.;
    // Five depth taps avoid a full shadow pass and soften leaf filigree.
    vec4 depth=vec4(texture2D(siteDepth,coord+off*vec2(-1.,-.38)).r,
      texture2D(siteDepth,coord+off*vec2(1.,.38)).r,
      texture2D(siteDepth,coord+off*vec2(-.38,1.)).r,
      texture2D(siteDepth,coord+off*vec2(.38,-1.)).r);
    float shade=dot(step(vec4(ref),depth),vec4(.2))+.2*step(ref,texture2D(siteDepth,coord).r);
    return shade*siteLight.x;
  }
  vec3 reflection(vec3 r,float grain){
    float u=atan(r.x,-r.z)/3.14159265+.84;
    float v=r.y+.014*(grain-.5);
    vec3 sky=texture2D(siteSky,vec2(u,clamp(v*1.11+.09,.015,.96))).rgb;
    float hills=.089+.041*sin(u*39.)+.019*sin(u*69.)+.013*(grain-.5);
    vec3 forest=texture2D(siteForest,vec2(u*14.,v*2.)).rgb*.44+vec3(.017,.038,.045);
    vec3 reflection=mix(forest,sky,smoothstep(hills-.009,hills+.009,v));
    reflection=mix(vec3(.065,.076,.059),reflection,smoothstep(-.14,.008,v));
    return reflection*siteAmbient;
  }
`;
const surface=`
  #include <color_fragment>
  vec3 n=normalize(siteNormal);
  vec3 p=siteWorld;
  vec3 eye=normalize(cameraPosition-p);
  float fresnel=pow(1.-clamp(dot(eye,n),0.,1.),3.);
  vec2 st=siteLocal.xz+vec2(.731,1.056)*siteLocal.y;
  vec3 grain=texture2D(siteGrain,st*.657).rgb-.5;
  vec3 stain=texture2D(siteGrain,st*.139+vec2(.237,.188)).rgb-.5;
  float age=dot(grain,vec3(.17,.19,.31))+dot(stain,vec3(.124,.092,.119));
  float shadow=sunOcclusion(p,n);
  float contact=mix(.51,1.,smoothstep(-.024,.315,abs(p.y)));
  #if SITE_MODE==1
    // Timber: the long axis of the instance also determines the grain.
    float warm=step(diffuseColor.b*2.7,diffuseColor.r)*step(.055,diffuseColor.r);
    float wall=1.-abs(n.y);
    vec3 grainLine=texture2D(siteGrain,siteUV*vec2(.27,3.7)).rgb-.5;
    age+=warm*dot(grainLine,vec3(.22,.17,.15));
    diffuseColor.rgb*=max(.35,1.+age);
    diffuseColor.rgb*=mix(1.,contact,wall);
    if(p.y < -.05 && p.z>-26.12 && p.z< -21.88 && p.x>-5.86 && p.x<11.95){
      float sideDist=2.-abs(p.z+24.);
      float centre=1.-smoothstep(.05,2.12,abs(p.z+24.));
      float lower=smoothstep(-4.36,-3.72,p.y);
      float lamp=.5+.5*cos(1.843*(p.x-3.05));
      float pulse=.69+.31*lamp;
      float floorOcclusion=1.-smoothstep(-4.245,-4.035,p.y);
      vec2 tileUV=vec2((p.x+.24*p.z)*2.2,(p.z+p.y)*2.25);
      float grout=max(smoothstep(.963,1.,fract(tileUV.x)),smoothstep(.955,1.,fract(tileUV.y)));
      diffuseColor.rgb*=mix(.61,1.,pulse+.16*lower);
      diffuseColor.rgb*=mix(.39,1.,lower*wall+min(1.,.33+centre)*floorOcclusion*abs(n.y));
      diffuseColor.rgb*=1.-grout*.246;
      totalEmissiveRadiance+=diffuseColor.rgb*(.17+.43*lamp*centre+.19*wall*lower);
    } else if(p.y< -1.02){
      float ramp=1.-smoothstep(-22.,-10.,p.z);
      diffuseColor.rgb*=mix(1.,.63,ramp);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.173,.158,.135)*ramp;
    }
    if(p.x< -5.97 && abs(p.z-.5)<6.61 && p.y<4.18){
      float span=1.-smoothstep(1.,6.75,abs(p.z-.5));
      float lamp=.5+.5*cos(3.206*(p.z+.069));
      float corner=1.-smoothstep(5.97,6.67,abs(p.z-.5));
      diffuseColor.rgb*=mix(.69,1.,max(corner,wall*.75));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.37,.27,.16)*(.4+.51*lamp+.39*span);
    }
  #elif SITE_MODE==2
    diffuseColor.rgb*=1.+age*.53;
    diffuseColor.rgb*=mix(.585,1.,smoothstep(-.21,.61,p.y));
    float inside=step(.27,p.x)*step(p.x,2.95)*step(p.y,2.16)*step(0.,p.y);
    float inset=1.-smoothstep(.48,1.35,abs(mod(siteLocal.z+9.,20.)-10.));
    totalEmissiveRadiance+=diffuseColor.rgb*inside*inset*vec3(.45,.34,.215)*(.56+.96*siteLight.y);
  #elif SITE_MODE==3
    diffuseColor.rgb*=1.+age*1.18;
    float edging=max(1.-smoothstep(.04,.56,abs(p.x+5.9)),1.-smoothstep(.03,.52,abs(p.x-14.)));
    diffuseColor.rgb*=1.-edging*(.31+.28*grain.x);
    float dirt=smoothstep(.19,.53,stain.x*.58+grain.x*.23+stain.y*.23+grain.y*.14);
    diffuseColor.rgb*=vec3(1.)-dirt*vec3(.37,.41,.48);
  #endif
`;
const finish=`
  #if SITE_MODE==4
    vec2 trim=abs(siteUV-.5);
    float rubber=smoothstep(.451,.504,max(trim.x,trim.y));
    float skyLine=smoothstep(.02,.95,siteUV.y);
    vec3 pane=reflect(-eye,normalize(n+vec3(.002*grain.x,.042*(siteUV.y-.36),.002*grain.y)));
    pane.y+=.104;
    vec3 valley=reflection(pane,grain.y+.5);
    float haze=smoothstep(-.26,.16,pane.y)*(1.-smoothstep(.17,.58,pane.y));
    valley=mix(valley,vec3(.22,.363,.419)*siteAmbient,.27*haze);
    vec3 inside=mix(vec3(.016,.034,.037),vec3(.034,.069,.074),skyLine)*siteAmbient;
    float vertical=smoothstep(.011,.036,abs(fract(siteUV.x*4.2)-.5));
    inside*=mix(.49,1.,vertical);
    float seats=smoothstep(.009,.039,.412-abs(fract(2.21*siteUV.x+eye.x*.342)-.5))*
      (1.-smoothstep(.226,.267,siteUV.y));
    float cab=step(23.91,siteLocal.z)+1.-step(-33.94,siteLocal.z);
    inside+=vec3(1.,.635,.264)*siteLight.y*(.15+.78*skyLine)*mix(1.,.21,cab);
    inside*=mix(1.,.17,seats*(1.-cab));
    float stripe=smoothstep(.931,.944,siteUV.y)*(1.-smoothstep(.962,.975,siteUV.y));
    inside+=vec3(1.,.91,.66)*stripe*(.07+.76*siteLight.y);
    float glassAngle=clamp(.23+.36*skyLine+.36*fresnel,.1,.94);
    outgoingLight=mix(inside,valley,glassAngle*(1.-.77*siteLight.y));
    outgoingLight+=siteAmbient*vec3(.016,.024,.031)*skyLine;
    outgoingLight*=mix(vec3(.59,.82,.89),vec3(1.,.89,.79),siteLight.y)*(1.+age*.26);
    if(p.x< -13.){
      vec3 shade=mix(vec3(.021,.041,.046),vec3(.128,.182,.194),skyLine);
      float office=step(.098,fract(siteUV.x*4.2+.24*eye.z));
      outgoingLight=mix(shade*(.67+.33*office),outgoingLight,.24);
      outgoingLight+=siteLight.y*vec3(.084,.065,.042);
    }
    outgoingLight*=1.-.72*rubber;
  #elif SITE_MODE==2
    vec3 rays=reflect(-eye,n);
    float outside=max(1.-smoothstep(.22,.39,p.x),smoothstep(2.76,2.95,p.x));
    if(abs(n.y)<.9)outside=1.;
    outgoingLight+=reflection(rays,grain.y+.5)*(.049+.20*fresnel)*outside;
    outgoingLight+=siteAmbient*(.013+.029*fresnel)*smoothstep(.65,2.6,p.y);
  #elif SITE_MODE==3
    float rain=p.x< -6.?0.:siteLight.z;
    float sheen=.12+rain*.53+grain.x*.10+stain.y*.13;
    vec3 puddle=reflection(reflect(-eye,normalize(n+.043*grain)),grain.y+.5);
    outgoingLight=mix(outgoingLight,puddle,(.046+fresnel)*sheen*.47);
    float wheel=abs(p.x-1.6);
    float front=p.z-siteLight.w;
    float trainShade=(1.-smoothstep(1.88,3.,wheel))*(1.-smoothstep(25.,26.,front))*smoothstep(-36.,-35.,front);
    outgoingLight*=1.-trainShade*.49;
    if(p.x< -6. && abs(p.z-.5)<6.53){
      float strip=1.-smoothstep(.28,3.5,abs(p.x+10.31));
      float bulb=.5+.5*cos((p.z-.52)*3.206);
      outgoingLight+=vec3(.125,.096,.063)*strip*(.52+.31*bulb);
      outgoingLight*=mix(.44,1.,smoothstep(0.,.96,min(p.x+15.,6.52-abs(p.z-.5))));
    }
  #endif
  #if SITE_MODE!=4
    float occlusion=shadow*(.48+.27*max(0.,dot(n,siteSun)));
    #if SITE_MODE==2
      occlusion*=1.-smoothstep(.27,.55,p.x)*step(p.x,2.97);
    #endif
    outgoingLight*=mix(vec3(1.),vec3(.203,.319,.498),occlusion);
  #endif
  #include <opaque_fragment>
`;

export function villageMaterials(asset,wake){
  const maps={};
  for(const name of ['sky','forest','trees','hedge','verge','rice'])maps[name]=original(asset,name,wake);
  const grain=grainTexture(),depth=depthField();
  const sun=new T.Vector3(-1.18,1,-.86).normalize(),colour=new T.Color();
  const lighting=new T.Vector4(1,0,0,0);
  function coat(mode,params={}){
    const m=new T.MeshPhongMaterial({
      shininess:mode===2?58:13,specular:mode===2?0x65584c:mode===3?0x282829:0x20201b,...params,
    });
    // Make the shared uniforms discoverable to the existing disposal walker.
    m.siteGrain=grain;m.siteDepth=depth.map;
    m.customProgramCacheKey=()=>'station-surface-'+mode;
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{
        siteGrain:{value:grain},siteDepth:{value:depth.map},
        siteSky:{value:maps.sky},siteForest:{value:maps.forest},
        siteLight:{value:lighting},siteAmbient:{value:colour},siteSun:{value:sun},
      });
      shader.vertexShader=varyings+shader.vertexShader.replace('#include <project_vertex>',vertex);
      shader.fragmentShader='#define SITE_MODE '+mode+'\n'+varyings+helpers+
        shader.fragmentShader.replace('#include <color_fragment>',surface).replace('#include <opaque_fragment>',finish);
    };
    return m;
  }
  const station=coat(1),coach=coat(2),cab=coat(2,{vertexColors:true}),glass=coat(4);
  return {maps,bake:depth.bake,station,coach,cab,glass,floor:map=>coat(3,{map}),
    update({light,weather,trainVisible=true,trainOffset=0}){
      const dark=light==='night',soft=light==='sunset',wet=weather==='rain';
      colour.setHex(dark?0x3c536e:wet?0xb2c1c8:soft?0xf6bc96:0xfffef4);
      lighting.set(dark?.28:wet?.44:1,dark?1:soft?.64:wet?.39:0,wet?1:0,trainVisible?trainOffset:999);
    }
  };
}
