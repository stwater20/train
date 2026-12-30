'use strict';
// Track offsets follow the simulator, with simplified station footprints.
function alishanStations({batch,tex,T,box,lamp,ribbon,M,cube,facades,BLOCK}){
  function throughStation(){
    // 沼平是經過點，沿用原本祝山觀日列車的停靠模式。
    const q0=ZHAOPING_PASS-730;
    const beams=[];
    const timber=(s,lat,h,sx,sy,sz,c,az=0)=>beams.push({s:s+q0,lat,h,sx,sy,sz,c,az});
    for(let s=655;s<810;s+=5){
      if(BLOCK){
        timber(s,-5.6,.59,6.9,1.15,5.09,0x776048);
        timber(s,-2.28,1.18,.17,.08,5.07,0xfac956);
      }
      timber(s,-6.1,4.68,7,.29,5.09,0x39271b);
      roofTiles.push({s:q0+s,lat:-6.1,h:4.85,sx:7.09,sy:.09,sz:5.23,c:0x565853});
      timber(s,-2.54,4.84,.12,.24,5.19,0xa97748);
      timber(s,-5.66,2.82,.34,3.48,.34,0x57321d);
      timber(s,-2.63,4.57,.11,.3,5.08,0x87603d);
      timber(s,-5.66,1.3,.46,.38,.45,0x525954);
      timber(s,-5.66,4.3,5.9,.18,.23,0x795033);
      for(const d of [-1,1])timber(s,-5.66+d*.72,3.92,1.75,.15,.21,0x503624,d*.56);
      if(BLOCK&&s%10===0)lamp(q0+s,-4.2,4.18,.16,.08,1.16,0xffdda7);
      if(s%15===0){
        timber(s+2.5,-6.4,1.66,.52,.08,2.94,0x986640);
        timber(s+2.5,-6.61,1.94,.08,.41,2.94,0x8c5438);
        for(const z of [1.4,3.6])timber(s+z,-6.4,1.42,.49,.47,.11,0x46332b);
      }
    }
    // Stone plinth and timber bays at Zhaoping, built on the curve.
    // https://afrch.forest.gov.tw/AllNews/0072790
    const signMap=tex(768,220,(c,w,h)=>{
      c.fillStyle='#512f1d';c.fillRect(0,0,w,h);
      for(let i=0;i<300;i++){
        c.fillStyle=i%3?'#341a102b':'#df915320';
        c.fillRect(w*rnd(i),h*rnd(i+341),w*rnd(i+13)*.49,1+rnd(i+22)*3);
      }
      c.strokeStyle='#d49a56';c.lineWidth=6;c.strokeRect(5,5,w-10,h-10);
      c.fillStyle='#fff0c5';c.textAlign='center';c.font='bold 114px serif';c.fillText('沼　平',w/2,126);
      c.font='bold 47px serif';c.fillText('Zhaoping',w/2,193);
      for(const x of [22,w-22])for(const y of [23,h-23]){
        c.fillStyle='#be9d6b';c.beginPath();c.arc(x,y,6,0,2*Math.PI);c.fill();
      }
    });
    const signMaterial=new T.MeshBasicMaterial({map:signMap});
    const signs=[{s:q0+677,lat:-4.48,h:3.41,sx:3.2,sy:.902},{s:q0+751,lat:-4.48,h:3.41,sx:3.2,sy:.902}];
    for(const s of [697.5,732.5,777.5]){
      signs.push({s:q0+s,lat:-7.72,h:3.09,ry:Math.PI/2,sx:3.42,sy:.967});
      for(const d of [-1,1])timber(s+1.3*d,-7.96,2.11,.15,1.96,.16,0x443225);
    }
    batch(new T.PlaneGeometry(),signMaterial,signs,200);
    for(const s of [677,751])for(const d of [-1,1])timber(s,-4.48+1.16*d,4.2,.036,.71,.04,0x272721);
    if(!BLOCK){
      const wallMap=lit=>tex(512,512,(c,w,h)=>{
        const rect=(color,x,y,dx,dy)=>{c.fillStyle=color;c.fillRect(x,y,dx,dy);};
        rect(lit?'#38261b':'#4e3729',0,0,w,h);
        if(!lit){
          for(let i=0;i<32;i++){
            rect(['#945f38','#805336','#a57246','#b7804a'][i%4],i*16,0,14,h);
            for(let j=0;j<20;j++)rect('#411e122c',16*i+12*rnd(i*21+j),rnd(i+j)*h,2,37);
          }
          rect('#544e42',0,340,w,172);
          for(let i=0;i<7;i++)for(let j=0;j<9;j++){
            const k=i*17+j;
            rect(['#695b50','#82796b','#9a8c73','#787363'][Math.floor(4*rnd(k+1))],j*65-(i%2)*32,344+i*25,62,22);
          }
        }
        for(let i=0;i<6;i++){
          const x=28+77*i;
          const tint=c.createLinearGradient(x,65,x+38,320);
          tint.addColorStop(0,lit?'#ffe7bc':'#799291');tint.addColorStop(.48,lit?'#d5a16a':'#43534a');
          tint.addColorStop(1,lit?'#935c36':'#172b2e');
          rect(lit?'#090603':'#533522',x-7,46,77,291);
          rect(tint,x,54,63,257);
          const trim=lit?'#402919':'#74462a';
          rect(trim,x,116,65,7);rect(trim,x,235,65,6);rect(trim,x+29,55,5,256);
          for(let j=0;j<4;j++)rect(lit?'#80583e36':'#dfece75d',x+6+j*14,56,3,251);
          if(i%3===1)rect(lit?'#423524':'#2f382b',x,279,63,32);
        }
      });
      const wall=new T.MeshLambertMaterial({map:wallMap(false),emissiveMap:wallMap(true),emissive:0});
      facades.set('zhaoping',wall);
      const windows=[],footlights=[];
      for(let i=0;i<30;i++){
        const q=657.5+i*5;
        if(i>4&&i<24){
          timber(q,-12.2,3.2,6.1,6.4,5.24,0x493529);
          windows.push({s:q0+q,lat:-9.096,h:3.52,sx:5.16,sy:4.82,ry:Math.PI/2});
          timber(q,-9.18,6.02,.36,.17,5.42,0x36241f);
          timber(q,-9.11,3.59,.36,5.36,.24,0x754421);
          for(const d of [-1,1])roofTiles.push({s:q0+q,lat:-12.04+d*1.95,h:6.56,sx:4.25,sy:.32,sz:5.72,c:0x454544,az:-d*.31});
          timber(q,-12.04,7.22,.32,.34,5.58,0x373329);
        }
        timber(q,-2.67,4.47,.16,.091,5.14,0xb88e5f);
        for(const lat of [-3.76,-6.84])timber(q,lat,4.45,.13,.16,5.21,0x855633);
        footlights.push({s:q0+q,lat:-5.24,h:1.208,sx:6.42,sz:8.26});
        lamp(q0+q,-4.35,4.12,.19,.09,1.85,0xffce8b);
        timber(q,-4.36,4.23,.29,.16,1.97,0x714934);
        for(const d of [-1,1])timber(q+d*.62,-4.36,4.37,.06,.23,.055,0x443c32);
      }
      // A single profiled deck avoids steps and gaps on the rising curve.
      const planks=tex(768,512,(c,w,h)=>{
        c.fillStyle='#544337';c.fillRect(0,0,w,h);
        for(let i=0;i<40;i++){
          const left=19.2*i;
          c.fillStyle=['#ac865c','#99724b','#bf9467','#a37b56'][i%4];
          c.fillRect(left,0,18,h);
          for(let j=0;j<35;j++){
            const k=i*40+j;
            c.fillStyle=j%3?'#3f251819':'#ffe2a22e';
            c.fillRect(left+17*rnd(k),h*rnd(k+75),1,12+124*rnd(k+82));
          }
          for(const y of [14,242,270,498]){
            c.fillStyle='#58402b';c.fillRect(left+7,y,3,3);
          }
        }
        c.fillStyle='#f4c360';c.fillRect(w-28,0,24,h);
      },true);
      const floor=new T.MeshLambertMaterial({map:planks,emissiveMap:planks,emissiveIntensity:.29});
      facades.set('zhaoping-floor',floor);
      ribbon(q0+652.5,q0+807.5,1,[[-9.1,1.19],[-2.15,1.19]],floor,{u:1/6.95,v:.21});
      ribbon(q0+652.5,q0+807.5,1,[[-9.1,-.4],[-9.1,1.18],[-2.15,1.18],[-2.15,-.4]],M.concrete,{caps:true});
      deckWalls(652.5+q0,807.5+q0,-2.15,1.19,6.95);
      const amber=tex(96,96,c=>{
        const g=c.createRadialGradient(48,48,1,48,48,48);
        g.addColorStop(0,'#ffce8eed');g.addColorStop(.6,'#f69b5945');g.addColorStop(1,'#d4844800');
        c.fillStyle=g;c.fillRect(0,0,96,96);
      });
      batch(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({
        map:amber,transparent:true,opacity:.31,depthWrite:false,blending:T.AdditiveBlending
      }),footlights,185);
      batch(new T.PlaneGeometry(),wall,windows,300);
    }
    const cedar=new T.MeshLambertMaterial();
    // Bounce the warm under-eave light off each piece of timber, preserving
    // the stain and the shadowed sides of the posts at dawn.
    cedar.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        'totalEmissiveRadiance *= diffuseColor.rgb*(.31+.4*abs(normal.y)+.22*abs(normal.z));');
    };
    facades.set('zhaoping-timber',cedar);
    batch(cube,cedar,beams,415,true);
  }

  // The travelling camera sees these from both directions. Texture the side
  // walls as well as the station entrance; keep lamps under the eaves.
  const branches=[],flowers=[],sprays=[],walls=[],plinths=[],pools=[],roofTiles=[],lanterns=[];
  if(!BLOCK&&(!ROUTE.journey||ROUTE.mountain))alishanGrove({T,batch,tex,box,plinths});
  const wood=0x744c35,frame=0x4e3425,pale=0xb68c5b;
  const pass=ZHAOPING_PASS,kind=ROUTE.journey?.kind;
  const hallTex=lit=>tex(512,384,(c,w,h)=>{
    const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
    rect(lit?'#0c0703':'#534334',0,0,w,h);
    for(let i=0;i<24;i++){
      const x=i*22;
      rect(lit?'#100c07':['#8e5a3c','#875539','#995f3b','#79533a'][i%4],x,0,20,h);
      for(let j=0;!lit&&j<11;j++)rect('#522d253d',x+17*rnd(i+j),rnd(i+17*j)*h,1,110*rnd(i*4+j));
    }
    for(const y of [9,41,272,350])rect(lit?'#0c0602':'#402f26',0,y,w,9);
    for(let k=0;k<4;k++){
      const x=k*120+21;
      rect('#180f0a',x,53,114,211);
      const a=c.createLinearGradient(0,58,20,258);
      a.addColorStop(0,lit?'#a06825':'#203043');a.addColorStop(.51,lit?'#ffdc70':'#739797');a.addColorStop(1,lit?'#cc6f25':'#34362d');
      rect(a,x+6,59,102,198);
      for(let j=0;j<9;j++)rect(lit?'#4b290a30':'#e6ece92b',x+8+11*j,60,5,181);
      for(const y of [100,189,244])rect(lit?'#160a01':'#5b3b27',x+4,y,106,7);
      rect(lit?'#160a01':'#473024',x+55,57,6,203);
      rect(lit?'#070504':'#b88a5c',x-3,265,119,6);
    }
    for(const x of [4,502])rect(lit?'#0e0702':'#442f27',x,0,7,h);
  });
  const windows=new T.MeshLambertMaterial({map:hallTex(false),emissiveMap:hallTex(true),emissiveIntensity:.93});
  facades.set('alishan-windows',windows);
  if(!BLOCK){
    // Weathered, narrow pavers. The edge strip and its tactile surface use
    // separate materials and keep their high contrast.
    M.tile.map=tex(384,384,c=>{
      c.fillStyle='#645746';c.fillRect(0,0,384,384);
      for(let y=0;y<10;y++)for(let x=-1;x<4;x++){
        const u=x*96+y%2*48,v=y*38.4;
        c.fillStyle=['#ae9880','#ae9883','#a58e79','#ab967d','#bcab93'][Math.floor(rnd(5*y+x+12)*5)];
        c.fillRect(u,v,94.7,37.1);
        c.fillStyle='#ffe7ca61';c.fillRect(u,v,94,1.1);
      }
      for(let i=0;i<4400;i++){
        c.fillStyle=i%2?'#50280d17':'#ffedd729';
        c.fillRect(rnd(i)*384,rnd(i+72)*384,1+3*rnd(i+45),1.8);
      }
    },true);
  }
  const stone=new T.MeshLambertMaterial({map:tex(256,156,c=>{
    c.fillStyle='#282f31';c.fillRect(0,0,256,156);
    for(let i=-1;i<7;i++)for(let j=0;j<6;j++){
      const x=43*i+(j%2?21:0),y=26*j;
      c.fillStyle=['#867564','#73695a','#615b4f','#706c5c','#84827a'][Math.floor(rnd(58+i+11*j)*5)];
      c.fillRect(x,y,41,24);c.fillStyle='#c1b29988';c.fillRect(x,y,41,2);
    }
    for(let i=0;i<2500;i++){
      c.fillStyle=i%2?'#35281b39':'#fff2c034';c.fillRect(256*rnd(i),156*rnd(i+76),1+rnd(i+12)*3,2);
    }
  })});
  function deckWalls(a,b,x,h,width){
    // Staggered stone courses and a timber rail across the end of the deck.
    plinths.push({s:a-.018,lat:x-width/2,h:h*.5,ry:0,sx:width,sy:h});
    plinths.push({s:b+.018,lat:x-width/2,h:h*.5,ry:Math.PI,sx:width,sy:h});
    const count=Math.ceil((b-a)/3.6),step=(b-a)/count;
    for(let i=0;i<count;i++){
      const z=a+(i+.5)*step;
      plinths.push({s:z,lat:x+.035,h:h*.48,ry:Math.PI/2,sx:step+.11,sy:h*.96});
      box(z,x+.02,h-.097,.16,.185,step+.11,0x907962);
    }
    for(let i=0;i<6;i++)box(a+.25,x-1-i*.995,h+.54,.14,1.1,.145,frame);
    for(const y of [.32,.69,1.1])box(a+.25,x-3.5,h+y,5.2,.093,.135,wood);
    for(const i of [0,5]){
      box(a+.25,x-1-i*.995,h+1.18,.2,.12,.235,pale);
      lamp(a+.25,x-1-i*.995,h+1.32,.135,.18,.15,0xffdfa0);
      box(a+.25,x-1-i*.995,h+1.44,.25,.08,.26,frame);
    }
  }
  function plaque(st,places){
    const lettering=tex(640,192,(c,w,h)=>{
      c.fillStyle='#382622';c.fillRect(0,0,w,h);
      for(let i=0;i<470;i++){
        c.fillStyle=i%2?'#8f664637':'#291b1848';
        c.fillRect(rnd(i+81)*w,rnd(i+11)*h,16+rnd(i)*220,1+rnd(i+14)*4);
      }
      c.strokeStyle='#d8b072';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12);
      c.fillStyle='#fff3ce';c.textAlign='center';c.font='bold 96px serif';
      c.fillText([...st.name].join(' '),w/2,106,w-39);
      c.font='500 43px Georgia,serif';c.fillText(st.en,w/2,165,w-40);
    });
    const signs=places.map(([s,lat,h,ry=0,size=3.35])=>({s,lat,h,ry,sx:size,sy:size*.3}));
    batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:lettering}),signs,290);
  }
  // Timber framed halls with a stone base. The Zhaoping park platform and
  // the through service use the same material palette but different lengths.
  function hall(s,lat,bays,floors,tint,level=PT){
    const facing=lat<0?1:-1;
    const step=3.75,front=lat+facing*3.8;
    const h=level+floors*3.23,base=level-.03;
    const span=bays*step;
    box(s,lat,h/2,7.59,h,span,wood);
    for(const d of [-1,1]){
      box(s,lat+d*2.29,h+.82,4.95,.24,span+1.74,tint,-d*.352);
      box(s,lat+d*4.6,h+.04,.17,.32,span+1.78,frame);
      for(let i=1;i<7;i++)box(s,lat+d*i*.68,h+1.79-i*.25,.11,.065,span+1.78,0x3d413e);
      const end=s-d*(span*.5+.02);
      for(let j=0;j<10;j++){
        const width=7.6*(1-j*.095);
        box(end,lat,h+.165*j,width,.17,.14,j%2?0x815338:0x946143);
      }
      for(let j=-2;j<=2;j++)box(end-d*.05,lat+j*1.45,h/2,.12,h,.18,frame);
      for(let i=0;i<floors;i++)for(let k=0;k<2;k++){
        walls.push({s:end-d*.085,lat:lat+(k-.5)*3.67,h:base+1.64+i*3.23,ry:d>0?0:Math.PI,sx:3.61,sy:3.17});
      }
      plinths.push({s:end-d*.086,lat,h:level*.5,ry:d>0?0:Math.PI,sx:7.58,sy:level});
    }
    box(s,lat,h+1.72,.29,.26,span+2,tint);
    for(let i=0;i<bays;i++){
      const z=s+step*(i-(bays-1)*.5);
      plinths.push({s:z,lat:front+facing*.014,h:level/2,ry:facing*Math.PI/2,sx:step,sy:level});
      for(let y=0;y<floors;y++){
        walls.push({s:z,lat:front+facing*.03,h:base+1.63+3.23*y,ry:facing*Math.PI/2,sx:step,sy:3.22});
        box(z,front+facing*.075,base+3.12+y*3.23,.36,.19,step+.01,frame);
      }
      box(z-step/2,front+facing*.09,h/2,.29,h,.18,frame);
      if(i===Math.floor(bays/2)){
        for(const x of [-1,1]){
          box(z+x*.75,front+facing*.12,level+1.24,.16,2.5,1.45,0x45352d);
          box(z+x*.75,front+facing*.22,level+1.69,.08,1.33,1.24,0x2c4146);
          for(const y of [1.39,1.9])box(z+x*.75,front+facing*.27,level+y,.055,.054,1.24,wood);
        }
      }
    }
    return front;
  }

  // Roof inspired by the undulating canopy and shielded lamps at Zhushan.
  // https://afrch.forest.gov.tw/AllNews/0074991
  function canopy(st,start,end){
    const wave=st.name==='祝山',timber=st.name==='阿里山'||st.name==='沼平';
    const roof=z=>PT+3.49+(wave?1.06+.89*Math.sin((z-end)*.122)+.22*Math.sin((z-end)*.24):0);
    const count=Math.ceil((end-start)/1.55),step=(end-start)/count;
    const width=wave?8.3:6.8,x=-2.27-width/2;
    for(let k=0;k<count;k++){
      const a=start+k*step,b=a+step,z=(a+b)/2,y=(roof(a)+roof(b))/2;
      const incline=Math.atan2(roof(b)-roof(a),step),len=step/Math.cos(incline)+.03;
      roofTiles.push({s:z,lat:x,h:y+.23,sx:width,sy:.23,sz:len,c:wave?0x4c5e68:0x313835,ax:incline});
      box(z,x,y,width,.23,len,timber?0x835837:0x986137,0,incline);
      box(z,-2.24,y+.14,.12,.52,len,wave?0xb8864e:frame,0,incline);
      for(let j=0;j<7;j++)box(z,-2.64-j*(width-.7)/6,y-.12,.09,.105,len,pale,0,incline);
      if(k%4===1){
        const u=-5.83;
        box(z,u,(y+PT)/2,.27,y-PT,.27,frame);
        box(z,u,PT+.27,.49,.54,.52,0x766755);
        box(z,x,y-.27,width-.2,.19,.29,wood);
        for(const d of [-1,1]){
          box(z,u+d*.84,y-.84,2.13,.18,.22,timber?0xa37446:wood,d*.58);
          const lat=u+d*1.56;
          box(z,lat,y-.38,.31,.14,1.71,frame);
          lamp(z,lat,y-.47,.2,.055,1.53,0xffd28e);
        }
        pools.push({s:z,lat:-5.4,h:PT+.018,sx:6.6,sz:9.6});
        lanterns.push({s:z,lat:-4.28,h:y-.58,sx:2.35,sy:1.54});
      }
    }
    for(let z=start+4.2;z<end-1.7;z+=12.2){
      for(const q of [-.86,.86])box(z+q,-6.96,PT+.22,.51,.43,.11,frame);
      for(let i=0;i<4;i++)box(z,-6.77-.13*i,PT+.46,.11,.095,2.65,pale);
      for(let i=0;i<3;i++)box(z,-7.25,PT+.62+.16*i,.11,.125,2.65,wood);
    }
    // Match the clock and LED hangers that the shared platform code supplies.
    for(const [z,y] of [[st.pos-PL*.45,PT+3],[st.pos-PL*.55-.9,PT+3.28],[st.pos-PL*.55+.9,PT+3.28]]){
      const top=roof(z);
      box(z,-4.1,(top+y)/2,.05,top-y,.05,frame);
    }
    const signs=[];
    // The departure end faces both the cab and the platform. Continue the
    // eave detail above the benches, outside the train and footpath.
    for(const d of [-1,1])box(st.pos+12,-4.34+d*1.19,PT+2.98,.04,.62,.04,frame);
    signs.push([st.pos+12,-4.34,PT+2.36,0,3.04]);
    box(st.pos+12.06,-4.34,PT+2.36,3.13,.98,.09,frame);
    for(const dz of [-6,5,17]){
      const z=st.pos+dz,lat=-5.15,h=PT+2.36;
      box(z,lat,h+.31,.75,.098,.49,frame);
      box(z,lat,h-.26,.45,.081,.44,wood);
      lamp(z,lat,h,.34,.48,.34,0xffcf83);
      for(const dx of [-1,1])for(const dz of [-1,1])
        box(z+.165*dz,lat+.165*dx,h,.032,.51,.032,frame);
      lanterns.push({s:z-.21,lat,h,sx:2.12,sy:2.64});
      pools.push({s:z,lat:-5.2,h:PT+.018,sx:7.26,sz:12.2});
    }
    if(timber||st.name==='奮起湖'){
      // Glazed waiting room beside the station's open timber structure.
      for(let k=0;k<6;k++){
        const s=st.pos-6.5+k*4.76;
        walls.push({s,lat:-8.58,h:PT+1.61,ry:Math.PI/2,sx:4.8,sy:3.19});
        box(s,-8.74,PT+1.61,.27,3.24,4.78,wood);
        box(s+2.36,-8.55,PT+1.61,.22,3.27,.19,frame);
        box(s,-8.31,PT+.92,.64,.095,4.72,pale);
      }
    }
    for(const q of [start+3,end-3]){
      const height=roof(q);
      signs.push([q,-4.33,height-.95]);
      for(const d of [-1,1])box(q,-4.33+d*1.14,height-.32,.05,.58,.05,frame);
    }
    return signs;
  }

  // A handful of forked limbs and softly irregular, three-dimensional flower
  // masses. Broken spacing reveals the station and the valley between trees.
  function cherry(s,lat,k){
    const base=terrainH(s,lat),girth=.15+.11*rnd(k),height=2.1+1.69*rnd(k+143);
    const top=base+height;
    const tint=[0xf9b6c8,0xffdfd8,0xe088a9,0xffd4d6,0xe9b1bf][Math.floor(5*rnd(k+149))];
    branches.push({s,lat,h:base+height/2-.11,sx:girth,sy:height+.64,sz:girth,az:rnd(k+17)*.11-.05,c:0x49352f});
    for(let j=0;j<5;j++){
      const b=k*15+j,a=j*2.4+8*rnd(k+41),dy=.87+1.32*rnd(b+40);
      const d=.83+rnd(b+61),dx=Math.cos(a)*d,dz=Math.sin(a)*d;
      const start=top-.65+.61*rnd(b+121);
      branches.push({s:s+dz*.5,lat:lat+dx*.5,h:start+dy*.5,sx:.094,sz:.094,
        sy:Math.hypot(dx,dy,dz),ax:-Math.atan2(dz,dy),az:-Math.atan2(dx,Math.hypot(dz,dy)),c:0x54342e});
      const size=.98+rnd(b+87)*.52;
      if(!BLOCK)for(let n=0;n<5;n++){
        const r=b*5+n,angle=a+n*2*Math.PI/5;
        sprays.push({s:s+dz+Math.sin(angle)*size*.51,lat:lat+dx+Math.cos(angle)*size*.51,
          h:start+dy+(rnd(r+88)-.44)*size*.54,sy:size*1.86,sx:size*2.15,sz:size,
          ax:(rnd(r+25)-.55)*.48,az:(rnd(r+13)-.5)*.68,ry:angle+Math.PI/2,c:tint});
      }
      flowers.push({s:s+dz,lat:lat+dx,h:start+dy,sx:size,sy:size*.59,sz:size,ry:rnd(b+45)*6.3,c:tint});
    }
  }
  function garden(center,scale=1){
    // Small groups at the edge of the clearing, including the approach seen
    // from the right-hand window. Stay outside passing loops and the canopy.
    for(const side of [-1,1])for(let i=0;i<13;i++){
      const key=i+center+side*87;
      const z=center+scale*((i-6)*10.4+5*rnd(key+70));
      const room=side===1?(inLoop(z,5)?11.5:6.7):17.8;
      const lat=side*(room+2.56*rnd(key+22));
      if(side===1&&i>3&&i<9)continue;
      cherry(z,lat,key);
    }
  }
  if(pass!==null){
    throughStation();
    garden(pass,1.4);
  }
  // The branch trains pull up at Zhaoping. The through trains keep moving.
  for(const station of STATIONS){
    const {name,pos}=station;
    const isPeak=name==='祝山',isVillage=name==='北門'||name==='鹿麻產';
    const big=name==='阿里山'||name==='沼平',high=big||name==='奮起湖';
    const start=platformEntry(station)+6,end=pos-10;
    deckWalls(platformEntry(station),platformEnd(station),-1.75,PT,7.25);
    const signs=canopy(station,start,end);
    const center=(start+end)/2;
    if(isPeak){
      // A gently ascending sheltered path continues from the wave roof.
      const from=pos-21;
      for(let k=0;k<24;k++){
        const x=-9.15-.405*k,y=PT+.181*k;
        box(from,x,y/2, .418,y,4.35,0x83755e);
        box(from,x,y,.42,.07,4.35,0xb39b78);
        for(const d of [-1,1]){
          box(from+d*2,x,y+.55,.064,1.10,.065,frame);
          box(from+d*2,x,y+1.15,.472,.114,.095,pale,-.42);
        }
        if(k%4===0){
          for(const d of [-1,1])box(from+d*2,x,y+1.99,.155,3.92,.16,frame);
          box(from,x,y+4,1.91,.23,5.4,0x485860,-.42);
          lamp(from,x,y+3.73,.26,.08,1.4,0xffcd8c);
        }
      }
      garden(pos-10);
    }else if(name==='神木'||name==='對高岳'||name==='二萬平'||name==='水山'){
      for(let q=start;q<end;q+=3.15){
        box(q,-8.7,PT+.6,.15,1.2,.17,frame);
        for(const y of [.35,.78,1.2])box(q+1.575,-8.7,PT+y,.16,.12,3.21,wood);
        if((q-start)%12.6<1){
          box(q,-8.7,PT+1.72,.128,1.07,.14,frame);
          lamp(q,-8.7,PT+2.32,.34,.48,.34,0xffda91);
          box(q,-8.7,PT+2.6,.59,.09,.57,frame);
        }
      }
      if(name==='對高岳')garden(center);
    }else{
      const bays=big?10:name==='北門'?7:high?9:5;
      const right=name==='北門';
      const lat=right?13.5:-12.86;
      const front=hall(center,lat,bays,high?2:1,
        isVillage?0x4b5350:name==='沼平'?0x514335:big?0x373e45:0x424d3f,right?.46:PT);
      const facing=right?-1:1;
      const y=high?PT+4.71:PT+2.24;
      signs.push([center,front+facing*.48,y,facing*Math.PI/2,high?5.3:3.4]);
      if(high){
        box(center,front+.29,y,.35,1.79,5.66,frame);
        box(center,front+.5,y+.97,1.2,.15,6.12,0x37362f,-.12);
      }
      if(big)garden(center);
    }
    plaque(station,signs);
  }

  if(pass!==null||kind==='sakura'||kind==='historic'||kind==='logging'){
    const limit=pass??(kind==='logging'?435:1300);
    for(let i=0,z=92;z<limit-104;i++,z+=9+21*rnd(i+333)){
      if(STATIONS.some(st=>z>platformEntry(st)-21&&z<platformEnd(st)+16))continue;
      const bank=-(6.6+rnd(i+76)*3.6);
      cherry(z,bank,1648+i);
      if(rnd(i+87)>.44)cherry(z+5,bank-2.76,1122+i);
      if(rnd(i+16)>.75)cherry(z-3,inLoop(z,15)?11.2:6.7,4307+i);
    }
  }

  const board=new T.PlaneGeometry();
  batch(board,windows,walls,350);
  batch(board,stone,plinths,295);
  const slate=tex(320,224,c=>{
    c.fillStyle='#ced6db';c.fillRect(0,0,320,224);
    for(let i=0;i<14;i++){
      c.fillStyle=i%3?'#d9dcd9':'#d0d3cc';c.fillRect(23*i,0,20,224);
      c.fillStyle='#596264';c.fillRect(23*i,0,3,224);
      c.fillStyle='#fefcf2';c.fillRect(23*i+3,0,2,224);
    }
    for(let i=0;i<600;i++){
      c.fillStyle=i%2?'#282f321c':'#fffbee1a';c.fillRect(320*rnd(i),224*rnd(i+76),rnd(i+12)*3,2+rnd(i+72)*29);
    }
    c.fillStyle='#616b6d';c.fillRect(0,0,320,3);
  });
  batch(cube,new T.MeshLambertMaterial({map:slate}),roofTiles,460,true);
  const glow=tex(64,64,c=>{
    const a=c.createRadialGradient(32,32,1,32,32,32);
    a.addColorStop(0,'#ffbb61');a.addColorStop(1,'#ffce6b00');c.fillStyle=a;c.fillRect(0,0,64,64);
  });
  const poolLight=new T.MeshBasicMaterial({
    map:glow,transparent:true,opacity:.30,depthWrite:false,blending:T.AdditiveBlending
  });
  const halo=poolLight.clone();
  // All glows share one alpha texture and fade with station lighting.
  halo.onBeforeRender=poolLight.onBeforeRender=()=>{
    const lit=ENV.key==='dawn'||ENV.key==='first'?1-dawnK():ENV.key==='night'?1:.08;
    poolLight.opacity=.08+.43*lit;
    halo.opacity=.018+.26*lit;
  };
  batch(new T.PlaneGeometry().rotateX(-Math.PI/2),poolLight,pools,165);
  batch(new T.PlaneGeometry(),halo,lanterns,135);
  if(!flowers.length)return;
  const cherryWood=BLOCK?new T.BoxGeometry(2,1,2):new T.CylinderGeometry(.68,1.2,1,6);
  batch(cherryWood,new T.MeshLambertMaterial(),branches,295,true);
  const petal=BLOCK?new T.BoxGeometry(1.85,1.85,1.85):new T.IcosahedronGeometry(.76,1);
  const p=petal.getAttribute('position'),shade=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.11*Math.sin(12*x+45*y-19*z);
    p.setXYZ(i,x*r,y*r,z*r);
    const a=.74+y*.27+.085*rnd(7*i);
    shade.push(a+.18,a,a+.06);
  }
  petal.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  const pollen=tex(192,192,c=>{
    c.fillStyle='#c08b96';c.fillRect(0,0,192,192);
    for(let i=0;i<2800;i++){
      const x=192*rnd(i+22),y=192*rnd(i+152),r=.82+4.3*rnd(i+323);
      c.fillStyle=['#fffcf8','#fffcff','#f4e8ef','#edd0d4','#eacfce','#d5aab3'][i%6];
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
  });
  const bloom=new T.MeshLambertMaterial({vertexColors:true,map:pollen});
  batch(petal,bloom,flowers,290,true);
  if(!sprays.length)return;
  const blossom=tex(320,256,c=>{
    for(let j=0;j<76;j++){
      const k=j*27,a=j*2.4,r=Math.sqrt(rnd(k));
      const x=160+124*r*Math.cos(a),y=125+88*r*Math.sin(a);
      c.lineWidth=1.7;c.strokeStyle='#633a36';c.beginPath();c.moveTo(160,186);
      c.quadraticCurveTo(159+(x-160)*.45,195,x,y);c.stroke();
      for(let m=0;m<35;m++){
        const n=k+m,u=x+(rnd(n+81)-.5)*53,v=y+(rnd(n+31)-.5)*42;
        c.fillStyle=['#9b6e72','#c99ba1','#eabfc2','#fbdcda','#ffedeb','#fff9f4'][Math.floor(rnd(n+63)*3+(v<111?3:v<153?2:1))];
        c.beginPath();c.arc(u,v,2.5+6*rnd(n+12),0,Math.PI*2);c.fill();
      }
    }
  });
  const spray=new T.PlaneGeometry(1,1,3,2),v=spray.getAttribute('position');
  for(let j=0;j<v.count;j++)v.setZ(j,.37-1.54*v.getX(j)**2-.84*v.getY(j)**2);
  spray.computeVertexNormals();
  batch(spray,new T.MeshLambertMaterial({map:blossom,alphaTest:.43,side:T.DoubleSide}),sprays,230);

}

// Young stands on both banks. Each curved section spans several trunks;
// the mature cedars retain their individual branches in the foreground.
function alishanGrove({T,batch,tex,box,plinths}){
  const needles=tex(512,384,(c,w,h)=>{
    c.lineCap='round';
    for(let tree=0;tree<20;tree++){
      const k=tree*107,x=43+(tree*163)%426,top=8+119*rnd(k+96)+6.5*tree;
      const bottom=330+43*rnd(k+1),radius=52+32*rnd(k+73);
      c.strokeStyle='#353c30';c.lineWidth=4;
      c.beginPath();c.moveTo(x,top);c.lineTo(x,bottom+9);c.stroke();
      const light=.61+.30*rnd(k-29);
      const tones=['#1c3932','#22443f','#2d6044','#47724c','#69894c','#90ad63','#b5c872'];
      for(let j=0;j<48;j++){
        const seed=k+j,t=1-j/48,a=top+(bottom-top)*.8*t;
        const reach=(j%2?-1:1)*(.5+.47*rnd(seed+76))*radius*(.13+.87*Math.sqrt(t));
        for(let n=0;n<13;n++){
          const u=n/13,f=seed*13+n;
          const px=x+reach*u,py=a+u*(15+t*9)+9*Math.sin(u*3.14);
          const tone=Math.floor(clamp(3.8*light*(1-t)+2.37*u+1.42*rnd(f)-.37,0,6));
          c.strokeStyle=tones[tone];c.lineWidth=2.72+4.1*rnd(f+13);
          c.beginPath();c.moveTo(px,py);
          c.lineTo(px+.21*reach,py+16*rnd(f+23)-8);c.stroke();
        }
      }
    }
  });
  const stands=[],dyes=[0x8bb7ac,0x94c0b5,0xbcd6ac,0xc4d9bf,0xe2cd8e];
  for(const d of [-1,1])for(let row=0;row<3;row++){
    const step=row?10:8;
    for(let i=-12;i*step<END+120;i++){
      const k=i*57+d*555+row*17,s=i*step+4*rnd(k+44);
      const lat=d*([18,33,51][row]+(row?17:8)*rnd(k+23));
      if(CROSSINGS.some(q=>Math.abs(s-q)<18&&Math.abs(lat)<38))continue;
      if(!row&&(
         STATIONS.some(st=>s>=platformEntry(st)-31&&s<=platformEnd(st)+31)||
         ZHAOPING_PASS!==null&&Math.abs(s-ZHAOPING_PASS)<116))continue;
      const gap=d>0?alishanView(s):0;
      const width=(row?25:14)+rnd(k+4)*6;
      const high=(row?19:7)*(1-.29*gap)*(.71+.59*rnd(k+32));
      // Sink the root skirt into the local slope. A smaller lower layer
      // allows glimpses across the valley without exposing the bare bank.
      const skirt=width*.53;
      stands.push({s,lat,terr:true,h:(high-skirt)/2,sx:width,sy:high+skirt,sz:width*.42,
        ry:d*1.57+.96*rnd(k+60)-.48,c:dyes[Math.floor(rnd(k+16)*5)]});
    }
  }
  const card=new T.PlaneGeometry(1,1,3,1),v=card.attributes.position;
  for(let i=0;i<v.count;i++)v.setZ(i,.21-1.27*v.getX(i)**2);
  card.computeVertexNormals();
  const leaves=new T.MeshLambertMaterial({map:needles,emissiveMap:needles,
    emissive:0x556771,side:T.DoubleSide,alphaTest:.41});
  batch(card,leaves,stands,590);

  // Retain the uphill cutting, then support the outside road edge over
  // the ravine. Reuse the masonry courses from the station plinths.
  for(const s of CROSSINGS){
    for(const d of [-1,1]){
      const q=s+d*3.87;
      for(let i=0;i<5;i++){
        const x=-(8.92+2.89*i),height=d>0?1.61:.42;
        box(q,x,height*.5-.11,2.96,height+.24,.48,0x787a69);
        box(q,x,height+.02,2.96,.126,.61,0xb6af96);
        plinths.push({s:q-.278,lat:x,h:height*.46,sx:2.92,sy:height,ry:0});
        if(d<0){
          box(q,x,.57,.19,.73,.2,0xdbdbbe);
          box(q,x,.86,.2,.11,.21,0xe9a627);
        }
      }
      for(let i=0;i<9;i++){
        const x=5.64+i*1.92,depth=.36-Math.min(terrainH(q,x+1.5),-.1);
        box(q,x,-depth*.5,1.97,depth,.42,0x787a69);
        for(let j=0;j<depth;j+=1.42){
          plinths.push({s:q+d*.282,lat:x,h:-j-.7,sx:1.94,sy:1.43,ry:d<0?0:Math.PI});
        }
        if(i%2===0)box(q,x-.84,-depth*.5,.23,depth,.72,0x838277);
        box(q,x,.144,1.98,.19,.61,0xa9ad9d);
        box(q,x,.54,.15,.92,.17,0x4c544f);
        box(q,x,.99,1.99,.13,.16,0x98a39f);
        box(q,x,.59,1.99,.11,.14,0x6f7f7d);
        if(i%2===0)box(q,x,1.14,.09,.18,.14,0xdbaf4c);
      }
    }
  }
}
