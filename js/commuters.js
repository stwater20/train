/* 對座旅客。角色共用坐姿骨架，所有造型以公分為單位，面向局部 +Z。
   依關節合併固定零件，在第一次進車廂時建立。 */
'use strict';

function buildCommuters(car){
  const T=THREE;
  const people=[
    // 造型、髮色、髮絲、瞳色、上衣、滾邊、長褲
    ['music',0x302e4c,0x69658a,'#527a9b',0x377b80,0x9fccc0,0x343751],
    ['book',0x693e38,0xa8684f,'#99522c',0xd47e49,0xf2c18e,0x544656],
    ['phone',0x914c3d,0xe59467,'#548076',0xb75c69,0xf6b9a8,0x516082],
    ['nap',0x463445,0x89566e,'#844957',0x849580,0xb8c7a8,0x433949],
    ['camera',0x393344,0x7e6575,'#90673c',0x475977,0xb6c3d6,0x695461],
  ];
  const pi=Math.PI, half=pi/2, tau=2*pi, V=T.Vector3;
  const skin=0xffdbc4, shade=0xeaa589, cream=0xfff1da, gold=0xf5c274, ink=0x2c2638, leather=0x894c39;
  const tint=new T.Color(), sunrise=new T.Color(0xfff3df);
  const color=new T.Color(), temp=new V(), normal=new V(), orient=new T.Quaternion();
  const up=new V(0,1,0);
  function joint(parent,x=0,y=0,z=0){
    const bone=new T.Bone();
    bone.position.set(x,y,z);
    parent.add(bone);
    return bone;
  }

  // 共用兩階陰影與窗邊輪廓光。臉部另用曲面 UV，保留線稿的顏色。
  const paint=new T.ShaderMaterial({
    uniforms:{tint:{value:tint}},
    vertexColors:true, side:T.DoubleSide,
    vertexShader:[
      'varying vec3 pigment, n, viewDir;',
      'varying float light;',
      'void main(){',
      'vec4 p=modelViewMatrix*vec4(position,1.);',
      'pigment=color; n=normalMatrix*normal; viewDir=-p.xyz;',
      'light=dot(normal,vec3(-0.33,0.79,0.48));',
      'gl_Position=projectionMatrix*p;}'
    ].join('\n'),
    fragmentShader:[
      'uniform vec3 tint;',
      'varying vec3 pigment, n, viewDir;',
      'varying float light;',
      'void main(){',
      'float edge=abs(dot(normalize(n),normalize(viewDir)));',
      'vec3 shade=mix(vec3(.62,.56,.64),vec3(.92,.9,.95),smoothstep(-.03,.04,light));',
      'shade+=vec3(.15,.14,.09)*smoothstep(.65,.71,light);',
      'vec3 c=pigment*shade*tint+vec3(.065,.048,.04)*smoothstep(.72,.9,light)*(1.-edge);',
      'gl_FragColor=vec4(c*mix(.54,1.,smoothstep(.0,.16,edge)),1.);',
      '#include <encodings_fragment>',
      '}'
    ].join('\n')
  });
  const ball=new T.SphereGeometry(1,14,10), box=new T.BoxGeometry(), tube=new T.CylinderGeometry(1,1,1,16);
  const buffers=new Map();
  function add(parent,g,c,x,y,z,w=1,h=1,d=1,q){
    if(!buffers.has(parent)) buffers.set(parent,{p:[],n:[],c:[],faces:[]});
    const a=buffers.get(parent), base=a.p.length/3;
    const pos=g.attributes.position, normals=g.attributes.normal;
    color.setHex(c);
    for(let i=0;i<pos.count;i++){
      temp.fromBufferAttribute(pos,i);
      temp.set(temp.x*w,temp.y*h,temp.z*d);
      normal.fromBufferAttribute(normals,i);
      normal.set(normal.x/w,normal.y/h,normal.z/d).normalize();
      if(q){temp.applyQuaternion(q); normal.applyQuaternion(q);}
      a.p.push(x+temp.x,y+temp.y,z+temp.z);
      a.n.push(normal.x,normal.y,normal.z);
      a.c.push(color.r,color.g,color.b);
    }
    for(const i of g.index.array) a.faces.push(i+base);
  }
  const rotate=(rx=0,ry=0,rz=0)=>orient.setFromEuler(new T.Euler(rx,ry,rz));
  const oval=(p,c,x,y,z,w,h,d,...r)=>add(p,ball,c,x,y,z,w,h,d,rotate(...r));
  const block=(p,c,x,y,z,w,h,d,...r)=>add(p,box,c,x,y,z,w,h,d,rotate(...r));
  const disc=(p,c,x,y,z,w,h,...r)=>add(p,tube,c,x,y,z,w,h,w,rotate(...r));
  function finish(){
    for(const [p,a] of buffers){
      const g=new T.BufferGeometry();
      for(const [name,data] of [['position',a.p],['normal',a.n],['color',a.c]]) g.setAttribute(name,new T.Float32BufferAttribute(data,3));
      g.setIndex(a.faces);
      p.add(new T.Mesh(g,paint));
    }
    buffers.clear();
    ball.dispose(); box.dispose(); tube.dispose();
  }
  // 依剖面堆疊出臉、髮束與衣服，曲面可另畫花紋與陰影。
  function grid(cols,rows,sample){
    const p=[],uv=[],idx=[];
    for(let j=0;j<rows;j++) for(let i=0;i<=cols;i++){
      const k=p.length/3;
      const [x,y,z,u,v]=sample(i/cols,j);
      p.push(x,y,z);
      if(u!=null) uv.push(u,v);
      if(j&&i) idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    if(uv.length) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // 每圈由下往上給 [高度、半寬、半深、前後位移、左右位移]。
  function form(p,c,rings,n=20){
    const g=grid(n,rings.length,(u,j)=>{
      const [y,w,d,z=0,x=0]=rings[j];
      return [x+Math.sin(u*tau)*w,y,z+Math.cos(u*tau)*d];
    });
    add(p,g,c,0,0,0); g.dispose();
  }
  function line(p,c,r,points,segments=10){
    const curve=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
    const geo=new T.TubeGeometry(curve,segments,r,6,false);
    add(p,geo,c,0,0,0); geo.dispose();
  }
  function link(p,c,r,start,end){
    const a=new V(...start), b=new V(...end), dir=b.clone().sub(a);
    const m=b.add(a).multiplyScalar(.5);
    add(p,tube,c,m.x,m.y,m.z,r,dir.length(),r,orient.setFromUnitVectors(up,dir.normalize()));
  }

  // 同一張畫布的三格是睜眼、半閉和閉眼。眨眼只切換 UV，不在每幀重畫。
  function portrait(iris,id){
    const cv=document.createElement('canvas');
    cv.width=cv.height=W<700?512:1024;
    const ctx=cv.getContext('2d');
    ctx.scale(cv.width/1024,cv.height/1024);
    function paintPath(path,c,w=0){
      const p=new Path2D(path);
      if(w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(p);}
      else {ctx.fillStyle=c;ctx.fill(p);}
    }
    const dot=(x,y,w,h,c)=>{
      ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fillStyle=c;ctx.fill();
    };
    ctx.fillStyle='#ffdbc4';ctx.fillRect(0,0,1024,1024);
    ctx.lineCap='round';
    for(let k=0;k<3;k++){
      ctx.save(); ctx.translate((k%2)*512,Math.floor(k/2)*512);
      const grad=ctx.createLinearGradient(0,110,0,439);
      for(const [x,c] of [[0,'#df9b83'],[.36,'#ffdac2'],[.6,'#ffdfcb'],[.92,'#ffdbc4'],[1,'#efb096']]) grad.addColorStop(x,c);
      ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);
      for(const sign of [-1,1]){
        ctx.save();ctx.translate(256,0);ctx.scale(sign,1);
        const blush=ctx.createRadialGradient(88,325,1,88,325,48);
        blush.addColorStop(0,'#ff897675');blush.addColorStop(1,'#ff897600');
        dot(88,325,50,34,blush);
        for(let j=0;j<3;j++) paintPath('M'+(83+j*8)+' 322l-4 7','#d974695c',1.6);
        paintPath('M28 237 Q66 213 109 230 Q74 221 32 241Z','#6c4746');
        if(k===2){
          paintPath('M26 279 Q64 306 106 273 L98 283 L110 281 Q62 309 26 284Z','#422939');
        }else{
          ctx.translate(0,id===2?-4:0);
          if(k===1){ctx.translate(0,155);ctx.scale(1,.48);}
          const outline='M27 286 C32 250 76 242 101 265 Q98 295 80 306 Q41 314 27 286Z';
          paintPath(outline,'#fff9f6');
          ctx.save();ctx.clip(new Path2D(outline));
          const x=62+(id===0?sign*6:id===4?-sign*5:0),y=(id===1||id===2)?291:279;
          dot(x,y,23,31,'#322137');
          const irisTone=ctx.createLinearGradient(0,258,0,306);
          irisTone.addColorStop(0,'#20182f');irisTone.addColorStop(.55,iris);irisTone.addColorStop(1,'#ffcb87');
          dot(x,y,20,28,irisTone);dot(x,y-3,10.5,20,'#281d33');
          dot(x-8*sign,y-13,7,6,'#fff');dot(x+10*sign,y+10,3.5,3,'#ffecd4');
          dot(x-4*sign,299,6,2,'#ffeab6');
          ctx.restore();
          paintPath('M25 285 C29 253 65 237 100 257 L111 251 L105 261 L116 258 L101 272 Q101 284 92 290 L94 269 C70 248 37 262 25 285Z','#322232');
          paintPath('M71 308 Q87 306 94 296','#8f554f',2.4);
          paintPath('M30 259 Q44 241 74 242','#c87b6a',2);
        }
        ctx.restore();
      }
      paintPath('M256 309 L251 320 L258 322','#d3846a',2.6);
      paintPath(['M234 347 Q254 357 277 345','M241 348 Q254 354 269 346','M241 350 Q253 346 268 350','M242 352 Q256 349 270 351','M233 345 Q258 365 277 343'][id],'#9e544e',3.5);
      paintPath('M250 361h12','#fff1e4',3);
      ctx.restore();
    }
    const map=new T.CanvasTexture(cv);
    map.encoding=T.sRGBEncoding;map.repeat.set(.5,.5);
    const mat=new T.MeshBasicMaterial({map,toneMapped:false,fog:false,side:T.DoubleSide});
    return mat;
  }
  function headMesh(head,eyes,id){
    const skinMat=portrait(eyes,id);
    const rings=[[-13.1,.2,1,7],[-12,4.3,4.6,4.7],[-10,7.4,7.3,2.9],[-7,10.1,9.3,1.9],[-5,11,10.5,1.2],[-3,11.7,11.2,.7],
      [-1,12,11.5,.5],[2,12.3,11.7,.25],[5,12.2,11.6,.1],[8,11.4,11],[11,9.2,9],[13,6,6],[14,.4,.4]];
    const face=grid(48,rings.length,(u,j)=>{
      const [y,w,d,z=0]=rings[j], a=(u-.5)*tau;
      const nose=Math.exp(-a*a*90-(y+5)**2/3);
      return [Math.sin(a)*w,y,Math.cos(a)*d+z+nose,clamp(.5+a*.326,.008,.992),.5+y/40];
    });
    head.add(new T.Mesh(face,skinMat));
    for(const s of [-1,1]){
      oval(head,skin,s*11.7,-3,.5,1.9,3.4,1.6);
      oval(head,shade,s*12.5,-3,1.2,.8,2,.9);
      oval(head,gold,s*12.7,-6.1,1.6,.62,.85,.6);
    }
    return skinMat;
  }

  function hairStyle(head,id,hair,shine){
    const ends=joint(head,0,4,-4);
    // 後髮從後腦勺分層垂下，髮尾獨立繞耳後的支點擺動。
    const length=[34,16,12,26,13][id];
    const dark=new T.Color(hair).multiplyScalar(.55).getHex();
    oval(head,hair,0,4,-3,13.45,12.4,11.95);
    oval(head,hair,0,8,0,13.2,8.9,12.6);
    form(ends,dark,[[-length,8.8,3.9,-3],[-length+3,12.2,5.7,-3.4],[-9,13,6.6,-2],[-4,13.6,8.3,-1], [2,13,9,-1]]);
    for(let i=-3;i<=3;i++){
      const a=i*.46, s=Math.sin(a), c=Math.cos(a), l=length+Math.cos(i*7)*2;
      form(ends,i%2?hair:dark,[[-l-1,.08,.12,1-9*c,11*s],[-l+5,3.9,2.7,1-9*c,12.1*s],[-6,4,3.3,-8*c,10.6*s],[2,3.8,3,-6*c,10*s]],10);
    }
    // 額髮與鬢髮由連續的弧形髮束構成。每束都以一條墨色邊線收尖。
    function lock(pts,w,bright=false){
      const spline=new T.CatmullRomCurve3(pts.map(v=>new V(...v)));
      const profile=[.13,.56,.87,1,1,.96,.85,.72,.55,.31,.02];
      const edge=[], gleam=[];
      const g=grid(10,profile.length,(u,j)=>{
        const t=j/(profile.length-1);
        const center=spline.getPoint(t), dx=profile[j]*w;
        const tilt=clamp(center.x/15,-.97,.97);
        const sa=Math.sin(u*tau), ca=Math.cos(u*tau), tiltZ=Math.sqrt(1-tilt*tilt);
        const x=center.x+dx*(sa*tiltZ+ca*.42*tilt);
        const z=center.z+dx*(ca*.42*tiltZ-sa*tilt);
        if(u===.8) edge.push([x,center.y,z]);
        if(u===0&&j>=2&&j<=6) gleam.push([x,center.y,z+.09]);
        return [x,center.y,z];
      });
      add(head,g,hair,0,0,0); g.dispose();
      line(head,dark,.13,edge,10);
      if(bright) line(head,shine,.16,gleam,6);
    }
    for(const s of [-1,1]){
      const l=[24,13,11,18,8][id]+(s>0?1:-2);
      lock([[0,16,-1],[s*9,12,6],[s*12.6,3,4],[s*13.7,-5,3.4],[s*11.5,-l,5]],3.2,true);
      lock([[s*2,15,3],[s*8,11,9],[s*11.4,4,7.8],[s*11.5,-4,7],[s*10.4,-l+4,8.3]],2);
      if(id!==2&&id!==4) lock([[s*3,14,0],[s*12,7,-3],[s*13.2,-4,-2],[s*14,-l+2,1],[s*13,-l-5,4]],3.5,true);
    }
    const part=[-3.6,2.4,-1.4,4.3,-4.5][id];
    for(let i=-3;i<=3;i++){
      const x=i*3.46, sign=x<part?-1:1;
      const y=[-.9,-1.7,1.75,.25,2.2,.65,-1][i+3]+(id===1?-.5:id===4?1.8:0);
      const z=Math.sqrt(1-(x/13)**2);
      lock([[part,16.85,1],[x*.55+part*.41,14.4,8.2],[x*.82,9,13.2*z+.8],[x,5.9,13.7*z],[x+sign*1.64,y,13.15*z]],2.88,i%2===0);
      // 分段反光，保留髮束之間的小缺口。
      const yy=8.7+.8*Math.cos(i), xx=x*.85;
      if(i!==-2&&i!==3){
        oval(head,shine,xx,yy,14.57*z+.7,.38,.95-.11*i,.18,.14,i*.24,-.55);
        oval(head,shine,xx+.83,yy+.13,14.57*z+.69,.22,.51,.18,.14,i*.24,-.44);
      }
    }
    if(id===2){
      oval(head,dark,0,11,-11,5.5,4,5);
      oval(head,0xc85243,0,10,-14,4.45,3.8,4.2);
      form(ends,hair,[[-31,.3,.3,-10,6],[-23,3,3,-14,4],[-11,5.6,4.6,-16,2],[3,6.6,6,-14],[8,4.9,4,-11],[9,2,2,-10]]);
      line(ends,shine,.3,[[3,7,-10],[6,1,-12],[7,-15,-13],[6,-25,-12]]);
    }
    if(id===0){
      line(head,ink,1.25,[[-14,0,0],[-12,11,0],[0,17.7,0],[12,11,0],[14,0,0]],26);
      line(head,cream,.82,[[-15,0,0],[-13.2,11,.4],[0,18.7,.4],[13.2,11,.4],[15,0,0]],26);
      for(const s of [-1,1]){
        disc(head,ink,s*13.25,-2,0,5.7,2.8,0,0,half);
        disc(head,cream,s*15,-2,0,5.4,2.55,0,0,half);
        disc(head,gold,s*16.38,-2,0,3.95,.42,0,0,half);
        disc(head,0x315365,s*16.65,-2,0,3.35,.4,0,0,half);
        block(head,cream,s*16.9,-1.5,0,.4,1.2,2,.6);
      }
    }
    if(id===1){
      for(const s of [-1,1]){
        const path=[];
        for(let k=0;k<=24;k++) path.push([s*(4.98+4.57*Math.sin(tau*k/24)),-1.98+3.53*Math.cos(tau*k/24),12.7]);
        line(head,0x4b3030,.215,path,32);
        line(head,0x4b3030,.21,[[s*9.55,-1,12.7],[s*10.8,-1,9.6],[s*12.8,-.4,1]]);
      }
      line(head,0x583539,.2,[[-.85,-1.2,12.7],[0,-.95,13],[.85,-1.2,12.7]]);
    }
    if(id===2||id===3||id===4) for(const yy of [3.9,5.5]){
      line(head,id===2?0xffd781:0xf4e1c9,.43,[[9.9,yy+1,10.6],[11.7,yy,9.2],[13.5,yy-1,6.95]]);
    }
    return ends;
  }
  function outfit(torso,id,coat,trim){
    // 腰部支點到肩膀 47 cm，衣領和袖口依角色改變。
    const body=[[-3,14,9],[0,18,12],[4,18.5,12.75],[9,16,11],[19,14,10],[31,16.2,12.3,1.8],[38,16.7,11,1.7],[43,18,9.4],[47,16,8.4],[50,7.8,7],[51,4,4]];
    form(torso,coat,body);
    if(id===4){
      // 條紋沿針織衫曲面繞一圈。
      for(const y of [17,22,27,32,37,42]){
        const rings=[y,y+1.3].map(h=>{
          const i=body.findIndex(r=>r[0]>h), a=body[i-1], b=body[i];
          const t=(h-a[0])/(b[0]-a[0]);
          return [h,a[1]+(b[1]-a[1])*t+.12,a[2]+(b[2]-a[2])*t+.12,(a[3]||0)*(1-t)+(b[3]||0)*t];
        });
        form(torso,trim,rings);
      }
    }
    form(torso,skin,[[47,6.2,5.8],[53,4.55,4.8],[57,4.6,4.9],[61,5.45,5.3]]);
    form(torso,shade,[[53.4,4.63,4.82],[56,4.9,5.1],[59,5.2,5.35]]);
    if(id===0||id===1){
      form(torso,cream,[[4,6,2,10.1],[18,5.4,2.2,8.7],[31,5.5,3.1,11.5],[38,5.6,3.1,10],[45,7.6,4.1,5.9],[49,6,6,1]]);
      disc(torso,cream,0,50,0,6.95,3);
      for(const s of [-1,1]){
        line(torso,trim,.64,[[s*7,49,6.5],[s*7.2,43,9],[s*6,31,13.5],[s*5.4,20,10],[s*6,4,12.3]]);
        block(torso,cream,s*4,47,8.1,5,6,1,-.57,0,s*.57);
        if(id===0) line(torso,0xd99767,.14,[[s*5,50,5.9],[s*4.5,44,11.5],[0,40,13.4]]);

      }
      for(const y of [9,18,27,36]) oval(torso,gold,-6.8,y,y>24?13:10.5,.8,.8,.5);
      if(id===1){
        disc(torso,0x923e32,0,48.3,0,8.6,3.8);
        line(torso,0x923e32,1.9,[[-6,48,7],[0,46,9],[4,42,11],[5,37,14]]);
        oval(torso,gold,0,45.5,10,1.1,1.1,.7);
      }else{
        oval(torso,gold,0,39.5,13.6,.8,1.34,.64);
        line(torso,leather,1.32,[[-14,48,4],[-7,39,12],[0,29,14.85],[10,17,9.2],[16,9,6]]);
        block(torso,gold,-6,38,13.35,3.7,2,.7,.29,0,.6);
        block(torso,leather,16,2,5,12,16,12,0,-.2,-.1);
        block(torso,0xb36c45,16,6,11.3,12,7,1.9,0,-.2,-.1);
        oval(torso,gold,15.5,3.8,12.45,.91,.91,.5);
      }
    }else if(id===2){
      oval(torso,coat,0,46,-4,15.5,9.5,11);
      disc(torso,cream,0,50,0,6.95,3);
      for(const s of [-1,1]){
        line(torso,trim,2,[[s*13,50,0],[s*10,49,7],[0,43,11]]);
        line(torso,cream,.36,[[s*4,45,10.5],[s*5,40,13],[s*4,34+s,14.5]]);
        block(torso,gold,s*4,33+s,14.5,.9,2,.9);
        line(torso,0x63414b,1.55,[[s*14,44,-12],[s*15,48,2],[s*14,39,8.6],[s*14,24,7],[s*16,14,0]]);
      }
      block(torso,0xb8845e,0,28,-10.5,32,35,10);
    }else if(id===3){
      oval(torso,0xdf9938,0,50,1,14,7,12);
      line(torso,0xeeb157,3.5,[[-12,53,-1],[-9,48,9],[0,46,11],[12,52,3]]);
      for(let i=0;i<2;i++){
        const x=5+i*6;
        block(torso,0xd99036,x,33,13,7.5,26-i*7,3.4,-.12,.3,-.13);
        for(let j=0;j<3;j++) block(torso,cream,x-1,23+j*2+i*3.5,16,7.6,.68,.5,-.12,.3,-.13);
      }
    }else{
      for(const s of [-1,1]) line(torso,ink,.8,[[s*10,49,2],[s*12,40,10],[s*10,32,15],[s*8,25,25]]);
    }
    form(torso,trim,[[2,18.7,12.9],[3,18.7,12.9],[3.5,18.7,12.85]]);
  }

  function pose(torso,id,coat,trim){
    // 道具和手掌共用腕部支點。書頁沿書脊翻動，拇指貼著螢幕滑動。
    const height=[11,26,29,11,23][id];
    const hands=joint(torso,0,height,id===3?28:32);
    const reach=[4,12,4,4,8][id];
    for(const s of [-1,1]){
      const elbow=[20*s,15,9], wrist=[s*(reach+3),height-1,28];
      form(torso,coat,[[14,5.9,6,9,s*20],[18,6.6,6.3,7.9,s*20],[24,6.18,6.3,5,s*20],
        [35,6.35,7,1,s*18.3],[41,6.75,6.8,0,17*s],[45,5.68,5.64,0,16.5*s],[47.3,3.9,4,.1,15.5*s],[48.1,.3,.3,0,14*s]]);
      oval(torso,coat,...elbow,6.25,6.1,6.15);
      const along=new V(...wrist).sub(new V(...elbow));
      const arm=joint(torso,...elbow);
      arm.quaternion.setFromUnitVectors(up,along.clone().normalize());
      const len=along.length();
      form(arm,coat,[[-1,5.95,5.9],[4,6.32,6.46],[6,6.4,6.36],[len-6,5.17,5.1],[len-5,5.48,5.4],[len-2,5.29,5.23],[len,4.22,4.22]],14);
      disc(arm,trim,0,len,0,4.49,3.4);
      disc(arm,coat,0,len+.46,0,4.54,.4);
      link(arm,skin,2.99,[0,len+.8,0],[0,len+3.1,0]);
      oval(hands,skin,s*reach,-.35,0,3.6,2.1,4.75,.24,s*.49);
      for(let i=0;i<4;i++){
        const x=s*(reach-1.23+.18*i);
        oval(hands,skin,x,i-1.85,3.24,2.84-i*.21,.61,.85,0,s*.16,s*.03);
      }
      if(id!==2||s<0) oval(hands,skin,s*(reach-1.3),2.1,-.65,2.95,1.15,1.5,0,-s*.17,s*.05);
    }
    let prop;
    if(id===1){
      const book=joint(hands,0,0,2);
      book.rotation.x=.42;
      for(const s of [-1,1]){
        const halfBook=joint(book); halfBook.rotation.y=s*.31;
        block(halfBook,0x254648,s*6.8,3,.51,13.7,18.9,.56);
        block(halfBook,cream,s*6.8,3,-.52,13.25,18.35,1.56);
        if(s===1){
          block(halfBook,0x397676,6.8,3,.84,12.6,17.6,.18);
          disc(halfBook,0xffd28e,6.75,5,1.02,3.7,.14,half);
          for(let i=0;i<4;i++) block(halfBook,cream,3.8+i*1.92,-1.24,1.01,1.36,1.36,.2);
          block(halfBook,0x315b63,6.75,3.7,1.13,5.5,3.8,.1,0,0,.7);
        }
      }
      prop=joint(book,0,0,-1.34);
      block(prop,0xfff5da,6.5,3,0,13,18,.18);
    }else if(id===2){
      block(hands,0x323747,0,4,.56,8.1,15.5,1.48,.28);
      block(hands,0xeace9d,0,4,1.2,7.85,15.2,1,.28);
      block(hands,ink,1.96,8.8,3.18,3,4,.65,.28);
      for(const y of [8.1,9.75]) disc(hands,0x678292,2,y,3.68,.68,.25,half+.28);
      prop=joint(hands,3.8,1.5,-1.6);
      oval(prop,skin,-1.3,.7,-.2,2.95,1.2,1.4,0,.23,-.6);
    }else if(id===4){
      block(hands,ink,0,2.9,.85,17.6,11,7);
      block(hands,0xd9c7ae,0,7.2,.85,18,2.9,7.3);
      block(hands,ink,0,9,.85,7.1,3.1,5);
      for(const [r,c,z] of [[5.8,ink,4],[5.3,0x656270,5.9],[5.1,ink,7.2],[4.4,0x334053,8.1],[2.9,0x202535,8.3]]) disc(hands,c,0,2,z,r,1.65,half);
      disc(hands,0x7a9db1,-1.3,3.23,9.36,.96,.3,half);
    }else{
      oval(hands,id===3?0x865746:0x3d5060,0,-4,-6,15,5,8);
      if(id===0){
        block(hands,ink,0,2,0,8,.92,14,0,.35);
        block(hands,0x5e7681,0,2.5,0,7.4,.18,13.2,0,.35);
        for(const s of [-1,1]) line(hands,cream,.13,[[s*1.5,2.64,3],[s*2.9,2.64,4],[s*2.5,2.64,5]]);
      }
    }
    return {prop,hands};
  }

  function make(id){
    const [name,hair,shine,iris,coat,trim,pants]=people[id];
    const root=new T.Group(); root.name=name; root.scale.setScalar(.01);
    car.add(root);
    const hip=joint(root,0,58,0), torso=joint(hip), head=joint(torso,0,68.4,2.75);
    oval(hip,pants,0,-1,2,16.5,7.9,11);
    const face=headMesh(head,iris,id), ends=hairStyle(head,id,hair,shine);
    outfit(torso,id,coat,trim);
    const {prop,hands}=pose(torso,id,coat,trim);
    const legs=[];
    for(const s of [-1,1]){
      const thigh=joint(hip,s*8.35), knee=joint(thigh,0,0,40);
      legs.push({thigh,knee,s});
      link(thigh,pants,8.12,[0,0,-2],[0,0,40]);
      oval(thigh,pants,0,0,40,8,8.2,8);
      form(knee,pants,[[-38,6,6],[-35,6.7,6.7],[-33,5.9,6],[-20,7,7],[-9,7.4,7.3],[0,7.7,7.6]]);
      disc(knee,cream,0,-39,0,5.5,5);
      const shoe=id===0||id===1?ink:cream;
      oval(knee,shoe,0,-44,5.2,6.36,5.75,13.2);
      oval(knee,id===1?leather:0xd5c7b8,0,-48,5.2,6.48,2,13.65);
      for(const z of [5,8,11]) block(knee,id<2?0x6f5355:ink,0,-38.96,z,7,.74,1,.32);
    }
    return {root,hip,legs,torso,head,ends,face,prop,hands,id};
  }

  const cast=people.map((_,i)=>make(i));
  finish();
  const shadeGeo=new T.CircleGeometry(1,24);
  const shadowMat=new T.MeshBasicMaterial({color:0x15142b,transparent:true,opacity:.22,depthWrite:false});
  for(const person of cast){
    const floor=new T.Mesh(shadeGeo,shadowMat);
    floor.rotation.x=-half;floor.scale.set(21,14,1);
    person.floor=floor;person.root.add(floor);
  }
  const seats=[ [1,-1],[-1,1],[1,1],[-1,-1] ];
  const contact=document.createElement('canvas');
  contact.width=contact.height=64;
  const ctx=contact.getContext('2d'), fade=ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#16142b'); fade.addColorStop(.5,'#16142baa'); fade.addColorStop(1,'#16142b00');
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const shadow=new T.CanvasTexture(contact), square=new T.PlaneGeometry(1,1);
  const seatsShade=seats.map(([side,dir])=>{
    const material=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,fog:false});
    const pad=new T.Mesh(square,material), back=new T.Mesh(square,material);
    pad.scale.set(.68,.53,1); pad.rotation.x=-half;
    pad.position.set(side*1.017,.497,4.8+.58*dir);
    back.rotation.set(0,-side*half,-side*.13,'ZXY');
    back.scale.set(.86,.39,1);
    back.position.set(side*1.191,.686,4.8+.58*dir);
    car.add(pad,back);
    return material;
  });
  let lastSeed, ids;
  function seating(){
    const offset=(ROUTE_KEYS.indexOf(ROUTE.key)+Object.keys(ENVS).indexOf(ENV.key))%5;
    const seed=offset+S.next*5;
    if(seed===lastSeed) return ids;
    lastSeed=seed;

    // 每站一人換座，最後一站全部下車。依當前站、停站時間計算，切換視角不會重播。
    ids=[0,1,2,3,4].map(i=>(i+offset)%5);
    for(let i=0;i<S.next-1;i++){
      const seat=i%4;
      [ids[seat],ids[4]]=[ids[4],ids[seat]];
    }
    return ids;
  }

  function move(person,seat,progress,enter,quiet){
    const [side,dir]=seats[seat], {root,hip,torso,head,face,ends,hands,legs,prop,id,floor}=person;
    const t=quiet?0:S.t, phase=id*1.87+1.2;
    const stand=smooth(0,.25,progress);
    const walk=smooth(.21,.76,progress), exit=smooth(.66,1,progress);
    const travel=walk*2.35+exit*1.88, stride=quiet?0:Math.sin(travel*6.9)*.43*smooth(.2,.36,progress);
    const direction=enter?-1:1;
    const z=4.8+dir*(.58+1.82*walk+side*.22*exit);
    const x=side*(1.02-.84*stand)+exit*(seatSide()*1.92-side*.18);
    root.position.set(x,0,z);
    const seated=-side*half, along=dir*direction>0?0:-pi*side;
    let out=direction*seatSide()*half;
    if(Math.abs(out-along)>pi) out-=Math.sign(out)*tau;
    root.rotation.y=seated+(along-seated)*smooth(.16,.36,progress)+(out-along)*smooth(.61,.82,progress);
    hip.position.y=58+40*Math.sin(half*stand)-40*(1-Math.cos(stride));
    floor.position.set(0,.56,39*Math.cos(half*stand));
    for(const {thigh,knee,s} of legs){
      thigh.rotation.x=half*stand+stride*s;
      knee.rotation.x=-thigh.rotation.x+Math.max(0,stride*s*direction)*1.27;
    }
    const tremor=quiet?0:Math.min(S.v/10,1)*Math.sin(3.4*t+phase);
    const lean=quiet?0:side*(clamp(S.acc,-1,1)*.052+.009*tremor);
    const breath=quiet?0:Math.sin(t*1.83+phase)*.007;
    const gaze=quiet?0:Math.sin(t*.52+phase), sleeping=id===3;
    const nod=sleeping ? .065*Math.cos(t*.79):.018*gaze;
    const lookUp=quiet?0:smooth(.77,.99,Math.sin(t*.31+phase));
    const curve=quiet?0:clamp(S.v*S.v*kAt(S.pos-14)*.045,-.065,.065);
    const bend=Math.sin(stand*pi)*.34+side*curve;
    torso.rotation.set((id===1||id===2 ? .082:.029)+breath+bend+Math.abs(stride)*.048,
      [.072,.02,-.016,.05,-.068][id]*(1-stand),lean+(sleeping ? .063*side:0));
    const angle=[.018,.45,.45,.24,.06][id];
    head.rotation.set((angle+nod-.15*lookUp)*(1-stand)+breath,
      ([.54,.042,.019,-.12,-.36][id]+gaze*.14)*(1-stand), (sleeping ? .235:.025)*side+lean*.42);
    ends.rotation.z=-lean*1.5-.026*tremor;
    ends.rotation.x=-head.rotation.x*.65-.04*tremor;
    const blink=quiet?2:(t+id*2.4)%(3.86+.37*id);
    const frame=(sleeping&&stand<.45)||blink<.12 ? 2 : blink<.18 ? 1 : 0;
    face.map.offset.set((frame%2)*.5,frame===2?0:.5);
    face.color.copy(tint);
    hands.rotation.x=breath+.022*tremor;
    if(id===1) prop.rotation.y=.35+(pi-.7)*smooth(.1,1.3,t%8.6);
    if(id===2) prop.rotation.z=.26+.48*Math.sin(t*3.4);
  }

  function update(quiet){
    const dawn=ENV.key==='first'||ENV.key==='dawn';
    tint.setHex(ENV.night||dawn?0xc9ceea:ENV.rain?0xe0e5ef:ENV.key==='dusk'?0xffd5af:0xfffaf4);
    if(dawn) tint.lerp(sunrise,dawnK());
    const finalStop=S.next===STATIONS.length-1, elapsed=S.t-S.boarded[S.next];
    const seatsNow=seating();
    let count=0;
    for(const c of cast) c.root.visible=false;
    for(let seat=0;seat<4;seat++){
      seatsShade[seat].opacity=0;
      let id=seatsNow[seat], enter=false, progress=0;
      if(S.doors&&(finalStop||seat===(S.next-1)%4)){
        const duration=S.job.exchange.duration;
        const stagger=finalStop&&seats[seat][0]!==seatSide() ? .48 : 0;
        const length=finalStop?duration-.62-stagger:Math.min(3.15,(duration-1.35)/2);
        const leaveAt=finalStop ? .25+stagger : .53;
        if(elapsed>=leaveAt+length){
          if(finalStop||S.dwell>length+.55) continue;
          id=seatsNow[4];enter=true;
          progress=clamp((S.dwell-.55)/length,0,1);
        }else progress=clamp((elapsed-leaveAt)/length,0,1);
        if(quiet&&progress>.4) continue;
      }
      seatsShade[seat].opacity=.65*(1-smooth(0,.2,progress));
      const c=cast[id];
      count++;
      c.root.visible=true;
      move(c,seat,quiet?0:progress,enter,quiet);
    }
    return count;
  }
  return {cast,update,tint};
}
