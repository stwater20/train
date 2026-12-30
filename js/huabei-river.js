'use strict';
// TRA bridge inventory p.61, nos.87–95. Centres follow the game's
// operating mileage. Bridge approaches and river fans are scenic.
// https://www.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=61
// Road offsets and old line checked against © OpenStreetMap contributors
// and NLSC orthophotos. Transverse distances shortened for the valley.
const huabeiRivers=[[2652.25,3775.75],[8878.7,9230],[18756.33,19033.67],[19563,19583]];

function huabeiBridges(api,{lot,water,bed}){
  const {T,scene,tree,shrub}=api;
  const compact=typeof matchMedia==='function'&&matchMedia('(pointer:coarse), (max-width:760px)').matches;
  const stone=0xb1afa6,iron=0x737d7c,salt=0xc6c7bc,shade=0x78796f,sides=[-1,1];
  const hard=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  // Single indexed strip batch per crossing. All four sites have straight
  // level track. Use the track frame even for the skew highway approaches.
  function batch(a,b,mat){
    const p=[],uv=[],rgb=[],idx=[],tint=new T.Color();
    function strip(n,section){
      if(n<1)return;
      for(let j=0;j<=n;j++){
        const row=section(j/n),m=row.length;
        for(let k=0;k<m;k++){
          const [s,x,h,c]=row[k],f=fr(s),i=p.length/3;
          p.push(f.x+f.rx*x,f.y+h,f.z+f.rz*x);
          if(mat===water)uv.push((s-a)*.085,x*.061);
          else if(mat===bed)uv.push((s-a)*.091,x*.102);
          if(mat.vertexColors){
            tint.setHex(c);
            if(mat===bed)tint.multiplyScalar(.71+.44*rnd(i+Math.floor(a)));
            rgb.push(tint.r,tint.g,tint.b);
          }
          if(k&&j)idx.push(i-m-1,i-m,i-1,i-1,i-m,i);
        }
      }
    }
    function finish(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      if(rgb.length)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(idx);g.computeVertexNormals();
      const m=new T.Mesh(g,mat);m.castShadow=mat===hard;m.receiveShadow=true;
      scene.add(m);R3x.yilanTiles.push([m,a,b]);
    }
    return {strip,finish};
  }
  bed.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 shale=texture2D(map,vUv).rgb;
      vec3 gravel=texture2D(map,vec2(vUv.y,-vUv.x)*.182).rgb;
      vec3 sand=texture2D(map,vUv*.046+shale.xy*.009).rgb;
      diffuseColor.rgb*=shale*(gravel*.88+.27)*(sand*1.1+.09);
    `);
  };
  // Liwu's broad pale fan has several shallow cuts separated by gravel
  // bars. Sanzhan and Meilun instead have tree cover almost to the water.
  const floor=(i,x)=>[-17.3+.013*x,-10.1+.0065*x,-7+.0037*x,-4.88][i];
  const ramp=x=>-4.26+4.29*smooth(14,63,Math.abs(x));
  function basin(i){
    const [a,b]=huabeiRivers[i],span=b-a,liwu=i===0,culvert=i===3;
    const earth=batch(a,b,bed),stream=batch(a,b,water);
    const green=0x798151,grass=0x879357,wet=0x787972,pale=0xcac5ba;
    function cross(x){
      const h=floor(i,x),k=Math.sin(x*.032)+.52*Math.cos(x*.083)+.14*Math.sin(x*.18);
      const channel=liwu?[
        [.19+.016*k-.00013*x,.014+.004*Math.cos(x*.06)],
        [.49+.021*k-.00026*x,.041+.009*Math.cos(x*.051)],
        [.76-.027*k-.00021*x,.018+.005*Math.sin(x*.042)]
      ]:culvert?[[.25,.15]]:[[.5+.03*k+.115*Math.sin(x*.008+i),i===1?.069:.104]];
      const row=[],channels=[];
      const push=(u,y,c)=>row.push([a+span*u,x,y,c]);
      push(0,-.11,grass);
      for(const [index,[u,w]] of channel.entries()){
        const l=u-w,r=u+w;
        if(!index){
          push(.023,-.33,green);
          push(l*.26,h+3.8,liwu?0x999684:0x747d59);
          push(l*.48,h+3.16+.34*k,liwu?0xb0a996:grass);
          push(l*.71,h+2.21,liwu?pale:green);
        }else{
          const last=channel[index-1][0]+channel[index-1][1];
          for(let j=1;j<9;j++){
            const t=j/9;
            push(last+t*(l-last),h+1.4+1.17*Math.sin(t*Math.PI)
              +.33*Math.sin(j*3.1+x*.12)+.48*rnd(j+x),j%3?pale:0xb6ad9d);
          }
        }
        const lip=culvert?.024:liwu?.014:.041;
        push(l-lip,h+.48+.19*k,0xafa797);
        push(l,h-.07,wet);
        push(u-.29*w,h-.9,wet);
        push(u+.34*w,h-.73,wet);
        push(r,h-.03,wet);
        push(r+lip,h+.57-.19*k,0xb6afa4);
        channels.push([[a+l*span-.4,x,h],[a+r*span+.4,x,h]]);
        if(index===channel.length-1){
          if(culvert){
            const top=ramp(x)-.07;
            push(.47,top,stone);push(.93,top,stone);push(.95,top+.16,shade);
          }else{
            push(r+(1-r)*.32,h+2.06,liwu?pale:green);
            push(r+(1-r)*.56,h+3.51+.34*k,liwu?0xb4b0a1:grass);
            push(r+(1-r)*.78,h+3.92,liwu?0x9b9d81:green);
          }
          push(.981,-.46,green);
          push(1,-.11,grass);
        }
      }
      return {row,channels};
    }
    const count=culvert?116:liwu?(compact?108:181):(compact?80:110);
    const samples=Array.from({length:count+1},(_,j)=>cross(660*j/count-330));
    earth.strip(count,t=>samples[Math.round(t*count)].row);
    for(let c=0;c<samples[0].channels.length;c++)
      stream.strip(count,t=>samples[Math.round(t*count)].channels[c]);
    earth.finish();stream.finish();
    const rocks=[0x928c7c,0xccc6b8,0xa9a9a4,0x8e9692,0x716e65];
    for(let j=0;j<(liwu?1240:culvert?25:432);j++){
      const key=i*4731+j*11,x=(rnd(key+19)-.5)*532,u=.056+.89*rnd(key+4);
      // Small stones at the far side of the fan disappear into the
      // gravel texture at phone resolution. Preserve the tree lines.
      if(compact&&Math.abs(x)>61&&Math.min(u,1-u)>(liwu?.069:.31)&&j%4!==0)continue;
      const s=a+u*span,c=cross(x),z=c.row.findIndex(p=>p[0]>=s);
      const [p,,v]=c.row[z-1],[q,,w]=c.row[z],y=v+(w-v)*(s-p)/(q-p);
      const r=.36+rnd(key+5)*(liwu?2.19:1.13);
      if((!culvert||u<.39)&&(!compact||r>1||Math.abs(x)<51))lot(s,x)(0,0,y-r*.18,r*1.5,r*1.82,r,rocks[j%5],'rock',.32*rnd(key+14),0,key);
      const bank=Math.min(u,1-u);
      if(!culvert&&bank<(liwu?.069:.31)&&Math.abs(x)>24&&
          !(liwu&&x>74&&x<283)&&!(i===1&&x< -60&&x> -178)&&!(i===2&&x>138&&x<218)){
        shrub(s,x,y-.72,4+5*rnd(key+6),4+6*rnd(key+31),key+3);
        if(j%2===0)tree(s,x,y-.53,5+9*rnd(key+20),key);
      }
    }
  }
  huabeiRivers.forEach((_,i)=>basin(i));

  function deck(i,x,r,a,b,n,old=false){
    const liwu=i===0,cap=old?-2.15:liwu?-2.49:i===3?-1.13:-1.77,h=old?-1.09:-.03;
    const face=old?0x86827a:stone,bridge=batch(a,b,hard);
    const strip=profile=>bridge.strip(Math.ceil((b-a)/21),t=>{
      const s=a+t*(b-a);
      return profile.map(([u,v,c])=>[s,x+u,v,c]);
    });
    strip([[-r,h,face],[r,h,face],[r,h-.47,salt],[r*.79,h-.53,shade],
      [r*.68,cap,0x95958a],[-r*.68,cap,0x98978d],[-r*.79,h-.53,shade],[-r,h-.47,salt],[-r,h,face]]);
    const [low,high]=huabeiRivers[i];
    for(const [p,q] of [[low,a],[b,high]]){
      if(p>=q)continue;
      bridge.strip(1,t=>[[-r,h,salt],[r,h,salt],[r-.11,-14,shade],[-r+.11,-14,shade],[-r,h,salt]]
        .map(([u,y,c])=>[p+t*(q-p),x+u,y,c]));
    }
    if(old){
      // The old line's deck is weathered and has no active track.
      strip([[-r+.29,h+.04,0x756e60],[r-.26,h+.04,0x979181]]);
      for(const d of sides)strip([[d*r,h,shade],[d*r,h+.26,iron],[d*(r-.22),h+.26,stone]]);
    }
    if(!old)for(const d of sides){
      if(i===2&&(x===0||d*x<0))continue;
      const e=d*r;
      const side=profile=>bridge.strip(Math.ceil((high-low)/21),t=>profile.map(([u,v,c])=>[low+t*(high-low),x+u,v,c]));
      side([[e,-.5,shade],[e,.33,salt],[e-d*.39,.33,salt],[e-d*.39,-.01,stone]]);
      for(const y of [.69,1.19])side([[e,y,iron],[e,y+.106,iron],[e-.125*d,y+.106,0xadb6b4]]);
      for(let s=low+.52;s<high;s+=2.91){
        const f=lot(s,0);
        f(0,x+e,.77,.136,.136,1.03,iron);
        if((s-low)%14.55<3)f(0,x+e+d*.071,.92,.175,.065,.18,0xffbf59);
      }
    }
    bridge.finish();
    for(let j=0;j<=n;j++){
      const s=a+j*(b-a)/n,f=lot(s,x);
      const base=floor(i,x)-1.13,head=cap-.49;
      const end=j===0||j===n;
      f(0,0,head,old?1.45:2.48,r*1.89,old?.98:1.23,old?0x888378:0x9e9f94);
      f(0,0,head+.47,old?1.51:2.55,r*1.91,.27,old?0x9c998b:salt);
      f(0,0,h-.18,.13,2*r+.04,.51,0x656962);
      if(old)for(const d of sides)f(0,d*(r-.24),h+.19,1.06,.46,.59,0x827967);
      else for(const d of sides){
        f(0,d*.49*r,head+.71,.91,1.05,.31,0x515c5b);
        f(0,d*(r-.1),-.32,.48,.26,.41,iron);
      }
      for(const dx of liwu&&!old&&!end?[-2.1,2.1]:[0]){
        const radius=old?1.65:liwu?2.46:2.21;
        f(0,dx,(head+base)/2,radius,end?2*r:radius,head-base,old?0x938f83:stone,end?'box':'round');
        if(end)continue;
        f(0,dx,head-.77,radius+.45,radius+.45,.69,shade,'round');
        f(0,dx,base+1.87,radius+.83,radius+.83,2.62,old?0x78776e:0x828681,'round');
        if(!old)f(0,dx,base+3.2,radius+.91,radius+.91,.25,0x969992,'round');
      }
    }
  }
  // The disused Liwu alignment runs east of the working double track.
  // Its 58 short spans have no active rails, masts or train traffic.
  // https://tip.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=45
  deck(0,2.1,5.52,...huabeiRivers[0],35);
  deck(0,-18.6,1.76,2634,3794,58,true);
  deck(1,0,3.06,8914,9230,16);
  deck(1,14,3.21,8878.7,9215.3,11);
  deck(2,0,2.17,...huabeiRivers[2],14);
  for(const x of [-4.48,4.2])deck(2,x,2.07,18777.14,19012.86,8);
  deck(3,-.14,6.92,...huabeiRivers[3],1);
  // Taroko, Huaien and Xinsheng. The first two follow the stream
  // crossings. Xinsheng runs across the railway on an elevated deck.
  function road(a,x,b,z,r,altitude,taroko=false){
    const length=Math.hypot(b-a,z-x),u=(b-a)/length,v=(z-x)/length;
    const highway=batch(a,b,hard),n=Math.ceil(length/7);
    const point=(m,w,h)=>[a+m*u-w*v,x+m*v+w*u,altitude(m)+h];
    const section=profile=>highway.strip(n,t=>profile.map(([w,h,c])=>[...point(t*length,w,h),c]));
    // Every member uses an anchor in its own scenery sector, so the far
    // end of a long bridge remains visible after the approach is culled.
    function bar(m,w,h,q,y,k,width,c,depth=width){
      const [s,l,f]=point(m,w,h),[e,b,t]=point(q,y,k);
      lot(s,0).bar([0,l,f],[e-s,b,t],width,c,'box',depth);
    }
    const deep=taroko?2.66:1.98;
    section([[-r,0,0x55595c],[r,0,0x55595c]]);
    section([[-r,0,stone],[-r,-.57,stone],[-r*.8,-.69,shade],[-r*.72,-deep,0x92928a],
      [r*.72,-deep,0x92928a],[r*.8,-.69,shade],[r,-.57,stone],[r,0,stone]]);
    for(const d of sides){
      const q=d*r;
      section([[q,-.06,stone],[q,.66,salt],[q-.31*d,.66,salt],[q-.49*d,0,stone]]);
      section([[q,.98,taroko?0x6babae:iron],[q,1.19,taroko?0xb1e4e2:iron],[q-.18*d,1.19,salt]]);
      const margin=r>6?1.69:.69;
      section([[q-margin*d,.044,0xe0ded5],[q-(margin+.18)*d,.044,0xe0ded5]]);
      if(r>6)section([[d*.57,.043,0xebab43],[d*.76,.043,0xebab43]]);
      if(taroko)section([[10.78*d,.01,stone],[10.78*d,.87,salt],[11.21*d,.87,salt],[11.21*d,0,stone]]);
    }
    if(r>6)section([[-.29,0,shade],[-.18,.85,stone],[.18,.85,salt],[.29,0,shade]]);
    highway.finish();
    const turn=-Math.atan2(v,u);
    function support(m){
      const [s,l,h]=point(m,0,0);
      if(s>19440&&(Math.abs(l)<18||h<deep-1&&r>6))return;
      const i=huabeiRivers.findIndex(([a,b])=>s>a-13&&s<b+13);
      const base=i<0?-5.8:floor(i,l)-2.1,cap=h-deep-.68;
      if(base>=cap)return;
      const f=lot(s,0);
      f(0,l,cap+.19,3.63,1.7*r,1.32,0xa9a99f,'box',0,0,turn);
      f(0,l,cap-.57,3.22,1.66*r,.34,0x828780,'box',0,0,turn);
      for(const d of sides){
        const [p,y]=point(m,d*r*.48,0),k=taroko?3.58:2.56;
        f(p-s,y,(base+cap)*.5,k,k,cap-base,stone,'round');
        f(p-s,y,base+1.86,k+.92,k+.92,3.4,0x959588,'round');
      }
    }
    const approach=(start,end,spacing)=>{
      const count=Math.ceil((end-start)/spacing);
      for(let j=0;j<count;j++)support(start+(end-start)*j/count);
    };
    for(let m=4;m<length;m+=compact?9.2:4.6){
      const [s,y,h]=point(m,0,0),f=lot(s,0);
      for(const d of sides){
        const [e,l]=point(m,d*(r-.06),0);
        f(e-s,l,h+.81,.17,.21,.66,taroko?0x89bdbd:iron,'box',0,0,turn);
        if(r>8)f(-d*r*.46*v,y+d*r*.46*u,h+.044,2.6,.18,.05,0xece8d5,'box',0,0,turn);
      }
    }
    if(r>6)for(let m=13;m<length-6;m+=37){
      const [s,l,h]=point(m,0,0),f=lot(s,0);
      f(0,l,h+4.96,.22,.22,9.38,0x657278,'round');
      for(const d of sides){
        bar(m,0,9.22,m,d*2.45,9.92,.152,iron);
        const [p,y]=point(m,d*2.45,0);
        f(p-s,y,h+9.86,1.53,.63,.25,0xffecbf,'arch',0,0,turn);
      }
    }
    if(!taroko){approach(0,length,36);return;}
    // Five Nielsen tied arches: THB publishes both the spans and rises.
    // https://www.thb.gov.tw/News_Content_table.aspx?n=87&s=47316
    // Pale aqua box ribs, red paired hangers and portal bracing.
    // https://hualien.travel/zh-tw/attraction/133/
    const blue=0x8fd1da,white=0xb3e0de,red=0xc44138;
    // Static coloured washes on the arches rather than hundreds of
    // individual light sources. The scenic weather selector can change
    // the time of day after the geometry has already been built.
    const lamp=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false});
    lamp.onBeforeRender=()=>{lamp.opacity=ENV.key==='night'?.81:ENV.night?.48:ENV.key==='dusk'?.33:0};
    const glow=batch(a+285,b-334,lamp);
    let m=length*.46-256;
    approach(0,m,38);
    for(const [span,rise] of [[71,12.5],[110,18.5],[150,25],[110,18.5],[71,12.5]]){
      support(m);
      const k=Math.ceil(span/5.5),height=t=>4*t*(1-t)*rise+.84;
      const rib=t=>11.45-height(t)*.166;
      for(const d of sides){
        for(let j=0;j<k;j++){
          const p=j/k,q=(j+1)/k;
          bar(m+p*span,rib(p)*d,height(p),m+q*span,rib(q)*d,height(q),1.41,blue,1.62);
        }
        glow.strip(k,t=>{
          const y=height(t),x=d*(rib(t)+.92),s=m+span*t;
          return [[...point(s,x,y-1.18),0x011326],[...point(s,x,y-.32),0x377496],
            [...point(s,x,y+.42),0x8ae3e6],[...point(s,x,y+.91),0x27598a]];
        });
        glow.strip(1,t=>[[...point(m+t*span,d*(r+.08),-.38),0x241917],
          [...point(m+t*span,d*(r+.08),.04),0xf4b26b],[...point(m+t*span,d*(r+.08),.4),0x462c1c]]);
        const count=Math.floor(span/7);
        for(let j=1;j<count-1;j++){
          const p=(j+.58)/count;
          for(const dir of sides){
            const q=p+dir*.71/count;
            bar(m+p*span,d*11.05,.79,m+q*span,rib(q)*d,height(q),.213,red);
            glow.strip(1,t=>{
              const s=m+span*(p+t*(q-p)),x=d*(11.23+t*(rib(q)-11.05)),y=.79+t*(height(q)-.79);
              const tint=t?0x476385:0xac653d;
              return [[...point(s-.096,x,y),tint],[...point(s+.096,x,y),tint]];
            });
          }
        }
        bar(m,d*11.03,.94,m+span,d*11.03,.94,.58,blue,.72);
      }
      for(let j=2;j<=k-2;j+=3){
        const t=j/k,h=height(t);
        if(h>6.5)bar(m+t*span,-rib(t),h,m+t*span,rib(t),h,1.49,white);
      }
      m+=span;
    }
    glow.finish();
    approach(m,length,37);
  }
  road(2530,228,3892,108,14.8,m=>.1+3.1*smooth(0,113,m)*(1-smooth(1237,1366,m)),true);
  road(8870,-87,9240,-149,11,m=>.1+.73*Math.sin(Math.PI*m/375));
  road(19466,-308,19621,214,11.38,m=>.13+11.7*smooth(0,222,m)*(1-smooth(342,544,m)));
  // The coastal highway is close to the railway on the north bank,
  // bends inland after Taroko and reaches the seaward side at Xintian.
  // Sample long approaches in sections to keep distant towns culled.
  function link(nodes,r=11.1){
    const curve=new T.CatmullRomCurve3(nodes.map(([s,x])=>new T.Vector3(s,x,0)));
    const n=Math.ceil(curve.getLength()/9),rows=[];
    for(let j=0;j<=n;j++){
      const p=curve.getPointAt(j/n),v=curve.getTangentAt(j/n);
      rows.push({s:p.x,x:p.y,u:v.x,v:v.y});
    }
    for(let i=0;i<n;i+=63){
      const end=Math.min(n,i+63),base=batch(rows[i].s,rows[end].s,hard);
      const profile=points=>base.strip(end-i,t=>{
        const {s,x,u,v}=rows[i+Math.round(t*(end-i))];
        return points.map(([w,h,c])=>[s-w*v,x+w*u,h,c]);
      });
      profile([[-r,.092,0x555b60],[r,.092,0x555b60]]);
      profile([[-.27,.09,shade],[-.19,.71,salt],[.19,.71,salt],[.27,.09,shade]]);
      for(const d of sides){
        const p=r*d;
        profile([[p,-.16,iron],[p,.39,stone],[p-d*.38,.39,stone],[p-d*.47,.09,iron]]);
        profile([[p-1.09*d,.151,salt],[p-1.31*d,.151,salt]]);
        profile([[.71*d,.154,0xeaba63],[.93*d,.154,0xeaba63]]);
      }
      base.finish();
    }
    for(let j=1;j<n;j+=5){
      const {s,x,u,v}=rows[j],f=lot(s,0),turn=-Math.atan2(v,u);
      f(0,x,4.48,.2,.2,8.48,iron);
      for(const d of sides){
        f.bar([0,x,8.6],[-v*2.38*d,x+u*2.38*d,9.06],.139,iron);
        f(-v*2.38*d,x+u*2.38*d,9.02,.88,.46,.18,0xffe6b2,'arch',0,0,turn);
      }
    }
  }
  link([[-380,132],[46,116],[878,92],[1540,65],[1770,82],[2060,123],[2370,203],[2531,228]]);
  link([[3890,108],[3990,102],[4330,78],[4505,88],[4574,122],[4628,185]]);
  link([[4674,-232],[4686,-268],[4772,-288],[5945,-267],[7260,-254],[8130,-207],
    [8580,-101],[8760,-80],[8872,-87]]);
  link([[9238,-149],[9406,-175],[10084,-242],[10310,-260],[10792,-238],[11755,-233],
    [12673,-258],[14323,-309],[14870,-342]]);
  // Service lane and narrow watercourse share Fengcun's 20 m opening.
  // A separate overbridge carries County Highway 21 (Xinsheng Bridge).
  const lane=batch(19563,19583,hard);
  lane.strip(61,t=>{
    const x=124*t-62,h=ramp(x);
    return [[19572.4,h+.59,stone],[19572.8,h+.59,salt],[19572.8,h,0x585d60],[19581.3,h,0x646568],
      [19581.3,h+.41,stone],[19582,h+.41,salt]].map(([s,y,c])=>[s,x,y,c]);
  });
  for(const l of [19573.16,19580.76])lane.strip(61,t=>{
    const x=124*t-62;
    return [[l,x,ramp(x)+.052,salt],[l+.14,x,ramp(x)+.052,salt]];
  });
  lane.finish();
  for(const d of sides){
    const f=lot(19577,d*8.2);
    for(let j=0;j<8;j++){
      f(0,0,-.38-j*.47,.49,1.09,.46,j%2?0x363d37:0xe8ad2f);
    }
    for(let x=12;x<62;x+=2.6){
      const f=lot(19577,d*x);
      f(-5,0,ramp(x)+.41,.23,.22,.87,iron);
      f(-5,0,ramp(x)+.94,.42,.29,.28,0xd99939);
    }
  }
  // Jiaguo and Guoqiang No. 1 local road crossings on the inland side.
  road(18726,162,19066,215,3.18,m=>.11+.66*Math.sin(m*.0091));
  road(19545,71,19604,51,3.37,m=>.1+.29*Math.sin(m*.051));

  // Small drains under Xincheng and Beipu yards are covered within
  // the sidings. Expose the headwalls only beyond the station ballast.
  for(const [s,l,r] of [[5330,-17,54],[17228,-18,36]]){
    const drain=batch(s-10,s+10,hard),drainWater=batch(s-10,s+10,water);
    for(const [x,d] of [[l,-1],[r,1]]){
      const f=lot(s,0);
      f(0,x,.47,17.6,1.03,1.08,stone);
      f(0,x,1.11,17.99,1.32,.25,salt);
      f(0,x+d*.54,.2,10.1,.17,.71,0x454e4a);
      for(let j=-4;j<=4;j++)f(j*1.05,x+d*.61,.26,.084,.11,.78,iron);
      drain.strip(1,t=>{
        const u=x+27*t*d;
        return [[s-6,u,-.1,shade],[s-6,u,.55,shade],[s-5.3,u,.54,stone],[s-5.3,u,-.028,stone],
          [s+5.3,u,-.028,shade],[s+5.3,u,.54,stone],[s+6,u,.55,salt],[s+6,u,-.1,stone]];
      });
      drainWater.strip(1,t=>{
        const u=x+27*t*d;
        return [[s-5.3,u,.011],[s+5.3,u,.011]];
      });
      for(let j=0;j<8;j++)shrub(s+(j%2?7:-7),x+d*j*3,-.18,2.81,2.14,s+j);
    }
    drain.finish();drainWater.finish();
  }
}
