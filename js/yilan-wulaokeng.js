'use strict';
// 新城溪, also called 武荖坑溪. CECI's table 5 gives 250 m overall,
// a 76 m main span and a 20 by 12 m three-track through truss.
// https://www.ceci.org.tw/Resources/ceci_engineering_technology/202211/files/basic-html/page36.html
// https://families.lym.gov.tw/export/sites/ilmuseums/files/calendar/201404.pdf#page=7
// The 88K+214 datum comes from the older bridge in the TRA inventory.
// The secondary spans, pier spacing and low-water channel are illustrative.
function wulaokengRiver(api){
  const {T,scene,tex,box,ribbon,tree,shrub,batch}=api;
  const {lot,flush}=touristLots(api);
  const start=7940,end=8300,mid=8114,a=mid-125,b=mid+125;
  const centre=-.2,l=-8.42,r=8.02,waterY=fr(mid).y-10.14;
  const sides=[-1,1],zinc=0x97a4a9,steel=0x798a90,shadow=0x4b6066,edge=0xbac3c1;
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const concrete=paint(0xb3b1a9),alloy=paint(zinc),beam=paint(shadow);

  function structure(){
    ribbon(start,end,4,[[l,-.03],[r,-.03],[r,-.45],[l,-.45]],concrete,{closed:true,cast:true});
    for(const d of sides){
      const x=d<0?l:r;
      ribbon(start,end,4,[[x,-.43],[x,.31],[x-d*.24,.31],[x-d*.24,.07],[x-d*1.1,.07],[x-d*1.1,-.03]],concrete);
      for(const y of [.6,1.16])ribbon(start,end,4,[[x,y],[x,y+.084],[x-d*.109,y+.084]],alloy);
      for(let s=start;s<end;s+=2.75)box(s,x-d*.052,.78,.1,.94,.11,0x6a777a);
      for(const [lo,hi] of [[start,a],[b,end]]){
        const g=centre+d*4.12;
        ribbon(lo,hi,4,[[g-2.58,-.44],[g+2.58,-.44],[g+1.77,-1.57],[g-1.77,-1.57]],concrete,{closed:true,caps:true});
      }
      const outer=centre+d*9.42;
      ribbon(a,b,3,[[x,-.03],[outer,-.03],[outer,-.63],[x,-.63]],beam,{closed:true});
      ribbon(a,b,3,[[outer-.51,.05],[outer+.51,.05],[outer+.51,-1.42],[outer-.51,-1.42]],alloy,{closed:true,caps:true});
      for(const y of [.04,-1.42])ribbon(a,b,3,[[outer-.61,y],[outer-.61,y+.09],[outer+.61,y+.09],[outer+.61,y]],beam);
    }
    // Set the cross girders normal to the running line. Chord endpoints
    // are transformed from the next rail frame so every joint closes on
    // the long downhill bend, including the slightly longer outside chord.
    const spans=[a,a+49,mid,b-49,b],nodes=[a];
    for(let i=1;i<spans.length;i++){
      const lo=spans[i-1],hi=spans[i],count=hi-lo>50?10:6;
      for(let j=1;j<=count;j++)nodes.push(lo+(hi-lo)*j/count);
    }
    const top=10.55;
    nodes.forEach((s,i)=>{
      const f={...fr(s)},p=lot(s,0),last=i===nodes.length-1;
      const point=(x,y)=>{
        const q=fr(nodes[i+1]),dx=q.x+q.rx*x-f.x,dz=q.z+q.rz*x-f.z;
        return [dx*f.dx+dz*f.dz,dx*f.rx+dz*f.rz,y+q.y-f.y];
      };
      const pier=spans.includes(s);
      p(0,centre,-.89,.66,19.21,.99,shadow);
      p(0,centre,-1.41,.86,19.26,.089,zinc);
      p(0,centre,top-.09,.58,19.23,.7,steel);
      p(0,centre,top-.44,.79,19.25,.089,edge);
      for(const d of sides){
        const x=centre+d*9.42;
        p(0,x,4.91,pier?.89:.46,pier?1.09:.64,11.43,pier?zinc:steel);
        p(0,x-d*.38,5.12,pier?1.02:.62,.095,10.81,edge);
        // Gussets and bolt rows on the track-facing webs.
        for(const y of [.19,top-.13]){
          p(0,x,y,1.67,1.16,1.48,steel);
          p(0,x-d*.6,y,1.51,.075,1.24,zinc);
          for(const k of sides)for(const row of sides)p(.55*k,x-d*.659,y+.4*row,.088,.066,.097,shadow);
        }
        p.bar([0,x,7.31],[0,x-d*2.79,top-.33],.39,zinc);
        if(last)continue;
        p.bar([0,x,top],point(x,top),1.03,zinc,'box',.94);
        p.bar([0,x,top+.44],point(x,top+.44),1.19,edge,'box',.12);
        const rise=i%2===0;
        p.bar([0,x,rise?-.22:top],point(x,rise?top:-.22),.69,zinc,'box',.73);
        p.bar([0,x-d*.36,rise?-.22:top],point(x-d*.36,rise?top:-.22),.079,edge,'box',.76);
        p.bar([0,x,top],point(centre-d*9.42,top),.25,steel);
      }
      if(i%4===0){
        // Only the two passenger tracks carry a contact system.
        for(const x of [0,4.2]){
          const arm=x+(x?1:-1)*.94;
          p(0,arm,8.25,.133,.144,3.91,shadow);
          for(const y of [RT+5.45,RT+6.3]){
            p.bar([0,arm,y+.11],[0,x,y],.075,steel);
            for(let j=0;j<4;j++)p(0,arm+(x?-1:1)*(.12+.088*j),y+.1,.194,.046,.187,0x67493c);
          }
          p.bar([0,arm,8.53],[0,x,RT+6.3],.088,shadow);
        }
      }
    });
    for(const s of [7957,...spans,8266,8292]){
      const p=lot(s,0),truss=s>=a&&s<=b;
      const foot=truss?waterY-fr(s).y-1.25:-6.72;
      p(0,centre,-2.19,2.91,truss?20.44:15.51,1.31,0xa6a299);
      p(0,centre,-2.8,2.82,truss?18.22:12.89,.74,0x918c83);
      for(const d of sides){
        const x=centre+d*5.42;
        p(0,x,(foot-2.92)/2,2.92,5.03,-2.92-foot,0x9d998e,'round');
        p(0,x,foot+1.32,3.11,5.43,1.44,0x756f61,'round');
        p(0,centre+d*(truss?9.35:4.13),-1.49,1.54,1.27,.37,shadow);
      }
    }
    // Close the cut face of the embankment south of the last approach.
    box(end-.43,-2.24,-2.16,20.52,4.23,.86,0xa39f94);
    const plate=lot(a+3,l+.3);
    plate(0,0,.84,3.11,.17,.83,shadow);
    plate.board(0,-.09,.84,2.96,.74,'武荖坑溪橋','#23495d');
  }
  structure();

  // The track loses height across the valley. Keep gravel, stones and
  // ripples tied to a single water datum in world space.
  const axis=x=>mid+23*Math.tanh(x/112)+5.24*Math.sin(x*.034);
  const shore=(x,d)=>axis(x)+d*(16.2+5.4*Math.sin(x*.041+d)+2.6*Math.sin(x*.108));
  const gravel=tex(256,256,(c,w,h)=>{
    c.fillStyle='#f2f2ef';c.fillRect(0,0,w,h);
    for(let i=0;i<4280;i++){
      c.fillStyle=['#484b444e','#77754e4f','#ffffffb6','#66544742'][i%4];
      c.fillRect(w*rnd(i+5),h*rnd(i+91),.67+4.1*rnd(i+7),.72+2.96*rnd(i+65));
    }
  },true);
  const bed=new T.MeshLambertMaterial({map:gravel,side:T.DoubleSide,vertexColors:true});
  function valley(){
    const pos=[],uv=[],color=[],idx=[],tone=new T.Color();
    const xs=[];
    for(let i=-42;i<=42;i++)xs.push(5*i);
    for(const x of xs){
      const z=axis(x),n=shore(x,-1),s=shore(x,1),bank=z-90;
      const slope=1.72*Math.sin(x*.067),shadow=.49+.51*smooth(7,13,Math.abs(x));
      const island=.68*Math.cos(x*.038)+.12*Math.sin(x*.48);
      const rows=[
        [start,-5.88,0x849849],[bank-35,-5.42,0x97a556],[bank-19,-5.38,0x718f47],
        [bank-9,-4.67,0x6f9139],[bank-8,-4.63,0xb0b493],[bank-7,-4.58,0x707472],
        [bank,-4.58,0x686e70],[bank+.5,-4.61,0xa7b1a2],[bank+2.72,-4.61,0x919890],
        [bank+3.6,-4.77,0x8a9c51],[bank+15,2.62,0x647d3c],[z-60,2.39,0x839848],
        [z-46+slope,1.95,0xbcb494],[n-15,1.47,0xa2a083],[n-6,.88,0xbcb9a8],
        [n,.02,0x848374],[n+3,-.66,0x525541],[z-5,-.51,0x625e52],
        [z-1,island,0xc2bdb0],[z+2,island*.73,0xbeb797],[z+6,-.6,0x5a564d],
        [s-2,-.51,0x595645],[s,-.08,0x706951],[s+4,.63,0x989683],
        [s+19,1.31,0xb8ad94],[z+53+slope,1.89,0x9aab64],[z+70,2.12,0x648341],
        [z+78,2.92,0x688339],[z+92,-4,0xa7ad78],[z+98,-3.94,0xa8a78d],
        [z+109,-4.36,0x7e8d3f],[z+127,-4.14,0x88984c],[end,-4.1,0x879f4b]
      ];
      for(const [j,[at,h,c]] of rows.entries()){
        const f=fr(at),k=pos.length/3,num=rows.length;
        pos.push(f.x+x*f.rx,(j>=10&&j<=27?waterY:f.y)+h,f.z+x*f.rz);
        tone.setHex(c).multiplyScalar(shadow*(.79+.34*rnd(39+k)));
        color.push(tone.r,tone.g,tone.b);
        uv.push(x*.19,at*.19);
        if(k>=num&&j)idx.push(k-num-1,k-1,k-num,k-num,k-1,k);
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,data,size] of [['position',pos,3],['color',color,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,bed);mesh.receiveShadow=true;scene.add(mesh);R3x.yilanTiles.push([mesh,start,end]);
    const water=yilanRiverMaterial(T,tex);water.side=T.DoubleSide;
    // Zero offset here keeps the growing outside radius of the curve,
    // matching the unclamped terrain on both approach sections.
    yilanStrip(api,mid-68,mid+68,4,(_,y)=>xs.map(x=>[x,waterY-y,0]),water,.065);
  }
  valley();

  function banks(){
    const pebbles=[],pebble=[0x7e7b6f,0xbcb7a3,0x716f62,0x93846c,0xa9a895];
    for(let i=0;i<556;i++){
      const x=-201+402*rnd(i+12),d=i%2?1:-1,k=i*46+12;
      const delta=29*rnd(k)**2,s=shore(x,d)+d*delta;
      const size=.31+1.05*rnd(k+15),h=waterY-fr(s).y+.29+Math.min(1.36,delta*.114);
      pebbles.push({s,lat:x,h,sx:size*1.58,sy:size*.82,sz:size,c:pebble[i%5],ry:k});
    }
    batch(new T.DodecahedronGeometry(.53),new T.MeshLambertMaterial(),pebbles,486);
    for(let j=-40;j<=40;j++){
      const x=j*5,k=13*j;
      if(Math.abs(x)>11){
        const s=axis(x)-93.5;
        box(s,x,-4.519,2.75,.027,.13,0xf3d06e);
        for(const d of sides){
          const z=axis(x)+d*(60+7*rnd(k+d)),y=waterY+1.78-fr(z).y;
          const r=2+3.36*rnd(k+7);
          if(rnd(k+23*d)<.78)shrub(z,x,y,r,1.42+rnd(k+4)*1.72,k+d);
          if(rnd(k-17*d)<.3)tree(z,x,y,3+5*rnd(k),k);
        }
      }
      for(const d of sides){
        const s=axis(x)+d*(118+12*rnd(k+d)),h=d<0?-5.72:-4.49;
        if(Math.abs(x)<14)continue;
        if(rnd(k+3*d)>.17)tree(s,x,h,6+10*rnd(k+11),k+d);
        shrub(s-5*d,x+1,h,2.7+3*rnd(k+54),2+2*rnd(k+67*d),k);
      }
    }
    // Blue railing on the levee-side walk. Transform successive posts
    // from their respective track frames to follow the meander.
    for(let x=-174;x<174;x+=3){
      const s=axis(x)-87.4,f={...fr(s)},p=lot(s,0),q=fr(axis(x+3)-87.4);
      const dx=q.x+(x+3)*q.rx-f.x,dz=q.z+(x+3)*q.rz-f.z;
      p(0,x,-4.05,.088,.1,1.19,0x346d8c);
      for(const y of [-4.04,-3.48])p.bar([0,x,y],[dx*f.dx+dz*f.dz,dx*f.rx+dz*f.rz,y+q.y-f.y],.081,0x4487a5);
    }
  }
  banks();
  flush();
}
