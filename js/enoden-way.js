// Fujisawa-bound running line. Dimensions follow the game chainage, not a
// survey. Station plans and trackside reference photos are in docs/enoden.md.
import {buildPlatforms} from './enoden-stations.js?v=2026122913';

export function railway({T,M,scene,tex,ribbon,classic,coastArt,localChunks,block}){
  const {box,batch,lamp}=classic;
  const half=ROUTE.gauge/2,unit=new T.BoxGeometry(1,1,1);
  const iron=new T.MeshLambertMaterial({color:0x754533,side:T.DoubleSide});
  const tread=new T.MeshStandardMaterial({color:0xbec1b8,metalness:.34,roughness:.37,side:T.DoubleSide});
  const station=buildPlatforms({T,M,tex,scene,localChunks,box,lamp,ribbon,coastArt});
  const concrete=new T.MeshLambertMaterial({color:0xb8b2a5,side:T.DoubleSide});
  const {s:street,e:exit}=ROUTE.street;
  const paved=s=>s>street-.2&&s<exit+.2||CROSSINGS.some(c=>Math.abs(c-s)<4.18);
  // Rusty webs and wide feet below the polished crown. For a siding the
  // lateral offset follows the very same easement as the opposing train.
  function railPath(start,end,profile,material,offset,dy=0){
    if(!offset)return ribbon(start,end,1,profile,material);
    const pos=[],index=[],uv=[],n=profile.length,steps=Math.ceil((end-start)*2);
    for(let j=0;j<=steps;j++){
      const s=start+(end-start)*j/steps,f=fr(s),x=offset(s);
      for(let i=0;i<n;i++){
        const [a,y]=profile[i],k=j*n+i;
        pos.push(f.x+f.rx*(a+x),f.y+y+dy,f.z+f.rz*(a+x));
        // Use the same across-head and chainage coordinates as the main
        // running surface. An absolute lateral offset shifts the wear band.
        if(material===tread)uv.push(a-profile[0][0],s);
        else uv.push(a*.6,s*.6);
        if(i&&j)index.push(k-n-1,k-1,k-n,k-n,k-1,k);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);geo.computeVertexNormals();
    const obj=new T.Mesh(geo,material);
    obj.receiveShadow=true;scene.add(obj);localChunks.push([obj,start,end]);
    return obj;
  }
  function line(start,end){
    M.ballast.color.setHex(0xa58d79);
    const ties=[],sharedTies=[],fasteners=[],clips=[],grass=[];
    for(const l of [null,...ROUTE.loops]){
      const a=l?l.s:start,b=l?l.e:end,path=l?loopLat:null;
      railPath(a,b,[[-2.13,0],[-1.29,.303],[1.29,.303],[2.13,0]],M.ballast,path,l?-.003:0);
      for(const dir of [-1,1]){
        const x=half*dir;
        railPath(a,b,[[x-.074,.39],[x-.074,.407],[x-.015,.418],[x-.015,.478],
          [x-.035,.483],[x-.035,RT],[x+.035,RT],[x+.035,.483],[x+.015,.478],
          [x+.015,.418],[x+.074,.407],[x+.074,.39]],iron,path,l?.001:0);
        railPath(a,b,[[x-.032,RT+.002],[x+.032,RT+.002]],tread,path,l?.001:0);
      }
      if(l){
        // The check rail and the switch motor sit on opposite sides of the frog.
        for(const dir of [-1,1]){
          const base=dir===1?a:b;
          const length=l.taper||45,spread=l.spacing||LOOP_LAT;
          let d=0;
          while(d<length&&smooth(0,length,d)*spread<ROUTE.gauge)d+=.1;
          for(const sign of [-1,1]){
            const x=sign<0?-half+.14:half-.14;
            const p=base+dir*d;
            railPath(p-2.15,p+2.15,[[x-.026,.414],[x-.026,.51],[x+.026,.51],[x+.026,.414]],iron,sign<0?null:path);
          }
          const s=base+dir*4.2;
          box(s,.7,.403,2.5,.065,.085,0x3c3633);
          box(s,1.39,.449,.49,.21,.83,0x454344);
          box(s,1.39,.56,.47,.055,.8,0x847e75);
          box(s,1.39,.593,.19,.018,.37,0xf5ba4b);
        }
      }
      for(let i=Math.ceil(a/.66);i*.66<b;i++){
        const s=i*.66;
        if(paved(s))continue;
        const offset=loopLat(s),shared=offset>0&&offset<2.15;
        if(l&&shared)continue;
        const x=l?offset:0;
        const wood=shared||s>770&&s<1390||s>1490&&s<1910||s>2210&&s<2930;
        const shades=wood?[0x705143,0x604337,0x725549,0x675047]:[0xa79d8c,0xb3aa9b,0xbcb6aa,0x9f9a8d];
        (shared?sharedTies:ties).push({s,lat:shared?offset/2:x,h:.342,sx:2.04+(shared?offset:0),sy:.102,sz:.214,c:shades[Math.floor(rnd(i)*4)]});
        if(!block&&s>-100&&s<END+100){
          for(const rail of [-half,half]){
            fasteners.push({s,lat:x+rail,h:.403,sx:.315,sy:.022,sz:.163,c:0x433b34});
            for(const side of [-1,1])clips.push({s,lat:x+rail+side*.106,h:.427,sx:.042,sy:.041,sz:.076,c:rnd(i+side)>.6?0xa2734a:0x85614b});
          }
          if(i%4===0&&rnd(i+13)>.35&&!l&&!shared){
            const side=rnd(i+4)>.45?-1:1;
            if(side===1&&offset>0)continue;
            const x=side*(1.36+rnd(i+3)*.73);
            for(let j=0;j<5;j++)grass.push({s:s+j*.091,lat:x+.12*rnd(i+j),h:.35-.32*(Math.abs(x)-1.36),
              sx:.038,sy:.07+.18*rnd(i+j+21),sz:.037,az:rnd(i+j+34)-.5,c:j%2?0x627531:0x80954b});
          }
        }
      }
    }
    const flat=new T.MeshLambertMaterial();
    // A separate finish on the sleepers keeps the edge of each timber
    // legible against the ballast. Shared long bearers receive no fixed
    // rail-seat marks, since those would drift with a turnout's width.
    const tie=new T.MeshLambertMaterial();
    if(!block)tie.map=tex(256,64,(c,w,h)=>{
      const rim=c.createLinearGradient(0,0,0,h);
      for(const [i,col] of [[0,'#786b60'],[.049,'#fff8e6'],[.12,'#e1ddd3'],
          [.81,'#eae5dd'],[.92,'#cec5b9'],[1,'#756961']])rim.addColorStop(i,col);
      c.fillStyle=rim;c.fillRect(0,0,w,h);
      for(let j=0;j<950;j++){
        c.fillStyle=j%2?'#3b312b32':'#fff8ec42';
        c.fillRect(w*rnd(j+84),h*rnd(j-47),.4+3*rnd(j),.5+1.2*rnd(j+11));
      }
      for(const side of [-1,1]){
        const cx=w*(.5+side*half/2.04);
        const rust=c.createLinearGradient(cx-39,0,cx+39,0);
        for(const [u,col] of [[0,'#61351600'],[.3,'#86432081'],[.5,'#382c23dd'],[.7,'#8d421c87'],[1,'#77482500']])
          rust.addColorStop(u,col);
        c.fillStyle=rust;c.fillRect(cx-39,0,78,h);
      }
    });
    batch(unit,tie,ties,250);
    if(sharedTies.length)batch(unit,flat,sharedTies,250);
    batch(unit,flat,fasteners,62);
    batch(unit,flat,clips,32);
    batch(unit,flat,grass,62);
    for(const x of [-half,half]){
      const y=x-Math.sign(x)*.092;
      ribbon(street,exit,.8,[[y-.043,RT-.006],[y+.043,RT-.006]],M.dark);
      for(const c of CROSSINGS)ribbon(c-4,c+4,.35,[[y-.048,RT-.004],[y+.048,RT-.004]],M.dark);
    }
    if(!block)landscape();
  }

  // The hill road drops towards the sea and stops at the T with Route 134.
  function slope(c){
    const h=x=>RT-.015+(x-2.8)*.095;
    const ascent=(a,b,from,to,y,mat)=>ribbon(c+a,c+b,.75,[[from,h(from)+y],[to,h(to)+y]],mat);
    ascent(-4,4,2.8,56,0,M.asphalt);
    ascent(-.068,.068,6,56,.01,M.yellow);
    ascent(-3.9,-.17,6.3,6.76,.013,M.white);
    for(const sign of [-1,1]){
      ascent(sign*3.73,sign*3.87,3.3,56,.011,M.white);
      const x=sign*4.05;
      ribbon(c+x-.12,c+x+.12,.24,[[2.8,0],[2.8,h(2.8)+.14],[56,h(56)+.14],[56,0]],concrete,{caps:true,closed:true});
      for(let i=0;i<8;i++){
        const u=i*4+6.1;
        box(c+x,u,h(u)+.63,.063,1.08,.063,0x667575);
        for(const y of [.38,1.05])box(c+x,u+2,h(u+2)+y,4.1,.072,.07,0x8b9795,.095);
      }
    }
  }
  function gate(s,x,dir){
    const stripe=0xf6ae16;
    for(let i=0;i<10;i++)box(s,x,.57+.25*i,.158,.25,.158,i%2?0x201f1c:stripe);
    box(s,x,1.04,.46,.82,.39,0x39332b);
    box(s,x,1.29,.466,.18,.4,stripe);
    for(const side of [-1,1]){
      const a=s+side*.32;
      box(a,x,2.77,.37,.385,.192,0x212423);
      box(a,x-dir*.16,2.96,.36,.05,.38,0x272825);
    }
    // Diamond-pattern Japanese crossbuck, distinct from the US-style outline.
    for(const sign of [-1,1]){
      for(let j=-2;j<=2;j++){
        const u=.212*j;
        box(s+u,x+sign*.026,3.61+sign*u,.072,.206,.314,Math.abs(j)%2?0x22201d:stripe,0,sign*Math.PI/4);
      }
    }
  }
  function landscape(){
    const houses=[],foliage=[],sills=[],tiles=[],gables=[],brush=[];
    const shale=tex(512,512,c=>{
      c.fillStyle='#423f37';c.fillRect(0,0,512,512);
      // Staggered, scuffed courses. Only the front face wraps the texture.
      for(let row=-1;row<=11;row++)for(let j=-1;j<=8;j++){
        const k=row*13+j,x=j*64+(row%2)*32,y=row*46.55;
        c.fillStyle=['#82796a','#7a786e','#8d8677','#696861','#8b8173'][Math.floor(5*rnd(k))];
        c.beginPath();c.moveTo(x+1,y+9);c.lineTo(x+6,y+2);c.lineTo(x+55,y+1);
        c.lineTo(x+63,y+6);c.lineTo(x+62,y+38);c.lineTo(x+58,y+44);c.lineTo(x+6,y+45);c.lineTo(x+1,y+40);c.fill();
        c.fillStyle='#fff8df36';c.fillRect(x+6,y+3,49,1.8);
        for(let i=0;i<76;i++){
          const seed=97*k+i;
          c.fillStyle=i%2?'#e4e1cb23':'#2f372f36';
          c.fillRect(x+rnd(seed+6)*63,y+rnd(seed+7)*45,1+3*rnd(seed),1+4*rnd(seed+1));
        }
      }
      for(let j=0;j<32;j++){
        c.fillStyle='#18251c13';c.fillRect(j*16,0,3+12*rnd(j),512*rnd(j+7));
      }
    },true);
    shale.center.set(.5,.5);shale.rotation=Math.PI/2;
    const stone=new T.MeshLambertMaterial({map:shale,side:T.DoubleSide});
    const garden=new T.MeshLambertMaterial({color:0x566442,side:T.DoubleSide});
    const hedge=(s,lat,y,rad,key)=>{
      for(let j=0;j<3;j++){
        const h=rad*(.65+rnd(j+key)*.36);
        foliage.push({s:s+(j-1)*rad*.8,lat:lat+.32*rnd(j+key+6),h:y-.09,
          sx:rad*3.5,sy:h*1.7,sz:rad*1.65,ry:j,c:[0x599948,0x83a45f,0x66953c,0x598c47][Math.floor(rnd(key+j+8)*4)]});
      }
    };
    function villa(s,lat,y,w,d,key){
      const sign=Math.sign(lat),h=5.3+1.32*rnd(key+78),e=y+h;
      const paint=[0xf6ece0,0xe2ddd2,0xbdc9cf,0xede5d5,0xcdb699,0xe1d9c7];
      houses.push({s,lat,h:y+h/2,sx:w,sy:h,sz:d,c:paint[Math.floor(rnd(key)*paint.length)]});
      const x=lat-sign*(w/2+.04),tone=rnd(key+14)>.84?0x6a4739:0x404851;
      box(s,lat,y+.115,w+.39,.23,d+.33,0x746d63);
      box(s,lat,e+.05,w+.52,.22,d+.59,0xd7ceba);
      for(const side of [-1,1]){
        tiles.push({s:s+side*d/4,lat,h:e+.71,sx:w+.79,sy:.18,sz:d*.5+.65,c:tone,ax:side*.291});
      }
      gables.push({s,lat,h:e+.12,sx:w+.12,sy:1.19,sz:d,c:paint[Math.floor(rnd(key)*paint.length)]});
      box(s,lat,e+1.32,w+.87,.17,.19,tone);
      if(rnd(key+1)>.27){
        const width=d*.64;
        box(s,x-sign*.42,y+2.98,.94,.12,width,0xbdb4a3);
        for(const dy of [3.38,3.99])box(s,x-sign*.88,y+dy,.057,.063,width,0x4c4841);
        for(let j=-3;j<=3;j++)box(s+j*width/6,x-sign*.88,y+3.51,.045,.98,.042,0x55514d);
      }
      box(s+d*.436,x-sign*.08,y+h/2,.106,h,.11,0x766f5f);
      if(rnd(key+11)>.35){
        box(s-2.1,x-sign*.18,y+.56,.38,.65,.77,0xb4b4aa);
        box(s-2.1,x-sign*.38,y+.56,.04,.47,.48,0x6a7471);
      }
    }
    // Dwellings at rail level. Leave a continuous corridor around the line
    // and its crossing approaches, with a narrower gap beside Koshigoe.
    for(const [a,b,d,x] of [[-64,125,-1,7.8],[-58,129,1,15.8],[134,431,-1,8.4],[143,440,1,9.3],
      [476,862,1,10.4],[891,1030,-1,8.2],[1117,1361,-1,8.38],[1174,1350,1,8.1],
      [2662,2954,-1,6.45],[2680,2953,1,6.66],[2956,2999,-1,6.51],[2960,2995,1,9.1],
      [3618,3691,-1,8],[3620,3684,1,12],[3768,3900,1,13],[3775,3891,-1,9.5]]){
      for(let s=a+4;s<b-5;s+=11){
        const k=s*7+3*d;
        if(rnd(k+73)<.16){coastArt?.tree(s,x*d,0,6.5,k);continue;}
        const lat=d*(x+1.18*rnd(k+51));
        villa(s,lat,.06,5.6,7.8+rnd(k+338),k);
        const fence=lat-d*3.99;
        box(s,fence,.57,.18,1.1,8.38,0x90877a);
        box(s,fence,1.16,.237,.092,8.46,0xc6bba6);
        hedge(s+1,fence+d*.38,1.12,.77,k);
      }
    }
    // Retaining walls by Minegahara. The homes above them sit on actual
    // raised ground, so roof lines survive a turn towards the inland window.
    for(const [a,b,x,h] of [[765,977,4,2.38],[977,1178,3.15,2.63],
      [1389,1494,4.21,2.61],[1494,1703,8.27,4.16],[1703,1848,4.25,3.3],
      [1848,1874,6.58,2.37],[1886,1941,5.53,2.8],[1941,2020,6.52,3.41],
      [2020,2250,4.53,3.54],[2250,2402,4.76,3.11],[2402,2606,5.19,2.11]]){
      ribbon(a,b,2,[[x-.24,.03],[x+.36,h]],stone,{u:.31,v:.29});
      ribbon(a,b,2,[[x+.36,h],[x+15,h],[x+22,h+5],[x+32,h+6],[x+41,.015]],garden);
      ribbon(a,b,2,[[x+.11,h-.11],[x+.11,h+.066],[x+.74,h+.066]],concrete);
      for(const s of [a,b]){
        box(s,x+7.68,h/2,14.88,h,.13,0x756e5e);
        if(Math.abs(s-ROUTE.seasideCrossing)<=6){
          for(let i=0;i<12;i++)hedge(s+(s>a?-.36:.36),x+1+i*1.15,h,.58+.24*rnd(s+i),s+i);
        }
      }
      for(let j=a+1;j<b-1;j+=2.7){
        const k=Math.floor(j*21);
        sills.push({s:j,lat:x+.75,h:h+.578,sx:.058,sy:1.18,sz:.059,c:0x556463});
        for(const y of [.24,1.09])sills.push({s:j+1.36,lat:x+.75,h:h+y,sx:.065,sy:.054,sz:2.76,c:0x727f7d});
        if(Math.abs(j-ROUTE.seasideCrossing)>11&&rnd(k)>.46)hedge(j,x+.68,h,.64+rnd(k+4)*.7,k+2);
        if(rnd(k+11)>.45)hedge(j,x-.38,.06,.29+rnd(k+33)*.54,k+85);
        if(j>1410&&j<2600){
          for(const side of [-1,1])for(let n=0;n<2;n++){
            const s=j+n*1.29,r=k+n*31+side;
            brush.push({s,lat:side*(1.68+.76*rnd(r))+(side===1?loopLat(s):0),h:.01,
              sx:1.9+1.4*rnd(r+22),sy:.29+.35*rnd(r+41),sz:1.32,ry:rnd(r+29)*3,c:[0x91af74,0xc1ce8e][n]});
          }
        }
      }
      for(let s=a+6;s<b-5;s+=13){
        const k=s*3;
        if(rnd(k+7)>.43||s>1835&&s<1898||s>2000&&s<2020){
          coastArt?.tree(s,x+6,h,7+5*rnd(k),k);
        }else villa(s,x+6+3*rnd(k+119),h,7.1,8.08,k);
        coastArt?.tree(s,x+20,h+2,8+11*rnd(k+12),k+2);
        coastArt?.tree(s+6,x+26,h+4,9+10*rnd(k+18),k+7);
      }
    }
    for(const [a,b] of [[483,895],[1430,1875.5],[1884.5,2628]]){
      // Narrow seaside footpath, yellow edge dashes, and the dark rail fence.
      ribbon(a,b,2,[[-5.81,.12],[-2.32,.12],[-2.30,.02]],concrete);
      ribbon(a,b,2,[[-2.84,.108],[-2.84,.38],[-2.57,.38],[-2.57,.12]],M.concrete);
      for(let p=a+1;p<b-1;p+=3.25){
        sills.push({s:p,lat:-4.94,h:.132,sx:.084,sy:.017,sz:1.52,c:0xcc9541});
        sills.push({s:p,lat:-2.704,h:.671,sx:.076,sy:.86,sz:.075,c:0x716c5e});
        for(const y of [.51,.83,1.07])sills.push({s:p+1.625,lat:-2.704,h:y,sx:.067,sy:.059,sz:3.27,c:0x67604f});
      }
    }
    // Carry the planted railway boundary inland after the coastal path.
    // The curb stops at the actual edge of the Shichirigahama platform.
    const end=platformEntry(STATIONS[1])-.67;
    ribbon(895,end,2,[[-2.91,.026],[-2.91,.31],[-2.61,.31],[-2.61,.026]],concrete);
    for(let s=896;s<end;s+=2.5){
      const k=Math.floor(s*10),len=Math.min(2.5,end-s);
      sills.push({s,lat:-2.75,h:.696,sx:.065,sy:.83,sz:.065,c:0x576460});
      for(const y of [.57,1.05])sills.push({s:s+len/2,lat:-2.75,h:y,sx:.048,sy:.052,sz:len+.035,c:0x66716d});
      if(rnd(k+11)>.18)hedge(s,-3.84,.016,.68+.44*rnd(k),k+37);
      for(let j=0;j<3;j++)brush.push({s:s+.77*j,lat:-2.35,h:.03,sx:1.08,sy:.37+.26*rnd(k+j),sz:1.45,
        ry:rnd(k+j+37),c:j%2?0x99b56a:0x85a14d});
    }
    for(let s=end-29;s<end+46;s+=3.33){
      hedge(s,-7.27,.02,1.36+.41*rnd(s),s);
      if(rnd(s+501)>.58)coastArt?.tree(s,-9.45,.01,4.6+3.6*rnd(s+7),s+210);
    }
    // Signal cabinets, crossing relays and orange conduit.
    for(const [s,x] of [[50,3.55],[944,2.44],[1500,2.66],[1689,5.9],[1869,3.11],[2012,2.88],[2906,-2.43],[3663,5.4]]){
      box(s,x,.34,.9,.68,1.13,0x8d8579);
      box(s,x,1.34,.67,1.44,.95,0xc2c5bc);
      box(s,x,2.08,.8,.086,1.05,0x8d958e);
      for(let i=0;i<6;i++)box(s,x-Math.sign(x)*.34,1.75-i*.057,.035,.019,.58,0x505553);
      box(s-.54,x,.65,.073,1.12,.083,0xbc6236);
    }
    // Additional masts anchor the utility cables at the hillside crossing.
    for(const s of [1873.6,1887.3]){
      const dir=Math.sign(s-ROUTE.seasideCrossing);
      box(s,4.7,5.47,.212,10.93,.212,0x767776);
      for(const h of [6.92,8.43,10.19])box(s,4.7,h,1.93,.088,.084,0x45494a);
      box(s,4.29,7.7,.48,.89,.48,0x747678);
      for(const h of [7.2,8.3,9.1,9.37]){
        const pts=[];
        for(let j=0;j<=20;j++){
          const f=fr(s+j*.073*dir),lat=4.7+j*1.97;
          pts.push(new T.Vector3(f.x+f.rx*lat,h-.78*Math.sin(Math.PI*j/20),f.z+f.rz*lat));
        }
        scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),M.wire));
      }
    }
    if(coastArt)batch(unit,coastArt.facades[0],houses,470,true);
    else batch(unit,new T.MeshLambertMaterial(),houses,420,true);
    // Gable end walls close the triangular space under the eaves.
    const gable=new T.BufferGeometry();
    gable.setAttribute('position',new T.Float32BufferAttribute([
      -.5,0,-.5,-.5,0,.5,-.5,1,0, .5,0,.5,.5,0,-.5,.5,1,0
    ],3));
    gable.computeVertexNormals();
    batch(gable,new T.MeshLambertMaterial({side:T.DoubleSide}),gables,415);
    batch(unit,new T.MeshLambertMaterial(),tiles,415,true);
    batch(unit,new T.MeshLambertMaterial(),sills,195);
    if(coastArt)coastArt.vergePlants(foliage,brush);
  }

  // Solid wire section instead of single-pixel lines parallel to the camera.
  // Use the same support spacing for the messenger sag and droppers.
  function catenary(){
    const wire=new T.MeshLambertMaterial({color:0x363b3e,side:T.DoubleSide});
    const supports=[];
    for(let p=-100;p<END+190;p+=32){
      const s=p===3036?3043:p;
      if(CROSSINGS.every(c=>Math.abs(c-s)>=6))supports.push(s);
    }
    function span(a,b,loop){
      const xyz=[],idx=[];
      for(let i=0;i<supports.length-1;i++){
        const left=supports[i],right=supports[i+1];
        if(right<=a||left>=b)continue;
        const steps=Math.ceil((right-left)/2);
        for(let j=0;j<=steps;j++){
          const u=j/steps,s=left+u*(right-left);
          if(s<a||s>b)continue;
          const x=(loop?loopLat(s):0)+.14*(i%2?1:-1)*(1-2*u);
          const f=fr(s),sag=.192*4*u*(1-u);
          for(const [h,r] of [[RT+5.45,.015],[RT+6.30-sag,.012]]){
            const k=xyz.length/3;
            for(const [d,y] of [[-r,0],[r,0],[0,-r],[0,r]]){
              xyz.push(f.x+(x+d)*f.rx,f.y+h+y,f.z+(x+d)*f.rz);
            }
            if(j&&k>=8)for(let z=k;z<k+4;z+=2)idx.push(z-8,z,z+1,z-8,z+1,z-7);
          }
          if(j%4===0&&j<steps)box(s,x,RT+5.875-sag/2,.022,.852-sag,.022,0x374147);
        }
      }
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setIndex(idx);
      geom.computeVertexNormals();
      const mesh=new T.Mesh(geom,wire);mesh.name='enoden-contact';
      scene.add(mesh);localChunks.push([mesh,a,b]);
    }
    for(let i=0;i<supports.length-1;i+=12)span(supports[i],supports[Math.min(i+12,supports.length-1)],false);
    for(const l of ROUTE.loops)span(l.s,l.e,true);
  }
  return {station,line,slope,gate,catenary,tread};
}
