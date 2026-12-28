/* 淡水、機捷與捷運導覽的戶外景觀，共用花東線的天空、山林和光色。
   物件一律沿列車里程定位，分段可見性由 render3d / metroVisibility 管理。 */
import {skyFragment, weatherGLSL, hillside} from './hualien.js?v=2026122802';

export async function prepare(){
  if(ROUTE.metro&&STATIONS.every(st=>st.underground))return null;
  const images={};
  const names=['sky','trees','forest','rice'];
  if(TS||ROUTE.metro)names.push('verge');
  await Promise.all(names.map(async name=>{
    const image=new Image();
    image.src=new URL('../art/hualien/'+name+'.webp',import.meta.url);
    await image.decode();
    images[name]=image;
  }));
  return options=>build(images,options);
}

function build(images,{T,scene,inst,tex,ribbon,skyMat,ANISO}){
  function map(image,repeat=false){
    const t=new T.Texture(image);
    if(repeat)t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
    t.anisotropy=Math.min(ANISO,4);
    t.needsUpdate=true;
    return {value:t};
  }
  const weather={
    time:{value:0},sunDir:skyMat.uniforms.sunDir,air:{value:new T.Vector3()},
    night:{value:0},rain:{value:0},sunset:{value:0},veil:{value:0}
  };
  function lighting(key,L){
    const sunrise=key==='first'||key==='dawn';
    weather.night.value=key==='night'?1:sunrise?1-dawnK():0;
    weather.sunset.value=key==='dusk'?1:key==='golden'?.46:sunrise?.66:0;
    weather.rain.value=key==='showers'?cloudCover(S.t):key==='rain'?1:key==='mist'?.7:0;
    weather.veil.value=key==='mist'?1:0;
    const rgb=L.fog[0];
    weather.air.value.set(((rgb>>16)&255)/255,((rgb>>8)&255)/255,(rgb&255)/255);
  }
  const panorama=map(images.sky,true),forest=map(images.forest,true),rice=map(images.rice,true);
  panorama.value.wrapS=T.RepeatWrapping;
  Object.assign(skyMat.uniforms,weather,{panorama});
  skyMat.fragmentShader='#define VALLEY_SKY\n'+skyFragment;
  skyMat.toneMapped=false;

  const hills=new T.ShaderMaterial({
    uniforms:{...weather,forest},side:T.DoubleSide,toneMapped:false,
    vertexShader:`varying vec3 p,n;
      void main(){
        p=position;n=normal;
        #ifdef USE_INSTANCING
          p=(instanceMatrix*vec4(position,1.)).xyz;
          mat3 basis=mat3(instanceMatrix);
          n=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'#define VALLEY_SKY\n'+hillside+`
      void main(){
        gl_FragColor=outputColor(hillColor());
        #include <encodings_fragment>
      }`
  });

  // 觀音山的三段稜線及大屯山系沿用沿線地標的位置，坡面以放射狀的支稜、溝谷分割。
  function ridges(){
    const pos=[],idx=[];
    function peak(s,lat,d,radius,height,seed){
      const f=fr(s),x=f.x+f.rx*lat+f.dx*d,z=f.z+f.rz*lat+f.dz*d;
      const n=92,m=19,first=pos.length/3;
      for(let j=0;j<=m;j++){
        const t=j/m,rad=radius*Math.pow(1-t,.75);
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n,phase=a+seed+Math.sin(5*t+seed)*.065;
          const r=rad*(1+.14*Math.sin(phase*3)+.11*Math.cos(phase*7)+.057*Math.sin(phase*14)+.034*Math.cos(phase*27));
          const h=height*(t+Math.sin(Math.PI*t)*(.075*Math.sin(phase*4)+.042*Math.cos(phase*12)+.037*(rnd(i+91*j)-.5)));
          pos.push(x+r*Math.cos(a)+radius*t*.09,h-36,z+r*Math.sin(a)+radius*t*.13);
          if(j===m)continue;
          const l=first+j*n+i,k=first+j*n+(i+1)%n;
          idx.push(l,l+n,k,k,l+n,k+n);
        }
      }
    }
    peak(3520,-3450,300,1700,640,1.3);
    peak(3520,-3260,-1300,1400,430,2.4);
    peak(3520,-3460,1500,1200,330,.6);
    peak(2400,5200,0,2600,1050,2.1);
    peak(4800,5600,-600,2200,820,3.3);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();
    scene.add(new T.Mesh(g,hills));

    // 把既有關渡大橋主跨接回兩岸。橋面在同一個里程的橫軸上，與軌道轉彎無關。
    const approaches=[];
    for(const [start,end] of [[-300,-18],[-980,-1270]]){
      const run=end-start,lat=(start+end)/2,az=Math.atan(-12/run);
      approaches.push({s:3150,lat,h:6,sx:Math.hypot(run,12)+1,sy:1.45,sz:18,c:0xbcb8af,az});
      for(const side of [-1,1]){
        approaches.push({s:3150+side*8.65,lat,h:7.07,sx:Math.hypot(run,12),sy:.82,sz:.54,c:0x9a9e96,az});
      }
      for(let i=0;i<7;i++){
        const t=(i+.5)/7,h=(1-t)*12;
        approaches.push({s:3150,lat:start+run*t,h:h*.5-.55,sx:3.1,sy:h+.68,sz:5.3,c:0x969a92});
      }
    }
    inst(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),approaches);
  }

  // 河面遠處映入天光，近岸水色轉深。擾動取樣世界座標，切換到側窗也不會跟著鏡頭游移。
  function surface(glsl){
    return new T.ShaderMaterial({
      uniforms:{...weather,panorama,forest,rice},side:T.DoubleSide,toneMapped:false,
      vertexShader:`varying vec3 p,n;
        void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:weatherGLSL+`
        uniform sampler2D panorama, forest, rice;
        varying vec3 p,n;`+glsl+`
        void main(){
          float d=length(p-cameraPosition);
          float haze=smoothstep(45.,mix(mix(1660.,730.,rain),260.,veil),d);
          gl_FragColor=outputColor(mix(lightAt(tone(d)),air,haze));
          #include <encodings_fragment>
        }`
    });
  }
  const water=surface(`
    vec3 tone(float d){
      vec3 dir=normalize(p-cameraPosition);
      vec2 q=vec2(p.x*.46+p.z*.18,p.z*1.2-p.x*.66);
      float wave=valueNoise(q*.51+vec2(time*.26,time*.84));
      float ripples=valueNoise(q*vec2(1.13,3.7)+wave+vec2(.23,-1.6)*time);
      float u=.49+atan(dir.x,-dir.z)*.63662+time*.00022;
      vec3 reflection=texture2D(panorama,vec2(u,.03-dir.y*.9+wave*.24)).rgb;
      float sun=pow(max(.0,dot(normalize(dir.xz),normalize(sunDir.xz))),6.);
      vec3 c=mix(vec3(.08,.38,.42),vec3(.22,.56,.67),smoothstep(-.32,.01,dir.y));
      c=mix(c,reflection,.12+.29*wave+.14*sun);
      float glitter=smoothstep(.76,.99,.57*ripples+.43*wave);
      return c+(1.-smoothstep(45.,290.,d))*((ripples-.55)*.085+glitter*(.32+.55*sun));
    }`);

  // 林口台地東側的茶綠坡面與西側平原。格田按地面座標接合，車窗中不會出現跟著軌道彎的田埂。
  const plateau=surface(`
    vec3 tone(float d){
      vec2 cell=mat2(.8,.6,-.6,.8)*p.xz/vec2(34.,54.);
      vec2 block=floor(cell),edge=abs(fract(cell)-.5);
      float light=hash(block),cloud=valueNoise(p.xz*.004);
      vec3 field=texture2D(rice,p.xz*.042).rgb*mix(vec3(.52,.66,.50),vec3(.99,1.,.76),light);
      float rim=smoothstep(.47,.495,max(edge.x,edge.y));
      field=mix(field,vec3(.28,.37,.20),.58*rim);
      vec3 leaves=texture2D(forest,p.xz*.011).rgb*vec3(.64,.81,.65);
      float slope=smoothstep(.008,.065,1.-abs(n.y));
      float canopy=valueNoise(p.xz*.009);
      float woodland=max(slope,smoothstep(.46,.72,canopy+cloud*.26));
      leaves=mix(leaves,leaves*vec3(.45,.68,.75)+vec3(.03,.1,.13),slope*(1.-.64*canopy));
      vec3 paint=mix(field,leaves,woodland)*(.76+.32*cloud);
      return mix(paint,vec3(.34,.44,.31),.25);
    }`);


  // 高架側牆沿里程展開。護欄頂透光，螺帽、止水縫和檢修線槽投影留在貼圖上。
  const parapet=new T.MeshLambertMaterial({map:tex(176,512,(ctx,w,h)=>{
    const shade=ctx.createLinearGradient(0,0,w,0);
    for(const [p,color] of [[0,'#58616a'],[.21,'#999f9e'],[.43,'#bec3bc'],[.89,'#dcdbcd'],[1,'#aeafa6']])shade.addColorStop(p,color);
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    for(let i=0;i<1100;i++){
      ctx.fillStyle=i%2?'#39464514':'#ffffff14';
      ctx.fillRect(rnd(i)*w,rnd(i+11)*h,1+rnd(i+41)*6,1+rnd(i+22)*2);
    }
    for(const [x,k,c] of [[16,14,'#717d7d'],[36,8,'#535d60'],[44,2,'#e3e3df'],[144,7,'#7c8886'],[151,22,'#e7e7d9']]){
      ctx.fillStyle=c;ctx.fillRect(x,0,k,h);
    }
    for(const y of [0,256]){
      ctx.fillStyle='#5e6567';ctx.fillRect(0,y,w,3);
      ctx.fillStyle='#efe7db';ctx.fillRect(0,y+3,w,1);
      for(const x of [62,126])for(const v of [28,230]){
        ctx.fillStyle='#61665f';ctx.fillRect(x,y+v,5,5);
        ctx.fillStyle='#f3edca';ctx.fillRect(x+1,y+v+1,2,2);
      }
    }
  },'tile')});

  const trees=[],grass=[],shadows=[];
  function tree(s,lat,h,size,key){
    trees.push({s,lat,h:h-.24,sx:size*(.72+.27*rnd(key+4)),sy:size,ry:rnd(key)*6,
      c:[0xe0ecce,0xcddeaf,0xa5bfab,0xfff3bf,0x94b897][Math.floor(rnd(key+37)*5)]});
    if(Math.abs(lat)<27&&(!AP||s<4390))shadows.push({s,lat:lat+size*.1,h:h+.135,sx:size*1.36,sz:size*.9});
  }
  function reeds(s,lat,h,size,key){
    grass.push({s,lat,h:h-.08,sx:size*2.5,sy:size,ry:rnd(key)*Math.PI,
      c:[0xffdb9c,0xabcf96,0xe4e59d,0xb8d58e][Math.floor(rnd(key+37)*4)]});
  }
  function leaves(list,isTree){
    if(!list.length)return;
    const m=new T.ShaderMaterial({
      uniforms:{...weather,atlas:map(isTree?images.trees:images.verge)},
      defines:isTree?{TREE:1}:{},toneMapped:false,side:T.DoubleSide,
      vertexShader:`uniform float time;
        varying vec2 coord;
        varying vec3 shade;
        varying float dist;
        void main(){
          vec3 base=instanceMatrix[3].xyz;
          vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
          vec3 p=base;
          coord=uv;
          dist=length(base-cameraPosition);
          #ifdef TREE
            float id=fract(base.x*.86+base.z*.29);
            float flip=fract(17.*id)>.5?-1.:1.;
            vec2 right=normalize(vec2(cameraPosition.z-base.z,base.x-cameraPosition.x));
            p.xz+=right*size.x*(position.x+flip*(id>.47?.035:.21));
            coord.x=flip<0.?1.-uv.x:uv.x;
            coord.x=id>.47?coord.x*.525:.526+.473*coord.x;
          #else
            p+=instanceMatrix[0].xyz*position.x;
            p.x+=uv.y*uv.y*size.y*(.084*sin(base.z*.63+time*2.4)+.041*sin(base.x-time*1.8));
          #endif
          p.y+=uv.y*size.y;
          shade=.59+.41*instanceColor;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:weatherGLSL+`
        uniform sampler2D atlas;
        varying vec2 coord;
        varying vec3 shade;
        varying float dist;
        void main(){
          vec4 plant=texture2D(atlas,coord);
          #ifdef TREE
            float fade=smoothstep(440.,660.,dist);
          #else
            float fade=smoothstep(80.,150.,dist);
          #endif
          if(plant.a<.36+.65*fade)discard;
          vec3 c=plant.rgb*shade*(.58+.45*smoothstep(.0,.43,coord.y));
          float fog=smoothstep(16.,mix(mix(1150.,660.,rain),270.,veil),dist);
          gl_FragColor=outputColor(mix(lightAt(c),air,fog));
          #include <encodings_fragment>
        }`
    });
    inst(new T.PlaneGeometry(),m,list);
  }
  function finish(){
    leaves(trees,true);leaves(grass,false);
    if(!shadows.length)return;
    const disk=tex(48,48,ctx=>{
      const g=ctx.createRadialGradient(24,24,2,24,24,24);
      g.addColorStop(0,'#0b211e99');g.addColorStop(.57,'#0b211e59');g.addColorStop(1,'#0b211e00');
      ctx.fillStyle=g;ctx.fillRect(0,0,48,48);
    });
    inst(new T.PlaneGeometry().rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:disk,transparent:true,depthWrite:false}),shadows);
  }

  function river(box,lamp,atStation){
    // 自行車道、低矮的護岸與潮間帶，特意留出能看見河水和對岸的空隙。
    const rail=new T.MeshLambertMaterial({color:0x847864});
    const path=new T.MeshBasicMaterial({color:0x414a50});
    ribbon(2620,2710,3,[[-3.8,.7],[-3.05,.7],[-3.05,.07],[7.25,.07],[7.25,.7],[8,.7]],path);
    const curb=new T.MeshLambertMaterial({color:0xb5afa3});
    ribbon(2760,5160,4,[[-13.35,.04],[-13.35,.21],[-12.94,.21],[-12.94,.08]],curb);
    for(const y of [.56,1.04])ribbon(2760,5160,4,[[-13.22,y],[-13.2,y+.082],[-13.12,y+.082]],rail);
    for(let s=2760;s<=5160;s+=4)box(s,-13.17,.63,.108,.98,.14,0x746252);
    for(let s=2770;s<=5156;s+=38){
      box(s,-13.2,2.67,.105,5,.105,0x445254);
      box(s,-12.66,5.1,1.17,.114,.13,0x445254);
      lamp(s,-12.26,4.98,.69,.095,.21,0xffe3a5);
    }
    for(let s=12;s<END;s+=2){
      if(s>2590&&s<2740||atStation(s))continue;
      const seed=13*s;
      for(const side of [-1,1]){
        const x=side<0?0:LOOP_LAT;
        reeds(s,x+side*(3.8+rnd(seed+side)*.67),.02,.72+rnd(seed)*.69,seed+side);
        if(s%6===0)box(s,x+side*3.3,.86,.079,1.72,.083,0x495e58);
      }
      if(s<2700){
        if(rnd(seed+4)>.74){
          const lat=s>1770?-26-rnd(seed+5)*19:-11-rnd(seed+5)*6;
          tree(s,lat,.05,4+rnd(seed+2)*6,seed);
        }
        if(s>1770)reeds(s,-8-rnd(seed+12)*12,.04,1.12+rnd(seed+33),seed);
      }else{
        if(rnd(seed+2)>.87)tree(s,12,.03,5+rnd(seed+23)*5,seed);
        if(rnd(seed+19)>.84)tree(s,24.4,.03,5+rnd(seed+28)*4,seed+28);
        if(s>5160)continue;
        reeds(s,-14-rnd(seed+12)*1.8,.04,.79+rnd(seed+1)*.66,seed);
        const thicket=s>3520&&s<4520;
        if(rnd(seed+3)>(thicket?.54:.88))tree(s,-16-rnd(seed+3)*3,.03,thicket?3.2+rnd(seed)*3:4+rnd(seed)*4,seed);
      }
    }
    finish();
  }

  // 機場地下段的矩形頂版與關渡短隧道的拱頂共用展開方式。
  // 把燈池、環片與線槽暗部畫進同一張貼圖，兩側沿里程循環，不增設大量即時光源。
  function tunnel(profile,start,spacing){
    let length=0;
    for(let i=1;i<profile.length;i++){
      const [x,y]=profile[i],p=profile[i-1];
      length+=Math.hypot(x-p[0],y-p[1]);
    }
    const lining=tex(1024,384,(ctx,w,h)=>{
      const unit=w/length;
      const gradient=ctx.createLinearGradient(0,0,w,0);
      for(const [x,c] of [[0,'#101b26'],[.14,'#485564'],[.28,'#273542'],[.5,'#182532'],[.72,'#273542'],[.86,'#485564'],[1,'#101b26']])gradient.addColorStop(x,c);
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
      for(const flip of [false,true]){
        ctx.save();
        if(flip){ctx.translate(w,0);ctx.scale(-1,1);}
        for(const y of [0,h]){
          const u=(AP?4.58:4.05)*unit;
          const g=ctx.createRadialGradient(u,y,2,u,y,unit*4.7);
          g.addColorStop(0,AP?'#dcf6ff':'#ffedba');
          g.addColorStop(.36,AP?'#9bbad2aa':'#ffd09688');g.addColorStop(1,'#89b4d300');
          ctx.fillStyle=g;ctx.fillRect(0,0,w/2,h);
        }
        for(let x=0;x<w/2;x+=unit*1.55){
          for(let y=0;y<h;y+=h/4){
            ctx.strokeStyle='#0b13246b';ctx.lineWidth=1.6;ctx.strokeRect(x,y,unit*1.55,h/4);
            ctx.fillStyle='#d7eed538';ctx.fillRect(x+2,y,1.6,h/4);
            ctx.fillStyle='#1d2d3a99';ctx.fillRect(x+4,y+6,3,3);ctx.fillRect(x+4,y+h/4-9,3,3);
          }
        }
        for(const x of [2.93,3.13,5.76,6,7.81,8.07,8.33]){
          ctx.fillStyle='#13212e';ctx.fillRect(x*unit,0,unit*.13,h);
          ctx.fillStyle='#a8bacc94';ctx.fillRect(x*unit,0,1.2,h);
        }
        ctx.restore();
      }
    },'tile');
    lining.offset.y=-(start%spacing)/spacing;
    return {material:new T.MeshBasicMaterial({map:lining,toneMapped:false}),uv:{u:1/length,v:1/spacing}};
  }

  function airport(groundAt,freeway,box,lamp,atStation){
    // 長庚院區通往林口的行道樹為國道與橋墩留出空間，出站後隨台地轉成較密的野林。
    for(let s=16;s<4400;s+=7){
      for(const side of [-1,1]){
        const k0=s*91+side*13;
        const woodland=s>1680&&(s<2710||side>0&&s<4200);
        const count=woodland?(side>0?9:6):s<1720?4:2;
        for(let j=0;j<count;j++){
          const k=k0+j*53;
          const x=(side>0?LOOP_LAT:0)+side*(13+3*rnd(k)+j*(woodland?17:24)+j*rnd(k+13)*7);
          if(s<1790&&Math.abs(x-freeway(s))<17||atStation(s)&&!j)continue;
          if(rnd(k+12)<(woodland?.16:s<1720?.41:.61))continue;
          const pos=s+rnd(k+4)*3;
          tree(pos,x,groundAt(x,pos),7.9+rnd(k+17)*(woodland?9:6),k);
        }
      }
    }
    // 橋上管道、檢修箱、反光帶。進站前收邊，保留整段月台淨空。
    for(const side of [-1,1]){
      const x=side<0?-3.4:LOOP_LAT+3.4;
      for(let s=36;s<4398;s+=6){
        if(atStation(s-4)||atStation(s+35))continue;
        box(s,x-side*.048,.41,.112,.119,6.06,0x726f66);
        box(s,x-side*.064,.42,.134,.32,.09,0x4a5658);
        if(s%24===0)lamp(s,x-side*.01,.86,.033,.085,.31,0xf3d391);
        if(s%72===0){
          box(s,x+side*.29,.99,.47,.86,.68,0xb2b9b6);
          box(s,x+side*.28,1.46,.6,.091,.82,0x6f797c);
          box(s,x+side*.026,1.21,.09,.097,.51,0x354857);
        }
      }
    }
    // 洞口前的階梯狀擋土牆，沿進洞坡道加高。
    for(let s=4510;s<4580;s+=3)for(const side of [-1,1]){
      const x=side<0?-6.45:LOOP_LAT+6.45;
      const y=-9+15.4*smooth(4420,4580,s);
      box(s,x,y+.31,.18,.85,.12,0x414e55);
      box(s,x,y+.68,.15,.12,3.06,0x7b888b);
      if(s%2===0)lamp(s,x-side*.16,.52,.095,.14,.54,0xffcf78);
    }
    for(let s=4420;s<4580;s+=4){
      const y=-9+15.4*smooth(4420,4580,s);
      for(const side of [-1,1]){
        const x=(side>0?LOOP_LAT:0)+side*(10+rnd(s+side)*10);
        tree(s,x,y,3.4+rnd(s*37+side)*6.6,s);
      }
    }
    for(const side of [-1,1]){
      const x=side<0?-5.65:LOOP_LAT+5.65;
      ribbon(4580,END-130,5,[[x,1.95],[x,2.04]],new T.MeshBasicMaterial({color:0x77919e}));
      for(let s=4580;s<END-130;s+=9){
        box(s,x+side*.31,4.19,.31,.35,3.02,0x303c48);
        box(s,x+side*.09,3.03,.38,.22,.15,0x647382);
        lamp(s,x,1.36,.18,.079,.82,0xf7c264);
      }
    }
    finish();
  }

  return {ridges,hills,water,plateau,parapet,tree,reeds,river,airport,tunnel,finish,lighting,
    tick(s,t){weather.time.value=t;}};
}
