'use strict';
// 南迴線往臺東。月臺尺寸與站場配置依鐵道局規劃圖簡化，側線不參與行車模擬。
// https://www.rb.gov.tw/public/files/artsinfo/1578022991-m0.pdf#page=51
// https://www.ey.gov.tw/File/80E5549A172F7ACC#page=61
function southStations({T,tex,box,lamp,batch,ribbon,M,tree,shrub}){
  const cream=0xece8d9,gray=0x888f8e,ink=0x263444,sea=0x1b4876,gold=0xefac34,mint=0x91aca2;
  const cube=new T.BoxGeometry(),face=new T.PlaneGeometry();
  const glass=[],stools=[],poles=[],lightBars=[],boards=[],shades=[],steel=[],turnouts=[];
  const painted=new T.MeshLambertMaterial();
  const tube=(s,lat,y,r,height,c)=>poles.push({s,lat,h:y+height/2,sx:r,sy:height,sz:r,c});
  const strip=(s,lat,h,sx,sy,sz)=>lightBars.push({s,lat,h,sx,sy,sz});
  const label=(c,text,x,y,size,w)=>{
    c.font='700 '+size+'px "Noto Sans TC","PingFang TC",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,w);
  };
  // Cut mullions, sun shades and translucent highlights into the window surface.
  const glazing=tex(512,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [k,color] of [[0,'#182d3e'],[.4,'#7c959e'],[.53,'#506d75'],[1,'#243543']])g.addColorStop(k,color);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=-1;i<4;i++){
      c.fillStyle='#dbedf31a';c.beginPath();c.moveTo(i*218,0);c.lineTo(i*218+95,0);
      c.lineTo(i*218-93,h);c.lineTo(i*218-188,h);c.fill();
    }
    for(let i=0;i<4;i++){
      if(i%3===1){c.fillStyle='#ebddb82c';c.fillRect(i*128,0,128,109);}
      c.fillStyle='#253035';c.fillRect(i*128,0,7,h);c.fillStyle='#bcc9c9';c.fillRect(i*128+7,0,2,h);
    }
    for(const y of [0,66,249]){c.fillStyle='#283339';c.fillRect(0,y,w,7);}
  });
  const light=tex(256,128,(c,w,h)=>{
    c.fillStyle='#0b0c0e';c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){c.fillStyle=i===1?'#94713d':i===3?'#42341e':'#292822';c.fillRect(64*i+5,36,58,88);}
  });
  const tile=tex(256,256,(c,w,h)=>{
    c.fillStyle='#bebaae';c.fillRect(0,0,w,h);
    for(let i=0;i<36;i++)for(let k=0;k<12;k++){
      c.fillStyle=['#f0e8da','#e4dccd','#eee9df','#ede5d8'][Math.floor(rnd(36*k+i)*4)];
      c.fillRect(i*w/36,k*h/12,w/36-.85,h/12-1);
    }
  });
  const stone=new T.MeshLambertMaterial({map:tile});
  const bearings=tex(512,256,(c,w,h)=>{
    c.fillStyle='#fbf9f3';c.fillRect(0,0,w,h);
    c.fillStyle='#173961';label(c,'金 崙',w/2,54,80,435);label(c,'Jinlun',w/2,124,44,442);
    c.fillStyle='#1f4064';c.fillRect(0,175,w,81);c.fillStyle='#fff';
    label(c,'瀧溪',97,213,42,175);label(c,'太麻里',406,213,42,190);
    c.fillRect(209,211,84,5);
  });
  // A thin fabric saddle over each column. The ridges follow the curved diagonal
  // ribs. Reuse the same geometry for every bay, including the coloured steelwork.
  // https://www.knews.com.tw/news/29AD79F01D04655A8518CBD990DF5550
  function daylily(){
    const skin=[],uv=[],idx=[],rib=[],tri=[];
    function point(u,v){
      return new T.Vector3(2.96*u,3.45+.34*u*u+.27*v*v+.58*u*u*v*v+.16*Math.abs(u*v),5*v);
    }
    for(let j=0;j<=10;j++)for(let i=0;i<=8;i++){
      const k=j*9+i;
      skin.push(...point(i/4-1,j/5-1).toArray());uv.push(i/8,j/10);
      if(i&&j)idx.push(k-10,k-1,k,k-10,k,k-9);
    }
    function rail(path,r,n){
      const start=rib.length/3;
      for(let i=0;i<=n;i++){
        const p=path(i/n),dir=path((i+.001)/n).sub(p).normalize();
        const normal=new T.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(normal);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3,k=start+i*6+j,next=start+i*6+(j+1)%6;
          rib.push(...p.clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a)).toArray());
          if(i)tri.push(k-6,next-6,k,k,next-6,next);
        }
      }
    }
    for(const d of [-1,1]){
      rail(t=>point(d,2*t-1).add(new T.Vector3(0,-.09,0)),.067,8);
      for(const e of [-1,1])rail(t=>{
        const q=point(d*t,e*t);q.y-=.1+.49*(1-t)**3;return q;
      },.123,6);
    }
    rail(t=>point(t*2-1,1).add(new T.Vector3(0,-.09,0)),.074,6);
    function geometry(positions,indices){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);
      g.computeVertexNormals();return g;
    }
    const cloth=geometry(skin,idx);
    cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    batch(cloth,new T.MeshLambertMaterial({color:0xfff4d9,side:T.DoubleSide}),shades,650,true);
    batch(geometry(rib,tri),new T.MeshLambertMaterial({side:T.DoubleSide}),steel,540);
  }
  // Four platform faces; the intermediate track fans out into a passing loop.
  const ballast=tex(256,320,(c,w,h)=>{
    c.fillStyle='#77675e';c.fillRect(0,0,w,h);
    for(let i=0;i<6000;i++){
      c.fillStyle=['#4f463f','#9a8d7c','#b1a394','#645850'][i%4];
      c.fillRect(w*rnd(i),h*rnd(i+661),2+4*rnd(i+91),1+4*rnd(i+41));
    }
    for(let i=0;i<8;i++){
      c.fillStyle='#433b36';c.fillRect(53,40*i+2,150,18);
      c.fillStyle='#bfb9ae';c.fillRect(54,40*i,148,16);
      for(const x of [89,167]){c.fillStyle='#47392d';c.fillRect(x-10,40*i,20,17);}
    }
  },'repeat');
  const bed=new T.MeshLambertMaterial({map:ballast});
  function tracks(st){
    const stop=st.pos,a=stop-215,b=stop+25;
    ribbon(a,b,2,[[5.95,-.3],[5.95,PT],[11.95,PT],[11.95,-.3]],M.concrete,{closed:true,caps:true});
    ribbon(a,b,2,[[6,PT+.005],[11.9,PT+.005]],M.tile,{u:.5,v:.5});
    for(const [x,d] of [[5.95,1],[11.95,-1],[-9,1]]){
      ribbon(a,b,2,[[x,PT+.02],[x+d*.13,PT+.02]],M.white,{});
      ribbon(a,b,2,[[x+d*.5,PT+.02],[x+d*.7,PT+.02]],M.tact,{u:5,v:5});
    }
    for(const x of [-10.75,4.2,13.7]){
      const loop=x===4.2;
      ribbon(a-9,b+9,3,[[x-1.74,.02],[x-1.62,.32],[x+1.62,.32],[x+1.74,.02]],bed,{u:1/3.9,v:1/4.8});
      for(let k=a-9;k<b+9;k+=3){
        const len=Math.min(b+9-k,3);
        for(const d of [-1,1]){
          const g=x+d*ROUTE.gauge/2;
          box(k+len/2,g,.397,.099,.164,len+.01,0x785647);
          box(k+len/2,g,.49,.083,.06,len+.01,0xc5c4ba);
        }
      }
      for(let k=a-20;k<b+28;k+=3){
        for(const h of [RT+5.45,RT+6.3])box(k+1.5,x,h,.024,.026,3.01,0x393c40);
      }
      for(const side of [-1,1]){
        const s=side<0?a-9:b+9;
        if(!loop){
          box(s,x,.88,2,.24,.31,0xa35139);
          for(const d of [-1,1])box(s,x+d*.55,.66,.19,.83,.16,ink,0,side*.53);
          continue;
        }
        for(let i=0;i<26;i++){
          const offset=t=>x*(1-t*t*(3-2*t)),q=i/26,r=(i+1)/26;
          const dx=offset(r)-offset(q),y=offset(q)+dx/2;
          const piece=(lat,h,sx,sy,sz,c)=>turnouts.push({s:s+side*(i+.5),lat,h,sx,sy,sz,c,ry:Math.atan2(-side*dx,1)});
          if(y>.9)piece(y,.15,3.21,.32,1.55,0x83776d);
          if(y>1.5)piece(y,.35,2.15,.113,.23,0xb5aea0);
          for(const d of [-1,1])piece(y+d*ROUTE.gauge/2,.452,.086,.126,Math.hypot(1,dx)+.014,0x988575);
        }
      }
    }
  }
  function portals(st){
    for(let ds=-235;ds<=53;ds+=48){
      const s=st.pos+ds;
      for(const x of [-13.55,16.44]){
        tube(s,x,-.4,.216,9.42,0x989994);
        box(s,x,.148,.94,.94,.92,gray);
      }
      for(const h of [8.12,8.97])box(s,1.45,h,30.31,.113,.15,0x8e9392);
      for(let i=0;i<32;i++)box(s,-13.55+(i+.5)*.9375,8.55,1.26,.087,.095,gray,i%2?.736:-.736);
      for(const x of [-10.75,0,4.2,13.7]){
        const d=x<1?-1:1;
        box(s,x+.64*d,6.9,1.9,.058,.082,ink);
        box(s,x+.12*d,6.43,.057,1.03,.063,ink);
        box(s,x+d,7.52,.079,1.37,.076,gray,d*.46);
        box(s,x+d*1.22,7.95,.18,.34,.18,0x514137);
      }
    }
  }
  const panels=[];
  function platform(st,x,taimali){
    const near=x<0,stop=st.pos,color=near?sea:gold,accent=near?gold:sea;
    for(let i=0;i<18;i++){
      const s=stop-192+i*10;
      if(taimali){
        // Leave two clear bays at the stair and lift entrances.
        shades.push({s,lat:x,h:PT});steel.push({s,lat:x,h:PT,c:color});
        tube(s,x,PT,.27,3.14,accent);
        tube(s,x,PT+2.91,.43,.32,color);
        tube(s,x,PT,.33,.24,gray);
        for(const d of [-1,1])strip(s,x+2.54*d,PT+3.493,.088,.059,2.13);
      }else{
        box(s,x,PT+3.62,5.83,.245,10.06,0xd3e2dc);
        for(const d of [-1,1]){
          box(s,x+d*2.89,PT+3.61,.1,.35,10.06,mint);
          box(s,x+d*1.22,PT+1.74,.33,3.48,.39,mint);
          strip(s+2.5,x+d*1.96,PT+3.435,.153,.093,2.35);
        }
        box(s,x,PT+3.37,5.72,.26,.26,cream);
      }
      if(i%3===1){
        const z=s+2;
        box(z,x,PT+2.72,3.1,.509,.16,ink);
        for(const d of [-1,1])box(z,x+d,PT+3.16,.041,.59,.043,gray);
        panels.push({s:z-.087,lat:x,h:PT+2.72,sx:3,sy:.45,near,taimali});
      }
      if([2,5,7,11,14,16].includes(i))for(const d of [-1,1]){
        const lat=x+d*.43;
        for(let n=-2;n<=2;n++){
          const q=s+4.3+n*.55,seat=taimali?0xbcbcba:0x447faa;
          stools.push({s:q,lat,h:PT+.466,sx:.49,sy:.065,sz:.52,c:seat});
          stools.push({s:q,lat:lat-d*.23,h:PT+.684,sx:.069,sy:.43,sz:.52,c:seat,az:d*.12});
        }
        for(const n of [-1,1])box(s+4.3+n,lat,PT+.229,.4,.455,.068,gray);
      }
    }
    // Glass-sided stairwell and lift between the canopy columns.
    for(const [ds,width,height] of [[-107,7.23,2.72],[-97,2.82,2.94]]){
      const s=stop+ds;
      box(s,x,PT+.24,2.08,.475,width,0xc6c4b6);
      box(s,x,PT+height,2.41,.185,width+.3,gray);
      for(const d of [-1,1]){
        glass.push({s,lat:x+d*.988,h:PT+height*.54,sx:.09,sy:height*.823,sz:width});
        box(s,x+d*1.053,PT+.94,.081,.077,width,cream);
        for(let n=0;n<5;n++)box(s+(n/4-.5)*width,x+d*1.048,PT+height/2,.086,height,.086,cream);
      }
      box(s+width/2,x,PT+1.38,2,2.52,.062,0x536269);
      strip(s-width/2,x,PT+height-.138,1.8,.071,.125);
    }
    for(const d of [-1,1]){
      const s=stop+(d===1?24.6:-214.6);
      for(const k of [-2,0,2])box(s,x+k,PT+.559,.076,1.12,.074,cream);
      for(const h of [.51,1.09])box(s,x,PT+h,4.18,.076,.087,cream);
    }
  }
  function hall(st,taimali){
    const s=st.pos-95,d=taimali?1:-1,x=taimali?28:-23;
    const roof=taimali?0x80625b:0xaf665c,columns=taimali?0xc6b8ad:cream;
    const pieces=[];
    // Jinlun: the tall glazed hall and shallow tiled wings facing the bridge.
    // https://tcmb.culture.tw/zh-tw/detail?id=273963&indexCode=Culture_Place
    // https://journey.tw/jinlun-station/
    const w=taimali?10:8,h=taimali?9.5:10.8;
    pieces.push({s,lat:x,h:1.66,sx:10,sy:4.44,sz:46});
    pieces.push({s,lat:x,h:h/2,sx:w,sy:h,sz:taimali?27:20});
    for(const v of [-1,1]){
      const gap=taimali?4.32:4.76;
      for(let n=0;n<(taimali?6:4);n++){
        const q=s+(n-(taimali?2.5:1.5))*gap;
        for(const y of [5.35,h-1.44]){
          glass.push({s:q,lat:x+v*(w/2+.056),h:y,sx:.133,sy:1.86,sz:gap-.26});
          box(q,x+v*(w/2+.164),y-.96,.22,.119,gap-.13,columns);
        }
        box(q-gap/2,x+v*(w/2+.13),h*.659,.33,h*.68,.416,columns);
      }
      for(let n=-5;n<=5;n++){
        const q=s+n*4;
        box(q,x+v*6.82,1.91,.43,3.84,.422,columns);
        glass.push({s:q,lat:x+v*5.06,h:n===0?1.54:2.06,sx:.14,sy:n===0?3:1.73,sz:3.65});
        box(q,x+v*7.12,3.79,.18,.39,4.08,cream);
        if(n%2===0)strip(q,x+v*6.18,3.37,.16,.077,1.73);
      }
      box(s,x+v*5.16,4.14,4.48,.24,46.93,roof,-v*.21);
      box(s,x+v*(w*.25+.31),h+.42,w*.5+.92,.259,taimali?28.6:21.71,roof,-v*.205);
      for(const z of [-1,1]){
        glass.push({s:s+z*(taimali?13.56:10.06),lat:x+v*w*.228,h:h-1.49,sx:w*.41,sy:1.82,sz:.142});
        glass.push({s:s+z*23.061,lat:x+v*2.35,h:2.01,sx:3.94,sy:1.7,sz:.144});
      }
    }
    batch(cube,stone,pieces,710,true);
    box(s,x,h+.946,.42,.192,taimali?28.8:21.8,columns);
    const name=tex(1024,224,(c,w,h)=>{
      c.fillStyle='#f3f0e6';c.fillRect(0,0,w,h);
      c.fillStyle='#184272';label(c,taimali?'太 麻 里 車 站':'金 崙 車 站',w/2,81,129,954);
      label(c,taimali?'TAIMALI STATION':'JINLUN STATION',w/2,181,42,880);
    });
    const signs=[];
    for(const side of [-1,1]){
      const z=x+side*1.18;
      box(s,z,h+1.93,.155,1.97,9.12,ink);
      for(const n of [-3,0,3])box(s+n,z,h+1.04,.15,.85,.138,gray);
      signs.push({s,lat:z+side*.091,h:h+1.93,sx:9,sy:1.92,ry:side*Math.PI/2});
    }
    batch(face,new T.MeshLambertMaterial({map:name,emissiveMap:name,emissive:0x7f7056}),signs,690);
    // The forecourt stays behind the station, clear of the nearest siding.
    box(s,x+2*d,.062,21,.19,49,0xbdb9aa);
    box(s,x+17*d,-.072,11,.31,103,0x626567);
    for(let i=-4;i<=4;i++)box(s+11*i,x+17*d,.097,.14,.023,4.36,cream);
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const q=s+side*(28+i*9);
      tree(q,x+6*d,0,5+rnd(i+1)*2,q);
      shrub(q,x+7*d,0,2.6,1.25,q);
      if(i%2===0){
        tube(q,x+10*d,0,.071,5.52,gray);
        box(q,x+10.68*d,5.46,1.45,.11,.11,gray);
        lamp(q,x+11.15*d,5.4,.59,.126,.29,0xffe2a4);
      }
    }
    if(taimali){
      box(s,53,-.076,17,.31,9.35,0x686d6c);
      for(const n of [-1,1])box(s+n*4.51,53,.089,17,.025,.17,cream);
    }
  }
  // At Taimali leave the approach from the sea open. The plots behind the
  // inland platform frame views of the foothills between little farmsteads.
  const crop=tex(256,256,(c,w,h)=>{
    c.fillStyle='#775e3d';c.fillRect(0,0,w,h);
    for(let i=0;i<12;i++){
      const u=w*i/12;
      c.fillStyle='#495734';c.fillRect(u,0,18,h);
      c.fillStyle='#839448';c.fillRect(u+4,0,12,h);
      for(let n=0;n<95;n++){
        const k=i*95+n;
        c.fillStyle=['#b6ba59','#a0a64c','#c6c56a','#617e35'][n%4];
        c.fillRect(u+3+rnd(k)*9,rnd(k+523)*h,5,6);
      }
    }
  },true);
  const beds=[];
  function outskirts(st,taimali){
    const pos=st.pos;
    for(const d of [-1,1]){
      const edge=d<0?-15.1:18.2,front=taimali===(d>0);
      // A capped concrete wall, with a gap at the entrance to the station.
      for(let i=-227;i<36;i+=6){
        const s=pos+i;
        if(front&&i>-124&&i<-66)continue;
        box(s,edge,.33,.19,.84,6.03,0xaaa794);
        box(s,edge,.78,.27,.083,6.05,0xd1cdbd);
        box(s-3,edge,.38,.33,.95,.26,0x8c8a7c);
        if(rnd(s*3+d)>.38)shrub(s+1,edge+d*1.9,0,1.4+rnd(s+1),.93+rnd(s)*1.35,s);
      }
      for(let i=-236;i<45;i+=17){
        const s=pos+i+8*rnd(i+d),k=s*11;
        if(front&&i>-130&&i<-62)continue;
        if(d>0&&rnd(k)<.54)continue;
        if(!front||i<-166||i>-33){
          const x=edge+d*(4+3*rnd(k+2));
          tree(s,x,0,4.2+5.8*rnd(k),k);
          if(rnd(k+7)>.52)tree(s-4,x+2*d,0,3+3.7*rnd(k+4),k+4);
        }
      }
    }
    // Cover bare soil at each end of the forecourt without crossing the road.
    for(const [a,b] of [[-249,-148],[-42,58]]){
      const edge=taimali?64:32;
      ribbon(pos+a,pos+b,5,[[16,.019],[edge,.019]],M.grass,{u:.08,v:.06});
    }
    if(taimali){
      ribbon(pos-248,pos+58,6,[[-79,.012],[-14.6,.012]],M.grass,{u:.07,v:.06});
      ribbon(pos-250,pos+60,5,[[-49,.047],[-45,.047]],M.concrete,{u:.15,v:.15});
      // The coast road meets the forecourt. Keep a clear strip across the
      // junction and stagger the windbreaks so the Pacific stays in view.
      for(const [a,b] of [[-238,-146.5],[-43.5,47]]){
        ribbon(pos+a,pos+b,5,[[39.6,.105],[50.4,.105]],new T.MeshLambertMaterial({color:0x626567}));
        for(let i=a+3;i<b;i+=11)box(pos+i,45,.128,.14,.024,4.36,cream);
        for(let i=a+4;i<b;i+=27){
          const s=pos+i;
          tube(s,39.15,0,.078,5.63,gray);
          box(s,39.82,5.62,1.35,.1,.12,gray);
          lamp(s,40.47,5.53,.66,.145,.25,0xffe0a5);
          for(let j=0;j<4;j++)shrub(s+4*j,54+6*rnd(s+j),0,1.8+rnd(s-j),1.2+rnd(s+j+8),s+j);
        }
      }
      for(let i=-234;i<49;i+=15){
        beds.push({s:pos+i,lat:-34,h:.079,sx:20+rnd(i)*.85,sy:.085,sz:14.56,c:i%2?0xf5e993:0xacc8a0});
        if(rnd(i)>.65)shrub(pos+i-7,-43.6,0,1.9,1.37,i);
      }
    }
    for(let i=-236;i<55;i+=8){
      const k=pos+i;
      tree(k,-69-rnd(k)*8,0,7+10*rnd(k+3),k+13);
      shrub(k+3,-75,0,4.9,2.8+2.9*rnd(k+43),k+8);
      if(rnd(k)>.42)tree(k+3,-65,0,5+7*rnd(k+6),k);
    }
    for(const i of (taimali?[-196,-162,-137,-73,-47,-9,6,37]:[-223,-186,-151,-105,-87,-16,24])){
      const s=pos+i,x=-56-3*rnd(s),h=rnd(s+1)<.6?3.8:6.7,w=8+3*rnd(s+8);
      const roof=rnd(s+2)>.48?0x984c3b:0x405968;
      box(s,x,h/2,8,h,w,rnd(s+3)<.5?0xbab5a1:0xe8dbbb);
      for(const d of [-1,1])box(s,x+d*2.24,h+.46,4.74,.18,w+.8,roof,-d*.21);
      for(let y=2;y<h;y+=3){
        glass.push({s,lat:x+4.04,h:y,sx:.12,sy:1.36,sz:w*.76});
        box(s,x+4.23,y+.81,.78,.12,w*.84,cream);
      }
      tree(s-6.45,x+4,0,4+rnd(s+9)*2.6,s+77);
    }
  }
  STATIONS.forEach((st,i)=>{
    const taimali=i===1;
    tracks(st);portals(st);
    platform(st,-5.38,taimali);platform(st,8.95,taimali);
    hall(st,taimali);outskirts(st,taimali);
    if(!taimali)for(const z of [-164,-37]){
      const s=st.pos+z;
      boards.push({s,lat:6.98,h:PT+1.64,sx:1.65,sy:.825,ry:-Math.PI/2});
      for(const k of [-.65,.65])tube(s+k,7.03,PT,.034,2.05,gray);
    }
  });
  for(const near of [false,true])for(const taimali of [false,true]){
    const n=taimali===near?'2':'1';
    const name=tex(640,96,(c,w,h)=>{
      c.fillStyle='#141b22';c.fillRect(0,0,w,h);c.fillStyle='#f5f6ed';
      label(c,n+'B',60,51,55,112);label(c,n+'A',580,51,55,112);
      label(c,taimali?'太麻里   Taimali':'金崙   Jinlun',320,51,42,373);
      for(const x of [124,514])c.fillRect(x,13,2,70);
    });
    batch(face,new T.MeshBasicMaterial({map:name}),panels.filter(p=>p.near===near&&p.taimali===taimali),250);
  }
  batch(face,new T.MeshLambertMaterial({map:bearings}),boards,300);
  batch(cube,M.lampStrip,lightBars,450);
  batch(cube,new T.MeshLambertMaterial({map:glazing,emissiveMap:light,emissive:0x746954}),glass,660);
  batch(cube,painted,stools,240);
  batch(cube,painted,turnouts,430);
  batch(cube,new T.MeshLambertMaterial({map:crop}),beds,430);
  batch(new T.CylinderGeometry(1,1,1,10),painted,poles,610,true);
  daylily();
}
