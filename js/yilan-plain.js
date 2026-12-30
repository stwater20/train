'use strict';
// Toucheng to Yilan. X increases westward on the southbound run.
// Reflect the sky in flooded plots between the raised field paths. The
// fragment uses the existing weather clock and panorama, no reflection pass.
function plainRice(M){
  const kit=R3x.valleyArt?.kit;
  if(!kit)return M.grass;
  const fields=kit.surface(`
    uniform sampler2D rice,panorama;
    vec3 surfaceColor(float d){
      vec2 q=vec2(abs(road.x),road.y);
      vec2 u=vec2((q.x-10.)/31.,(q.y+.17*q.x)/59.);
      vec2 plot=floor(u);
      float k=hash(plot+sign(road.x)*47.);
      vec2 bank=min(fract(u),1.-fract(u))*vec2(31.,59.);
      float r=min(bank.x,bank.y);
      float sway=sin(p.z*.39+p.x*.35+time*1.62)+.45*sin(p.z*.68+time*2.32);
      float wave=valueNoise(p.xz*.064+vec2(.37,-.53)*time);
      float grain=texture2D(rice,p.xz*.122+vec2(sway*.009,0.)).g;
      float detail=1.-smoothstep(27.,63.,d);
      float row=sin((k<.82?q.x:q.y)*9.8+sway*.22);
      float light=valueNoise(p.xz*.015+time*.006);
      vec3 blades=mix(vec3(.32,.58,.19),vec3(.93,.77,.25),smoothstep(.32,.97,k));
      blades*=.40+.7*grain+.16*wave+.17*light+.08*row*detail;
      vec3 c=blades;
      if(k<.37||r<1.35){
        vec3 eye=normalize(p-cameraPosition);
        float heading=.49+atan(eye.x,-eye.z)*.63661977+time*.00022;
        float ripple=.026*(wave-.5)+sway*.004;
        vec3 reflection=texture2D(panorama,vec2(heading,clamp(.05-1.68*eye.y+ripple,.05,.61))).rgb;
        float slope=.045+.033*sin(heading*24.)+.012*sin(heading*94.);
        reflection=mix(vec3(.19,.33,.32),reflection,smoothstep(.0,slope,-eye.y+ripple));
        vec3 water=mix(vec3(.22,.39,.36),reflection,.70+.18*light);
        water+=vec3(.19,.17,.12)*smoothstep(.91,1.,abs(sway)*.77)*detail;
        c=mix(water,blades,detail*.66*smoothstep(.63,.99,row)*smoothstep(1.35,1.7,r));
      }
      float aa=clamp(d*.001,.035,.52);
      vec3 grass=vec3(.49,.57,.27)*(.49+.64*grain+.22*light);
      return mix(grass,c,smoothstep(.47-aa,.47+aa,r));
    }
  `,{rice:{value:kit.rice},panorama:M.ground.uniforms.panorama});
  // yilanStrip supplies signed track offsets and true chainage as UVs.
  fields.userData.trackUV=true;
  return fields;
}
const plainFarms=[
  [458,1820],[2310,5350],[7090,9065],[9235,10620],[11310,12720]
];
function yilanPlainGround(api){
  const {T,S0,S1,M,tex,ribbon}=api;
  const soil=new T.MeshLambertMaterial({color:0x706751,side:T.DoubleSide});
  const meadow=plainRice(M),[bankA,bankB]=YILAN_PLAIN_RIVER;
  const pavement=tex(512,512,(c,w,h)=>{
    c.fillStyle='#989888';c.fillRect(0,0,w,h);
    for(let i=0;i<8500;i++){
      c.fillStyle=i%2?'#67675833':'#d1d4b233';
      c.fillRect(w*rnd(3*i+88),h*rnd(i+684),3.7,2);
    }
    for(let i=0;i<512;i+=128){
      c.fillStyle='#575c542d';c.fillRect(i,0,1,512);c.fillRect(0,i,512,1);
    }
  },true);
  const earth=new T.MeshLambertMaterial({map:pavement,side:T.DoubleSide});
  const edges=plainFarms.flat();
  function strip(a,b){
    const cuts=[a,...edges.filter(x=>x>a&&x<b),b];
    for(let i=1;i<cuts.length;i++){
      const start=cuts[i-1],end=cuts[i];
      const farm=plainFarms.some(([lo,hi])=>start>=lo&&end<=hi);
      const x=farm?-9:start>5000&&end<7100?-30:-87;
      const w=farm?13:96;
      const cut=(left,right,mat)=>yilanStrip(api,start,end,10,()=>{
        const line=[[left,-.1]];
        for(const t of [-325,-225,-145,-95,0,95,145,225,325])if(t>left&&t<right)line.push([t,-.1]);
        return [...line,[right,-.1]];
      },mat);
      cut(-600,x,meadow);cut(x,w,farm?M.grass:earth);cut(w,600,meadow);
    }
    ribbon(a,b,8,[[-2.6,-.02],[LOOP_LAT+2.6,-.02]],soil);
    for(const [x,z] of [[-9,-2.65],[LOOP_LAT+2.65,13]])ribbon(a,b,6,[[x,-.035],[z,-.035]],M.grass,{u:.16,v:.16});
  }
  strip(S0,9124);strip(9170,bankA);strip(bankB,S1);
  // Short span at K65+747. Set both levees against the actual endpoints
  // of the channel so that the water stays level under the rising grade.
  const stream=yilanRiverMaterial(T,tex),waterY=fr(9147).y-3.2;
  yilanStrip(api,9124,9170,2,(s,h)=>{
    const shape=1-smooth(0,9,Math.min(s-9124,9170-s));
    return [-600,-320,-100,-12,12,100,320,600].map(x=>[x,shape*(-.1)+(1-shape)*(waterY-h-.5)]);
  },soil);
  yilanStrip(api,9126,9168,4,(_,h)=>[-600,-320,-100,0,100,320,600].map(x=>[x,waterY-h]),stream,.034);
  // Across the plain the high ground recedes to the west. The eastern
  // horizon stays open, with just low windbreaks and farm roofs.
  const mountains=R3x.valleyArt?.islandRidge||new T.MeshLambertMaterial({color:0x476751,side:T.DoubleSide});
  yilanStrip(api,S0,S1,17,s=>{
    const setback=255+200*smooth(7100,11000,s)+67*Math.cos(s*.002);
    const comb=1+.24*Math.sin(.004*s)+.14*Math.sin(.009*s)+.054*Math.cos(.031*s);
    const peak=1+.14*Math.sin(.0028*s)+.09*Math.cos(.005*s)+.02*Math.sin(.022*s);
    return [[setback,-3],[setback+75,22*comb],[setback+152,53*comb],[setback+216,40*comb],
      [setback+355,117*peak],[setback+450,90*peak],[setback+604,180*peak],[setback+742,163*comb],
      [setback+997,267*peak],[setback+1310,317*peak]];
  },mountains);
}
function yilanPlainLandscape(api){
  yilanStations(api);
  yilanRiver(api);
  yilanJiaoxi(api);
  yilanCity(api);
  yilanPlainLots(api);
}
function yilanPlainLots(api){
  const {tree,shrub,ribbon,box,T,M,tex}=api;
  const {lot,flush}=touristLots(api),pools=[];
  const creek=lot(9147,1);
  creek(0,LOOP_LAT/2-1,-.52,46.2,LOOP_LAT+5.8,1.02,0x8a8b80);
  for(const x of [-3,LOOP_LAT+1]){
    for(let k=-22;k<=22;k+=2)creek(k,x,.51,.06,.06,1.04,0x838c85);
    for(const h of [.51,1])creek(0,x,h,46,.06,.06,0xc6cebf);
  }
  for(const j of [-22.7,0,22.7])creek(j,1,-1.91,1.8,10,3.8,0xa7a492);
  const concrete=new T.MeshLambertMaterial({color:0x9e9d85,side:T.DoubleSide});
  const water=yilanRiverMaterial(T,tex);
  water.side=T.DoubleSide;
  const wall=[0xd2b897,0xf0e1c8,0xb6785c,0xb7b8ae,0xcab996,0x9ea6ac];
  const roof=[0x973f30,0x477684,0x7d6558,0x88614d,0x424f57,0x35788a];
  const choose=(arr,k)=>arr[Math.floor(rnd(k)*arr.length)];
  const homes=new Map();
  function building(s,x,floors,width,depth,k,tiles=false){
    const h=floors*3.12,high=Math.abs(x)>95,draw=lot(s,x);
    if(!homes.has(floors))homes.set(floors,[]);
    homes.get(floors).push({s,lat:x,h:h/2-.18,sx:depth,sy:h+.36,sz:width,c:choose(wall,k)});
    const cap=choose(roof,k+7);
    if(tiles){
      draw(0,0,h+.4,width,depth*.64,.91,0x766048);
      for(const d of [-1,1])draw(0,d*depth*.251,h+.61,width+1,depth*.56+.38,.22,cap,'box',-d*.268);
      draw(0,0,h+1.26,width+1,.4,.38,0x763e30);
      if(!high)draw(0,-depth*.5-.58,h-.4,width+.5,1.7,.14,0x615a4f,'box',.15);
    }else{
      draw(0,0,h,width+.62,depth+.65,.41,0xb8ac93);
      draw(-1,.46,h+.8,width*.49,depth*.68,1.56,cap);
      if(!high){
        // Stainless steel rooftop tank and a narrow concrete balcony.
        draw(2.16,-1,h+1.04,1.42,1.42,1.88,0xb5bfc2,'round');
        for(const level of [.27,1.25,1.89])draw(2.16,-1,h+level,1.47,1.47,.09,0x656e71,'round');
        for(let j=1;j<floors;j++){
          draw(0,-depth/2-.41,3.12*j,width,.99,.24,cap);
          draw(0,-depth/2-.86,3.12*j+.5,width,.11,.93,0xbeb4a3);
          draw(0,-depth/2-.86,3.12*j+1,width,.13,.08,0x43484b);
        }
      }
    }
  }
  const clear=(s,r)=>!CROSSINGS.some(c=>Math.abs(c-s)<r)&&Math.abs(s-4419)>35;
  function row(a,b,x,w,offset,apart=1){
    for(let s=a+9;s<b-9;s+=w+apart){
      if(!clear(s,15))continue;
      const k=Math.floor(s)*7+offset;
      if(rnd(k+2)<.16){tree(s,x,-.05,8+5*rnd(k),k);continue;}
      const n=(offset%2?2:3)+Math.floor(rnd(k)*2);
      building(s,x,n,w,10,k,rnd(k+5)>.73);
      if(rnd(k+42)<.47)shrub(s+w*.31,x-Math.sign(x)*6,0,2,1.5,k);
    }
  }
  // Separate built-up districts, with breaks at crossings and at the
  // streets reserved for the west and east station entrances.
  for(const [a,b] of [[-560,458],[1820,2310],[5350,5680],[6930,7090],[10620,11310],[12720,13190],[15000,15590]]){
    for(const d of [-1,1]){
      const boundary=d>0?14:10;
      for(let j=0;j<2;j++)row(a,b,d*(56+j*19),10+j*3,3+j+d,2);
      if(a===1820||a===10620||a===-560){
        const mid=a<0?-90:a===1820?2115:10920;
        row(a,mid-69,d*(boundary+8),11,d+10);
        row(mid+73,b,d*(boundary+8),12,d+31);
      }else row(a,b,d*(boundary+8),10,d+11);
      for(let s=a+2;s<b;s+=12){
        if(!clear(s,11)||Math.abs(s-2115)<55||Math.abs(s-10920)<62||Math.abs(s+90)<54)continue;
        tree(s,d*(boundary+1),-.12,5+4*rnd(s),s*3+d);
      }
      const side=(d<0?-1:1)*35;
      ribbon(a,b,7,[[side-4,.015],[side+4,.015]],M.asphalt);
      for(let s=a+4;s<b;s+=9)box(s,side,.057,.11,.02,3,0xf8d591);
    }
  }
  // Detail falls off in three bands. Small tree groups separate the rice
  // plots. Leave long unobstructed glances through to the mountains.
  for(const [a,b] of plainFarms){
    for(const d of [-1,1]){
      const x=d<0?-8.55:12.14;
      const far=d*1.38+x;
      const verge=d<0?-5.85:9.8;
      const profile=[[x,-.15],[x,.24],[x+d*.16,.24],[x+d*.16,.075],[far,.075],[far,.24],[far+d*.16,.24],[far+d*.16,-.16]];
      // Break the irrigation ditch into culverts at the road approaches.
      let left=a;
      for(const right of [...CROSSINGS.filter(at=>at>a&&at<b),b+6]){
        if(right-6>left){
          ribbon(left,right-6,8,profile,concrete,{closed:true,caps:true});
          ribbon(left,right-6,8,[[x+d*.15,.14],[far,.14]],water);
        }
        left=right+6;
      }
      for(let s=a+2;s<b;s+=6.4){
        if(!clear(s,10))continue;
        const k=Math.floor(s*11)+d*43;
        const group=Math.sin(.032*s+2*d)+.68*Math.sin(.086*s+d);
        if(group>.1)shrub(s,verge,.02,1.4+1.5*rnd(k),.67+1.1*rnd(k+2),k);
        if(group>1.03&&Math.abs(s-8390)>90){
          tree(s+1,d*(15+7*rnd(k)),-.13,5+rnd(k+12)*6,k);
          shrub(s+4,x-d*.8,.04,2.48,1.9,k+3);
        }
      }
      for(let s=a+36;s<b-26;s+=48){
        const k=7*s+103*d;
        if(!clear(s,20))continue;
        const distant=rnd(k)<.43?112:159;
        const low=d*(distant+10*rnd(k+1));
        if(rnd(k+3)>.44)building(s,low,1+Math.floor(3*rnd(k+6)),10+6*rnd(k),12,k,rnd(k+31)>.48);
        for(let j=-1;j<=1;j++)tree(s+8*j,low+14*d,-.14,6+10*rnd(k+18+j),k+j);
        if(rnd(k+4)>.38||Math.abs(s-8390)<100)continue;
        const off=d*(42+28*rnd(k+5));
        building(s,off,1+Math.floor(rnd(k+17)*3),14,9,k+9,rnd(k+21)>.4);
        tree(s-12,off-d*2,-.15,11,k+2);
        tree(s+11,off+d*3,-.15,8,k+3);
        for(let j=-3;j<=3;j++)shrub(s+3*j,off+d*7,-.1,2.8,2.9+1.6*rnd(k+j),k+j);
      }
      // Cypress windbreaks and small farm compounds in the distance.
      for(let s=a+12;s<b;s+=17){
        const k=13*s+d;
        if(rnd(k)>.39)tree(s,d*(206+67*rnd(k+71)),-.12,8+10*rnd(k+7),k);
        if(rnd(k+4)>.78)building(s,d*241,3,16,12,k);
      }
    }
  }
  const cube=new T.BoxGeometry();
  for(const [n,list] of homes)api.batch(cube,api.facade(n),list,760,true);
  // Near the village the crossing roads continue beyond the barrier.
  for(const c of CROSSINGS){
    if(c===6522||c===14247)continue;
    for(const d of [-1,1]){
      const x=d*21.91,far=d*(plainFarms.some(([a,b])=>c>a&&c<b)?164:39);
      ribbon(c-4,c+4,.72,[[x,.054],[far,.048]],M.asphalt);
      const b=lot(c,d);
      for(let j=23;j<Math.abs(far)-3;j+=7.5)b(0,j,.08,.11,3.3,.016,0xf3d484);
      for(let j=29;j<Math.abs(far)-5;j+=27){
        tree(c+6,d*j,-.11,6+rnd(j+c)*4,c+j);
        b(-4,j,3.45,.22,.22,7,0x7f8381,'round');
        b(-3.34,j,6.79,.17,.13,1.6,0x777f83,'box',0,1.31);
        b(-2.65,j,6.94,.71,.29,.14,0xf5dc9c,'arch');
      }
    }
  }
  // The small watercourse is lined by reeds, not a second open river.
  for(const d of [-1,1]){
    for(let i=0;i<70;i++){
      const k=12*i+d;
      const x=d*(13+i*4.6+1.8*rnd(k));
      for(const s of [9123,9171]){
        const side=s>9147?1:-1;
        shrub(s+side*(1.2+rnd(k+9)*3),x,-.3,3.3,2.1+2.3*rnd(s+k),k+s);
        shrub(s-side*4,x+1,-1.98,2.8,2.4+1.2*rnd(k),k+11);
        if(rnd(k+18)>.38)tree(s+side*(6+rnd(k+7)*15),x,-.19,7+rnd(s+k)*9,s+k);
      }
    }
  }
  localStations();
  expressway();
  flush();
  yilanPools(api,pools);
  function localStations(){
    const scooterTire=new T.CylinderGeometry(.21,.21,.14,14).rotateZ(Math.PI/2);
    const tires=[],hubs=[];
    function scooter(b,s,x,offset,k){
      const paint=choose([0x9c372a,0xc4d3d6,0x42454c,0xeae4df,0x6c8689],k);
      const trim=0x353a41;
      for(const lateral of [7.58,8.79]){
        tires.push({s:s+offset,lat:x+Math.sign(x)*lateral,h:.36,ry:Math.PI/2});
        hubs.push({s:s+offset,lat:x+Math.sign(x)*lateral,h:.36,ry:Math.PI/2,sx:.56,sy:.56,sz:1.26});
      }
      b(offset,8.21,.424,.38,1.18,.126,trim);
      b(offset,7.77,.598,.48,.84,.36,paint,'box',-.1);
      b(offset,7.78,.789,.45,.81,.126,trim,'box',-.05);
      b(offset,8.64,.701,.438,.237,.64,paint,'box',.247);
      b(offset,8.72,.568,.32,.5,.118,trim,'box',.09);
      b(offset,7.339,.656,.34,.06,.097,0xa63722);
      b(offset,7.339,.542,.257,.069,.135,0xf2f0df);
      b(offset,8.57,1.026,.68,.08,.087,trim);
      b(offset,8.61,1.025,.36,.26,.184,paint);
      b(offset,8.758,1.028,.235,.033,.131,0xffecc4);
      for(const d of [-1,1]){
        b.bar([offset+d*.17,8.57,1.03],[offset+d*.29,8.55,1.26],.023,trim);
        b(offset+d*.32,8.55,1.26,.127,.056,.091,trim);
      }
    }
    // Flat-roof station buildings. The closed entrance at Dingpu faces
    // away from the two side platforms. Sicheng retains the taller stair
    // parapet and the cream-tiled canopy.
    for(const [s,x,name,w,h] of [[-92,-18,'頭城',34,6.8],[2115,-14,'頂埔',19,4.1],[10920,20,'四城',30,4.6]]){
      const b=lot(s,x),slab=name==='四城'?0xbfb191:0xd0cfc5;
      const skin=name==='頭城'?0x79948f:0x9b5743;
      const face=name==='頂埔'?0x435354:0x3e505a;
      // Glazing with a graduated reflection, station posters and a shallow
      // lintel above each bay. Reserve a clear strip for the bilingual sign.
      const front=tex(1024,192,(c,W,H)=>{
        c.fillStyle=name==='四城'?'#c5b994':'#cecdbb';c.fillRect(0,0,W,H);
        const dx=W/w,dy=H/h;
        c.fillStyle='#61451a23';
        for(let z=3;z<W;z+=6)c.fillRect(z,0,.85,H);
        for(let z=0;z<H;z+=4)c.fillRect(0,z,W,.68);
        const glass=c.createLinearGradient(0,H*.22,0,H*.92);
        glass.addColorStop(0,'#4d636a');glass.addColorStop(.4,'#849997');glass.addColorStop(.68,'#45565b');glass.addColorStop(1,'#29363b');
        for(let i=-Math.floor(w/5)+1;i<=Math.floor(w/5)-1;i++){
          const x=W/2+i*2.45*dx,top=H-3.06*dy,height=(Math.abs(i)<2?3:1.89)*dy;
          c.fillStyle='#584f40';c.fillRect(x-dx*1.09,top-3,2.18*dx,height+6);
          c.fillStyle=glass;c.fillRect(x-dx*1.04,top,2.08*dx,height);
          for(let m=0;m<7;m++){
            c.fillStyle=['#151e2245','#1927253d','#f4e4bb22'][m%3];
            const length=(.12+rnd(m+3*i)*.32)*height;
            c.fillRect(x-dx*(.98-.28*m),top+height-length,dx*.28,length);
          }
          c.fillStyle='#c5c8b9';
          c.fillRect(x-2,top,3,height);c.fillRect(x-dx,top+.42*dy,2*dx,3);
          if(i===3||i===-2){
            c.fillStyle=i===3?'#b3cfce':'#eed9b4';c.fillRect(x+.1*dx,top+.69*dy,.7*dx,dy);
            c.fillStyle='#536875';c.fillRect(x+.1*dx,top+.69*dy,.7*dx,dy*.18);
            for(let n=0;n<6;n++)c.fillRect(x+.18*dx,top+(1.01+n*.08)*dy,dx*.51,1.1);
          }
        }
        const edge=c.createLinearGradient(0,0,0,H*.46);
        edge.addColorStop(0,'#0d1e2d55');edge.addColorStop(1,'#3d364100');
        c.fillStyle=edge;c.fillRect(0,0,W,H*.46);
      });
      for(const direction of [-1,1]){
        const mesh=new T.Mesh(new T.PlaneGeometry(w,h),
          new T.MeshLambertMaterial({map:front,emissiveMap:front,emissive:0x1e2123}));
        mesh.position.copy(b.point(0,direction*5.145,h/2));
        mesh.rotation.y=-fr(s).th+direction*Math.sign(x)*Math.PI/2;
        mesh.receiveShadow=true;api.scene.add(mesh);R3x.yilanTiles.push([mesh,s,s]);
      }
      b(0,0,h/2-.18,w,10,h+.25,slab);
      b(0,0,h,w+.6,11,.33,0xb6b29f);
      b(0,.3,h+.58,10.1,11.4,1.14,slab);
      b(0,.3,h+1.12,10.42,11.76,.14,skin);
      b(0,0,.02,w+4,14,.22,0xbebbad);
      for(const dir of [-1,1]){
        const j=dir*5.03;
        for(let m=-Math.floor(w/5)+1;m<=Math.floor(w/5)-1;m++){
          const x=m*2.45;
          const door=Math.abs(m)<2;
          b(x,j,door?1.71:2,2.11,.16,door?3.24:1.92,face);
          b(x,j+dir*.1,2,.08,.1,2.9,0x817f73);
          b(x,j+dir*.1,2.86,2.28,.14,.09,slab);
          b(x-1.14,j+dir*.07,h/2,.18,.24,h,0xe6e0cf);
        }
        b(0,j,.05+h*.75,w+1,1.96,.15,0x888177);
        b(0,j,.15+h*.75,w+1,1.96,.09,skin);
      }
      b.board(0,-5.94,h+.59,7.2,1.4,name+'車站','#f2efe2','#233958');
      // Face a second sign towards the forecourt, above the central bay.
      const rear=lot(s,x+Math.sign(x)*6.03);
      const caption=tex(512,128,(ctx,W,H)=>{
        ctx.fillStyle='#e2e1d3';ctx.fillRect(0,0,W,H);
        ctx.textAlign='center';ctx.fillStyle='#1d3250';ctx.font='bold 73px system-ui';
        ctx.fillText(name+'車站',W*.5,78);
        ctx.font='25px system-ui';ctx.fillText(STATIONS.find(st=>st.name===name).en.toUpperCase(),W*.5,114);
      });
      b(0,5.74,h+2.018,7.6,.46,1.63,0xd1d1c4);
      const panel=new T.Mesh(new T.PlaneGeometry(7.4,1.57),new T.MeshLambertMaterial({map:caption,emissiveMap:caption,emissive:0x4c4c42}));
      panel.position.copy(rear.point(0,0,h+2.018));
      panel.rotation.y=-fr(s).th+Math.sign(x)*Math.PI/2;
      api.scene.add(panel);R3x.yilanTiles.push([panel,s,s]);
      for(const sign of [-1,1]){
        b(sign*4.69,5.39,h*.48,.48,.83,h,0xafa690);
        b(sign*3.4,6.29,.13,2.85,2.3,.22,0x8b8a83);
        for(let j=0;j<5;j++){
          if(j===1&&sign<0)continue;
          scooter(b,s,x,sign*(5.36+j*1.02),s+sign*j);
          b(sign*(4.86+j*1.02),8.21,.094,.056,2.31,.012,0xefeee4);
        }
        b(sign*3.2,11.5,.094,4.26,.12,.017,0xf3d495);
        // Stone planters, privet and a street lamp at each end.
        const dist=sign*(w/2-2);
        b(dist,9.62,.29,3.6,1.89,.44,0x886453);
        b(dist,9.62,.54,3.75,1.98,.14,0xc0b69e);
        tree(s+dist,x+Math.sign(x)*9.62,.38,6.3+1.8*rnd(s+sign),s+dist);
        shrub(s+dist,x+Math.sign(x)*9.62,.56,1.56,.89,s+dist);
        b(dist+sign*2.46,9.59,2.67,.145,.145,5.4,0x495658,'round');
        b(dist+sign*2.46,9.59,5.34,.7,.7,.25,0xffdaa4,'arch');
        b(dist+sign*2.46,9.59,5.55,.76,.76,.15,0x384645);
      }
      b(0,5.78,h-1,9.2,1.73,.23,0x817866);
      b(0,6.48,h-1.16,8.7,.14,.085,0xffdfa3,'arch');
      b(0,10,.006,w+10,7.6,.15,0xa7a39a);
      for(let k=-2;k<=2;k++){
        b(k*1.1,5.25,1.57,.13,.21,3.14,0xe2d9c2);
        b(k*1.1,7,.22,1,.83,.28,0xa39e90);
      }
      for(const sign of [-1,1]){
        for(let k=0;k<5;k++){
          const l=sign*(w/2+5+k*6.7);
          tree(s+l,x,-.11,7+6*rnd(s+k+sign),s+sign*k);
          shrub(s+l+2,x+4,-.06,3,2.6,s-k);
        }
        pools.push([s+sign*5,x-Math.sign(x)*6,12,5,.17,0xffcf8e]);
      }
      if(name!=='頂埔')continue;
      const f=lot(s+28,1);
      // Glazed pedestrian bridge, silver panels and the staircase roofs.
      f(0,1,7.52,3.25,15,.5,0x969b99);
      for(const z of [-1,1]){
        f(z*1.43,1,8.97,.12,14.91,2.4,0x61797a);
        f(z*1.5,1,8.19,.11,15,.92,0xcecfc5);
        for(let j=-6;j<=8;j++)f(z*1.51,j,9,.09,.083,2.4,0xb4bdba);
        f(z*.81,1,10.36,1.78,15.55,.19,0x797f7c,'box',0,-z*.18);
      }
      for(const sign of [-1,1]){
        const m=sign<0?-5.5:8;
        f(0,m,4.3,2.75,1.6,6.53,0xc7c6b5);
        const start=sign<0?-1:1;
        f.bar([start*1.42,m,7.36],[start*12.36,m,1.21],2.05,0x838878,'box',.39);
        for(let k=0;k<32;k++)f(start*(1.6+k*.342),m,7.64-k*.193,.37,2,.21,0xd1d0c4);
        for(const side of [-.95,.95]){
          f.bar([start*1.42,m+side,8.7],[start*12.36,m+side,2.48],.096,0x646f68);
          for(let j=0;j<12;j++)f(start*(1.55+j*.97),m+side,8.08-j*.55,.08,.08,1.2,0x929889);
        }
      }
    }
    api.batch(scooterTire,new T.MeshLambertMaterial({color:0x24282d}),tires,190);
    api.batch(scooterTire,new T.MeshLambertMaterial({color:0xa9adad}),hubs,190);
  }
  function expressway(){
    // Our two local transport graphs intersect near 4.42 km. Split the
    // decks of National Freeway 5 and keep both bores clear of catenary.
    for(const lane of [-1,1]){
      const s=4419+lane*6.65,b=lot(s,1);
      const z=x=>x*.068;
      for(let i=-12;i<=12;i++){
        const x=i*34;
        for(const [h,w,t,c] of [[10.1,10.1,1.78,0x8b918f],[11.1,12.64,.56,0xbdbdb4],[11.47,12.26,.2,0x444d52]]){
          b(z(x),x,h,w,34.18,t,c,'box',0,0,.068);
        }
        for(const d of [-1,1]){
          b(z(x)+d*6.19,x,11.9,.38,34.18,1.04,0xbfbdb0,'box',0,0,.068);
          b(z(x)+d*6.19,x,12.4,.39,34.18,.14,0xdce0d3,'box',0,0,.068);
        }
        if(i===12)continue;
        b(z(x+17),x+17,4.3,3.54,2.66,10.6,0xadada5);
        b(z(x+17),x+17,8.64,9.42,3,1.48,0xa4a7a3);
        if(Math.abs(i)>7)continue;
        b(z(x)+lane*5.7,x,16.3,.16,.16,8.3,0x676f72);
        b(z(x)+lane*4.57,x,20.3,2.42,.21,.18,0x6e7878);
        b(z(x)+lane*3.67,x,20.16,.81,.41,.19,0xffdb82,'arch');
        if(i%3!==0)continue;
        b(z(x)+lane*3,x,12.76,2.39,9.3,2.54,i%2?0x99765c:0xe4ebe7);
        b(z(x)+lane*3,x,13.34,2.47,8.92,.98,0x435968);
      }
    }
  }
}

// Bake the wheels, roof pillars and lamps once for all the crossing queues.
// A local -Z nose points at the closed gate after render3d places the car.
function yilanCrossingCars(T){
  const models=[];
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.19});
  const box=new T.BoxGeometry().toNonIndexed();
  const wheel=new T.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2).toNonIndexed();
  const swatch=[0xeeebe1,0x434e58,0xb33c28,0x6b96aa,0x98978f];
  function body(id){
    const points=[],normals=[],colors=[],v=new T.Vector3(),tint=new T.Color();
    const paint=swatch[id],tall=id%2;
    function part(x,y,z,w,h,d,c,pitch=0,geom=box){
      tint.setHex(c);
      const rot=new T.Matrix4().makeRotationX(pitch);
      for(let i=0;i<geom.attributes.position.count;i++){
        v.fromBufferAttribute(geom.attributes.position,i);
        v.set(v.x*w,v.y*h,v.z*d).applyMatrix4(rot);
        points.push(v.x+x,v.y+y,v.z+z);
        v.fromBufferAttribute(geom.attributes.normal,i).applyMatrix4(rot);
        normals.push(v.x,v.y,v.z);
        colors.push(tint.r,tint.g,tint.b);
      }
    }
    const trim=0x293139,lid=1.41+.15*tall;
    part(0,.33,0,1.72,.21,4.08,trim);
    part(0,.64,0,1.79,.61,4.26,paint);
    part(0,.92,-1.67,1.74,.11,.91,paint,-.08);
    part(0,.95,1.84,1.72,.09,.53,paint,.12);
    part(0,.355,2.162,1.76,.18,.12,trim);
    part(0,.655,2.141,.46,.16,.04,0xe4e4d5);
    part(0,lid+.078,1.508+.302*tall,1.57,.063,.21,paint);
    part(0,1.05,1.608+.302*tall,1.58,.075,.052,trim);
    part(0,(lid+.9)/2,.4,1.65,lid-.86,2.38+.61*tall,0x253a47);
    part(0,lid,.38,1.72,.1,2.38+.64*tall,paint);
    part(0,1.16,-.96-tall*.29,1.62,.075,.75,0x466171,-.76);
    part(0,.58,-2.15,.89,.21,.05,trim);
    for(const d of [-1,1]){
      part(d*.64,.77,-2.15,.43,.16,.06,0xfff2bd);
      part(d*.68,.78,2.14,.39,.2,.06,0x8f1017);
      part(d*.68,.815,2.176,.27,.048,.026,0xf4b065);
      part(d*.85,1.16,1.515+tall*.285,.07,.53,.156,paint);
      part(d*.904,.73,1.024,.034,.04,.185,trim);
      part(d*.904,.73,-.034,.034,.04,.185,trim);
      for(const z of [-1.38,1.38]){
        part(d*.835,.328,z,.22,.65,.65,0x222326,0,wheel);
        part(d*.952,.328,z,.02,.36,.36,0xa6acaa,0,wheel);
      }
      part(d*.842,1.18,.23,.07,.59,.13,trim);
      part(d*.833,1.16,-.96-tall*.29,.072,.088,.78,paint,-.76);
      part(d*.94,1.04,-.91,.19,.13,.19,paint);
    }
    const g=new T.BufferGeometry();
    for(const [attr,a] of [['position',points],['normal',normals],['color',colors]])g.setAttribute(attr,new T.Float32BufferAttribute(a,3));
    return g;
  }
  return (group,index)=>{
    const type=index%swatch.length;
    const car=new T.Mesh(models[type]??=body(type),mat);
    car.castShadow=car.receiveShadow=true;
    group.add(car);
  };
}
