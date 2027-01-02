'use strict';
// Hualien–Fengtian, positive offsets west of the southbound line. Place
// the main roads and groups of buildings relative to the playable track.
// The grades, road widths and individual buildings are scenic estimates.
// © OpenStreetMap contributors https://www.openstreetmap.org/copyright
// https://mnya.tw/yo/word/2068.html (Route 9, east and west of the railway)
// https://brightedyu.com/chasing-the-steam-train/ (Yongji Bridge)
// https://jp-shitman.blogspot.com/2016/08/blog-post.html (Tianpu halt)
function valleyClearance(s){
  return valleyLift(s)>0||valleyRivers.some(([a,b])=>s>=a-4&&s<=b+4);
}
function valleyGround(api){
  const {M,S0,S1}=api;
  const rice=R3x.valleyArt?.paddy?.()??plainRice(M);
  // Field boundaries are staggered. Keep irrigation plots out of the
  // city, the two yards, the river islands and the station forecourts.
  const zones=[
    [S0,3870,330,330],[3870,4870,60,28],[4870,6410,83,18],
    [6410,7880,48,16],[7880,10220,330,330],[10220,11440,22,19],
    [11440,11860,48,22],[11860,12865,125,48],[12865,14430,33,19],
    [14430,15168,16,20],[15168,15520,24,64],[15520,16620,21,14],
    [16620,17610,115,145],[17610,18200,47,113],[18200,19480,18,76],
    [19480,S1,43,110]
  ];
  const ground=R3x.valleyArt?.kit?.surface(`
    uniform sampler2D groundCover;
    vec3 surfaceColor(float d){
      float grass=valueNoise(p.xz*.048)+.24*valueNoise(p.xz*.18);
      float flecks=valueNoise(p.xz*.92);
      float grain=valueNoise(p.xz*3.5);
      float verge=1.-smoothstep(7.,14.,abs(road.x));
      vec3 bank=mix(vec3(.18,.32,.155),vec3(.66,.65,.27),grass*.67+.27*grain);
      vec3 soil=vec3(.48,.46,.36)*(.62+.43*grain+.21*grass);
      float cover=max(verge,smoothstep(.24,.72,grass+.12*flecks));
      vec3 c=mix(soil,bank,cover)*(.71+.25*flecks+.32*grain);
      vec3 growth=texture2D(groundCover,p.xz*.18+grass*.039).rgb;
      float tuft=texture2D(groundCover,p.zx*.62).g;
      c*=vec3(.68,.77,.72)+.48*growth+.25*tuft;
      c*=mix(vec3(.56,.64,.69),vec3(1.08,1.03,.93),smoothstep(.32,.93,grass));
      float hollow=1.-smoothstep(1.7,4.55,abs(abs(road.x)-4.9));
      c*=1.-.27*hollow;
      return c*(.69+.31*smoothstep(2.6,4.86,abs(road.x)));
    }
  `,{groundCover:{value:R3x.valleyArt?.kit?.rice}})||M.grass;
  if(ground!==M.grass)ground.userData.trackUV=true;
  function patch(a,b,l,r,mat){
    if(b<=a||r<=l)return;
    // Shared lateral samples along boundaries prevent cracks in the bends.
    const xs=[l,...[-225,-95,-38,-12,0,12,38,95,225].filter(x=>x>l&&x<r),r];
    yilanStrip(api,a,b,7,s=>xs.map(x=>[x,-.11-valleyLift(s),0]),mat);
  }
  for(const [start,end,l,r] of zones){
    let a=start;
    for(const [lo,hi] of [...valleyRivers,[S1,S1]]){
      if(hi<=a)continue;
      const b=Math.min(lo,end,S1);
      patch(a,b,-330,-l,rice);
      patch(a,b,-l,r,ground);
      patch(a,b,r,330,rice);
      a=hi;
      if(a>=Math.min(end,S1))break;
    }
  }
}
function zhixueFoot(s){
  return 272-226*smooth(10680,12140,s)*(1-smooth(12480,13628,s));
}
async function valleyLandscape(api,progress){
  yilanStations(api);
  await progress(.19);
  northTrack(api);
  await progress(.35);
  api.cliff=R3x.valleyArt?.islandRidge||api.M.grass;
  api.channelWater=valleyBridges(api);
  // The close foothill above Zhixue comes forward from the original
  // 200 m relief grid. Keep the open view down the Mugua riverbed.
  yilanStrip(api,10114,14034,12,s=>{
    const x=zhixueFoot(s);
    const crest=(1+.18*Math.sin(s*.012)+.11*Math.sin(s*.031)+.05*Math.cos(s*.063))*
      smooth(10114,10680,s)*(1-smooth(13628,14034,s));
    return [[x,-2],[x+21,8*crest],[x+58,21*crest],[x+105,38*crest],
      [x+171,59*crest],[x+264,74*crest],[x+371,39*crest],[x+425,-13]];
  },api.cliff);
  // Hide the seam between the fine terrain and the 200 m relief grid.
  // The river mouths stay low. Keep the distant ridge behind the floodplain.
  for(const side of [-1,1])yilanStrip(api,PMIN+38,PMAX-38,16,s=>{
    const bank=1-.77*smooth(8650,8810,s)*(1-smooth(10010,10220,s));
    const h=bank*(16+4*Math.sin(s*.024)+2*Math.sin(s*.063)+3*rnd(s+.51*side));
    const level=-valleyLift(s);
    return [[296,-22],[337,level+h*.51],[381,h],[436,h*.79],[610,h*1.19],[812,-35]]
      .map(([x,y])=>[side*x,y,0]);
  },api.cliff);
  // Break the smooth edge of the lower foothills into lit crowns and
  // pockets of dark secondary forest. Leave the gravel channels open.
  const canopy=R3x.valleyArt?.kit?.broadleaf;
  if(canopy)for(const side of [-1,1]){
    for(let s=3710;s<Math.min(PMAX-40,20200);s+=9){
      if((s>8690&&s<10225)||(s>15640&&s<15880))continue;
      const k=s*19+side*89;
      const belt=.55+.23*Math.sin(.013*s+side)+.16*Math.cos(.039*s);
      if(rnd(k)>.16+belt)continue;
      const height=12+belt*7+8*rnd(k+1);
      canopy.push({s:s+7*rnd(k+2),lat:side*(332+52*rnd(k+3)),
        h:2-valleyLift(s)+5*rnd(k+4),sx:height*(.9+.45*rnd(k+5)),sy:height,
        c:[0x398577,0x286552,0x6b9958,0x3c7065][Math.floor(4*rnd(k+6))]});
    }
  }
  await progress(.47);
  northTowns(api);
}

// Closer to the track, the party walls, tiled frontage and shutters read
// differently from the balcony side. One atlas covers both sides of the
// street, including lit bays. Each building uses one of the two shopfronts,
// three residential floors and three patterns of narrower side windows.
function valleyShops({T,scene,tex,shrub},lot,pools){
  const walls=new Map(),canopy=[0x466767,0x784b3d,0x526780,0x6d7a68,0x834735];
  function atlas(lit){
    return tex(512,512,c=>{
      const fill=(color,...box)=>{c.fillStyle=color;c.fillRect(...box);};
      for(let row=0;row<8;row++){
        c.save();c.translate(row%2*256,(row>>1)*128);
        const shop=row<=1,side=row>=5;
        fill(lit?'black':['#d7cfc1','#c1afa1','#e0d8c9','#d6c8a3','#d3dad4','#d5ceb6','#d7cec6','#dcdedb'][row],0,0,256,128);
        if(!lit){
          for(let k=0;k<24;k++)fill('#81796334',0,k*6,256,1);
          for(let k=0;k<19;k++)fill('#77695b29',k*15,0,1,128);
          for(let k=1;k<=31;k++)fill('#47342612',rnd(k*5+row)*256,0,2+rnd(k)*5,rnd(7*k)*55);
        }
        const n=shop?3:side?3:4;
        for(let j=0;j<n;j++){
          const seed=j+row*5,cell=256/n;
          if(side&&rnd(seed)<.42)continue;
          const w=shop?cell-9:side?25:46,x=cell*(j+.5)-w/2,y=shop?21:22;
          const h=shop?103:side?46:72;
          const shutter=shop&&(j===row||row===0&&j===2);
          if(lit){
            if(!shutter&&rnd(80+seed)<.47){
              fill(seed%3?'#e3ae6f':'#f8ddb2',x+3,y+5,w-6,h-9);
              fill('#44353659',x+3,y+h*.47,w-6,h*.46);
              if(!shop&&seed%3!==0)for(let z=4;z<w;z+=6)fill('#160d0e7a',x+z,y+1,1,h);
              fill('#17151a',x+w/2-1,y,2,h);
              fill('#17151a',x,y+22,w,2);
            }
            continue;
          }
          fill('#6a615b',x-1,y-2,w+2,h+3);
          const glass=c.createLinearGradient(0,y,0,y+h);
          glass.addColorStop(0,'#384142');glass.addColorStop(.51,seed%3?'#5e7982':'#758486');glass.addColorStop(1,'#243945');
          fill(glass,x+1,y+2,w-2,h-3);
          if(shutter){
            for(let i=1;i<h;i+=5){
              fill(row?'#7c8887':'#afa79b',x,y+i,w,4);
              fill('#615950',x,y+i+3,w,1);
            }
          }else{
            if(rnd(seed*21)>.39)fill('#d7c8a8bc',x+2,y+4,w-4,h*(.25+.61*rnd(seed+9)));
            fill('#b3c4c4',x+w/2-1,y+1,2,h-1);
            fill('#b3c4c4',x,y+h*.3,w,2);
            fill('#ebe1d3',x-3,y+h,w+6,3);
            fill('#41392e80',x-2,y+h+3,w+5,5);
            if(!shop&&seed%3!==0)for(let z=4;z<w;z+=6)fill('#d8dad5bd',x+z,y+1,1,h);
            if(!shop&&(j+row)%3===0){
              fill('#3b353288',x+2,y+h+10,27,21);fill('#ebe8de',x,y+h+7,26,19);
              c.beginPath();c.arc(x+9,y+h+16,7,0,7);c.fillStyle='#6e7372';c.fill();
              for(let z=0;z<7;z++)fill('#d1d1c5',x+2,y+h+10+2*z,18,1);
            }
          }
        }
        if(!lit){
          const shadow=c.createLinearGradient(0,0,0,128);
          shadow.addColorStop(0,'#2b221db5');shadow.addColorStop(.33,'#1216230c');
          shadow.addColorStop(.8,'#18243004');shadow.addColorStop(1,shop?'#111b2699':'#25303b22');
          fill(shadow,0,0,256,128);
        }
        c.restore();
      }
    });
  }
  function add(s,x,n,w){
    const seed=s+x,depth=10+3*rnd(seed),z=-depth/2,h=n*3.3;
    const f=lot(s,x),tone=canopy[Math.floor(5*rnd(seed+11))],trim=0xd7ceba;
    const key=Math.floor(s/600)*600;
    if(!walls.has(key))walls.set(key,{pos:[],uv:[],color:[],index:[]});
    const {pos,uv,color,index}=walls.get(key);
    const tint=new T.Color([0xf1f6ef,0xffe5cb,0xd4ecee,0xffdad2,0xdcd2ba][Math.floor(5*rnd(seed+7))]);
    function panel(a,b,p,q,level,row){
      const y=3.3*level,i=pos.length/3;
      for(const [t,l,u,v] of [[a,b,0,0],[p,q,1,0],[p,q,1,1],[a,b,0,1]]){
        const point=f.point(t,l,y+v*3.3);
        pos.push(point.x,point.y,point.z);
        uv.push((row%2+.012+.976*u)/2,1-((row>>1)+.013+.974*(1-v))/4);
        color.push(tint.r,tint.g,tint.b);
      }
      index.push(i,i+1,i+2,i,i+2,i+3);
    }
    f(0,0,h*.5-.17,w-.15,depth-.15,h+.22,trim);
    f(0,z-1.09,.069,w,2.45,.135,0x928c82);
    for(const d of [-1,1])f(w*.5*d,0,.105,.29,depth+.02,.26,0x8f8a78);
    for(let j=0;j<n;j++){
      const style=Math.floor(3*rnd(seed+j*13));
      panel(-w/2,z,w/2,z,j,j?2+style:style%2);
      for(const d of [-1,1])panel(w*.5*d,z,w*.5*d,-z,j,5+(style+1+d)%3);
      if(!j||Math.abs(x)>55||rnd(seed+j)<.33)continue;
      const at=.17*w*Math.sign(Math.sin(seed+j));
      f(at,z-.51,3.3*j,w*.54,1.19,.19,trim);
      f(at,z-1.04,3.3*j+.44,w*.54,.13,.77,0xa5aca9);
      f(at,z-1.04,3.3*j+.885,w*.54,.11,.13,0x465a60);
      for(const d of [-1,1])f(at+d*w*.26,z-.49,3.3*j+.46,.12,1.03,.87,0xb9b6a8);
    }
    f(0,0,h+.13,w+.46,depth+.47,.29,trim);
    f(0,z-.98,3.16,w+.45,2.36,.15,tone,'box',.14);
    for(const d of [-1,1]){
      f((w/2-.2)*d,z-1.73,1.5,.22,.23,3.04,0xb5ae9e);
      f((w/2-.1)*d,z-.1,h*.5,.12,.14,h,0x757976);
    }
    // Shade the shop entrance, leave a slim planting strip by the steps.
    if(Math.abs(x)<32){
      const side=rnd(seed+63)<.5?1:-1;
      f(side*w*.35,z-2.6,.29,2.36,.76,.58,0x9b7458);
      shrub(s+side*w*.35,x-Math.sign(x)*(2.6-z),.44,1.32,1.1,s+59);
      if(rnd(seed+13)<.67){
        f(-side*w*.31,z-2.03,2.8,w*.25,.09,.52,0xe8d0a4);
        for(const d of [-1,1])f(-side*w*.31+d*w*.07,z-2.09,2.8,.19,.024,.51,tone);
      }
      f(0,z-.73,2.94,1.77,.13,.079,0xffedd1,'arch');
      pools.push([s,x+Math.sign(x)*(z-1.09),8.7,6.7,.18,0xf5cfa5]);
    }
    if(rnd(seed+5)>.33){
      const a=(rnd(seed+6)-.5)*.53*w;
      f(a,.46,h+1.38,w*.36,depth*.46,2.24,0xbab3a5);
      f(a,.46,h+2.55,w*.4,depth*.5,.19,tone);
      f(-Math.sign(a)*w*.31,-1.88,h+1.28,1.53,1.53,2,0xafbbb7,'round');
      for(const y of [.36,1.24,2.23])f(-Math.sign(a)*w*.31,-1.88,h+y,1.57,1.57,.1,0x647177,'round');
    }
  }
  function finish(){
    if(!walls.size)return;
    const mat=new T.MeshLambertMaterial({map:atlas(false),emissiveMap:atlas(true),vertexColors:true,side:T.DoubleSide});
    mat.onBeforeRender=()=>mat.emissive.setHex(ENV.key==='night'?0xffedc1:ENV.key==='dusk'?0xa8784d:0);
    for(const [start,{pos,uv,index,color}] of walls){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(color,3));
      g.setIndex(index);g.computeVertexNormals();
      const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;
      scene.add(mesh);R3x.yilanTiles.push([mesh,start,start+600]);
    }
  }
  return {add,finish};
}

function valleyTowns(api,{lot,pad,road,home,asphalt,concrete,pools}){
  const {T,M,tree,shrub}=api,last=PMAX-42;
  const white=0xefece0,steel=0x495760,tin=0x778a8e;
  const garden=(s,x,h)=>tree(s,x,-.22-valleyLift(s),h,Math.round(23*s+x));
  const crossing=(s,d=12)=>CROSSINGS.some(c=>Math.abs(c-s)<d)||[16520,16677,17765].some(c=>Math.abs(c-s)<d+3);
  const slope=(s,a,b)=>clamp((s-a)/(b-a),0,1);
  // Ji'an's narrow road verge opens into the divided valley highway.
  // These offsets also keep houses and windbreaks off the carriageways.
  const highway=[
    [[4420,-172],[5110,-23],[6210,-20],[7220,-21],[7880,-24]],
    [[10220,-86],[12100,-92],[13900,-97],[14900,-110]],
    [[16100,290],[16640,169],[17220,124],[17780,35],[18600,34],[19800,52],[20900,52]]
  ];
  function center(points,s){
    for(let i=1;i<points.length;i++){
      const [a,x]=points[i-1],[b,y]=points[i];
      if(s<=b)return x+(y-x)*slope(s,a,b);
    }
    return points.at(-1)[1];
  }
  function route9(points){
    const a=points[0][0],b=Math.min(points.at(-1)[0],last);
    const strip=(left,right,y,material)=>yilanStrip(api,a,b,7,s=>{
      const x=center(points,s),h=y-valleyLift(s);
      return [[x+left,h,0],[x+right,h,0]];
    },material);
    strip(-9.8,9.8,-.066,asphalt);
    strip(-.55,.55,-.026,concrete);
    for(const side of [-1,1])for(const offset of [4.28,8.65])
      strip(side*offset-.085,side*offset+.085,-.025,M.white);
    for(let s=a+21;s<b;s+=32){
      if(crossing(s,17))continue;
      const x=center(points,s),f=lot(s,x,-valleyLift(s));
      f(0,0,3.93,.18,.18,8,tin,'taper');
      for(const dir of [-1,1]){
        f.bar([0,0,7.6],[0,dir*2.65,8.21],.092,steel);
        f(0,dir*2.73,8.14,.39,1.03,.18,0xffdaa1,'arch');
      }
      pools.push([s,x,18,18,.012-valleyLift(s)]);
      if(rnd(s)>.45){
        const lane=rnd(s+69)>.5?-1:1;
        const v=lot(s,x+lane*2.67,-valleyLift(s));
        const color=[white,0x426082,0x787b75,0xbe4831][Math.floor(4*rnd(s+25))];
        v(0,0,.65,4.52,1.81,.86,color);
        v(0,0,1.2,2.86,1.68,.57,steel);
        v(0,0,1.49,2.68,1.72,.1,color);
        for(const i of [-1,1])for(const j of [-1,1])v(1.38*i,.85*j,.29,.65,.23,.65,0x28272a,'round',Math.PI/2);
      }
    }
  }
  highway.forEach(route9);
  // Cross streets continue from both ends of the crossing ramps.
  for(const c of CROSSINGS){
    const f=lot(c,0);
    for(const dir of [-1,1]){
      const end=dir<0&&c>4900&&c<7900?30:c<4000?88:57;
      f(0,dir*((end+22)*.5),-.04,8,end-21.9,.18,0x636467);
      for(const side of [-1,1])f(3.48*side,dir*((end+22)*.5),.061,.14,end-22,.02,white);
    }
    if(c===4269){
      // The camera looks across the gate into the field south of Ji'an.
      // Leave the signal sightline and both sides of the road open.
      for(const dir of [-1,1]){
        for(const side of [-1,1]){
          const a=side*4.35;
          f(a,dir*11.4,.59,.12,9.4,.23,0x9fa6a1);
          f(a,dir*11.4,.695,.148,9.4,.039,0xc9c9bb);
          for(let i=0;i<5;i++){
            const x=dir*(6.84+i*2.28);
            f(a+side*.117,x,-.06,.14,.1,1.41,steel);
            f(a-side*.065,x,.619,.025,.133,.082,0xffc04a);
          }
          for(let i=0;i<6;i++){
            const seed=c+dir*314+side*18+i;
            const s=c+side*(5.45+i*.86),x=dir*(3.65+rnd(seed)*1.85);
            shrub(s,x,-.12,2.21+rnd(seed+22),.61+.45*rnd(seed+66),seed);
          }
        }
        for(let i=0;i<3;i++){
          const x=dir*(19+15*i);
          garden(c-8,x,4.9+2*rnd(5+x));
          garden(c+12,x+dir*2,6+3*rnd(10+x));
          for(const a of [-9,8])shrub(c+a,x,-.15,3.5,1.36,120+x+a);
        }
      }
      for(let i=0;i<8;i++){
        const s=c-14-i*5,x=12+2*rnd(i+6);
        shrub(s,x,-.18,3.5,1.48,rnd(s)*81);
        if(i%3!==0)garden(s,x+8+4*rnd(s),4.5+3.3*rnd(s+1));
      }
    }
  }
  // Winches, caps and rooflines face the running line. The higher skyline
  // thins out south of Ji'an. Long unbuilt intervals are intentional.
  const shops=STYLE==='smooth'?valleyShops(api,lot,pools):null;
  function street(a,b,x,step,floors,density=1){
    for(let k=0,s=a;s<Math.min(b,last);s+=step,k++){
      if(crossing(s,15)||rnd(s+21)>density)continue;
      const w=Math.min(step-3,10+rnd(s+31)*8),p=s+Math.min(step-w-1,6)*rnd(s+18);
      const lat=x+Math.sign(x)*rnd(s+24)*3;
      if(highway.some(line=>s>=line[0][0]-12&&s<=line.at(-1)[0]+12&&Math.abs(center(line,s)-lat)<23))continue;
      const n=Math.max(1,Math.ceil(floors*(.27+.73*rnd(s+47))));
      // Concrete apron and low garden wall between the shop and the field.
      const f=lot(p,lat,-valleyLift(p));
      f(0,-1,-.18,w+2.1,19,.35,0xaba99c);
      if(k%4===0)garden(p-w/2-1,lat-Math.sign(lat)*8.5,5+5*rnd(p));
      if(shops&&Math.abs(lat)<70&&n>1&&(p<4140||p>11400&&p<12930))shops.add(p,lat,n,w);
      else home(p,lat,n,w,n===1&&k%4!==0);
    }
  }
  for(const dir of [-1,1]){
    street(-425,959,dir*(dir<0?91:122),23,6,.91);
    street(1002,1460,dir*48,17,4);
    street(1530,2230,dir*58,20,5,.86);
    street(920,2460,dir*117,31,6,.83);
    street(2280,2455,dir*54,18,3);
    street(2585,3900,dir*82,24,4,.83);
    street(3940,4820,dir*64,37,2,.41);
    street(16630,17640,dir*69,23,3,.94);
    street(16672,17540,dir*102,25,3,.67);
    street(17680,18050,dir*56,28,2,.71);
  }
  street(1055,1345,-21,22,3,.66);
  street(1885,2180,21,18,3,.9);
  street(2600,2890,-25,21,3,.83);
  street(3010,3700,-45,21,3,.85);
  street(3620,4020,46,19,2,.76);
  street(4850,7470,-47,30,2,.61);
  street(10405,11445,-53,40,2,.53);
  street(11500,11920,-23,28,2,.63);
  street(11700,13160,-64,22,3,.94);
  street(12890,14500,-30,25,2,.39);
  street(14670,15440,49,24,2,.62);
  street(18250,20420,89,29,3,.74);
  street(19480,20430,-35,28,2,.46);
  road(100,838,-48,5);
  road(1030,1450,30,4);
  road(1540,2180,-39,4);
  road(2645,3810,54,4);
  road(11463,12251,-43,3.65);
  road(12331,12920,-43,3.65);
  road(14415,15223,34,3.75);
  // Station neighbourhoods face the local streets, leaving the island
  // platforms and the station entrances unobstructed.
  for(const [a,b,x] of [[-314,118,141],[410,929,-107],[1040,1460,83],
    [1550,2016,-90],[2630,2950,103],[3120,3810,-107],[3010,3840,107],
    [12014,12775,-119],[16624,17462,-143],[19637,20144,116]]){
    street(a,b,x,23,3,.78);
  }
  // Small lanes and service yards between the station aprons and shops.
  for(const [a,b,x] of [[-395,855,108],[1008,1452,-74],[1525,2228,77],
    [2592,3750,-62],[3900,4210,32],[5190,5820,-63],[6390,7620,-65],
    [10425,11270,-40],[13005,14380,-43],[18253,19852,73]]){
    if(a<last)road(a,Math.min(b,last),x,3.6);
  }
  for(const [a,b,x] of [[-232,368,-73],[-258,550,101],[1232,1445,-17],
    [1580,1810,-14],[225,898,92],[1554,2221,35],[2290,2450,39],
    [2600,2850,31],[3040,3540,-69],[3580,3950,-29],[4820,5000,36],
    [10320,11134,-67],[11512,12637,-78],[11450,11925,48],[12131,12658,40],
    [12823,14421,-77],[15193,15302,64],[16700,17419,-52],[16700,17419,55],
    [18230,19201,52],[19518,20020,64]]){
    for(let s=a;s<Math.min(b,last);s+=12){
      if(!crossing(s)&&rnd(s)>.15)garden(s,x+3*Math.sin(s*.1),5+7*rnd(7+s));
    }
  }
  shops?.finish();
  valleyCity(api,lot,garden,pools);
  valleyFields(api,{lot,pad,home,garden,crossing,concrete,last});
}
function valleyCity(api,lot,garden,pools){
  const {shrub}=api,white=0xefece0,steel=0x546262,beige=0xd3cfc0,post=0xb5b1a5;
  // Narrow service apron on the east of the Hualien platforms. Set the
  // car bays back from the outside track and keep access to the hall open.
  const apron=lot(-13,-31);
  apron(0,0,-.13,213,25.2,.23,0x777776);
  for(const side of [-1,1]){
    apron(0,12.04*side,.042,213,.48,.22,beige);
    apron(0,3.89*side,.014,211,.14,.025,white);
    for(let n=0;n<67;n++){
      const a=n*3.04-101,k=77*n+side;
      apron(a,7.44*side,.03,.073,5.92,.027,white);
      if(n%11===0){
        apron(a+1.5,7.56*side,.14,2.89,6,.29,beige);
        garden(a-11.5,-31-7.56*side,5.5+3*rnd(k));
        continue;
      }
      if(rnd(k)<.38)continue;
      const body=[white,white,0x484d59,0x5988a3,0xb7b7ad,0xd29836][Math.floor(rnd(k+18)*6)];
      const x=side*7.76,b=a+1.51;
      apron(b,x,.61,1.87,4.38,.96,body);
      apron(b,x,1.25,1.78,2.71,.6,0x394c55);
      apron(b,x,1.57,1.75,2.37,.12,body);
      for(const t of [-1,1])apron(b+t*.64,x-side*2.2,.78,.34,.066,.15,0xf2e4c6);
    }
  }
  for(let i=0;i<7;i++){
    const a=-97+i*32;
    apron(a,11,3.87,.16,.17,7.86,steel);
    apron(a,10.38,7.84,.33,1.53,.16,0xffedc1,'arch');
    for(const x of [-16,-45])garden(a-13,x,6+2*rnd(a+x));
  }
  for(let s=-105;s<116;s+=7){
    shrub(s,-16,-.12,3.56,1.43,s*7);
    apron(s+13,-14.6,.41,7.11,.28,.95,post);
    apron(s+13,-14.6,.94,7.13,.36,.13,beige);
  }
  // Yongji Bridge. Align all beams to the skew deck in a single tangent
  // frame. A tilted bar would twist the wide slab across both abutments.
  const f=lot(1486,0),theta=Math.atan(.18),width=360*Math.hypot(1,.18);
  const span=(a,h,length,depth,c)=>f(a,0,h,length,width,depth,c,'box',0,0,theta);
  span(0,9.21,11.86,.79,post);
  span(0,9.68,11.66,.16,0x606364);
  for(const d of [-1,1]){
    span(.11*d,9.767,.066,.012,0xe5af51);
    span(5.29*d,9.94,.62,.64,beige);
    span(5.7*d,9.51,.41,.24,0x90918b);
    span(5.84*d,8.97,.18,.18,0x626965);
    for(const h of [10.33,11.22,12.11])span(5.37*d,h,.075,.084,0x47756d);
    for(let x=-178;x<179;x+=3.6)f(x*.18+d*5.37,x,11.18,.12,.12,1.87,0x51877d);
    for(const u of [.85,2.65,4.47]){
      span(u*d,8.69,1.42,.31,0xa9a699);
      span(u*d,8.34,.58,.61,0x8d8b7f);
      span(u*d,8.04,.99,.21,0xb4ae9e);
    }
    for(let i=0;i<5;i++){
      const x=d*(15+35*i),s=x*.18;
      f(s,x,3.44,3.46,2.23,7.12,post);
      f(s,x,7.21,9.84,2.53,1.18,post);
      f(s,x,7.74,10.06,2.71,.19,beige);
      f(s,x,.19,4.1,2.83,.62,0x878980);
      for(const a of [-1,1]){
        f(s+a*1.98,x,6.36,.93,2.23,1.64,post,'box',0,-a*.49);
        for(let j=0;j<3;j++)f(s+a*(.88+j*1.77),x,7.87,1.03,1.77,.14,steel);
      }
      if(i===0){
        f(s-1.85,x,3.43,.17,.17,6.86,0x929891,'round');
        f.bar([s-1.85,x,6.17],[s-5.26,x,6.83],.15,0x848883,'round');
        f(s-5.26,x,7.82,.17,.17,2,0x909791,'round');
        for(let k=0;k<5;k++)f(s-1.84,x,.63+1.26*k,.25,.22,.076,steel);
      }
    }
  }
  // The green chain link above the railway becomes a continuous tint at
  // distance through mipmaps. No individually modelled wire segments.
  if(STYLE==='smooth'){
    const {T,tex,scene}=api;
    const wire=tex(128,128,c=>{
      c.strokeStyle='#365e59';c.lineWidth=4;
      for(let x=-128;x<=256;x+=32)for(const d of [-1,1]){
        c.beginPath();c.moveTo(x,0);c.lineTo(x+128*d,128);c.stroke();
      }
    },true);
    wire.repeat.set(185,4);
    const material=new T.MeshLambertMaterial({map:wire,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.78});
    const net=new T.PlaneGeometry(91,1.86);
    for(const d of [-1,1]){
      const mesh=new T.Mesh(net,material);
      mesh.position.copy(f.point(5.37*d,0,11.18));mesh.rotation.y=theta-fr(1486).th;
      scene.add(mesh);R3x.yilanTiles.push([mesh,1420,1550]);
    }
  }
  // Earth-tone retaining walls and railway boundary mesh. Leave gaps at
  // each crossing, at the canal and on the inside of the station throats.
  function fence(a,b,x){
    for(let s=a+4;s<b;s+=8){
      const g=lot(s,x);
      g(0,0,.38,8.18,.29,.91,post);
      g(0,0,.91,8.08,.34,.17,beige);
      g(0,0,1.71,8.16,.067,.09,steel);
      for(let k=-4;k<4;k+=2)g(k,0,1.3,.075,.09,.88,steel);
      if(rnd(s)>.3)shrub(s+3,x+Math.sign(x),-.12,2.9,1.78,s);
    }
  }
  for(const [a,b,x] of [[161,969,-23],[536,965,65],[1013,2208,-8],[1031,2200,9],
    [2265,2490,-10],[2265,2490,9],[2560,2810,-9],[2860,3100,13],
    [4010,4230,9],[5095,5850,-8],[5900,6330,-8],[6380,7850,-8],
    [11420,11923,-9],[12905,13360,-10],[14600,15146,10],[19467,19960,-11]]){
    if(a<PMAX-55)fence(a,b,x);
  }
  tianpuPark(api,lot,garden,pools);
  // Layers of smaller trees between the city blocks; a low planted verge
  // is visible through both the driver's side windows and the carriage.
  for(const [a,b,x] of [[-126,819,-65],[-176,951,96],[120,952,-31],[490,946,77],
    [1015,1340,-33],[1380,2225,-23],[1095,1830,18],[2040,2218,-52],
    [2271,2475,-23],[2575,2817,26],[2880,3798,-34],[3198,4025,30]]){
    for(let s=a;s<b;s+=8){
      if(crossingOrBridge(s))continue;
      garden(s,x+.94*Math.sin(s*.32)*4,6+6*rnd(s+11));
    }
  }
  function crossingOrBridge(s){return Math.abs(s-1486)<27||CROSSINGS.some(c=>Math.abs(s-c)<13);}
}

// Tianpu is a small, open-air memorial, not a second passenger station.
// Window lattice, turnstile, paving and signal levers in the June 2018
// photographs at https://jp-shitman.blogspot.com/2016/08/blog-post.html
function tianpuPark(api,lot,garden,pools){
  const {T,tex,scene,shrub}=api,halt=lot(2354,23);
  const cedar=0x8e4130,wood=0x753c31,wall=0xe1d5bd,stone=0xb8b7af,steel=0x3a3836;
  const tile=(mesh,s)=>{
    scene.add(mesh);R3x.yilanTiles.push([mesh,s,s]);
  };
  // The two eaves shade the wooden frames. Leave the central opening
  // clear, so both the moving train and the park show through the booth.
  for(const d of [-1,1]){
    const b=d*1.06;
    for(const a of [-3.06,-1.98,-.48,.04,3.06]){
      halt(a,b,1.61,.117,.142,3.04,cedar);
      halt(a,b,.19,.201,.22,.34,stone);
    }
    for(const [a,len] of [[-2.52,1.05],[-.22,.5],[1.56,3]]){
      halt(a,b,.48,len,.22,.84,stone);
      halt(a,b,.92,len+.12,.32,.082,wood);
      if(a<0)halt(a,b,1.95,len,.094,2,wall);
    }
    for(let i=0;i<6;i++)halt(.55+.49*i,b,1.86,.047,.074,1.88,cedar);
    for(let i=0;i<4;i++)halt(1.55,b,1.27+.35*i,3,.08,.042,cedar);
    for(const y of [2.72,3])halt(0,b,y,6.37,.17,.125,wood);
    halt(0,b,3.16,6.37,.18,.29,cedar);
    halt(0,b*1.31,2.98,7.65,1.32,.115,0x51443e,'box',-d*.095);
    halt(0,b*1.89,2.89,7.69,.074,.13,wood);
    halt(3*d,0,3.16,.18,2.14,.29,cedar);
    halt(3.31*d,0,2.96,1.06,2.24,.12,0x50433d);
    for(const a of [-3.04,-.47,3.04]){
      halt.bar([a,b,2.46],[a,b*1.54,2.93],.115,wood);
      halt(a,b*1.23,2.88,.16,1.07,.093,cedar);
    }
  }
  // A single ticket gate and five levers, outside the railway fence.
  for(const a of [-1.92,-1.31,-.72])halt(a,-.54,.56,.056,.052,1.08,steel);
  for(const h of [.18,.51,1.04])halt(-1.27,-.54,h,1.31,.047,.051,steel);
  for(let j=0;j<10;j++)halt(-1.85+.128*j,-.54,.625,.026,.029,.84,steel);
  for(let j=0;j<5;j++){
    const a=.21+.55*j,s=j%3===0?1:-1;
    halt(a,1.48,.34,.39,.68,.56,0x626870);
    halt(a,1.48,.62,.44,.72,.095,0x999894);
    halt.bar([a,1.42,.68],[a,1.51+s*.32,1.17],.069,0x343636);
    halt(a,1.51+s*.32,1.18,.19,.074,.112,0x943729);
  }
  // Painted station board deliberately stays behind the boundary fence.
  const board=tex(384,224,(c,w,h)=>{
    c.fillStyle='#293739';c.fillRect(0,0,w,h);
    c.fillStyle='#e2e6e4';c.fillRect(6,6,w-12,h-12);c.fillStyle='#1e282a';
    c.textAlign='center';c.font='bold 66px sans-serif';c.fillText('田　浦',192,82);
    c.font='34px sans-serif';c.fillText('Tian Pu',192,124);
    c.font='bold 32px sans-serif';c.fillText('吉安　 ↔　 花蓮',192,177);
  });
  const panel=new T.Mesh(new T.PlaneGeometry(2.09,1.22),new T.MeshLambertMaterial({map:board,emissiveMap:board,emissive:0x252525}));
  panel.position.copy(halt.point(-4.28,-1.84,1.55));panel.rotation.y=-fr(2354).th-Math.PI/2;
  halt(-4.28,-1.78,1.55,2.15,.095,1.3,steel);
  for(const d of [-1,1])halt(-4.28+.74*d,-1.78,.5,.094,.089,1,steel);
  tile(panel,2354);
  const square=tex(512,512,(c,w,h)=>{
    for(let j=0;j<64;j++)for(let i=0;i<64;i++){
      const k=i+j*73,base=155+Math.floor(19*rnd(k));
      c.fillStyle=i%4===0&&j%4===0?'#9c6863':'rgb('+base+','+base+','+(base-3)+')';
      c.fillRect(i*8,j*8,8,8);c.fillStyle='#172a3723';c.fillRect(i*8,j*8,8,1);
    }
    // Soft contact remains under the frame on devices without shadow maps.
    c.fillStyle='#3024204a';c.fillRect(151,208,210,98);
    for(const x of [169,343]){c.fillStyle='#22161638';c.fillRect(x,218,5,77);}
  });
  const plaza=new T.Mesh(new T.PlaneGeometry(18,18),new T.MeshLambertMaterial({map:square}));
  plaza.rotation.set(-Math.PI/2,-fr(2354).th,0,'YXZ');
  plaza.position.copy(halt.point(0,0,.038));plaza.receiveShadow=true;tile(plaza,2354);
  halt(0,0,-.08,18,18,.2,0x737471);
  for(const i of [-1,1]){
    const a=i*5.54;
    halt(a,3.25,.51,2.64,.49,.117,0xbc432e);
    for(const d of [-1,1]){
      halt(a+d,3.25,.28,.34,.51,.41,0xe29d27);
      halt(a+d,3.25,.67,.08,.52,.27,0xbc432e);
    }
  }
  // The footpath recalls the old alignment with two inlaid steel strips.
  const walk=s=>24+3.55*Math.sin(s*.126);
  for(const [x,w,h,c] of [[0,1.72,.006,0xbfb6a3],[-.52,.095,.037,steel],[.52,.095,.037,steel]]){
    yilanStrip(api,2262,2346,1.92,s=>[[walk(s)-w/2+x,h,0],[walk(s)+w/2+x,h,0]],new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));
  }
  for(const s of [2268,2280,2292,2304,2316,2328,2340]){
    const f=lot(s,walk(s)+1.46);
    pools.push([s,walk(s)+1.46,11,10,.06]);
    f(0,0,1.74,.12,.12,3.56,steel,'taper');
    f(0,0,3.52,.32,.32,.6,0xf9d894,'arch');
    f(0,0,3.89,.56,.56,.145,steel);
  }
  for(const d of [-1,1]){
    const f=lot(2354+7*d,30);
    f(0,0,2.08,.12,.12,4.28,steel,'taper');
    f(0,0,4.24,.36,.36,.58,0xffedc4,'arch');
    f(0,0,4.57,.53,.53,.14,steel);
    pools.push([2354+7*d,30,12,12,.075]);
    for(let n=0;n<4;n++)shrub(2354+10*d,17+3*n,-.12,1.61,.86+.33*rnd(n+71),n*51+d);
  }
  for(const x of [16,33])for(let s=2274;s<2400;s+=13){
    if(s>2339&&s<(x===33?2390:2367))continue;
    garden(s,x,7+5*rnd(s*x));
    shrub(s-2,x-1,-.15,3.6,1.83,s*2);
  }
}

// The areca fronds arch away from the crown. The centre rib, paired pinnae
// and leaf sheaths follow the form shown by the Taipei Botanical Garden.
// https://tpbg.tfri.gov.tw/PlantContent.php?rid=848
function valleyFronds({T,tex,batch},fronds){
  if(!fronds.length)return;
  const leaf=tex(384,160,(c,w,h)=>{
    const mid=h/2;
    for(const d of [-1,1])for(let j=0;j<46;j++){
      const x=12+7.75*j,t=j/46,len=18+51*Math.sin(Math.PI*t)**.65;
      const y=mid+d*len*(.84+.19*rnd(x*8+d));
      const end=Math.min(w,x+23+16*rnd(x*13+d));
      c.fillStyle=['#8da254','#c1c980','#67854c','#a2bd5e'][Math.floor(rnd(x*4+d)*4)];
      c.beginPath();c.moveTo(x,mid);
      c.quadraticCurveTo(x+5,mid+d*len*.63,end,y);
      c.quadraticCurveTo(x+16,mid+d*len*.36,x+10,mid);c.fill();
    }
    c.fillStyle='#b8bd6e';c.beginPath();c.moveTo(0,mid-5);c.lineTo(w,mid);
    c.lineTo(0,mid+5);c.fill();
  });
  const frond=new T.PlaneGeometry(1,1,5,2),pos=frond.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=pos.getX(i)+.5,z=pos.getY(i);
    pos.setXYZ(i,t,1.05*t-1.22*t*t-.27*Math.abs(z),z);
  }
  frond.computeVertexNormals();
  batch(frond,new T.MeshLambertMaterial({map:leaf,side:T.DoubleSide,alphaTest:.3,
    emissive:0x101707,emissiveMap:leaf}),fronds,460);
}

function valleyFields(api,{lot,pad,garden,crossing,concrete,last}){
  const {shrub}=api;
  // Keep riparian scrub low below the bridge parapets. The broad island
  // between floodway and main channel is wooded on its higher terraces.
  for(let s=9161;s<9549;s+=11)for(const x of [13,28,48,94,149,222,274,-21,-188,-243,-293]){
    const k=s+x;
    if(rnd(k)>.22)garden(s+6*rnd(k+1),x+10*rnd(k+2)-5,4+rnd(k+3)*8);
    else shrub(s,x,-.16,4,2.3,k);
  }
  for(const [a,b] of [[8480,8779],[10029,10242]]){
    for(let s=a;s<b;s+=13)for(const x of [16,31,83,126,260,-19,-263]){
      garden(s,x+9*rnd(s+x),4+rnd(s+x+1)*9);
    }
  }
  // Plant windbreaks perpendicular to the tracks as well as along the
  // roads, leaving long views to the western mountains across the fields.
  for(const [start,end,level] of [[-300,2458,1],[2581,5070,.69],[5080,7855,.41],
    [10285,14875,.42],[14910,15328,.45],[15900,16560,.32],[16628,17788,.58],[17808,20500,.36]]){
    for(let s=start;s<Math.min(end,last);s+=13){
      for(const dir of [-1,1]){
        if(s>14900&&s<16560&&dir<0)continue;
        const k=s*2+dir;
        for(const d of [144,180,232,277]){
          if(rnd(k+d)>level)continue;
          if(dir>0&&(s>15800&&s<17300||s>11100&&s<13300))continue;
          garden(s+rnd(k+d+3)*8,dir*(d+38*rnd(k+d+1)),8+11*rnd(k+d+24));
        }
      }
    }
  }
  for(const [a,b,x,gap] of [[3765,4228,17,11],[4285,4895,-28,17],[4320,5010,11,24],
    [5120,6375,-33,19],[6430,7800,-33,21],[6510,7270,47,31],[7540,8050,17,15],
    [10260,11187,-17,14],[10540,11250,51,18],[11330,11920,10,12],
    [11989,12655,34,16],[12894,13310,13,22],[13010,13860,-62,15],
    [14166,15096,-41,23],[14570,15066,21,9],[15192,15330,-16,11],
    [15480,15662,-22,13],[15915,16603,-23,17],[16205,16610,42,13],
    [16639,17460,-41,11],[16715,17442,44,16],[17560,18210,-16,11],
    [18242,19398,-45,18],[18245,19425,17,22],[19470,20140,-19,17]]){
    for(let s=a;s<Math.min(b,last);s+=gap){
      if(crossing(s,16))continue;
      const lat=x+rnd(s)*4-2;
      garden(s,lat,6.4+5*rnd(s+81));
      if(rnd(s)>.36)shrub(s-3,lat,-.13-valleyLift(s),3.37,2.14,s*19);
    }
  }
  // The cut edge below the wooded spur at Zhixue has a dense, irregular
  // lower canopy. Follow the actual mesh across the bend, avoiding the
  // passing loop and the platform side of the station.
  for(let s=11270;s<13418;s+=6.8){
    if(crossing(s,15))continue;
    const x=zhixueFoot(s),k=31*s;
    garden(s,x+1+6*rnd(k),8+9*rnd(k+1));
    if(rnd(k+2)>.2)garden(s+3,x-5-4*rnd(k+3),5+6*rnd(k+4));
    if(rnd(k+5)>.32)shrub(s,x-9,-.14,4.9,2.7+rnd(k+6),k);
  }
  // Short, broken lines of bushes along the station throat and garden
  // edges. Leave a sightline through the fields to the hill behind them.
  for(const [a,b,x] of [[12665,12872,29],[12682,12844,-32],[12650,14411,-15]]){
    for(let s=a;s<b;s+=4.4){
      if(crossing(s,12))continue;
      const k=17*s,lat=x+2.4*Math.sin(s*.092);
      if(rnd(k)>.77)garden(s,lat,4.9+3.8*rnd(k+1));
      if(rnd(k+2)>.16)shrub(s,lat+1.8*rnd(k+3),-.1,2.8,1.13+1.53*rnd(k+4),k);
    }
  }
  const plants=R3x.valleyArt?.kit;
  if(plants){
    for(let s=12662;s<12898;s+=2.71){
      if(crossing(s,11))continue;
      for(const side of [-1,1]){
        const k=side*13*s;
        const edge=side>0?valleyRightRail(s)+7:valleyLeftRail(s)-7;
        plants.grass(plants.understory,s,edge+side*rnd(k)*2.7,-.08,4.14,.64+rnd(k+21)*.94,k);
      }
    }
  }
  // Irrigation ditches, concrete head walls, planting rows and pump sheds.
  // Keep the irrigation water darker than the river. Narrow concrete
  // channels lose the sky reflection at the lip and in deeper pockets.
  // https://www.ia.gov.tw/zh-TW/media/StoryContent?a=109&id=477&listid=109&p=4
  // https://www.iahli.nat.gov.tw/fapi/AttFile?id=28484#page=80
  const flow=plants?.surface(`
    vec3 surfaceColor(float d){
      float eddy=valueNoise(vec2(road.x*3.8,road.y*1.34-time*1.18));
      float ripple=sin(road.y*5.7+eddy*8.-time*4.1);
      float sun=smoothstep(.64,.93,eddy+.13*ripple);
      float edge=smoothstep(.0,.33,1.31-abs(road.x));
      float shade=smoothstep(.1,.72,valueNoise(vec2(.04,road.y*.16)));
      vec3 c=mix(vec3(.14,.31,.27),vec3(.45,.64,.64),eddy);
      c+=vec3(.38,.36,.31)*sun*(1.-smoothstep(32.,95.,d));
      return c*(.39+.61*edge)*(.57+.43*shade);
    }
  `);
  if(flow)flow.userData.trackUV=true;
  const lining=plants?.surface(`
    vec3 surfaceColor(float d){
      float moss=valueNoise(p.xz*1.3);
      float patina=valueNoise(p.xz*12.3);
      vec3 stone=mix(vec3(.42,.41,.35),vec3(.72,.70,.64),moss*.63+patina*.37);
      float lip=smoothstep(.34,.53,road.x)*(1.-smoothstep(.61,.83,road.x));
      return mix(stone*vec3(.47,.53,.38),stone,lip)*(.68+.32*smoothstep(.015,.09,abs(road.x-.5)));
    }
  `)??concrete;
  if(lining!==concrete)lining.userData.trackUV=true;
  for(const [a,b,x] of [[4330,5028,16],[5118,5837,13],[5910,6315,13],[6425,7740,13],
    [10310,11252,16],[11385,11875,19],[12960,14455,16],[14498,15098,-13],[18245,19353,-15]]){
    if(b>last)continue;
    if(flow)yilanStrip(api,a,b,6,()=>[
      [x-1.38,-.058,0,-1.38],[x+1.38,-.058,0,1.38]
    ],flow);
    else pad(a,b,x-1.38,x+1.38,-.058,api.channelWater);
    for(const d of [-1,1])for(let s=a+3;s<b;s+=3.4){
      if((s-a)%77>11&&(s-a)%77<23||crossing(s,10))continue;
      const k=s*41+d,lat=x+d*(2.72+.31*rnd(k));
      if(rnd(k+1)>.68)shrub(s,lat,-.045,1.16+.25*rnd(k+2),.68+rnd(k+3)*.68,k);
      if(plants)plants.grass(plants.understory,s,lat,-.08,4.23,.69+rnd(k+4)*.65,k);
    }
    for(const k of [-1,1])yilanStrip(api,a,b,6,()=>[
      [x+k*1.27,-.12,0,0],[x+k*1.27,.13,0,.42],[x+k*1.61,.13,0,.65],[x+k*1.66,-.12,0,1]
    ],lining);
    for(let s=a+16;s<b;s+=77){
      if(crossing(s,12)||s+4>b)continue;
      const f=lot(s,x);
      f(0,0,.11,3.86,3.72,.22,0xaaa596);
      for(const d of [-1,1]){
        f(d*1.85,0,.23,.12,3.65,.08,0xd3ccbb);
        f(0,d*1.58,-.08,4.04,.48,.43,0x717364);
      }
      if((s-a-16)%308===0||rnd(s)<.12){
        const steel=0x50655d;
        // Screw lift beside a crossing slab. Leave the slab clear for access.
        for(const d of [-1,1]){
          f(2.86,d*1.47,.53,.63,.54,1.3,0x918f7f);
          f(2.86,d*1.47,1.22,.74,.62,.17,0xbdbcb0);
          f(2.86,d*1.21,.86,.19,.12,1.96,steel);
          f.bar([2.83,1.19*d,1.41],[2.83,.68*d,1.85],.074,steel);
        }
        f(2.86,0,1.86,.24,2.71,.15,steel);
        f(2.86,0,1.29,.075,.075,2.17,0x8a8778);
        f(2.86,0,.11,.18,2.44,.36,0x486a64);
        f(2.86,0,1.99,.31,.42,.17,0x716655);
        f(2.86,0,2.11,.12,.72,.07,0xd6a141);
        f(2.86,.32,2.25,.08,.08,.32,0x554a38);
      }
    }
  }
  const fronds=[];
  for(const [s,x] of [[4757,49],[5210,39],[5705,52],[6722,36],[7260,44],[7640,33],
    [10474,46],[11120,31],[11780,61],[13071,52],[13681,30],[14124,56],[14906,-57],[18972,-35]]){
    if(s>last)continue;
    const f=lot(s,x);
    f(0,0,-.08,19.21,14.3,.23,0xaca88e);
    f(0,0,1.94,10,7.8,4,0xd5cbb0);
    for(const d of [-1,1]){
      f(0,d*2.09,4.4,11.55,4.48,.19,rnd(s)<.56?0x805443:0x506978,'box',-d*.23);
      f(2.4*d,-3.97,1.78,3.75,.14,3.45,0x585443);
      f(2.4*d,-4.1,3.05,2.69,.18,.8,0x778e90);
    }
    // Seam cap, shaded roller doors and the narrow strip of ventilators.
    f(0,0,4.94,11.69,.32,.17,0x787c73);
    f(0,-4.29,3.87,11.63,.17,.19,0x747469);
    f(0,-3.99,.28,10,.24,.53,0x7d7b69);
    for(const d of [-1,1]){
      f(4.78*d,-4.08,1.98,.13,.14,3.87,0xb8b9a9);
      f(2.4*d,-4.14,3.1,.16,.16,.71,0x474d49);
      for(let j=0;j<7;j++)f(2.4*d,-4.06,.61+.29*j,3.71,.09,.046,0x827c6c);
      f(d*5.06,0,2.45,.13,3.88,1.18,0x39434a);
      f(d*5.19,0,1.78,.41,4,.14,0xaead99);
      for(const j of [-1,0,1])f(d*5.16,1.02*j,2.47,.11,.12,1.17,0x858c84);
    }
    for(let j=0;j<6;j++){
      const h=7+5*rnd(s+j);
      const at=s+12+j*2.2,lat=x+Math.sign(x)*3,trunk=lot(at,lat);
      trunk(0,0,h/2-.13,.21,.22,h+.28,0x887d67,'taper');
      trunk(0,0,h-.57,.19,.18,1.32,0x7c883d,'round');
      for(let p=0;p<9;p++){
        const t=p*2.4+rnd(s+j)*6.28;
        fronds.push({s:at,lat,h,ry:t,az:-.52+.16*p,
          sx:2.17+.52*rnd(s+j*37+p),sy:1.94,sz:1.15,c:p<4?0x9ca55d:0xc8d792});
      }
    }
  }
  valleyFronds(api,fronds);
  for(const s of [4110,4930,5380,5670,6164,6500,6960,7500,10440,10900,11550,12460,13206,13846,14320,14715,18553,19220]){
    if(s>last)continue;
    const sign=s>14500?-1:1;
    for(let i=0;i<13;i++){
      const x=sign*(28+7*i);
      if(s>14450&&s<15200&&x<-72||s===12460&&x>42)break;
      garden(s+11*Math.sin(i*.23)+rnd(i+s)*5,x,5+7*rnd(s+i+21));
    }
  }
}
