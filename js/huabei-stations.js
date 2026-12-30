'use strict';
// North-Link approach to Hualien. Dimensions fitted to the playable tracks,
// based on © OpenStreetMap contributors, railway album pp.31–35 and photos.
// https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=31
// https://www.twarchitect.org.tw/works/新城太魯閣站/
// https://jp-shitman.blogspot.com/2013/07/blog-post_21.html
// https://sshrimptrips.com/article1779/
// https://jp-shitman.blogspot.com/2013/07/blog-post_19.html
// https://www.tefeng.com.tw/project/花蓮車站
// https://www.damanwoo.com/node/92512
function huabeiStation(api,{lot,st,a,b,board,platform,benches,pillars,underpass,pools,panel,lamp,floor}){
  const {T,scene,M,ribbon,tree,shrub}=api;
  const xin=st.name.startsWith('新城'),jing=st.name==='景美',bei=st.name==='北埔',hua=st.name==='花蓮';
  const mid=(a+b)/2,sides=[-1,1],pi=Math.PI;
  const ivory=0xf4f1e4,pearl=0xdedfd6,ash=0xb2b3aa,silver=0x8e999a,ink=0x28333d;
  const blue=0x39546a,steel=0x53626c,wood=0xab6134,oak=0xd09158,light=0xfff2d4;
  // Centre of the cross-station concourse. The single islands at
  // Jingmei and Beipu sit between the two main lines.
  const hall=st.pos-218;
  function island(left,right,no,side=false){
    const x=(left+right)/2,half=(right-left)/2-.16;
    const start=a+(side?18:0),end=b-(side?28:0);
    platform(Math.sign(x),{left,right,start,end,side});
    board(start+6,x);board(end-6,x);
    const center=mid+(jing?7:bei?26:0),n=jing?3:bei?6:side?7:10;
    const y=PT+(hua?4.37:side?4.17:3.79);
    const stone=jing?0x978f86:bei?0x656e73:0xada69a;
    const roofMat=new T.MeshLambertMaterial({color:jing?0xb5ab99:0xe6e7df,side:T.DoubleSide});
    const ranges=hua?[[start+3,hall-22],[hall+22,end-10]]:[[center-8*n,center+8*n]];
    const stair=hua?hall+56:center+(side?0:8);
    if(!side)underpass(stair,x);
    for(const [lo,hi] of ranges){
      const g=lot(lo,0),length=hi-lo;
      const tilt=side?.54:jing?.11:.26;
      ribbon(lo,hi,4,[[x-half,y],[x,y-tilt],[x+half,y],[x+half,y+.23],[x,y-tilt+.23],[x-half,y+.23]],roofMat,{closed:true,caps:true,cast:true});
      for(const d of sides){
        const u=x+d*half;
        g(length/2,u,y-.07,length,.19,.46,jing?0x88695a:pearl);
        g(length/2,u-d*.56,y-.22,length,.19,.22,jing?ash:steel);
      }
      const bays=Math.max(1,Math.round(length/8)),step=length/bays;
      for(let k=0;k<=bays;k++){
        const p=k*step,t=lo+p;
        if(hua&&Math.abs(t-hall)<28)continue;
        const columns=side?[0]:[-1,1],off=side?0:jing?2.34:1.76;
        const width=side?.42:jing?.38:.54;
        for(const d of columns){
          const u=x+d*off;
          if(hua&&Math.abs(t-hall)<47)continue;
          const shape=jing?'round':'box';
          g(p,u,(PT+y)/2,.49,width,y-PT,ivory,shape);
          if(side){
            for(const z of sides){
              g.bar([p,u,y-1.34],[p,u+z*(half-.21),y-.12],.23,wood,'box',.33);
              g(p,u+z*.31,PT+1.18,.31,.18,2.35,oak);
            }
          }else{
            g(p,u,PT+.91,.526,width+.04,1.82,stone,shape);
            g(p,u,y-.72,.64,width+.17,.29,pearl);
          }
          if(k%3===1){
            const face=d||1;
            pillars.push({s:t,lat:u+face*(width/2+.035),h:PT+1.7,ry:face*pi/2});
          }
        }
        if(!hua||Math.abs(t-hall)>47)g(p,x,y-.47,.38,half*2,.19,side?wood:pearl);
        if(k===bays)continue;
        const q=p+step*.5;
        for(const d of sides){
          const u=x+d*(half-.91);
          g(q,u,y-.41,3.65,.3,.12,steel);
          g(q,u,y-.49,3.49,.254,.084,light,'arch');
        }
        pools.push([lo+q,x,11,half*2.34,PT+.052,0xffe8c7]);
        if(side||Math.abs(lo+q-stair)<7||hua&&Math.abs(lo+q-hall)<50)continue;
        if(k%6===2)board(lo+q,x);
        else if(k%4===1)benches(lo+q,x);
      }
    }
    if(!hua&&!side)for(const d of sides){
      const tip=d<0?start:end;
      for(let t=center+d*(n*8+10);(tip-t)*d>10;t+=d*22){
        const f=lot(t,0,PT);
        f(0,x,2.34,.114,.114,4.68,ash,'round');
        f(0,x,4.69,.32,1.54,.12,silver);
        f(0,x,4.58,.27,1.37,.115,light,'arch');
        pools.push([t,x,12,7,PT+.06,0xffe0be]);
      }
    }
    // Black overhead track numbers, suspended clear of the loading gauge.
    if(hua||xin)for(const d of sides){
      if(d===-1&&side)continue;
      const t=hua?hall+64:mid-23,u=x+d*(half-1.01),f=lot(t,0);
      f(0,u,y-.88,1.69,.159,.78,ink);
      for(const k of sides)f(k*.47,u,y-.42,.064,.065,.55,steel);
      panel(t,u+d*.091,y-.88,1.65,.73,d,(c,W,H)=>{
        c.fillStyle='#222b36';c.fillRect(0,0,W,H);
        c.textBaseline='middle';c.textAlign='center';c.fillStyle='#f6f4df';
        c.font='bold 192px sans-serif';c.fillText(no+(side?'':d<0?'A':'B'),W*.3,H*.53,420);
        c.font='bold 92px sans-serif';c.fillText('月台',W*.73,H*.35,390);
        c.font='68px sans-serif';c.fillText('Platform',W*.73,H*.74,409);
      });
    }
    if(hua){
      // A stair and lift connect each island with the shared ticket hall.
      const g=lot(hall,0);
      g(-11,x,4.92,4.66,2.92,7.74,steel);
      for(const d of sides){
        g(-11,x+1.51*d,5.11,4.51,.14,6.89,blue);
        g(-11,x+1.61*d,4.28,4.62,.13,.18,ash);
        g(16,x+d*1.78,4.81,.83,.74,7.57,pearl);
        g.bar([21,x+1.69*d,9.55],[43,x+1.69*d,PT+.31],.18,pearl,'box',1.22);
        g.bar([21,x+1.69*d,10.16],[43,x+1.69*d,PT+.97],.136,steel);
      }
      g.bar([21,x,8.81],[43,x,PT-.13],3.36,ash,'box',.61);
      for(let k=0;k<47;k++)g(21+k*.47,x,9.05-(9.05-PT)*k/46,.48,3.26,.176,pearl);
      g.bar([21,x,12.78],[42,x,PT+4.12],3.89,pearl,'box',.26);
    }
  }

  // Folded planes and bent timber ribs share a single vertex-colour mesh
  // per station, aligned with a common tangent just like the lot batches.
  function sheets(c){
    const f=lot(c,0),vertices=[],colors=[],tint=new T.Color();
    function face(color,a,b,d,e){
      tint.setHex(color);
      for(const v of (e?[a,b,d,a,d,e]:[a,b,d])){
        const p=f.point(...v);vertices.push(p.x,p.y,p.z);colors.push(tint.r,tint.g,tint.b);
      }
    }
    function finish(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geo.computeVertexNormals();
      // The louvres catch uplight after sunset. Tint by vertex colour
      // so the steel, stone and shadowed ribs keep distinct values.
      const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance*=diffuseColor.rgb;');
      };
      mat.onBeforeRender=()=>mat.emissive.setHex(ENV.night?(hua?0xbca187:0x929494):ENV.key==='dusk'?0x85654e:0);
      const mesh=new T.Mesh(geo,mat);
      mesh.castShadow=mesh.receiveShadow=true;mesh.name='huabei-roof-'+st.name;
      scene.add(mesh);R3x.yilanTiles.push([mesh,c-85,c+85]);
    }
    return {f,face,finish};
  }
  function plaza(c,reach,inner,outer){
    const edge=outer-6;
    ribbon(c-reach,c+reach,3,[[-inner,.036],[-outer,.036]],floor,{u:.35,v:.35});
    ribbon(c-reach,c+reach,3,[[-edge+4,.078],[-edge-4,.078]],M.asphalt);
    const f=lot(c,0);
    for(let i=-reach+3;i<reach;i+=7)f(i,-edge,.097,3.26,.126,.034,0xe6c48a);
    for(const d of sides){
      const s=(reach-16)*d,x=12-edge;
      lamp(c+s,-edge+5,.09,true);
      for(let j=-1;j<=1;j++){
        f(s+j*6.34,x,.26,5.9,4.88,.4,ash);
        shrub(c+s+j*6.34,x,.46,4,1.45,c+s+j*6.34);
        tree(c+s+j*6.34,x-.92,.46,7.8+rnd(j+s)*1.88,s+j+c);
      }
      for(let j=0;j<5;j++)f(16*d,-edge+(j-2)*1.44,.108,3.24,.52,.028,ivory);
    }
  }
  // Draw the entrance stairs from a landing towards the street.
  function entry(f,z,l,rise,width,n){
    for(let i=0;i<n;i++)f(z,l-i*.36,rise*(1-(i+.5)/n),width,.385,rise/n+.05,ash);
    for(const d of sides){
      const s=z+d*width*.491;
      f.bar([s,l,rise+1],[s,l-.36*n,1],.083,steel);
      for(let i=0;i<=n;i+=2)f(s,l-i*.36,rise*(1-i/n)+.5,.07,.07,1,steel);
    }
  }

  function hualienHall(){
    const {f,face,finish}=sheets(hall);
    plaza(hall,94,13,95);
    const glass=0x52727b,slate=0x576675,beam=0xc2c9c8;
    // Long gallery across the yard. The wave profile comes down to the
    // eyebrow over each of the four sets of clerestory lights.
    f(0,38.7,8.96,46,151,1.12,pearl);
    for(let s=-20;s<22;s+=5)f(s,38.7,8.38,.45,150,.49,steel);
    for(const d of sides){
      f(22.6*d,39,10.17,.82,150,1.49,ash);
      for(let i=0;i<50;i++){
        const x=-34.5+i*3;
        f(22.6*d,x,13.16,.37,3,4.33,glass,i%7&&i%11?'arch':'box');
      }
      for(let i=0;i<=50;i++){
        const x=-36+i*3;
        f(22.83*d,x,13.24,.35,.149,4.68,pearl);
        if(i%3===0)f(22.37*d,x,12.67,.84,.7,6.49,pearl);
      }
      f(22.93*d,39,11.76,.17,150,.144,pearl);
      f(22.93*d,39,14.81,.26,150,.27,pearl);
      f(22.94*d,39,9.51,.41,151,.11,light,'arch');
      for(const x of [-18,-6,6,18,30])pools.push([hall+19*d,x,22,15,.18,0xffddb4]);
      for(const x of [-23,-5.6,18.76,34.44,82,96,111]){
        f(19*d,x,4.25,1.01,1.44,8.45,pearl);
        f.bar([19*d,x,6.21],[14*d,x,8.38],.44,ash);
      }
    }
    f(0,39,15.32,42,149,.48,slate);
    for(let i=-20;i<=20;i+=20){
      f(i,39,17.35,1.61,150,1.51,ash);
      f(i,39,18.13,1.68,150,.19,pearl);
      for(let j=0;j<16;j++)for(const d of sides)f(i+.83*d,-30+j*9.17,17.78,.103,7.4,.31,steel);
    }
    const wave=s=>16.48+Math.cos(s*pi/10)*1.11;
    for(let i=0;i<40;i++){
      const s=-25+i*1.25,t=s+1.25,l=wave(s),r=wave(t);
      face(i%8===3?0x87a9b1:0xbec4bf,[s,-40,l],[t,-40,r],[t,119,r],[s,119,l]);
      for(const x of [-40,119]){
        const u=x<0?-35:113;
        face(oak,[s,x,l-.24],[t,x,r-.24],[t,u,r-.24],[s,u,l-.24]);
        face(pearl,[s,x,l],[t,x,r],[t,x,r-.26],[s,x,l-.26]);
        face(glass,[s,u,l-.25],[t,u,r-.25],[t,u,10],[s,u,10]);
        f.bar([s,x,l-.28],[t,x,r-.28],.19,steel);
        f(s,u,9.55+(l-9.89)/2,.12,.22,l-9.89,pearl);
      }
    }
    for(const d of sides){
      f(23*d,39,15.32,.63,150,1.53,ivory);
      f(24.26*d,39,15.64,2.78,151,.24,silver);
      for(let i=0;i<10;i++){
        f(23.34*d,-29+i*14.94,16.1,.52,13.21,.89,slate);
        for(const k of [-4,0,4])f(23.67*d,-29+i*14.94+k,16.14,.22,2.97,.52,blue);
      }
      // Gateway trusses outside the glazing lend depth in the cab view.
      for(const x of [-5.6,18.76,34.44,80,96]){
        for(const e of sides){
          f.bar([23.27*d,x,10.12],[23.31*d,x+e*4.11,14.94],.31,beam);
          f.bar([21.09*d,x,5.91],[22.06*d,x+e*3,8.41],.31,pearl);
        }
        f(23.25*d,x,12.16,.33,.35,5.59,beam);
      }
      for(const x of [-14,6.54,26.34,44.53]){
        f(22.3*d,x,8.01,1.04,4.54,.22,steel);
        f(22.3*d,x,7.89,.96,4.38,.1,light,'arch');
      }
    }
    // Forecourt tree canopies. Each bent cedar screen flares from a
    // narrow foot to a wide, square eave. Vary the timber hue by louvre.
    function treeRoof(z,x){
      const half=9.74;
      const roof=(u,v)=>16.94+1.37*Math.cos(pi*u/half)-.77*Math.cos(pi*v/half);
      const point=(u,v,k=0)=>[z+u,x+v,roof(u,v)+k];
      for(let i=0;i<10;i++){
        const s=half*(i/5-1),t=s+half/5;
        for(let j=0;j<8;j++){
          const u=half*(j/4-1),v=u+half/4;
          face(0xbfc6c6,point(s,u),point(t,u),point(t,v),point(s,v));
          face(0x9e623f,point(s,u,-.31),point(t,u,-.31),point(t,v,-.31),point(s,v,-.31));
        }
        for(const d of sides){
          f.bar(point(s,d*half),point(t,d*half),.28,beam);
          f.bar(point(d*half,s),point(d*half,t),.28,beam);
        }
      }
      for(const d of sides)for(const e of sides){
        f(z+d*.55,x+e*.55,3.3,.47,.47,6.6,beam,'round');
        f(z+d*.55,x+e*.55,.3,.68,.68,.58,silver,'round');
      }
      for(let axis=0;axis<4;axis++){
        const arm=(u,v)=>axis===0?[u,v]:axis===1?[v,-u]:axis===2?[-u,-v]:[-v,u];
        // Nine points along each louvre follow the rising inside curve.
        const bend=(w,t,h)=>{
          const a=1.1+8.6*t*t,b=w*(.44+.56*t)*a,[u,v]=arm(a,b);
          return [z+u,x+v,6.12+(roof(u,v)-6.98)*(1-(1-t)**2)+h];
        };
        for(let j=-10;j<=10;j++){
          const w=j/10.7;
          for(let i=0;i<9;i++){
            const p=i/9,q=(i+1)/9;
            const a=bend(w,p,0),b=bend(w,q,0);
            face(j%3?0xc8834b:0x96512e,a,b,bend(w,q,.42),bend(w,p,.42));
            if(j%5===0)f.bar(bend(w,p,.52),bend(w,q,.52),.136,beam);
          }
        }
      }
      for(const d of sides){
        f(z,x+d*1.07,6.02,1.53,.38,.33,steel);
        f(z,x+d*1.11,5.84,1.39,.32,.13,light,'arch');
        f(z+.55*d,x-.55,2.7,.14,.53,5.13,light,'arch');
      }
      f(z,x,5.75,1.88,1.88,.47,silver,'round');
      pools.push([hall+z,x,19,19,.14,0xffdfaf]);
    }
    for(const z of [1,21,41])for(const x of [-49,-29])treeRoof(z,x);
    // Illuminated elevated street lobby, dark glazing behind the cedar screens.
    f(-4,-34.86,4.25,11.61,.18,8.35,glass,'arch');
    f(3,-28,4.22,1.84,11,8.36,pearl);
    for(let j=-4;j<=4;j++)f(-4+1.43*j,-35.12,4.23,.14,.17,8.37,beam);
    f(-4,-35.17,3.67,12,.15,.173,pearl);
    // Vertical stone fins on the north end and the illuminated station
    // title. Keep the solid shafts well outside track 1A.
    f(-22,-27,6.98,25,15,13.93,ash);
    f(-22,-34.7,4.5,25,.27,8.81,glass,'arch');
    for(let i=0;i<13;i++){
      const z=-34+i*1.92,y=17.05-.054*i*i;
      f(z,-37,4.14,.55,4.42,8.28,pearl);
      const outer=-39.22-1.51*(1-i/13);
      f.bar([z,-37,8.16],[z,outer+2.19,y],.62,0xdadbd6,'box',4.44);
      f.bar([z,outer,y],[z,outer+4.31,y-.7],.61,ivory);
    }
    for(const z of [-27,-23,-19]){
      f(z,-40.35,11.6,.24,1.54,2.2,silver);
      f(z,-41.01,11.78,.23,.11,3.71,silver);
    }
    f(-23,-41.08,11.92,14.11,.16,3.62,pearl);
    panel(hall-23,-41.29,11.84,13.8,3.43,-1,(c,w,h)=>{
      c.fillStyle='#ebeae0';c.fillRect(0,0,w,h);
      c.font='900 164px sans-serif';c.textAlign='center';c.fillStyle='#103a80';
      c.fillText('花 蓮 車 站',w/2,152,w-26);
      c.font='bold 78px sans-serif';c.fillText('HUALIEN STATION',w/2,h-18,w-26);
    });
    // Gentle wave at the west edge, where the roof turns down over
    // the stair flights and the three clerestory arches terminate.
    for(const x of [92,105]){
      f.bar([48,x,4.29],[21,x,13.39],6.21,pearl,'box',.41);
      for(const d of sides){
        f.bar([48,x+2.9*d,4.11],[21,x+2.9*d,13.24],.19,steel);
        for(let i=0;i<4;i++)f(47-7*i,x+2.9*d,2.02+2.39*i,.24,.21,4.13,beam);
      }
    }
    // Shallow channel and polished paving at the east drop-off.
    for(const d of sides){
      f(6,-67+d*1.51,.084,93,.32,.062,ash);
      for(const z of [8,22,38])f(z+2.73*d,-55,.08,.271,25,.06,0xe1b765);
      for(const z of [0,30]){
        const u=z+d*5;
        f(u,-62,.41,6.87,2.74,.74,pearl);
        shrub(hall+u,-62,.72,3.7,1.33,u+12);
        f(u,-63.43,.63,6.85,.52,.23,wood);
        f(u,-63.42,.49,6.55,.48,.071,light,'arch');
        pools.push([hall+u,-64,9,6,.13,0xffd892]);
      }
    }
    // Steel frames and mullions on the stone fin facade.
    for(let i=0;i<13;i++){
      const s=-34+i*1.92;
      f(s,-39.34,4.13,.113,.18,8.07,ash);
      f(s,-36,1.06,.164,1.6,.88,steel);
    }
    f(-22,-35.18,3.13,25.11,.47,.21,ash);
    f(-22,-35.18,6.79,25.11,.47,.21,ash);
    // The east escalators land on a projecting timber-clad balcony.
    f(20,-39.51,9.08,6.48,5.91,.82,pearl);
    f(20,-42.48,9.97,6.48,.17,.99,glass);
    f(20,-42.57,10.51,6.52,.14,.14,beam);
    for(const z of [-6,3,10,35]){
      f(z,-35.16,3.53,.67,1.08,6.94,ash);
      f(z,-35.24,3.42,6.16,1.86,.26,beam);
      f(z,-35.31,3.24,5.84,1.68,.071,light,'arch');
    }
    f(6.57,-34.91,4.1,7.22,1.67,8.16,steel);
    for(let j=0;j<6;j++)f(3.77+j*1.11,-35.8,3.42,.81,.14,6.63,glass);
    f(6.42,-36.12,3.97,8.67,2.43,.39,beam);
    f(6.42,-37.39,3.71,8.37,.16,.11,light,'arch');
    f(6.4,-36.16,5.06,7.59,.41,1.53,ink);
    panel(hall+6.4,-36.42,5.06,7.43,1.36,-1,(g,w,h)=>{
      g.fillStyle='#ffe6b6';g.font='bold 116px sans-serif';g.textAlign='center';
      g.fillText('東出口  East Exit',w*.5,168,w-104);
    });
    pools.push([hall-22,-42,31,16,.12,0xffdbb0]);
    pools.push([hall+18,-37,23,21,.14,0xffd796]);
    // Street escalators up to the bridge and the low former east exit.
    for(const x of [-36,92,105]){
      const l=x<0?37:46;
      f.bar([l,x,.12],[17,x,9.54],5.22,ash,'box',.71);
      for(let j=0;j<51;j++)f(l-(l-17)*j/50,x,.17+9.39*j/50,(l-17)/50+.02,5.1,.22,slate);
      for(const d of [-1,0,1]){
        f.bar([l,x+2.5*d,.58],[17,x+2.5*d,10.02],.189,beam,'box',.96);
        f.bar([l,x+2.5*d,1.11],[17,x+2.5*d,10.55],.174,ink);
      }
    }
    f(52,-21,3.89,58,12,7.71,pearl);
    for(const d of sides){
      for(let j=0;j<14;j++){
        f(26+j*4,-21+d*6.11,3.66,3.65,.26,5.52,glass,j%4?'arch':'box');
        f(26+j*4,-21+d*6.33,3.66,.11,.2,5.56,beam);
      }
      f(52,-21+d*7.1,4.73,58,3.66,.41,ivory);
    }
    ribbon(hall-53,hall+69,3,[[80,.064],[134,.064]],floor,{u:.27,v:.27});
    f(0,93,4.25,36,22,8.41,ash);
    f(0,104.28,4.41,34,.48,7.16,glass,'arch');
    for(let j=-4;j<=4;j++)f(j*4,104.6,4.3,.53,.46,8.55,ivory);
    for(const d of sides){
      f(d*21,103,7.28,2.39,17,14.18,pearl);
      f(d*21,99,14.69,3,26,.63,silver);
      lamp(hall+d*44,113,0,true);
    }
    finish();
  }

  function localHall(){
    const c=mid+(jing?24:49),x=jing?-19:-25.5,f=lot(c,0);
    const reach=jing?16:31,stone=jing?0x85786d:0xd1d4cb;
    if(bei)plaza(c,69,17,77);
    else{
      ribbon(c-54,c+56,4,[[-31,.04],[-46,.04]],M.asphalt);
      for(const d of sides)for(let j=0;j<7;j++){
        const s=c+d*(15+5*j),l=-25-rnd(s)*4;
        tree(s,l,.16,7.4+rnd(s+13)*6,s);
        shrub(s,l-2,.11,4.15,2.25,s*.68);
      }
      for(let i=0;i<26;i++){
        const s=c-51+4*i;
        if(Math.abs(s-c)>8)shrub(s,-31,0,3,1.18,s);
      }
    }
    // Clear sight line through the open gates. Side wings are one storey.
    f(0,x,1.02,reach*2+3,15.12,2.1,stone);
    for(const d of sides){
      for(let j=0;j<(jing?8:15);j++)f(d*(4.7+j*1.58),x+7.43,2.58,.068,.067,1.03,steel);
      f((jing?10.2:15.84)*d,x+7.43,3.11,jing?11:22.55,.072,.068,steel);
      f((jing?10.2:15.84)*d,x+7.43,2.56,jing?11:22.55,.072,.068,steel);
      f(6.38*d,x,4.37,7.26,8.52,4.53,stone);
      f(6*d,x-4.32,4.25,5.23,.19,4,blue,jing?'box':'arch');
      for(let i=0;i<4;i++)f(d*(3.78+i*1.52),x-4.46,4.26,.117,.12,4.14,ash);
      f(6*d,x-4.48,4.87,5.51,.12,.15,silver);
      const length=reach-10;
      f((10+length/2)*d,x,4.03,length,8.16,3.94,pearl);
      f((10+length/2)*d,x,6.03,length+.5,9.36,.45,ivory);
      for(let j=0;j<Math.floor(length/3);j++){
        const z=d*(11.6+j*3);
        f(z,x-4.16,4.39,2.28,.17,1.91,blue,bei&&j%3?'arch':'box');
        f(z,x+4.16,4.39,2.28,.17,1.91,blue,bei&&j%3?'arch':'box');
        f(z,x-4.3,4.39,.14,.14,1.97,pearl);
      }
      // Trackside waiting porch, facing the single island.
      if(d===1)f(0,x+6,5.43,2*reach,4,.42,bei?silver:pearl);
      f(d*1.64,x+7.46,3.46,.36,.36,2.71,steel);
      for(let i=5;i<reach;i+=4)f(d*i,x+7.46,3.63,.4,.4,3.07,ash);
    }
    f(0,x,6.66,20.3,8.5,.56,ivory);
    f(0,x,7.96,20.07,8.16,2.23,steel,jing?'box':'arch');
    f(0,x,9.16,21.3,10.94,.37,pearl);
    for(let j=-2;j<=2;j++)f(j*4.32,x-4.62,7.89,jing?1.01:.57,1.1,2.29,pearl);
    entry(f,0,x-7.51,2.11,6.47,11);
    f(0,x+3,6.25,5.3,.72,.17,light,'arch');
    pools.push([c,x-5,9,7,2.11,0xffe1b7],[c,x-11,17,10,.13,0xffdcad]);
    for(let k=-1;k<=1;k++){
      f(k*9,x+6,5.17,3.2,.28,.12,light,'arch');
      pools.push([c+k*9,x+6,10,5,2.12,0xffdeb7]);
    }
    if(jing){
      const {face,finish}=sheets(c);
      // Concrete scallops of the old station fascia, with its name still
      // painted right to left when viewed from a train under the canopy.
      for(let j=0;j<5;j++)for(let k=0;k<9;k++){
        const arc=(p,upper)=>[-10+4*j+4*p,x-7.25,upper?7.48-.94*Math.sin(p*pi):5.76+.34*Math.sin(p*pi)];
        face(0xe4d8c8,arc(k/9,true),arc((k+1)/9,true),arc((k+1)/9,false),arc(k/9,false));
      }
      f(0,x-5.76,6.18,20.11,3.07,.42,ash);
      for(const d of sides){
        f(6.14*d,x-6.22,4.36,1.47,1.22,4.58,stone);
        f(6.14*d,x-6.92,4.36,1.23,.28,4.53,pearl);
        f(7.26*d,x-5.2,2.59,5.72,1.92,1,0x68402c);
        for(let i=0;i<6;i++){
          const z=d*(3.48+i*.89);
          for(const j of sides)f.bar([z-j*.6,x-4.55,3.01],[z+j*.6,x-4.55,5.32],.09,0x553a32);
        }
      }
      const z=-6.14;
      panel(c+z,x-7.08,4.46,1,2.76,-1,(g,w,h)=>{
        g.scale(9,1);g.fillStyle='#9a3328';g.textAlign='center';g.font='bold 94px serif';
        g.fillText('景',w/18,103);g.fillText('美',w/18,222);
      });
      panelsOnEnds();
      finish();
    }else{
      // Beipu's polished marble entrance tower and freestanding blue
      // station name plates above the tall panes.
      f(-3.6,x-6.03,6.42,21.46,4.25,.49,pearl);
      f(0,x-4.64,5.85,5.89,.21,.74,steel);
      f(0,x-4.66,5.49,5.83,.16,.1,light,'arch');
      // A narrow tiled strip crosses the forecourt. Low shrubs flank
      // the marble steps; leave a clear line through the open gates.
      for(const d of sides){
        f(3.78*d,x-22,.066,.21,25.21,.05,ash);
        f(10.4*d,x-10.59,.52,11.63,2.62,.91,ash);
        for(const j of [-3,0,3])shrub(c+10.4*d+j,x-10.72,.99,3.43,1.45,c+j);
      }
      panel(c,x-4.84,5.83,5.24,.64,-1,(g,w,h)=>{
        g.fillStyle='#f1dcad';g.textAlign='center';g.font='bold 131px sans-serif';
        g.fillText('Beipu Station',w/2,185,w-34);
      });
      for(const d of sides){
        f(d*3.71,x-7.34,4.16,.56,.56,4.21,ash);
        if(d===1)for(let j=0;j<9;j++)f(10.6,x-8.023,2.91+j*.86,6.28,.076,.047,silver);
        f(13.11*d,x-8.46,2.17,.91,1.44,4.09,ash);
      }
      f(10.6,x-5.43,6.29,6.3,5.1,8.47,ivory);
      f(10.6,x-8.04,6.1,2.01,.21,5.73,0x245893);
      panel(c+10.6,x-8.18,6.1,1.74,5.43,-1,(g,w,h)=>{
        g.scale(11,1);g.fillStyle='#fff';g.font='bold 54px serif';g.textAlign='center';
        for(let j=0;j<4;j++)g.fillText('北埔車站'[j],w/22,53+j*62);
      });
      for(let j=0;j<3;j++){
        const z=3.49-4.1*j;
        f(z,x-5.83,9.45,1.86,.35,1.86,0x2e4463);
        panel(c+z,x-6.04,9.45,1.57,1.57,-1,(g,w,h)=>{
          g.fillStyle='#e5e5e3';g.fillRect(0,0,w,h);g.scale(4,1);
          g.fillStyle='#142a52';g.font='900 219px sans-serif';g.textAlign='center';g.fillText('北埔站'[j],w/8,205);
        });
      }
      for(const d of sides){
        const z=d*18;
        f(z,x-7.8,.4,9.7,4.5,.66,ash);
        for(const k of [-3,0,3])shrub(c+z+k,x-7.8,.73,3.1,1.52,z+k);
        tree(c+z-2,x-8.3,.68,9.07,z);
      }
    }
    function panelsOnEnds(){
      const map=api.tex(1024,128,(g,w,h)=>{
        g.fillStyle='#d3caba';g.fillRect(0,0,w,h);g.font='bold 112px serif';
        g.fillStyle='#524f4a';g.textAlign='center';g.fillText('美',w*.35,102);g.fillText('景',w*.65,102);
      });
      const material=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x49454a});
      api.batch(new T.PlaneGeometry(6.46,.73),material,sides.map(d=>({s:mid+7+d*24.14,lat:7,h:PT+3.67,ry:d<0?0:pi})),320);
      for(const d of sides)f(mid+7+d*24-c,7,PT+3.67,.19,10.41,.74,pearl);
    }
  }

  function xinchengHall(){
    // Low angular roof folded down to the pavement between the two
    // entrances. From the street, the black portal is on the left.
    const c=5176,{f,face,finish}=sheets(c);
    plaza(c,100,20.36,91);
    const slate=0x4c575c,lead=0x828f91,moss=0x6b7a4c;
    f(0,-29.51,.66,136,18.4,1.28,ash);
    f(0,-29.3,1.36,135.94,18,.17,pearl);
    f(0,-28,5.22,112,11.52,7.58,blue,'arch');
    for(const d of sides){
      const x=d<0?-33.8:-22.2;
      f(0,x,7.26,112,.46,.69,ivory);
      f(0,x,4.39,112,.67,.33,ash);
      for(let j=-14;j<=14;j++){
        const z=j*3.9;
        f(z,x+d*.37,5.4,.21,.19,8.1,silver);
        f(z,x+d*.58,4.47,1.47,.53,6.31,steel);
        for(const k of sides)f.bar([z,x+d*.58,6.38],[z+k*1.95,x+d*1.57,9.05],.27,wood);
      }
    }
    // Stained glass behind the east colonnade.
    for(let j=0;j<20;j++){
      const z=-48+j*2.64;
      for(let k=0;k<4;k++){
        const u=2.69+k*1.22;
        f(z,-34.64,u,2.47,.22,1.078,[0x365e6b,0x507c76,0x6a8a7d,0x778693,0xa39584][(j+k*k)%5]);
        f.bar([z-.97,-34.79,u-.52],[z+.97,-34.79,u+.52],.062,pearl);
      }
    }
    const path=[[-68,-34,7.4],[-44,-38,12.67],[-19,-41,10.02],[-6,-42,9.73],[13,-42,11.19],[36,-41,10.4],[67,-35,7.4]];
    // Closed solid panels sit behind projecting seam strips.
    for(let i=0;i<path.length-1;i++){
      const left=path[i],right=path[i+1];
      const [l,u,lo]=left,[r,v,hi]=right;
      const far=[l,-20.6,lo*.49+5.23],edge=[r,-20.6,hi*.49+5.23];
      face(lead,left,right,edge,far);
      face(wood,[l,u,lo-.32],[r,v,hi-.32],[r,-20.6,edge[2]-.32],[l,-20.6,far[2]-.32]);
      f.bar(left,right,.41,ivory);
      f.bar(far,edge,.49,ivory);
      if(i===1||i===2||i===3){
        const point=[i===1?-6:i===2?-5:5,-43.52,1.32];
        face(i===1?0x84918e:0x9da7a1,left,right,point);
        for(let j=0;j<19;j++){
          const t=j/19;
          f.bar([l+(r-l)*t,u+(v-u)*t-.11,lo+(hi-lo)*t],point,.08,steel);
        }
      }
    }
    for(const d of sides){
      f(d*53.15,-33.26,2.06,25.94,.67,1.41,pearl);
      for(const z of [43,54,65])f.bar([d*(z-2),-33.24,1.26],[d*z,-35.01,8.33],.52,ivory);
      f.bar([d*65.51,-22,1.26],[d*67,-35,7.4],.54,ivory);
    }
    pools.push([c+17,-51,24,14,.14,0xffe4be],[c-33,-51,18,12,.14,0xffe4be]);
    // Folded end cheeks close the bottom of the V. Keep the glazed
    // wall visible through the narrow vertical slot at the apex.
    face(ink,[-6,-43.52,1.32],[-6,-42,9.73],[-4,-42,9.73],[-4,-43.4,1.32]);
    face(steel,[5,-43.52,1.32],[13,-42,11.19],[11,-38,9.75],[0,-38,1.29]);
    f(10,-40.38,1.22,28.91,10.64,.23,pearl);
    // White sawtooth colonnade from the concourse to the bus bays.
    for(let j=0;j<4;j++){
      const a=-56+j*5.71;
      for(const d of sides)f.bar([a+d*12,-47,1.27],[a+d*8,-46,6.8],.83,ivory);
      f(a,-46,6.8,16.64,.89,.97,ivory);
    }
    for(const x of [-46,-41,-36]){
      f.bar([-52,x,1.38],[-40,x,10.87],.51,ivory);
      f.bar([-40,x,10.87],[-12,x,9.67],.48,ivory);
      f.bar([-40,x,10.87],[-30,x,1.34],.53,ivory);
    }
    // Open threshold with dark slanted stone jambs and a deep soffit.
    const top=[[9,-46,11.89],[30,-46,13.68],[31,-31,10.48],[8,-31,10.78]];
    face(slate,...top);
    face(ink,top[0],top[1],[30,-46,12.55],[9,-46,10.81]);
    face(slate,top[0],top[3],[4,-35,1.27],[4,-46,1.27]);
    face(ink,top[0],[4,-46,1.27],[6,-46,1.27],[11,-46,10.93]);
    face(ink,top[1],[19,-46,12.08],[24,-46,1.27],[35,-46,1.27]);
    face(slate,top[1],[35,-46,1.27],[35,-34,1.27],top[2]);
    for(let j=0;j<7;j++)f.bar([9-.68*j,-46,11.24-1.41*j],[8-.53*j,-33,10.66-1.28*j],.097,ink);
    panel(c+27.13,-46.14,7.11,10.51,2.72,-1,(ctx,w,h)=>{
      ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#fffaeb';
      ctx.font='bold 129px sans-serif';ctx.fillText('新 城 車 站',w/2,66,w-116);
      ctx.font='bold 59px sans-serif';ctx.fillText('太 魯 閣',w/2,163,w-50);
      ctx.font='bold 50px sans-serif';ctx.fillText('Xincheng (Taroko) Station',w/2,226,w-70);
    });
    f(0,-41.95,.68,131,7.31,1.3,0xbfbeb6);
    for(const d of sides){
      for(let j=0;j<4;j++)f(16+d*(2.91+j*1.69),-35,3.76,.17,.24,4.87,silver);
      f(16+6*d,-35.13,4.18,6.89,.17,.22,ash);
      f(16+6*d,-35.13,6.13,6.89,.17,.19,ash);
    }
    for(let j=0;j<4;j++)f(13.33+1.67*j,-35.42,3.23,1.55,.2,3.78,0x447076,'arch');
    f(15.83,-35.31,5.36,7.63,.68,.41,steel);
    f(15.83,-35.39,5.14,7.44,.54,.11,light,'arch');
    f(16,-50.81,.097,24.3,.27,.046,ash);
    for(const z of [-31,16]){
      for(const d of sides)f(z+d*4.1,-65.51,.082,.27,30,.032,0xd8af73);
      for(let i=0;i<5;i++)f(z,-53.14-i*5.81,.082,18,.17,.035,ash);
    }
    for(let k=0;k<12;k++){
      const z=-49+k*9;
      f(z,-76.21,.49,.16,.16,.93,steel,'round');
      f(z,-76.21,.91,.17,.17,.1,pearl,'round');
    }
    for(const z of [-46,-7,38]){
      f(z,-59.06,.36,7.77,6.52,.61,ash);
      f(z,-62.48,.48,8.47,.43,.24,wood);
      for(let j=-2;j<=2;j++)shrub(c+z+j*1.47,-59,.69,2.38,1.04,z+j);
    }
    entry(f,14,-45.67,1.36,15,9);entry(f,-31,-45.67,1.36,14,9);
    for(const t of [-54,-14,38,50]){
      f(t,-50,.42,10.35,4.14,.77,pearl);
      for(const j of [-3,0,3])shrub(c+t+j,-50,.78,2.64,1.26,c+t+j);
      tree(c+t,-50,.65,7.3,c+t);
    }
    for(const x of [-51,-48]){
      for(const d of sides)f.bar([18+7*d,x,.28],[18+5*d,x,6.44],.57,moss);
      f(18,x,6.48,10.43,.48,.58,moss);
    }
    for(const z of [13,18,23])f(z,-49.48,6.42,.28,3.53,.2,moss);
    for(const d of sides){
      f(18+d*7,-50.56,.35,.63,2.87,.61,ash);
      f(18+d*5.01,-49.56,6.43,.71,3.54,.61,moss);
    }
    for(let k=0;k<5;k++)pools.push([c-47+22*k,-39,18,8,1.49,0xffe0a8]);
    finish();
  }

  if(xin){
    xinchengHall();
    island(-20.36,-12.92,1,true);island(-9.48,-1.72,2);island(5.92,13.68,3);
  }else if(hua){
    hualienHall();
    island(-9.48,-1.72,1);island(14.88,22.64,2);island(30.56,38.32,3);
  }else{
    island(1.72,jing?12.28:9.48,'');
    localHall();
  }
}

// Borrowed light on the metalwork beneath the eaves keeps the structure
// readable after sunset. Only touch this station's private lot batches.
function huabeiLights(batches){
  for(const mesh of batches){
    const mat=mesh.material;
    if(!mat.isMeshLambertMaterial||!/-(box|round|arch):/.test(mesh.name))continue;
    if(mesh.name.includes('-arch:')){
      mat.onBeforeRender=()=>mat.emissive.setHex(VALLEY?
        (ENV.night?0xc1a88c:ENV.key==='dusk'?0x957960:0x6f665c):
        (ENV.night?0x998068:ENV.key==='dusk'?0x584638:0));
    }else{
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance*=diffuseColor.rgb;');
      };
      mat.onBeforeRender=()=>mat.emissive.setHex(ENV.night?(VALLEY?0x776957:0x424552):ENV.key==='dusk'?0x35332b:0);
    }
  }
}
