/* Tokyo, Kanagawa approach and Haneda. Scenery is anchored to the driving
   spline, so the cab and the side windows see the same objects in perspective. */
export async function prepare(){
  const images={};
  await Promise.all(['skyline','homes','offices','trees'].map(async name=>{
    const image=new Image();
    image.src=new URL('../art/tokyo/'+name+'.webp',import.meta.url);
    await image.decode();
    images[name]=image;
  }));
  return options=>build(images,options);
}

const palette=`
  uniform vec3 air;
  uniform float evening, dark, clouds, clockSec;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  vec3 lightFor(vec3 c) {
    c=mix(c,c*vec3(1.06,.75,.68)+vec3(.13,.025,.03),evening);
    c=mix(c,vec3(dot(c,vec3(.22,.62,.16)))*vec3(.70,.79,.89)+.055,clouds*.76);
    return mix(c,c*vec3(.16,.22,.34)+vec3(.014,.027,.062),dark);
  }
  vec3 haze(vec3 c,float z){
    float k=smoothstep(5.,mix(1280.,470.,clouds),z);
    return mix(c,air,min(1.,sqrt(k)*1.2));
  }
  vec4 paint(vec3 c){return vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);}
`;

// Each plot samples just one quadrant. Choose a whole number of floors and
// window bays, leaving a small gutter so the neighbouring facade never bleeds.
const cityVertex=`
  varying vec2 tile, st, corner;
  varying vec3 tint, n;
  varying float depth, seed;
  uniform float office;
  void main(){
    vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
    vec4 v=viewMatrix*w;
    st=uv;
    n=normalize(mat3(instanceMatrix)*normal);
    tint=instanceColor;
    depth=-v.z;
    seed=fract(dot(instanceMatrix[3].xz,vec2(.08371,.07389)));
    float variant=floor(seed*4.);
    corner=vec2(mod(variant,2.),floor(variant*.5));
    float width=abs(normal.x)>.5 ? length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
    float height=length(instanceMatrix[1].xyz);
    vec2 repeatCount=max(vec2(1.),floor(vec2(width/mix(13.,17.,office),height/mix(12.,19.,office))+.5));
    tile=uv*repeatCount;
    gl_Position=projectionMatrix*v;
  }
`;
const cityFragment=palette+`
  varying vec2 tile, st, corner;
  varying vec3 tint, n;
  varying float depth, seed;
  uniform sampler2D walls;
  uniform vec3 sunDir;
  uniform float office;
  void main(){
    vec2 uv=(corner+.01+.98*fract(tile))*.5;
    vec3 albedo=texture2D(walls,uv).rgb;
    float glass=smoothstep(.05,.27,albedo.b-albedo.r);
    vec3 col=mix(albedo,vec3(.46,.51,.54),abs(n.y));
    float sideLight=dot(n,sunDir);
    col*=mix(vec3(1.),tint,.32);
    col*=mix(vec3(.65,.76,.87),vec3(1.1,1.04,.98),smoothstep(-.32,.48,sideLight));
    col*=.76+.24*smoothstep(0.,.6,st.y);
    col=lightFor(col);
    vec2 grid=tile*mix(vec2(4.),vec2(5.,6.),office);
    vec2 frame=abs(fract(grid)-.5);
    float pane=1.-smoothstep(.37,.46,max(frame.x,frame.y));
    vec2 room=floor(grid);
    float lit=hash(room+floor(seed*57.));
    float lights=smoothstep(.44,.62,lit)*max(dark,evening*.52)*glass*pane*.81;
    col=mix(col,mix(vec3(1.,.72,.36),vec3(.9,.97,1.),step(.89,lit)),lights);
    gl_FragColor=paint(haze(col,depth));
    #include <encodings_fragment>
  }
`;
const skyFragment=palette+`
  uniform sampler2D horizon;
  uniform vec3 sunDir, sunK, top, mid, hor;
  varying vec3 vW;
  void main(){
    vec3 d=normalize(vW);
    float h=max(d.y,0.);
    // Mirror every other sector so no panorama edge cuts through the clouds.
    vec2 uv=vec2(1.-abs(mod(.41+atan(d.x,-d.z)*.63661977,2.)-1.),clamp(.068+d.y*1.68,.005,.999));
    vec3 cloudsAndCity=texture2D(horizon,uv).rgb;
    vec3 base=mix(hor,mid,smoothstep(0.,.26,h));
    base=mix(base,top,smoothstep(.2,.69,h));
    vec3 sunlit=lightFor(cloudsAndCity);
    float strength=(1.-smoothstep(.36,.57,h))*smoothstep(-.04,.012,d.y);
    vec3 c=mix(base,sunlit,strength*(.97-.39*clouds-.49*dark));
    c+=evening*vec3(.26,.097,.032)*(1.-smoothstep(0.,.24,h));
    float s=max(dot(d,sunDir),0.);
    c+=sunK*(pow(s,860.)*1.18+pow(s,18.)*.22);
    gl_FragColor=paint(c);
    #include <encodings_fragment>
  }
`;
const riverFragment=palette+`
  varying vec2 st;
  varying float depth;
  void main(){
    float t=clockSec;
    vec2 p=vec2(st.x*6.,st.y*.64);
    float waves=sin(8.*p.x+2.*sin(p.y+t*.67)+t*1.18)+.8*sin(p.y*4.+t*1.7+sin(p.x*11.));
    float farBank=smoothstep(.62,1.,st.x+waves*.031);
    float ripple=hash(floor(p*vec2(7.5,5.)))*.035;
    vec3 water=mix(vec3(.15,.43,.44),vec3(.39,.68,.75),.6+waves*.17);
    water=mix(water,vec3(.16,.34,.31)+vec3(.23,.12,.16)*sin(p.y*.11+waves*.62),farBank);
    water+=ripple+.23*smoothstep(1.5,1.82,waves);
    water*=1.-.56*smoothstep(.77,1.,st.x+.013*waves);
    gl_FragColor=paint(haze(lightFor(water),depth));
    #include <encodings_fragment>
  }
`;

function build(images,{T,scene,M,tex,ribbon,skyMat,ANISO}){
  const loop=ROUTE.key==='yamanote',chuo=ROUTE.key==='chuo';
  const color=hex=>new T.MeshLambertMaterial({color:hex});
  const texture=(name,srgb=false)=>{
    const t=new T.Texture(images[name]);
    t.anisotropy=Math.min(ANISO,4);
    if(srgb)t.encoding=T.sRGBEncoding;
    t.needsUpdate=true;
    return t;
  };
  const uniforms={air:{value:new T.Vector3()},clouds:{value:0},evening:{value:0},
    dark:{value:0},clockSec:{value:0},sunDir:skyMat.uniforms.sunDir};
  const sky=texture('skyline');
  sky.wrapS=T.ClampToEdgeWrapping;
  Object.assign(skyMat.uniforms,uniforms,{horizon:{value:sky}});
  skyMat.fragmentShader=skyFragment;
  const facades=['homes','offices'].map((name,index)=>new T.ShaderMaterial({
    uniforms:{...uniforms,office:{value:index},walls:{value:texture(name)}},
    vertexShader:cityVertex,fragmentShader:cityFragment
  }));
  const water=new T.ShaderMaterial({uniforms,fragmentShader:riverFragment,
    vertexShader:`varying vec2 st; varying float depth;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        st=uv; depth=-v.z; gl_Position=projectionMatrix*v;
      }`});
  const treeMat=new T.MeshBasicMaterial({map:texture('trees',true),alphaTest:.48,
    toneMapped:false,side:T.DoubleSide});
  const groves=[[],[]];
  function tree(s,x,y,h,k,pink=false){
    const w=h*(.77+.21*rnd(k-2));
    // Three intersecting crowns keep their volume in the side view.
    for(let i=0;i<3;i++)groves[pink?0:1].push({
      s,lat:x,h:y+h*.48,sx:w,sy:h,ry:rnd(k)*3+i*Math.PI/3,
      c:[0xfff6e4,0xdce8fb,0xf3e3d8,0xffffff][Math.floor(rnd(k+54)*4)]
    });
  }
  const panels=[];
  function finish(batch){
    groves.forEach((list,n)=>{
      const g=new T.PlaneGeometry(1,1),uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setX(i,n*.5+.002+uv.getX(i)*.496);
      batch(g,treeMat,list,660);
    });
    batch(new T.BoxGeometry(1,1,1),new T.MeshPhongMaterial({color:0x9dc7d1,
      transparent:true,opacity:.26,depthWrite:false,shininess:55}),panels,420);
  }
  let airliner;
  const fixed=[];
  const anchored=(group,s,x,h,range)=>{
    place(group,s,x,h);
    scene.add(group);
    fixed.push({group,s,range});
  };
  function member(group,geo,mat,x,y,z,rz=0){
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(x,y,z);
    mesh.rotation.z=rz;
    group.add(mesh);
    return mesh;
  }

  // Trusses are assembled in the landmark's frame. This keeps all braces on
  // one physical structure even where the underlying railway is curved.
  function framework(group){
    const parts=[],unit=new T.Vector3(0,1,0);
    function beam(a,b,width,c,depth=width){
      const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
      const q=new T.Quaternion().setFromUnitVectors(unit,dir.clone().normalize());
      const m=new T.Matrix4().compose(u.lerp(v,.5),q,new T.Vector3(width,dir.length(),depth));
      parts.push({m,c});
    }
    function finish(){
      const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),color(0xffffff),parts.length);
      parts.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
      group.add(mesh);
    }
    return {beam,finish};
  }

  function tower(red){
    const g=new T.Group(),frame=framework(g);
    const paint=red?0xd23f1d:0xa3b8ca,ivory=0xfff4db;
    const rings=red?[[0,28],[14,22],[29,16],[43,12],[55,9],[75,6],[90,5],[110,3.3],[123,2.5]]:
      [[0,13],[24,11],[51,9],[78,7],[105,6],[134,6],[159,5],[178,5]];
    const n=red?4:8;
    const pt=(i,j)=>{
      const [y,r]=rings[i],a=(j+.5)*Math.PI*2/n;
      return [Math.sin(a)*r,y,Math.cos(a)*r];
    };
    for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
      const c=red&&[6,8].includes(i)?0xe3cfc0:paint;
      frame.beam(pt(i-1,j),pt(i,j),red?1.85:1.08,c);
      frame.beam(pt(i,j),pt(i,j+1),.8,c);
      frame.beam(pt(i-1,j),pt(i,j+1),.79,c);
      frame.beam(pt(i-1,j+1),pt(i,j),.57,c);
    }
    frame.finish();
    const disc=(y,r,r2,h,c)=>member(g,new T.CylinderGeometry(r,r2,h,red?8:16),color(c),0,y,0);
    if(!red)disc(92,3.8,6.3,188,0xbacee2);
    else disc(59,1.85,3.1,118,0x9c3826);
    for(const [y,r] of red?[[72,13],[118,6.1]]:[[130,13],[168,8.9]]){
      disc(y-3,r,r*.69,4,ivory);
      disc(y,r,r,3,0x344f65);
      disc(y+2,r*.98,r+.7,1.6,ivory);
      disc(y+3,r*.77,r*.82,.8,paint);
    }
    const top=red?123:178;
    for(let i=0;i<6;i++)disc(top+3.5+i*7,1.7-i*.24,2-i*.24,7,i%2?paint:ivory);
    member(g,new T.SphereGeometry(.72,6,4),new T.MeshBasicMaterial({color:0xff4825}),0,top+42,0);
    anchored(g,red?3780:2820,red?254:392,-9,2080);
  }

  function aircraft(){
    const g=new T.Group(),pearl=color(0xfffdf3),tail=color(0x1f537e),navy=color(0x1c3048);
    const body=(x,y,z,w,h,d,mat)=>{
      const m=member(g,new T.SphereGeometry(1,16,9),mat,x,y,z);
      m.scale.set(w,h,d);
      return m;
    };
    body(0,0,0,21,2.48,2.56,pearl);
    body(18.05,.6,0,1.54,.55,1.36,navy);
    const fin=new T.Shape();
    fin.moveTo(-20,0);fin.lineTo(-22,7.7);fin.lineTo(-19.3,7.7);fin.lineTo(-12,0);
    member(g,new T.ExtrudeGeometry(fin,{depth:.3,bevelEnabled:false}),tail,0,0,-.15);
    for(const side of [-1,1]){
      const wing=member(g,new T.BoxGeometry(5.1,.37,21),pearl,-2,.18,side*10);
      wing.rotation.y=-side*.39;wing.rotation.x=-side*.09;
      member(g,new T.BoxGeometry(3,.27,8),pearl,-17,1,side*4).rotation.y=-side*.52;
      body(2,-1.6,side*6.9,2.7,1.29,1.29,tail);
      body(4.05,-1.6,side*6.9,.43,1.06,1.06,navy);
      body(0,.29,side*2.5,14,.22,.14,tail);
      member(g,new T.BoxGeometry(.4,.4,.4),new T.MeshBasicMaterial({color:side<0?0xf54c44:0x7effcb}),-6,1.23,side*19.5);
    }
    scene.add(g);
    return g;
  }

  function bridge(s){
    const g=new T.Group(),{beam,finish}=framework(g);
    for(const z of [-5.9,5.9]){
      const arch=u=>[11+41*u,8.66-10.2*(u*2-1)**2,z];
      for(let i=0;i<24;i++){
        beam(arch(i/24),arch((i+1)/24),1.28,0xb8b19f,1.14);
        if(i%2===0)beam(arch(i/24),[11+41*i/24,9.5,z],.64,0x938e81);
      }
      for(const x of [-13,11,52]){
        beam([x,-6.7,z],[x,10.1,z],2.5,0xb6b1a4,2.6);
        beam([x,10.1,z],[x,12.8,z],.36,0x4a5353);
      }
    }
    finish();
    anchored(g,s,0,0,830);
  }

  // Japanese shop signs are drawn once, with actual type instead of painted glyphs.
  const signs=new Map();
  function sign(s,x,y,width,height,words,bg,ry){
    const vertical=height>width,key=words+bg;
    if(!signs.has(key)){
      const map=tex(vertical?128:768,vertical?640:156,(ctx,w,h)=>{
        ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#fff7e1';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='900 92px "Noto Sans JP","Noto Sans TC",sans-serif';
        if(vertical)[...words].forEach((char,j)=>ctx.fillText(char,w/2,35+(j+.5)*(h-70)/words.length));
        else ctx.fillText(words,w/2,h/2+2,w-44);
        ctx.strokeStyle='#fff9eaa6';ctx.lineWidth=4;ctx.strokeRect(6,6,w-12,h-12);
      });
      signs.set(key,new T.MeshBasicMaterial({map,toneMapped:false}));
    }
    const face=new T.Mesh(new T.PlaneGeometry(width,height),signs.get(key));
    anchored(face,s,x,y,300);
    face.rotation.y+=ry;
  }
  function shop(j,s,x,h,box,lamp){
    const words=['電気街','カメラ','音響機器','レコード','ラジオ','ゲーム','模型店'];
    const bg=['#c93935','#2361a5','#186557','#cf5321'][j%4];
    const top=h-6;
    box(s,x+4.48,5,.9,11,2.26,0x354152);
    sign(s,x+4.96,5,2.13,10.92,words[j%words.length],bg,Math.PI/2);
    sign(s-1.15,x+4.48,5,.87,10.87,words[j%words.length],bg,0);
    box(s,x,top+1.36,9.6,2.55,.45,0x374651);
    sign(s-.24,x,top+1.36,9.53,2.45,['秋葉原','電気商会','ホビー館','秋葉電器'][j%4],bg,0);
    lamp(s,x+4.13,.85,.27,.2,11.7,0xffdfa3);
    box(s,x+4.44,.62,1.14,.23,11.95,j%2?0xa73730:0x245989);
  }

  // Keep the view from the elevated lines open toward Shiba and Sumida.
  function heightAt(s,x,h){
    if(x>0&&(BULLET&&s>2490&&s<3990||loop&&s>1390&&s<3010)){
      const terrace=8+x*.082+3.5*rnd(s+x);
      return Math.min(h,terrace);
    }
    if(chuo&&x>0&&s>1990&&s<6280)return Math.min(h,12+.18*x+rnd(s)*16);
    return h;
  }

  function bank(start,end,w,box){
    const stones=tex(256,512,(ctx,u,v)=>{
      ctx.fillStyle='#38464a';ctx.fillRect(0,0,u,v);
      for(let i=0;i<12;i++)for(let j=-1;j<12;j++){
        const r=rnd(i*123+j+44),x=i*u/12,y=(j+.5*(i%2))*v/12;
        ctx.fillStyle=['#817c67','#737768','#66695c','#76735e'][Math.floor(r*4)];
        ctx.fillRect(x+1,y+1,u/12-1.4,v/12-2);
        ctx.fillStyle='#e7dbb956';ctx.fillRect(x+1,y+1,2,v/12-2);
      }
      for(let i=0;i<3700;i++){
        ctx.fillStyle=i%2?'#29363145':'#b0b68a66';
        ctx.fillRect(rnd(i)*u,rnd(i+25)*v,2,3);
      }
    },true);
    const wall=new T.MeshLambertMaterial({map:stones});
    ribbon(start,end,5,[[9,-.62],[10,-7],[w,-7],[w+1.5,-2.55]],wall,{u:.18,v:.09});
    ribbon(start,end,5,[[w+1.5,-2.55],[w+4,-.93],[w+20,-.93],[w+21,-7.4]],color(0x667c41));
    for(let s=start;s<end;s+=5){
      box(s,w+1.55,-2.4,.45,.21,5.16,0xaea691);
      box(s,w+2.74,-1.22,.11,1.22,.1,0x2b4545);
      box(s,w+2.74,-.62,.1,.12,5.1,0x405955);
      tree(s,w+2.4,-3,2.65+2.13*rnd(s),s-11,s>4300&&rnd(s+2)>.62);
    }
  }

  function alongLine(a,b,box,lamp,atStation,batch){
    const posts=[],braces=[];
    // Alternate overhead anchor points and support the contact wires over both lines.
    for(let s=Math.ceil(a/42)*42;s<b;s+=42){
      if(airportTunnel(s)||atStation(s))continue;
      const offset=loopLat(s),span=offset+6.62;
      for(const d of [-1,1]){
        const x=d<0?-3.31:offset+3.31;
        posts.push({s,lat:x,h:3.95});
        box(s,x,.45,.5,.93,.53,0x6f7775);
        box(s,x,7.14,.48,.43,.44,0x374b56);
        box(s,x-d*.75,6.85,.13,2.08,.17,0x566875,-d*.84);
      }
      if(HANEDA){
        // White tubular portals on the open airport branch, with conductor hangers.
        box(s,offset/2,7.87,span+.2,.18,.2,0xc5cbcb);
        for(const x of [0,offset]){
          box(s,x,6.93,.08,1.92,.08,0x526269);
          box(s,x+.52,7.49,.062,1.16,.062,0x76888a,-.94);
          box(s,x,8.46,.065,1.18,.072,0x818e8e);
          for(let i=0;i<4;i++)box(s,x,6.36-i*.082,.175,.051,.18,0xe6e4d7);
        }
        continue;
      }
      for(const y of [7.31,7.97])box(s,offset/2,y,span+.5,.115,.18,0x415565);
      const count=Math.ceil(span/.85);
      for(let i=0;i<count;i++)braces.push({s,lat:-3.31+(i+.5)*span/count,h:7.64,
        sx:.073,sy:1.08,sz:.092,az:(i%2?1:-1)*.9});
      for(const x of [0,offset]){
        box(s,x,6.64,.064,1.29,.07,0x344658);
        for(let i=0;i<3;i++)box(s,x,7.16-i*.117,.24,.072,.23,0xc7d7cd);
        for(let i=1;i<4;i++)box(s+i*10.5,x,RT+5.875,.026,.87,.026,0x354452);
      }
    }
    batch(new T.CylinderGeometry(.119,.16,8.2,8),color(HANEDA?0xb2babd:0x617385),posts,690,true);
    batch(new T.BoxGeometry(1,1,1),color(0x4c5f6c),braces,480);
    if(BULLET||loop)tower(BULLET);
    if(HANEDA){
      airliner=aircraft();
      const tiles=tex(256,256,(ctx,w,h)=>{
        ctx.fillStyle='#b9c3d2';ctx.fillRect(0,0,w,h);
        for(let y=0;y<h;y+=12){
          ctx.fillStyle='#66717f';ctx.fillRect(0,y,w,3);
          ctx.fillStyle='#edf3fb';ctx.fillRect(0,y+3,w,1);
          for(let x=4;x<w;x+=16){ctx.fillStyle='#8693a6';ctx.fillRect(x,y,1,11);}
        }
      },true);
      M.metalRoof.map=tiles;
    }
    if(chuo)bridge(2350);

    // Trees break up the foreground without obstructing the adjacent tracks.
    for(let s=10;s<END;s+=10){
      if(atStation(s)||airportTunnel(s))continue;
      if(HANEDA){
        if(s<1450||s>2200&&s<2690)tree(s,11+rnd(s)*8,-12-elevAt(s),8+rnd(s+14)*6,s);
      }else if(BULLET){
        const garden=s>2010&&s<3550;
        if(garden||rnd(s)>.68)tree(s,-9-rnd(s)*9,-8,(garden?12:8)+rnd(s+15)*5,s);
      }else if(chuo&&((s>1990&&s<3610)||(s>4350&&s<6280))){
        if(rnd(s)>.4)tree(s,9.8,-2,3.6+rnd(s+3)*2.9,s,s>4350&&rnd(s+15)>.2);
      }else if(loop&&s>3490&&s<5120){
        tree(s,-9-rnd(s)*7,-3,7+rnd(s+14)*7,s);
      }else if(rnd(s)>.74){
        tree(s,loop?-10:12,-8,9+rnd(s+1)*7,s,chuo&&s>7300);
      }
    }
  }

  // Recessed service walkways, panel joints and translucent wind shields.
  function edge(s,x,d,box){
    const shield=BULLET;
    const tall=shield?1.18:.89;
    box(s,x,tall/2-.12,.26,tall+.24,4.13,rnd(s)>.5?0x899294:0x899498);
    box(s,x,tall,.3,.085,4.16,0x42515a);
    box(s,x-d*.15,.38,.12,.26,4.12,0x54585b);
    box(s,x-d*.17,.55,.18,.07,4.14,0xc4b994);
    box(s,x-d*.17,tall*.54,.086,tall,.075,0x626c71);
    box(s,x,tall+.33,.087,shield?1.03:.68,.11,0x41515f);
    box(s,x,tall+(shield?.84:.58),.08,.067,4.11,0x4c6270);
    if(shield)panels.push({s,lat:x,h:tall+.41,sx:.038,sy:.84,sz:4.04});
    else box(s,x,tall+.24,.07,.045,4.13,0x5f6e75);
  }

  const cladding=tex(256,512,(ctx,w,h)=>{
    ctx.fillStyle='#64717a';ctx.fillRect(0,0,w,h);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      ctx.fillStyle=['#746a61','#6d645d','#766b61'][(j*3+i)%3];
      ctx.fillRect(i*w/6+1,j*h/4+1,w/6-2,h/4-2);
      for(const dy of [6,120]){
        ctx.fillStyle='#2e3e48';ctx.fillRect(i*w/6+6,j*h/4+dy,4,3);
        ctx.fillStyle='#81909a';ctx.fillRect(i*w/6+6,j*h/4+dy-1,4,1);
      }
    }
    const gradient=ctx.createLinearGradient(0,0,w,0);
    gradient.addColorStop(0,'#201911d6');gradient.addColorStop(.53,'#372d2250');
    gradient.addColorStop(.72,'#ffedc950');gradient.addColorStop(1,'#071421ab');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  },true);
  const lining=new T.MeshBasicMaterial({map:cladding,toneMapped:false});
  function bore(start,end,stops,box,lamp){
    // Leave openings in the inner lining over the full length of each platform.
    let cursor=start;
    const runs=[];
    for(const st of stops){
      if(cursor<st.pos-154)runs.push([cursor,st.pos-154]);
      cursor=st.pos+58;
    }
    if(cursor<end)runs.push([cursor,end]);
    for(const [a,b] of runs){
      for(const [x,d] of [[-4.26,1],[loopLat(a)+4.26,-1]]){
        ribbon(a,b,3,[[x,-.1],[x,5.62],[x+d*1.18,6.85]],lining,{u:.134,v:.08});
        for(const y of [1.65,2.07,2.28,3.18]){
          const X=x+d*.32;
          ribbon(a,b,4,[[X,y],[X+d*.084,y+.064],[X,y+.135]],y===3.18?M.mast:M.steel);
        }
        for(let s=a+2;s<b-1;s+=15){
          box(s,x+d*.32,3.16,.22,6.47,.18,0x263544);
          box(s,x+d*.4,4.73,.47,.47,3.45,0x202f38);
          lamp(s,x+d*.66,4.68,.1,.21,3.11,d===1?0xffe2ac:0xffeed4);
          if(s+5<b)lamp(s+4.98,x+d*.48,1.02,.055,.088,8.12,0x96afaf);
        }
        for(let s=a+16;s<b-5;s+=80){
          box(s,x+d*.48,2.2,.44,2.47,1.17,0xb54137);
          lamp(s,x+d*.75,2.66,.11,.43,.92,0xffedde);
          lamp(s,x+d*.75,3.67,.09,.42,1.56,0x2abf84);
        }
      }
    }
    for(const stop of stops){
      const label=stop.ja;
      for(let s=stop.pos-135;s<stop.pos+26;s+=30){
        sign(s,-9.36,4.4,10.1,1.94,label,'#174574',Math.PI/2);
        for(const x of [-8,13]){
          box(s,x,4.18,.79,5.6,.82,0xb8c7ce);
          box(s,x,4.24,.81,.47,.84,0xa3213b);
        }
      }
    }
  }

  let look;
  const fogColor=new T.Color(),lampColor=new T.Color(0x273342),tunnelAmbient=new T.Color(0xd3e3ff);
  function lighting(key,L){
    look=L;
    const skyColor=uniforms.air.value;
    skyColor.set((L.fog[0]>>16)/255,((L.fog[0]>>8)&255)/255,(L.fog[0]&255)/255);
    uniforms.evening.value=key==='golden'?.54:key==='dusk'?1:key==='first'?.72:0;
    uniforms.dark.value=key==='night'?1:key==='first'?1-dawnK():0;
    uniforms.clouds.value=key==='showers'?cloudCover(S.t):key==='rain'?1:0;
    treeMat.color.setHex(0xffffff).lerp(new T.Color(0xffab72),uniforms.evening.value*.57)
      .lerp(new T.Color(0x869cac),uniforms.clouds.value*.67)
      .lerp(new T.Color(0x212f4d),uniforms.dark.value);
    M.ballast.color.setHex(0xb9afa2).lerp(new T.Color(0x687987),rainLevel());
    fogColor.setHex(L.fog[0]);
  }
  let last=-Infinity;
  function tick(s,t){
    uniforms.clockSec.value=t;
    if(Math.abs(s-last)>6){
      for(const obj of fixed)obj.group.visible=Math.abs(s-obj.s)<obj.range;
      last=s;
    }
    if(!HANEDA)return;
    const inside=smooth(1690,1740,s)*(1-smooth(2120,2160,s))+smooth(2730,2770,s);
    const platform=STATIONS.some(st=>s>=st.pos-175&&s<=st.pos+60);
    R3.sun.intensity=look.sunI*(1-inside);
    R3.hemi.color.setHex(look.hs).lerp(tunnelAmbient,inside);
    R3.hemi.intensity=look.hI+(platform?1.37-look.hI:.64-look.hI)*inside;
    R3.head.intensity=look.head+(2.1-look.head)*inside;
    scene.fog.color.copy(fogColor).lerp(lampColor,inside);
    scene.fog.near=look.fog[1]*(1-inside)+16*inside;
    scene.fog.far=look.fog[2]*(1-inside)+235*inside;
    // A climbing departure crosses the approach while the line is above ground.
    const progress=((t+16)%112)/112;
    airliner.visible=s<1570&&progress<.92;
    if(airliner.visible){
      place(airliner,1380+300*progress,-602+1500*progress,46+126*progress,.23);
      airliner.rotation.z=.11;
    }
  }
  return {facades,tree,finish,water,bank,heightAt,alongLine,edge,bore,shop,lighting,tick};
}
