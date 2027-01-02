'use strict';
// TRA bridge inventory p.62, Hualien–Fengtian. Model the existing
// single line across both Mugua channels. Extents are measured from
// listed centre chainages, with scenic stream beds and pier details.
// https://www.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=62
// Road crossings checked against © OpenStreetMap contributors.
// https://www.openstreetmap.org/copyright
const valleyRivers=[[2503.17,2548.83],[8272.2,8293.8],[8795,9135],[9571,10003],[15712.54,15807.46]];
function valleyLift(s){
  return 7.2*smooth(15500,16620,s)*(1-smooth(17440,18200,s));
}

// Aerial reference, northbound across Mugua. Pale stone bars, dark damp
// channels and reeds survive even where no deep water reaches the piers.
// https://www.motc.gov.tw/ch/app/data/view?id=14&module=news&serno=5515faa7-0c20-46e0-bd7e-aaac02327967
// Reuse the route's gravel and cloud noise textures. Only these bridge spans
// need the pier spacing and bed profile. Leave the canals and Lao Creek alone.
function muguaSurfaces(api,bed,water,i,piers){
  const [a,b]=valleyRivers[i],weather=R3x.valleyArt.islandRidge.uniforms;
  const stone=bed.clone(),stream=water.clone();
  stream.map=weather.grainMap.value;
  stream.vertexColors=true;
  const {batch}=railBridgeBatch(api,stone,stream);
  const pitch=(b-a)/piers;
  const shade=`
    uniform float bridgeStart, pierStep, wet;
    float contact(vec2 p){
      // Geometry outside the live shadow map still needs contact under
      // each column, including both carriageways of the parallel road.
      float s=p.x+bridgeStart;
      float highway=-55.-31.*smoothstep(8440.,10220.,s);
      float rx=abs(abs(p.y-highway)-8.25);
      float roadPitch=1225./23.;
      float rail=length(vec2(mod(p.x+.5*pierStep,pierStep)-.5*pierStep,p.y*.82));
      float road=length(vec2(mod(s-8790.+.5*roadPitch,roadPitch)-.5*roadPitch,rx));
      float foot=min(rail,road*.77);
      float beam=min(abs(p.y),abs(p.y-highway)*.38);
      return (.43+.57*smoothstep(.84,4.7,foot))*(.74+.26*smoothstep(1.,8.,beam));
    }
  `;
  for(const mat of [stone,stream]){
    const isWater=mat===stream;
    mat.customProgramCacheKey=()=>isWater?'mugua-flow':'mugua-silt';
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{bridgeStart:{value:a},pierStep:{value:pitch},
        wet:weather.rain,sunTint:weather.sunset,riverTime:weather.time,skyLight:weather.sunDir});
      if(!isWater){
        shader.fragmentShader=shade+shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 p=vUv/vec2(.091,.102);
          float pebbles=texture2D(map,vUv*1.6).g;
          float shale=texture2D(map,vUv.yx*.353).r;
          float wash=texture2D(map,vUv*vec2(.138,.071)+.021*shale).r;
          vec3 mottling=mix(vec3(.66,.83,.97),vec3(1.,.98,.91),smoothstep(.49,.95,wash));
          diffuseColor.rgb*=mottling*contact(p)*(.26+.66*pebbles)*(.06+.98*shale)*(1.-.25*wet);
        `);
        return;
      }
      shader.fragmentShader=shade+`
        uniform float riverTime,sunTint;
        uniform vec3 skyLight;
      `+shader.fragmentShader.replace('#include <color_fragment>','')
        .replace('#include <map_fragment>',`
          vec2 p=vUv/vec2(.085,.061);
          // Interpolate depth between the wetted edges and the channel.
          float depth=vColor.r;
          float flow=riverTime*(1.+.3*wet);
          vec3 eye=normalize(vViewPosition*mat3(viewMatrix));
          vec4 a=texture2D(map,vUv*vec2(.21,.39)+vec2(.003*flow,.026*flow));
          vec4 b=texture2D(map,vUv*vec2(.41,.88)+.06*a.rg+vec2(0.,.074*flow));
          float wave=clamp((a.b+b.a-1.)*1.56+.3*(a.r-.5),-.73,1.);
          float ripple=smoothstep(.44,.87,wave);
          vec3 shallow=vec3(.14,.181,.165);
          vec3 current=mix(shallow,vec3(.039,.182,.189),smoothstep(.09,.94,depth+.27*wave));
          float sky=1.-smoothstep(.06,.53,eye.y-.112*wave);
          vec3 blue=mix(vec3(.15,.31,.44),vec3(.73,.43,.26),sunTint);
          current=mix(current,blue,.49*sky+.076*wave);
          current=mix(current,vec3(.152,.18,.18),.59*wet);
          // Current flows east. The twin wakes widen downstream of the piers.
          float across=abs(mod(p.x+.5*pierStep,pierStep)-.5*pierStep);
          float wash=1.-smoothstep(.24,1.3,abs(across-(1.59-.19*p.y+.44*wave)));
          wash*=smoothstep(-18.,-1.,p.y)*(1.-smoothstep(-1.,1.4,p.y));
          float facing=max(0.,dot(eye,normalize(skyLight*vec3(-1.,1.,-1.))));
          float sparkle=.48*pow(facing,16.)*(1.-wet)*ripple;
          float edge=1.-smoothstep(.0,.61,depth);
          current+=vec3(.71,.79,.82)*(.033*wave+(.38*edge+.43*wash+.043)*ripple+.11*wash+sparkle);
          diffuseColor.rgb*=current*contact(p);
        `);
    };
  }
  return [batch(a,b,stone),batch(a,b,stream)];
}

function valleyBridges(api){
  const {T,tree,shrub}=api;
  const {lot,flush}=touristLots(api);
  const {bed,water}=railBridgeMaterials(api);
  const {hard,batch}=railBridgeBatch(api,bed,water);
  const compact=typeof matchMedia==='function'&&matchMedia('(pointer:coarse), (max-width:760px)').matches;
  const ground=s=>-.11-valleyLift(s);
  const sides=[-1,1],stone=0xb6b5af,light=0xd5d2c7,iron=0x708082,shade=0x777971;
  const asphalt=0x696d70,paint=0xf1e6ca,grass=0x93a05d;
  // Ji'an and Lao creek have confined low-water channels. At Mugua
  // the shorter northern bridge passes over the vegetated overflow
  // channel. The active channels braid across much broader gravel bars.
  const floor=[-4.91,-5.9,-8.72,-12.23,-7.78],slope=[.002,0,.005,.006,.003];
  const pierCounts=[2,1,14,18,4];
  const riverY=(i,x)=>floor[i]+x*slope[i];
  function basin(i){
    const [a,b]=valleyRivers[i],span=b-a,spill=i===2,main=i===3,small=i===0;
    const mugua=(spill||main)&&!!R3x.valleyArt?.islandRidge?.uniforms.grainMap;
    const [earth,surface]=mugua?muguaSurfaces(api,bed,water,i,pierCounts[i]):[batch(a,b,bed),batch(a,b,water)];
    const datum=fr((a+b)/2).y,green=0x708250,wet=mugua?0x616a64:0x7f847a,dry=mugua?0xa4aaa9:0xc7c3b6;
    function section(x){
      const height=riverY(i,x),wobble=Math.sin(x*.036)+.4*Math.cos(x*.094)+.13*Math.sin(x*.193);
      const lobes=main?[
        [.275+.034*wobble-.00025*x,.028+.006*Math.cos(x*.041)],
        [.552+.041*wobble-.00019*x,.081+.028*Math.sin(x*.032)],
        [.795-.032*wobble-.00018*x,.014+.005*Math.cos(x*.056)]
      ]:spill?[[.42+.039*wobble+.095*Math.sin(x*.018),.021+.007*Math.sin(x*.048)]]:
        [[.5+.028*wobble+.081*Math.sin(x*.019),small?.153:.106]];
      if(mugua){
        for(let j=0;j<lobes.length;j++){
          const bar=lobes[j],last=lobes[j-1];
          bar[0]+=.0027*Math.sin(.43*x+2.79*j)+.0038*Math.cos(x*.24+j);
          bar[1]*=.93+.06*Math.sin(.312*x+j*11)+.14*Math.sin(x*.137+j);
          if(last)bar[0]=Math.max(bar[0],last[0]+last[1]+bar[1]+.058);
        }
      }
      const row=[],channels=[];
      const at=(u,h,c)=>{
        const s=a+span*u;
        // Keep a broken strip of damp silt and tussocks at the high
        // water line. The stream itself stays at one elevation across
        // the railway gradient, including the rising approach to Lao.
        if(c===dry||c===grass){
          const swale=Math.sin(x*.097+u*52)+.5*Math.cos(x*.38-u*53);
          if(swale>1)c=c===grass?green:mugua?0xb8b6ae:0xabaa98;
          if(swale<-.86)c=c===grass?0xa7ae74:mugua?0x798589:0x9f998b;
        }
        return [s,x,datum+height+h-fr(s).y,c];
      };
      row.push([a,x,ground(a),grass],[a+span*.015,x,ground(a)-.13,green]);
      let prev=0;
      for(const [mid,w] of lobes){
        const l=mid-w,r=mid+w,lip=main?.012:spill?.033:.06;
        if(!prev){
          row.push(at(l*.22,main?5.81:small?3.32:3.93,small?stone:green),
            at(l*.48,(main?3.48:2.69)+.24*wobble,small?stone:main?0xa7a286:grass),
            at(l*.68,1.62+.32*wobble,spill?green:dry));
        }else for(let j=1;j<9;j++){
          const u=mugua?prev+lip+j*(l-prev-2*lip)/9:prev+j*(l-prev)/9;
          row.push(at(u,1.12+1.44*Math.sin(j*.34)+.29*Math.cos(x*.12+j)+
            .44*rnd(x+j),j%3?dry:0xbab8ae));
        }
        row.push(at(l-lip,.59-.23*wobble,dry),at(l,-.09,wet),at(mid,-.98,wet),at(r,-.07,wet),
          at(r+lip,.49+.17*wobble,dry));
        if(mugua){
          const h=Math.min(w*.8,4/span);
          channels.push([at(l-.36/span,0,0),at(l+h*.38,0,0xa5a5a5),at(l+h,0,0xffffff),
            at(r-h,0,0xffffff),at(r-h*.38,0,0xa5a5a5),at(r+.36/span,0,0)]);
        }else channels.push([at(l-.36/span,0),at(r+.36/span,0)]);
        prev=r;
      }
      row.push(at(prev+.35*(1-prev),1.67-.33*wobble,spill?grass:dry),
        at(prev+.62*(1-prev),2.86+.42*wobble,main?dry:green),
        at(prev+.81*(1-prev),main?5.16:small?3.57:3.94,small?stone:grass),
        [b-span*.015,x,ground(b)-.2,green],[b,x,ground(b),grass]);
      return {row,channels};
    }
    const count=compact?104:166;
    // Spend most of the existing sections on banks closest to the viewer.
    const offsets=Array.from({length:count+1},(_,j)=>{
      const t=j*2/count-1;
      return mugua?330*t*(.53+.47*t*t):j*660/count-330;
    });
    const rows=offsets.map(section);
    const sample=t=>rows[Math.round(t*count)];
    earth.strip(count,t=>sample(t).row);
    for(let j=0;j<rows[0].channels.length;j++)surface.strip(count,t=>sample(t).channels[j]);
    earth.finish();surface.finish();
    // Sample the same two triangles that railBridgeBatch.strip emitted.
    // An analytical cross-section here would miss the mesh on low detail.
    const heights=rows.map(({row})=>row.map(([s,,h])=>[s,fr(s).y+h]));
    function groundAt(s,x){
      let j=0,end=count;
      while(end>j+1){
        const m=(j+end)>>1;
        if(offsets[m]>x)end=m;else j=m;
      }
      const v=(x-offsets[j])/(offsets[j+1]-offsets[j]);
      const bottom=heights[j],top=heights[j+1];
      let k=1;
      while(bottom[k][0]*(1-v)+top[k][0]*v<s)k++;
      const [p,h]=bottom[k-1],[q,l]=bottom[k],[r,m]=top[k-1],[t,n]=top[k];
      return (s<q*(1-v)+r*v
        ?h*(1-v)+m*v+(l-h)*(s-p*(1-v)-r*v)/(q-p)
        :l*(1-v)+n*v+(n-m)*(s-q*(1-v)-t*v)/(t-r))-fr(s).y;
    }
    if(mugua){
      // Patches of pale grasses on stable bars. Reuse the moving plant
      // atlas on the route and attach each tuft to its own root position.
      const {grass:tuft,understory,verge}=R3x.valleyArt.kit;
      const patches=main?[[.219,23],[.403,-36],[.445,64],[.673,-21],[.92,46]]:
        [[.192,-38],[.276,55],[.341,-6],[.555,-34],[.596,36],[.776,-45]];
      for(const [u,cross] of patches){
        const center=a+u*span;
        for(let j=0;j<(compact?35:74);j++){
          const k=Math.floor(center)*171+11*j,scale=.11+.89*rnd(k),theta=k*2.3999;
          const x=cross+scale*Math.cos(theta)*(main?15:21);
          const s=center+scale*Math.sin(theta)*(main?6.4:11)+4*Math.sin(.21*x);
          const h=groundAt(s,x);
          if(h+fr(s).y-datum-riverY(i,x)<.43||Math.abs(x)<4.3)continue;
          const w=(.78+.49*rnd(k+9))*(compact?6.3:4.6);
          tuft(!compact&&j%3===0?verge:understory,s,x,h-.07,w,.91+1.25*rnd(k+7),k);
        }
      }
    }
    const gravel=mugua?[0x9a9b98,0xcfd0cb,0x767b7b,0x858d90,0xd7d3c6]:[0x8d8a7c,0xbfc0b9,0x726d61,0x888e8c,0xa89783];
    for(let j=0;j<(main?886:spill?529:small?177:278);j++){
      const k=i*4581+j*31,x=(rnd(k+3)-.5)*(main&&j%2?184:574),u=.044+.912*rnd(k+2),s=a+u*span;
      const edge=Math.min(u,1-u),bar=main&&Math.abs(Math.sin(.047*x+.094*s))>.88;
      const plants=(edge<(main?.096:spill?.332:.21)||bar)&&Math.abs(x)>12;
      if(compact&&!plants&&Math.abs(x)>53&&j%5)continue;
      const y=groundAt(s,x);
      if(plants&&fr(s).y+y>datum+riverY(i,x)+.83&&!(i===4&&(x< -77&&x> -100||x>145&&x<299))
        &&!(i>=2&&i<=3&&x< -32&&x> -163)&&!(small&&x>203&&x<247)){
        if(bar&&edge>.096){
          shrub(s,x,y-.48,2.8+2.1*rnd(k+5),1.5+1.7*rnd(k+1),k);
        }else shrub(s,x,y-.66,3.5+6*rnd(k+7),2.7+4*rnd(k+4),k);
        if(!bar&&j%3===0)tree(s,x,y-.8,6+8*rnd(k+6),k+9);
      }else{
        if(mugua&&Math.abs(x)>110&&j%2)continue;
        const r=.24+(main&&!mugua?1.84:1.09)*rnd(k+11);
        const f=lot(s,x);
        f(0,0,y-r*.16,r*1.61,r*1.75,r,gravel[j%5],'rock',.19*rnd(k+8),0,j);
        if(mugua&&!compact&&r>.66&&Math.abs(x)<92){
          for(let l=0;l<2;l++){
            const p=s+(rnd(k+14+l)-.5)*5,u=x+(rnd(k+23+l)-.5)*11,radius=.16+.54*rnd(k+l);
            lot(p,u)(0,0,groundAt(p,u)-radius*.11,radius*1.61,radius*1.35,radius,gravel[(j+l)%5],'rock',.21,0,k+l);
          }
        }else if(main&&!mugua&&!compact&&r>.98&&Math.abs(x)<99){
          for(const d of sides)f(d*.42*r,d*r*.83,y-.14,.78*r,r,.57*r,gravel[(j+3+d)%5],'rock',.28,0,k+d);
        }
      }
    }
  }
  for(const i of [0,2,3,4])basin(i);
  // The Gancheng opening carries a road, not a watercourse.
  const dip=x=>-5.96+5.91*smooth(9,111,Math.abs(x));
  {
    const [a,b]=valleyRivers[1],m=(a+b)*.5,crossing=batch(a,b,hard);
    crossing.strip(144,t=>{
      const x=t*660-330,h=dip(x);
      return [[a,-.11,grass],[m-9,-.1,grass],[m-8,h+.29,shade],[m-6.9,h+.22,light],
        [m-6.87,h,asphalt],[m+6.87,h,asphalt],[m+6.9,h+.22,light],[m+8,h+.29,shade],
        [m+9,-.1,grass],[b,-.11,grass]].map(([s,y,c])=>[s,x,y,c]);
    });
    for(const d of sides){
      for(const offset of [.12,6.35])crossing.strip(79,t=>{
        const x=t*298-149,h=dip(x)+.042,c=offset<1?0xe8bd53:paint;
        return [[m+d*offset,x,h,c],[m+d*offset+.106,x,h,c]];
      });
      for(const side of sides)crossing.strip(1,t=>{
        const x=side*(3.8+t*101.7);
        return [[m+d*8,-.1,light],[m+d*8,.79,stone],[m+d*8.44,.79,light],[m+d*8.44,-.1,shade]]
          .map(([s,y,c])=>[s,x,y,c]);
      });
    }
    crossing.finish();
  }

  // Single track with two narrow maintenance walks. The embankment
  // opens into the four-track station on two lines of concrete piers.
  const extent=s=>{
    const t=smooth(16300,16620,s)*(1-smooth(17440,17750,s));
    return [-3.78-11.22*t,3.78+15.42*t+(1-t)*valleyRightRail(s)];
  };
  function structure(a,b,pierCount=0,depth=()=>-7.52,station=false){
    const mesh=batch(a,b,hard),n=Math.ceil((b-a)/7);
    const strip=profile=>mesh.strip(n,t=>{
      const s=a+t*(b-a),[e,w]=extent(s);
      return profile(e,w,s).map(([x,y,c])=>[s,x,y,c]);
    });
    const cap=station?-1.92:-1.55;
    const aging=(a===valleyRivers[2][0]||a===valleyRivers[3][0])&&!!R3x.valleyArt;
    strip((e,w,s)=>pierCount?
      [[e,-.057,stone],[w,-.057,stone],[w,-.44,light],[w-.88,-.48,shade],[w-1.15,cap,0x96968e],
        [e+1.15,cap,0x96968e],[e+.88,-.48,shade],[e,-.44,light],[e,-.057,stone]]:
      [[e,ground(s)-.12,0x807e72],[e,-.27,0xb8b4a9],[e,-.057,light],
        [w,-.057,light],[w,-.27,0xb8b4a9],[w,ground(s)-.12,0x807e72]]);
    for(const d of sides){
      const edge=profile=>strip((e,w)=>profile.map(([x,y,c])=>[(d===1?w:e)-d*x,y,c]));
      edge([[0,-.24,shade],[0,.23,light],[.34,.23,light],[.34,-.054,stone]]);
      if(aging){
        edge([[-.013,-.34,0x605d57],[-.013,-.185,0x8d8477],[-.006,.085,0xb7b1a0]]);
        edge([[.88,-.49,0x5c5951],[1.08,-1.33,0x787773],[.92,-1.36,0x88867d],[.92,-1.53,0x6c685d],[1.17,-1.53,shade]]);
      }
      edge([[.42,-.038,0xa9a89f],[1.56,-.038,0x99988e]]);
      for(const y of [.61,1.14])edge([[.081,y,iron],[.081,y+.083,iron],[.17,y+.083,0xb4c0bc]]);
    }
    mesh.finish();
    const posts=Math.ceil((b-a)/3.02);
    for(let j=0;j<posts;j++){
      const s=a+(b-a)*j/posts,f=lot(s,0);
      for(const x of extent(s)){
        const d=Math.sign(x);
        f(0,x-.13*d,.694,.112,.106,1.024,iron);
        if(j%5===0){
          f(0,x-.13*d,.29,.24,.2,.248,shade);
          f(0,x-.19*d,.84,.19,.047,.148,0xffbf5b);
        }
        if(!pierCount&&j%3===0&&valleyLift(s)>.4){
          const h=ground(s);
          f(0,x,h/2-.09,.21,.21,-h-.15,0x929087);
          f(0,x,h/2,.042,.24,-h,shade);
        }
      }
    }
    if(!pierCount)return;
    for(let j=0;j<=pierCount;j++){
      const s=a+(b-a)*j/pierCount,f=lot(s,0),[e,w]=extent(s);
      const base=depth(s),head=cap-.83,c=(w+e)/2,end=!j||j===pierCount;
      f(0,c,cap-.41,2.32,w-e-.54,.86,0x9b9a91);
      f(0,c,cap-.13,2.56,w-e-.49,.21,light);
      f(0,c,-.14,.074,w-e+.035,.38,shade);
      for(const x of [e+1.56,w-1.56])f(0,x,cap+.115,.96,.91,.24,0x505451);
      if(end){
        f(0,c,(base+cap)/2,1.41,w-e,cap-base,0x929186);
        continue;
      }
      for(const x of station?[-7,11]:[0]){
        const r=station?2.52:2.38;
        f(0,x,(head+base)/2,r,r*1.3,head-base,stone,'round');
        f(0,x,head-.25,r+.42,r*1.3+.65,.73,0x929183,'round');
        for(let q=head-1.46;q>base+3.19;q-=2.46)
          f(0,x,q,r+.021,r*1.3+.021,.047,0x95968e,'round');
        if(!station){
          if(aging){
            // Water marks are tied to the stream level rather than the rails.
            const height=2.28+.68*rnd(j*5);
            f(0,x,base+height/2,r+.74,r*1.3+.71,height,0x6b6556,'round');
            f(0,x,base+height-.15,r+.79,r*1.3+.78,.32,0x948575,'round');
            if(!compact){
              f(0,x,base+height+.23,r+.055,r*1.3+.065,.55,0x7f7164,'round');
              f(0,x,head-.78,r+.046,r*1.3+.046,.68,0x979183,'round');
            }
            for(const d of sides){
              const u=d*(w-e)*.43;
              f(0,u,cap-.56,2.38,.47,.52,0x726d64);
              f(0,u,cap-.24,2.39,.47,.12,0x988670);
              f(0,u,0,.108,1.11,.386,0x846d58);
            }
            continue;
          }
          f(0,x,base+1.58,r+.74,r*1.3+.71,2.66,0x818072,'round');
          f(0,x,base+2.83,r+.77,r*1.3+.77,.156,0xa5a394,'round');
        }
      }
    }
  }
  for(const [i,[a,b]] of valleyRivers.entries())
    structure(a,b,pierCounts[i],s=>riverY(i,0)+fr((a+b)/2).y-fr(s).y-1.1);
  // Retaining walls, open spans over streets, and Shoufeng viaduct.
  // The landing is also built for the shorter run ending here.
  structure(15500,valleyRivers[4][0]);
  structure(valleyRivers[4][1],16507);
  structure(16507,16533,1);
  structure(16533,16617);
  structure(16617,17457,35,undefined,true);
  structure(17457,17753);
  structure(17753,17777,1);
  structure(17777,Math.min(PMAX-31,18200));
  // Provincial Highway 9, 2025 finished section. Two 14 m box girders
  // for 1,225 m, typical spans of 55 m, slow lanes and twin-arm lighting.
  // https://ws.thb.gov.tw/001/Upload/436/ebook/ebook_155241/pdf/full.pdf#page=9
  // Herong crosses the railway obliquely before it crosses Lao Creek.
  // Approach lengths and lateral offsets are fitted to this alignment.
  const lerp=(a,b,t)=>a+(b-a)*t;
  const lamps=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  lamps.onBeforeRender=()=>{lamps.opacity=ENV.key==='night'?.71:ENV.key==='dusk'?.35:0};
  function highway(a,b,path,rise,mugua=false,minor=false){
    const n=Math.ceil((b-a)/6),road=batch(a,b,hard);
    const glow=minor?null:batch(a,b,lamps);
    const deep=minor?1.35:mugua?2.55:2.18;
    const centre=s=>ground(s)+.044+rise(s);
    const width=s=>minor?4.3:mugua?9.8+5.2*smooth(8380,8750,s)*(1-smooth(10020,10220,s)):9.8;
    const angle=s=>-Math.atan((path(s+1)-path(s-1))*.5);
    const at=(s,u,h,c)=>{
      const turn=angle(s),q=s+Math.sin(turn)*u;
      return [q,path(s)+Math.cos(turn)*u,centre(s)+h+fr(s).y-fr(q).y,c];
    };
    const cross=profile=>road.strip(n,t=>{
      const s=lerp(a,b,t);
      return profile(width(s)).map(p=>at(s,...p));
    });
    if(!minor)cross(()=>[[-.55,0,shade],[-.45,.49,light],[.45,.49,stone],[.55,0,shade]]);
    for(const d of sides){
      cross(r=>[[minor?0:.51*d,0,asphalt],[d*r,0,asphalt]]);
      cross(r=>[[d*r,0,stone],[d*r,-.46,light],[d*(r-1.08),-.62,shade],[d*(r-1.54),-deep,0x8e8c87],
        [d*r*.22,-deep,0x838783],[d*r*.17,-.62,shade],[0,-.42,stone],[0,0,stone]]);
      cross(r=>[[d*r,-.19,stone],[d*r,.52,light],[d*(r-.34),.52,light],[d*(r-.44),0,stone]]);
      cross(r=>[[d*(r-.07),.97,iron],[d*(r-.07),1.12,iron],[d*(r-.22),1.12,light]]);
      cross(r=>[[d*r*.883,.042,paint],[d*(r*.883+.14),.042,paint]]);
      cross(()=>[[d*(minor?.07:.67),.042,0xf0b837],[d*(minor?.19:.81),.042,0xf0b837]]);
      if(mugua)cross(r=>[[d*Math.min(r*.88,8.72),.049,paint],[d*Math.min(r*.893,8.91),.049,paint]]);
    }
    road.finish();
    for(let s=a+2;s<b;s+=4.92){
      const f=lot(s,0),turn=angle(s),r=width(s),h=centre(s),x=path(s);
      const bar=(u,y,v,z,w,c)=>f.bar([Math.sin(turn)*u,x+u*Math.cos(turn),h+y],
        [Math.sin(turn)*v,x+v*Math.cos(turn),h+z],w,c);
      for(const d of sides){
        const [p,l]=at(s,d*(r-.15),0);
        f(p-s,l,h+.764,.156,.138,.59,iron,'box',0,0,turn);
        if(!minor&&(s-a)%9.84<4.92){
          const [q,u]=at(s,d*4.28,0);
          f(q-s,u,h+.058,3.8,.142,.044,paint,'box',0,0,turn);
        }
      }
      if(!minor&&(s-a)%39.36<4.92&&rnd(s+49)>.47){
        const d=rnd(s+71)>.5?-1:1,[q,u]=at(s,d*2.57,0);
        const body=[light,0x345065,0x515357,0x9f4945][Math.floor(4*rnd(s+19))];
        const f=lot(q,0),y=centre(s)+fr(s).y-fr(q).y;
        f(0,u,y+.62,4.43,1.82,.82,body,'box',0,0,turn);
        f(0,u,y+1.2,2.74,1.69,.52,0x283940,'box',0,0,turn);
        f(0,u,y+1.48,2.52,1.72,.096,body,'box',0,0,turn);
        for(const i of sides)for(const j of sides){
          const w=j*.84,l=i*1.37;
          f(l*Math.cos(turn)+w*Math.sin(turn),u+w*Math.cos(turn)-l*Math.sin(turn),
            y+.32,.66,.21,.66,0x272a2a,'round',Math.PI/2,0,turn);
        }
      }
      if(minor||(s-a)%39.36>4.92||s<a+14||s>b-14)continue;
      f(0,x,h+4.63,.186,.186,9.12,iron,'round');
      for(const d of sides){
        const [q,u]=at(s,d*3.12,0);
        bar(0,8.25,d*2.45,9.4,.136,iron);
        bar(d*2.45,9.4,d*3.12,9.46,.13,iron);
        f(q-s,u,h+9.46,.54,1.15,.17,0xffebb2,'arch',0,0,turn);
        glow.strip(8,t=>{
          const m=s+23*(t-.5),c=t===0||t===1?0:t===.5?0xffb852:t===.375||t===.625?0xd47725:0x4a1d09;
          return [at(m,d*.68,.086,0x110600),at(m,d*4.3,.086,c),at(m,d*(width(m)-.56),.086,0x100500)];
        });
      }
    }
    if(glow)glow.finish();
    const p0=mugua?8790:minor?15500:15154,p1=mugua?10015:minor?15892:15900;
    const spacing=mugua?55:minor?23:34;
    const count=Math.ceil((p1-p0)/spacing);
    const supports=Array.from({length:count+1},(_,j)=>lerp(p0,p1,j/count));
    if(mugua)supports.push(8160,8194,8228,8266,8300,8334,8368,8402,8704,8735,8763,10050,10085);
    for(const s of supports){
      const f=lot(s,0),turn=angle(s),r=width(s);
      const i=valleyRivers.findIndex(([u,v])=>s>u-10&&s<v+10);
      const datum=mugua&&(i===2||i===3)?fr((valleyRivers[i][0]+valleyRivers[i][1])*.5).y-fr(s).y:0;
      const y=centre(s)-deep,base=i<0?ground(s)-.42:datum+riverY(i,path(s))-1.47;
      if(Math.abs(path(s))<12.7||y<=base)continue;
      const radius=mugua?3.11:minor?1.82:2.39;
      for(const u of minor?[0]:[-r*.55,r*.55]){
        const [q,x]=at(s,u,0);
        f(q-s,x,y-.31,2.89,r*.84,.77,0xa5a496,'box',0,0,turn);
        f(q-s,x,y-.11,3.02,r*.88,.28,stone,'box',0,0,turn);
        f(q-s,x,(base+y)/2,radius,radius,y-base,stone,'round');
        if(i<0)continue;
        f(q-s,x,base+1.76,radius+.89,radius+.89,3.18,0x9a9b8e,'round');
        f(q-s,x,y-.83,radius+.53,radius+.53,.38,shade,'round');
      }
    }
  }
  highway(7880,10220,s=>-24-31*smooth(7880,8780,s)-31*smooth(8440,10220,s),
    s=>5.83*smooth(8420,8850,s)*(1-smooth(10010,10220,s))+
      3.42*smooth(8000,8240,s)*(1-smooth(8330,8560,s)),true);
  // Two tangent transitions avoid a hard elbow at either approach.
  const ease=s=>s< -120?0:s>120?s:(s+120)**2/480;
  const herong=s=>-110+(ease(s-15290)-ease(s-15830))*400/540;
  highway(14900,16100,herong,s=>11.4*smooth(15040,15416,s)*(1-smooth(15565,16100,s)));
  highway(15400,15900,()=>-90,s=>3.87*smooth(15432,15648,s)*(1-smooth(15821,15900,s)),false,true);
  // The blue water main stands on its own line of shallower piers
  // beyond the highway. Shorten the eastern offset to fit the model.
  // https://www.openstreetmap.org/way/475739284
  function waterMain(i,x,z,n){
    const [a,b]=valleyRivers[i],pipe=batch(a,b,hard);
    const blue=0x5392a8,axis=t=>lerp(x,z,t);
    const profile=[[.59,1.28],[.43,1.71],[0,1.88],[-.43,1.71],[-.59,1.28],
      [-.43,.85],[0,.68],[.43,.85],[.59,1.28]];
    pipe.strip(2*n,t=>profile.map(([u,h])=>[lerp(a,b,t),axis(t)+u,h,blue]));
    pipe.strip(2*n,t=>[[-1,.61],[1,.61],[.91,.12],[-.91,.12],[-1,.61]]
      .map(([u,h])=>[lerp(a,b,t),axis(t)+u,h,iron]));
    pipe.finish();
    for(let j=0;j<=n;j++){
      const q=j/n,s=lerp(a,b,q),x=axis(q),f=lot(s,x);
      const low=fr((a+b)/2).y-fr(s).y+riverY(i,x)-1.08;
      f(0,0,low/2,1.59,1.9,.16-low,0x9e9e93,'round');
      f(0,0,-.13,1.83,2.61,.63,stone);
      f(0,0,1.28,1.47,1.47,.37,iron,'round',0,Math.PI*.5);
    }
    for(const [s,u,d] of [[a,x,-1],[b,z,1]]){
      const f=lot(s,u);
      f(1.45*d,0,.36,3.36,4.46,1.55,stone);
      f(1.13*d,0,1.31,2.72,1.83,1.24,blue);
      f(2.31*d,0,.89,1.52,1.83,1.99,blue);
    }
  }
  waterMain(2,-158,-130,9);
  waterMain(3,-123,-162,11);
  // Qijiaochuan flood walls and the road bridge inland of the line.
  {
    const [a,b]=valleyRivers[0];
    for(const side of sides){
      const s=side<0?a+2.39:b-2.39;
      for(const d of sides){
        for(let i=0;i<17;i++){
          const x=d*(10.55+i*12),f=lot(s,x);
          f(0,0,-1.02,.76,12.05,3.02,stone);
          f(0,0,.46,.89,12.12,.17,light);
          f(0,5.78,-.89,1.06,.52,3.28,shade);
          if(i%2)shrub(s-side*3.58,x,-2.4,4,3.7,i*3);
        }
      }
    }
    const f=lot((a+b)/2,224);
    f(0,0,-.45,b-a+3,17.8,.88,stone);
    f(0,0,0,b-a+3,17.34,.12,asphalt);
    for(const d of sides){
      f(0,8.71*d,.59,b-a+3,.32,1.28,light);
      f(0,4.83*d,-2.64,1.96,2.11,4.97,stone,'round');
    }
  }
  // Weed-covered shoulders sit on the paddy floor below Herong.
  for(const [a,b] of [[15129,15408],[15470,valleyRivers[4][0]],[valleyRivers[4][1],15993]]){
    const shoulder=batch(a,b,bed);
    shoulder.strip(Math.ceil((b-a)/6),t=>{
      const s=lerp(a,b,t),x=herong(s),y=ground(s);
      const h=y+.28*smooth(0,.07,t)*(1-smooth(.93,1,t));
      return [[s,x-24,y-.04,grass],[s,x-21,h,grass],[s,x-11,h,0x75804f],
        [s,x,h,0x545939],[s,x+11,h,0x75804f],[s,x+21,h,grass],[s,x+24,y-.04,grass]];
    });
    shoulder.finish();
    for(let s=a+7;s<b-6;s+=9){
      const d=rnd(s)>.49?1:-1,x=herong(s)+d*(18+rnd(s+2)*7);
      if(Math.abs(x)<19||Math.abs(x+90)<13||(s<15380&&Math.abs(x)<52))continue;
      shrub(s,x,ground(s)-.1,3+rnd(s+3)*3.7,2+rnd(s+6)*3,s);
    }
  }
  // Cross streets below the elevated station and approach fills.
  for(const s of [16520,16677,17765]){
    const h=ground(s),f=lot(s,0,h);
    f(0,0,.009,10.22,191,.078,asphalt);
    for(const d of sides){
      f(d*.12,0,.064,.11,191,.02,0xffbc58);
      f(d*4.17,0,.064,.14,191,.02,paint);
      f(d*5.29,0,.099,1.47,191,.26,stone);
      f(d*4.64,0,.212,.22,191,.17,light);
    }
    for(const x of extent(s)){
      f(0,x,-h-1.64,3.42,.78,.17,0xffe6b7,'arch');
      for(const d of sides){
        const sign=Math.sign(x),dx=x+sign*9;
        f(d*5.33,dx,3.37,.164,.16,6.71,iron,'round');
        f.bar([d*5.33,dx,6.48],[d*3.27,dx,6.93],.14,iron);
        f(d*3.21,dx,6.95,.89,.42,.21,0xffebb6,'arch');
      }
    }
  }
  flush();
  return water;
}
