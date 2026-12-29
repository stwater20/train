'use strict';
/* 畫出整棟樓的樓層、陽台、冷氣機和夜間窗燈，避免重複使用單一大窗格。 */
function railFacade(T,tex,floors,office){
  function paint(ctx,w,h,night){
    const dx=w/6,dy=h/floors;
    const rect=(c,x,y,a,b)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b);};
    rect(night?'black':office?'#384e60':'#c1c3be',0,0,w,h);
    for(let i=0;i<floors;i++){
      const y=i*dy;
      for(let j=0;j<6;j++){
        const x=j*dx,n=(i+13)*57+j;
        const color=office?['#5b7686','#6c8c9c','#758895','#435e70']:['#385869','#344047','#6a8185','#516369'];
        const pad=office?1:dx*.105;
        const a=dx-2*pad;
        const b=dy*(office?.81:.6);
        if(night){
          if(rnd(n+7)>.68) rect(rnd(n)>.4?'#ffcc81':'#fff1be',x+pad,y+4,a,b);
          continue;
        }
        rect(color[Math.floor(rnd(n)*4)],x+pad,y+4,a,b);
        rect('#293540',x+pad,y+4,a,2);
        rect('#253442',x+dx*.48,y+4,2,b);
        rect('#eef8fc44',x+pad+2,y+6,a*.28,b*.66);
        if(rnd(n+5)>.48) rect('#cbc6a8af',x+pad,y+5,a,dy*(.1+rnd(n+1)*.4));
        if(!office){
          rect('#39474e',x,y+dy*.55,dx,1.7);
          for(let k=0;k<5;k++)rect('#697779',x+dx*k/5,y+dy*.55,1.7,dy*.21);
          rect('#f1eee0',x,y+dy*.76,dx,dy*.135);
          rect('#727879',x,y+dy*.895,dx,dy*.105);
          if(rnd(n+15)<.38){
            rect('#8e8f82',x+2,y+dy*.58,dx*.42,dy*.3);
            rect('#e7e4d3',x,y+dy*.55,dx*.42,dy*.29);
            ctx.fillStyle='#777d79';ctx.beginPath();ctx.arc(x+dx*.195,y+dy*.69,Math.min(dx*.14,dy*.101),0,7);ctx.fill();
          }
          if(i%3===2) rect('#27494c60',x,y,dx,dy*.12);
        }else{
          rect('#a0b4bb',x,y,1.7,dy);rect('#849da9',x,y+dy-1,dx,1.7);
        }
      }
    }
    if(!night){
      const g=ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#e1f6ff37');g.addColorStop(.46,'#59687900');g.addColorStop(1,'#172430ad');
      rect(g,0,0,w,h);
    }
  }
  const map=tex(320,640,(...args)=>paint(...args,false));
  const emissiveMap=tex(320,640,(...args)=>paint(...args,true));
  return new T.MeshLambertMaterial({map,emissiveMap});
}


// Locations are measured along the simulation centreline. Negative offsets face the left window.
function classicScenery({T,scene,tex,M,inst,ribbon,prints,BLOCK,valleyArt,tokyoArt,coastArt}){
  const city=tokyoArt||coastArt;
  const valley=ROUTE.key==='hualien', boxes=[],lights=[],trees=[],roofs=[],batches=[];
  const cube=new T.BoxGeometry(1,1,1), plain=new T.MeshLambertMaterial();
  const green=[0x325d42,0x49723b,0x6c8745,0x214f41,0x516f35];
  const box=(s,lat,h,sx,sy,sz,c,az=0,ax=0)=>boxes.push({s,lat,h,sx,sy,sz,c,az,ax});
  const lamp=(s,lat,h,sx,sy,sz,c)=>lights.push({s,lat,h,sx,sy,sz,c});
  const cover=(s,side)=>corridor[side<0?'left':'right'][clamp(Math.round(s/10),0,corridor.left.length-1)];
  const atStation=s=>STATIONS.some(st=>s>st.pos-PL+10&&s<st.pos+35);
  const crossing=s=>CROSSINGS.some(x=>Math.abs(s-x)<11);
  const bridges=[[2460,2540],[8770,9130],[9560,10000],[15710,15860]];
  const river=s=>valley&&(s>=16220||bridges.some(([a,b])=>s>=a&&s<=b));
  // The additional detail is only submitted to WebGL near the train.
  function batch(geometry,mat,list,range=760,cast=false){
    const chunks=new Map();
    for(const o of list){
      const start=Math.floor(o.s/320)*320;
      if(!chunks.has(start))chunks.set(start,[]);
      chunks.get(start).push(o);
    }
    for(const [start,items] of chunks){
      const mesh=inst(geometry,mat,items,{cast,receive:true,managed:true});
      batches.push({mesh,a:start-range,b:start+320+range});
    }
  }
  let last=-Infinity;
  function nearby(s){
    if(Math.abs(last-s)<12)return;
    for(const {mesh,a,b} of batches)mesh.visible=s>a&&s<b;
    last=s;
  }
  const facades=new Map();
  function facade(floors,glass=false){
    const key=floors+(glass?'g':'');
    if(!facades.has(key))facades.set(key,railFacade(T,tex,floors,glass));
    return facades.get(key);
  }
  function lighting(on){
    for(const mat of facades.values())mat.emissive.setHex(on?0xffe8b2:0);
  }
  function shrub(s,lat,base,r,h,k){
    if(valleyArt){valleyArt.shrub(s,lat,base,r,h,k);return;}
    trees.push({s,lat,h:base+h*.46,sx:r,sy:h*.64,sz:r*1.14,ry:k,c:green[Math.floor(rnd(k)*5)]});
  }
  function tree(s,x,y,h,k){
    if(valleyArt){valleyArt.tree(s,x,y,h,k);return;}
    if(city){city.tree(s,x,y,h,k,ROUTE.key==='chuo'&&s>4350&&s<6280&&rnd(k)>.2);return;}
    box(s,x,y+h*.3,.26,h*.61,.26,0x594937);
    for(let j=-1;j<=1;j++)shrub(s+j*h*.19,x+h*(rnd(k+j)-.5)*.28,y+h*.39,h*.31,h*(j?.44:.65),k+j);
  }
  // Quantised building plots share a small set of facade and roof materials.
  function town(){
    const groups=new Map();
    for(const [s,offset,height,size] of corridor.lots){
      const side=Math.sign(offset),d=Math.abs(offset),k=s*673+offset;
      if((river(s)&&s<16220)||AL||crossing(s)&&d<52)continue;
      if(PINGXI&&valleyArt?.blocked(s,offset))continue;
      if(AP&&(s>4420||(s<530&&offset<0&&d>150)||(s<1800&&side>0&&d<72)))continue;
      if(KY&&(s>718&&s<1200||s>2300&&s<2580||side>0&&s>1310&&s<2020&&d>90))continue;
      if(HANEDA&&airportTunnel(s)||BULLET&&offset>0&&d<42||HANEDA&&s<320&&d<30)continue;
      if(ROUTE.key==='keikyu'&&(s>1420&&s<1460||s>3500&&s<3560||d<25&&s>515&&s<870))continue;
      if(coastArt?.blocked(s,offset))continue;
      if(JP&&((side<0&&s>480&&s<900&&d>48)||(side<0&&s>1460&&s<2640&&d>35)||s>3070&&d<18))continue;
      if(TS&&side<0&&s>2820&&d>(s>3100?12:55))continue;
      if(valley&&s>8750&&s<15100&&side<0&&d>=64&&d<96)continue;
      if(tokyoArt){
        if(ROUTE.key==='chuo'&&((offset>0&&((s>1980&&s<3620&&d<62)||(s>4340&&s<6290&&d<88)))||
          s>2170&&side<0&&d<39))continue;
        if(ROUTE.key==='yamanote'&&(side>0&&d<40||side<0&&((s>1540&&s<2140)||(s>3400&&s<5200))&&d<46))continue;
        if(BULLET&&side<0&&s>2050&&s<3540&&d<44)continue;
      }
      const width=PINGXI?clamp(size*.62,5.2,9.5):clamp(size*(BULLET?1.32:KY||KK?1.14:.92),6,BULLET?42:21);
      const depth=Math.min(width+2,BULLET?30:PINGXI?9.5:JP||KK?11:17);
      if(tokyoArt?.reserved(s,offset,width,depth))continue;
      if(KY&&s<3020&&Math.abs(offset+49)<12+width/2)continue;
      if(AP&&s<1750&&Math.abs(offset-freeway(s))<13+width/2)continue;
      if(d-width*.5<(atStation(s)?19:PINGXI?8.5:side>0&&ROUTE.double?10:6))continue;
      if(BULLET&&side<0&&d-width*.5<15||TS&&side>0&&d<27)continue;
      const x=offset, sink=PINGXI?3:0, ground=PINGXI?(valleyArt?.groundAt(s,x)??0)-.2:valley&&s>=16220?-7:HANEDA?-12-elevAt(s):KK?-8-elevAt(s):KY?-12:AP?api.groundAt(x,s):0;
      tokyoArt?.parcel(s,x,ground,width,depth,k);
      const h=Math.max(3.6,city?city.heightAt(s,x,height):PINGXI?3.7+rnd(k+17)*(s>11150&&s<11520?6.6:3.2):height),top=ground+h;
      const glass=height>32&&(KK||AP||KY)&&rnd(k)>.36;
      const floors=h<7?2:h<13?3:h<22?5:h<37?9:h<62?15:24;
      const mat=city?city.facades[h>19?1:0]:facade(floors,glass);
      if(!groups.has(mat))groups.set(mat,[]);
      const tint=[0xfff4da,0xe3d1bd,0xd9e4e4,0xc7c1b4,0xe6dacd,0xf3f1e8,0xa8bfc5][Math.floor(rnd(k+2)*7)];
      groups.get(mat).push({s,lat:x,h:ground+(h-sink)/2,sx:width,sy:h+sink,sz:depth,c:glass?0xcce2f1:tint});
      // Pavement and retaining walls keep urban lots out of the grass.
      if((d<140||h>15)&&!PINGXI)box(s,x,ground+.066,width+2.5,.18,depth+2.6,0x686b65);
      if(h<10&&(JP||KK||valley||PINGXI)&&rnd(k+85)>(valley?.78:PINGXI?.3:tokyoArt ? .48 : .25)){
        roofs.push({s,lat:x,h:top+.78,sx:width+.8,sy:1.6,sz:depth+.8,c:valley||PINGXI?rnd(k)>.5?0x794138:0x355b66:tokyoArt?[0x44596c,0x924f3f,0x2a525a,0x51536c][Math.floor(rnd(k+31)*4)]:0x303947});
        if(d<36){
          box(s,x-side*(width*.5+.54),ground+2.5,1.22,.15,depth*.88,rnd(k)>.7?0x913f30:0x264e50);
          box(s,x-side*(width*.5+.13),ground+1,.36,2,1.33,0x4b3731);
          box(s,x-side*(width*.5+1.4),ground+.44,.3,.88,depth*.7,0x746f60);
        }
      }else{
        box(s,x,top+.15,width+.48,.34,depth+.48,0x828789);
        box(s,x,top+1,width*.41,1.9,depth*.41,0x919796);
        if(h<=14&&d<90){
          const waterTank=valley||TS||AP;
          if(waterTank){
            box(s+1,x+width*.22,top+1.2,1.67,1.73,1.63,0x929794);
            box(s+1,x+width*.22,top+2.09,1.72,.13,1.68,0xa3aeae);
          }
          box(s,x-side*(width/2+.41),ground+2.94,1.16,.22,depth*.85,rnd(k+91)>.5?0x315763:0xa74f3a);
        }
        if(h>14&&!city){
          box(s,x-side*width*.48,ground+h*.5,width*.08,h,depth*.21,glass?0x293f52:0x72665a);
          if(d<85)for(let j=1;j<floors;j++)box(s,x-side*width*.52,ground+j*h/floors,1.26,.21,depth*.91,0xa9a596);
        }
        if(h>45)lamp(s,x,top+2.17,.42,.42,.42,0xff493c);
      }
    }
    // The second band supplies the skyline. Reject lots that would project back into a bend.
    const skyline=[];
    for(const [s,x,h,w] of corridor.far||[]){
      if(AP&&s>4400||JP&&x<0||TS&&x<0&&s>2680||x*kAt(s)>.85)continue;
      const f=fr(s),px=f.x+x*f.rx,pz=f.z+x*f.rz;
      let clear=true;
      for(let d=0;d<END;d+=65){
        const p=fr(d);
        if((p.x-px)**2+(p.z-pz)**2<180**2){clear=false;break;}
      }
      if(!clear)continue;
      const base=KK?-8-elevAt(s):KY?-12:AP?api.groundAt(x,s):0;
      if(coastArt?.blocked(s,x))continue;
      const towerHeight=city?city.heightAt(s,x,h):h;
      skyline.push({s,lat:x,h:base+towerHeight*.5-1.5,sx:Math.max(14,w),sz:Math.max(14,w),sy:towerHeight+3,c:0xbac8cb});
    }
    if(skyline.length)batch(cube,city?.facades[1]||facade(12),skyline,1800);
    for(const [mat,items] of groups)batch(cube,mat,items,1050,true);
  }
  function homes(list){
    const shopSigns=['鮮魚','珈琲','和菓子','食堂','そば','生花','茶舗'];
    const signs=new Map();
    for(const {s,lat,h,sx,sz,sy} of list){
      const x=lat-Math.sign(lat)*(sx*.5+.42);
      box(s,x,h+2.72,1.13,.23,sz*.98,rnd(s)>.5?0x254443:0x7b3127);
      for(const j of [-1,1])box(s+j*sz*.43,x,h+1.32,.16,2.65,.16,0x523526);
      if(valleyArt&&Math.abs(lat)<95){
        const sign=Math.sign(lat),k=Math.floor(s*12+lat);
        // 稻田墊高後，農舍前也要有高過田面的基座和晒穀埕。
        if(valley&&Math.abs(lat)>20&&cover(s,sign)!=='B'){
          const front=lat-sign*(sx*.5+3.4),edge=s-sz*.5-1.95;
          box(s-.25,lat-sign*1.05,h+.26,sx+4.8,.64,sz+3.64,0x776f5b);
          box(s-.25,lat-sign*1.05,h+.59,sx+4.75,.085,sz+3.58,0xbdb6a3);
          box(edge,lat-sign*1.14,h+.74,sx+4.48,.28,.27,0x827f72);
          for(const j of [-1,1]){
            const z=s+j*(sz*.25+1);
            box(z,front,h+.79,.21,.34,sz*.5,0x6b736c);
            shrub(z,front-sign*.45,h,.9+rnd(k+j),1.14+rnd(k+j+14)*.76,k+j);
          }
          shrub(edge-1.4,lat+sign*(sx*.42),h,2.7,1.34,k+2);
        }else box(s,lat,h+.28,sx+1.07,.56,sz+.85,0x797c74);
        box(s,lat,h+sy-.04,sx+.9,.22,sz+.61,0x47595e);
        box(s,lat,h+sy+1.38,.39,.21,sz+.81,0x53686c);
        if(Math.abs(lat)>18){
          shrub(s+sz*.45,x-sign*1.9,h,1.7,1.5,k);
          if(rnd(k)>.37)tree(s-sz*.83,lat+sign*1.25,h,4.5+rnd(k+3)*4,k+2);
          if(rnd(k+9)>.45){
            box(s,x-1.4*sign,h+.45,.18,.9,sz+1.23,0x827d6d);
            box(s,x-1.4*sign,h+.95,.24,.1,sz+1.3,0xbdb6a0);
          }
        }
      }
      if(!JP&&!KK)continue;
      const side=Math.sign(lat),seed=Math.round(s*3+lat),paint=[0x254443,0x903828,0x354356,0x473126][Math.floor(rnd(seed)*4)];
      coastArt?.shop(s,x,h,sz,side,seed);
      for(let i=0;i<8;i++){
        const z=s+(i-3.5)*sz*.102;
        box(z,x+side*.22,h+1.52,.16,2.42,sz*.101,i%3===0?0x49392e:0x1f3035);
        if(rnd(seed+1)<.6)box(z,x-side*.51,h+2.49,.1,.57,sz*.098,paint);
      }
      box(s,x,h+sy-.08,1.28,.21,sz+.55,0x334048);
      // In Koshigoe the fascia sits on the 3.35 m posts regardless of roof height.
      const shopStreet=JP&&ROUTE.street&&s>=ROUTE.street.s&&s<ROUTE.street.e;
      box(s,x,h+(shopStreet?3.35:sy*.58),.95,.17,sz*.88,0x4c473d);
      for(const dz of [-3,3])box(s+dz,x,h+1.68,.17,3.35,.17,0x5d493d);
      if(rnd(seed+3)<.43){
        const name=shopSigns[Math.floor(rnd(seed+5)*shopSigns.length)];
        if(!signs.has(name)){
          const map=tex(160,384,ctx=>{
            ctx.fillStyle='#faf2dc';ctx.fillRect(0,0,160,384);
            ctx.fillStyle='#712a1b';ctx.font='800 106px serif';ctx.textAlign='center';ctx.textBaseline='middle';
            [...name].forEach((ch,i)=>ctx.fillText(ch,80,192+(i-(name.length-1)/2)*114));
          });
          signs.set(name,new T.MeshBasicMaterial({map}));
        }
        box(s-2.87,x-side*.43,h+4.18,.87,1.93,.14,paint);
        const sign=new T.Mesh(new T.PlaneGeometry(.76,1.81),signs.get(name));
        place(sign,s-2.95,x-side*.43,h+4.18);scene.add(sign);
      }
    }
  }
  function cedars(list,trunks){
    // The trunk and its foliage must enter the visible window together.
    const bark=tex(192,384,(x,w,h)=>{
      x.fillStyle='#674d38';x.fillRect(0,0,w,h);
      for(let i=0;i<920;i++){
        const a=w*rnd(i),b=h*rnd(31*i);
        x.strokeStyle=['#251d1b50','#c597625a','#39312b82','#7059398c'][i%4];
        x.lineWidth=1+4*rnd(i+11);x.beginPath();x.moveTo(a,b);
        x.quadraticCurveTo(a+6*rnd(i+8)-3,b-29,a+3*rnd(i-5)-2,b-65*rnd(i+83));x.stroke();
      }
      const moss=x.createLinearGradient(0,h,0,0);
      moss.addColorStop(0,'#444a25ee');moss.addColorStop(.28,'#45392245');moss.addColorStop(.8,'#23151117');
      x.fillStyle=moss;x.fillRect(0,0,w,h);
    });
    const needles=tex(384,768,x=>{
      x.strokeStyle='#3a392b';x.lineWidth=8;
      x.beginPath();x.moveTo(192,16);x.lineTo(192,767);x.stroke();
      x.lineCap='round';
      // Rows of drooping branches. Tips catch the light, the inner crown stays blue.
      const shades=['#1c3833','#28493c','#385e44','#4c7346','#628451','#88a854','#c4c177'];
      for(let j=0;j<152;j++){
        const t=1-j/152,side=j%2?1:-1,b=8+t*652;
        const reach=side*(10+160*Math.pow(t,.67))*(.46+.54*rnd(j+88));
        const dy=9+Math.abs(reach)*(.16+rnd(j+946)*.29);
        for(let n=0;n<82;n++){
          const u=n/82,z=j*82+n,dx=side*(4+19*rnd(z+158));
          const w=192+reach*u,h=b+dy*u+Math.sin(u*Math.PI)*t*28;
          const light=Math.floor(clamp(2.5*u+2*(1-t)+rnd(z+15)*2.4-.7,0,6));
          x.strokeStyle=shades[light];x.lineWidth=2+4*rnd(z);
          x.beginPath();x.moveTo(w,h);x.lineTo(w+dx,h+(rnd(z+9)*32-7)*(1.35-u));x.stroke();
          x.strokeStyle=shades[Math.min(6,light+1)];x.lineWidth=1.5;
          x.beginPath();x.moveTo(w,h);x.lineTo(w+dx*.66,h-3-rnd(z+1)*8);x.stroke();
        }
      }
    });
    const g=M.canopy.clone(),p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)/2.31+.5);
    const m=new T.MeshLambertMaterial({map:needles,alphaTest:.31,emissive:0x101912});
    batch(g,m,list,690,true);
    const stem=new T.CylinderGeometry(.72,1.25,1,7).translate(0,.5,0);
    batch(stem,new T.MeshLambertMaterial({map:bark}),trunks,690,true);
  }
  function pines(list){
    for(const o of list){
      for(let j=-1;j<=1;j++){
        shrub(o.s+j*1.5,o.lat+j*.86,o.h-.85+Math.cos(j*2),2.6,1.36,o.s+j);
        box(o.s+j*.74,o.lat+j*.4,o.h-1.45,.2,2.2,.2,0x493220,-j*.45,-j*.8);
      }
    }
  }

  // Reuse the existing platform UVs and one set of finishes per route.
  let apron,fascia;
  function japanMaterials(tone){
    const band='#'+tone.toString(16).padStart(6,'0');
    const draw=c=>(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const grit=(ctx,w,h,count)=>{
      const rect=draw(ctx);
      for(let i=0;i<count;i++)rect(i%2?'#ece3cd2f':'#10172821',rnd(i*3)*w,rnd(i*3+1)*h,rnd(i*3+2)*3+1,1.5);
    };
    // Grout and bevels share the paving mipmap.
    M.tile.map=tex(512,512,(c,w,h)=>{
      const rect=draw(c);
      rect('#595f62',0,0,w,h);
      const shades=JP?['#ae9e89','#a49887','#abaab0','#bbb3a0']:['#a1a3a2','#a4a6a4','#a9aaa6','#939a9d'];
      for(let i=0;i<4;i++)for(let j=0;j<8;j++){
        const x=i*128,y=j*64;
        rect(shades[Math.floor(rnd(173+i*43+j)*4)],x+1,y+1,126,62);
        rect('#ebe8dd88',x+1,y+1,126,1.5);
        rect('#31394065',x+1,y+62,126,1);
      }
      grit(c,w,h,9900);
    },true);
    M.tact.map=tex(128,128,(c,w,h)=>{
      const rect=draw(c);
      rect('#946b32',0,0,w,h);rect('#ffc842',2,2,124,124);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const x=16+i*32,y=16+j*32;
        for(const [offset,col] of [[3,'#a4731a'],[-1,'#ffeb91'],[1,'#efac25']]){
          c.fillStyle=col;c.beginPath();c.arc(x,y+offset,8,0,Math.PI*2);c.fill();
        }
      }
    },true);
    const ceiling=tex(256,256,(c,w,h)=>{
      const rect=draw(c);
      rect(JP?'#955332':'#aeb8b9',0,0,w,h);
      for(let x=0;x<w;x+=32){
        rect(JP?'#68381f':'#616f7b',x,0,5,h);
        rect(JP?'#d19963':'#dce0db',x+5,0,2,h);
      }
      rect('#0e232f59',0,h-6,w,6);
      grit(c,w,h,1130);
    },true);
    M.roof.map=ceiling;
    M.roof.color.setHex(0xd9e0dc);
    M.roof.emissiveMap=ceiling;
    M.roof.emissive.setHex(0x6c7276);
    const trim=tex(256,512,(c,w,h)=>{
      // U rises from the concrete skirt to the cap, then crosses the platform lip.
      const rect=draw(c);
      rect('#717578',0,0,w,h);
      const u=x=>Math.round(x*w/(PT+.5));
      const bar=(from,to,color)=>rect(color,u(from),0,u(to)-u(from),h);
      bar(0,.33,'#44494e');bar(.31,.36,'#899093');
      bar(.38,1.31,'#484f55');bar(.41,1.18,'#262f37');
      for(const y of [0,h/2]){
        rect('#818787',u(.27),y,u(.88),39);
        rect('#555e62',u(.32),y+7,u(.87),9);
      }
      for(const x of [.69,.79,.9]){
        bar(x,x+.035,'#161b1e');bar(x+.035,x+.058,'#747977');
      }
      bar(1.2,1.32,'#20232b');bar(1.33,1.39,'#a9a8a1');
      bar(1.43,1.47,'#424d50');bar(1.47,1.55,band);
      bar(1.56,1.69,'#e6e4d9');bar(1.68,1.81,'#fffbe8');
      bar(1.81,1.84,'#434950');bar(1.84,PT+.5,'#898986');
      for(let i=0;i<5;i++)bar(1.87+.046*i,1.889+.046*i,'#585858');
      for(let j=0;j<4;j++){
        rect('#373e42',u(1.32),128*j,110,3);
        rect('#edead8',u(1.32),128*j+3,110,1.5);
      }
      grit(c,w,h,4900);
    },true);
    apron=new T.MeshLambertMaterial({map:trim,emissive:0x39383a,emissiveMap:trim});
    fascia=new T.MeshLambertMaterial({color:tone});
  }

  // Route-colour bands, overhead name boards and platform furniture share the
  // existing canopy post spacing. Only use a station number where one is supplied.
  function japaneseStop(st,tone,frame,island){
    if(!apron)japanMaterials(tone);
    const side=island?1:-1,mid=island?(LOOP_LAT+ISL_W)/2:-5.6;
    const from=platformEntry(st),to=platformEnd(st);
    const edge=(base,d)=>{
      const rim=base+d*1.738;
      ribbon(from,to,2,[[rim,.02],[rim,PT+.013],[rim+d*.509,PT+.013]],apron,{u:1/(PT+.502),v:.5});
    };
    edge(0,side);
    if(island)edge(mid*2,-1);
    else if(ROUTE.double&&!st.overtake)edge(LOOP_LAT,1);
    const band='#'+tone.toString(16).padStart(6,'0');
    const ink=JP?'#17382d':'#102335', lettering=JP?'#f5f2d9':'#fcfcf5';
    const font='"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif';
    const name=tex(768,192,(c,w,h)=>{
      const offset=st.no?154:0;
      c.fillStyle=lettering;c.fillRect(0,0,w,h);
      c.fillStyle=band;c.fillRect(0,h-22,w,22);
      c.fillStyle=JP?'#d4b159':'#232c37';c.fillRect(0,h-27,w,5);
      c.textAlign='center';c.textBaseline='middle';
      if(st.no){
        c.strokeStyle=band;c.lineWidth=11;
        c.beginPath();c.arc(86,81,61,0,Math.PI*2);c.stroke();
        c.fillStyle=ink;c.font='800 40px '+font;c.fillText(st.no,86,82,103);
      }
      c.fillStyle=ink;c.font='700 88px '+font;
      c.fillText(st.ja||st.name,(offset+w)/2,56,w-offset-46);
      c.font='600 38px '+font;c.fillText(st.en,(offset+w)/2,132,w-offset-46);
    });
    const boards=[];
    const suspend=(s,x,yaw=0)=>{
      const h=PT+(island?2.80:2.69),w=3.08;
      const dx=Math.cos(yaw),dz=Math.sin(yaw);
      box(s,x,h,dx*w+dz*.13,.84,dx*.13+dz*w,frame);
      const outward=yaw?-side:1;
      boards.push({s:s-dx*.073,lat:x+outward*dz*.073,h,sx:w-.075,sy:.75,ry:outward*yaw});
      for(const d of [-1,1])box(s+d*dz*1.1,x+d*dx*1.1,h+.63,.058,island?.6:.47,.056,frame);
    };
    const canopy=st.pos-(PL-45),last=st.pos-10;
    const eave=island?3.55:3.42,far=ROUTE.double&&!island&&!st.overtake;
    // Match the compact group above the exit opening to the existing stair head.
    if(island){
      const center=st.pos-PL*.52;
      for(const d of [-1,1]){
        box(center,mid+d*1.656,PT+1.14,.09,.13,18.08,tone);
        box(center,mid+d*1.656,PT+2.16,.11,.095,18.08,frame);
        for(let p=-9;p<=9;p+=3)box(center+p,mid+d*1.656,PT+1.68,.085,.93,.094,frame);
      }
      box(center,mid,PT+.18,3.3,.28,18.13,frame);
      for(const x of [mid-.59,mid+.59])box(center+9.2,x,PT+3.34,.045,.79,.045,frame);
    }
    // Wrap the original columns in a square painted base and mount crossbeams.
    const metal=JP?0x735038:0x77888f;
    for(let s=canopy+4;s<=st.pos-14;s+=island?10:12){
      if(island&&Math.abs(s-(st.pos-PL*.52))<9)continue;
      const height=island?3.86:3.41;
      box(s,mid,PT+height/2,.31,height,.31,metal);
      box(s,mid,PT+.24,.42,.48,.42,frame);
      box(s,mid,PT+1.52,.33,.38,.33,tone);
      box(s,mid,PT+1.74,.34,.047,.34,0xeeeadd);
      box(s,mid,PT+eave-.23,island?8.7:6.28,.16,.19,metal);
      for(const d of [-1,1])box(s,mid+d*.69,PT+eave-.62,1.66,.13,.18,metal,d*.49);
    }
    for(const x of island?[2.18,mid*2-2.18]:far?[-2.28,LOOP_LAT+2.28]:[-2.28]){
      ribbon(canopy,last,2,[[x,PT+eave-.09],[x,PT+eave+.12]],fascia);
    }
    // Suspended strip lights along both platform edges.
    for(let s=canopy+1.8;s<last-1.7;s+=5){
      for(const x of island?[3.68,mid*2-3.68]:far?[-3.89,LOOP_LAT+3.89]:[-3.89]){
        box(s,x,PT+eave-.025,.076,.28,2.44,metal);
        box(s,x,PT+eave-.21,.24,.11,3.1,frame);
        lamp(s,x,PT+eave-.274,.163,.044,2.94,JP?0xffe3a7:0xe5f5ff);
      }
    }
    suspend(st.pos-25,side*(island?4.3:4.02),Math.PI/2);
    if(PL>115){
      const entrance=canopy+11;
      suspend(entrance,side*3.92);
      if(far)suspend(entrance,LOOP_LAT+4.05);
      if(island&&PL>190)suspend(canopy+38,4.3,Math.PI/2);
    }
    if(far)suspend(st.pos+15,LOOP_LAT+4.36);
    const sign=new T.MeshBasicMaterial({map:name,toneMapped:false});
    batch(new T.PlaneGeometry(1,1),sign,boards,370);
    if(!island){
      for(const x of far?[-8.78,LOOP_LAT+8.78]:[-8.78]){
        const dark=JP?0x295444:0x647981;
        for(let s=from+1.5;s<to;s+=3){
          if(JP&&st.pos!==2000&&Math.abs(s-(st.pos-PL*.44))<6)continue;
          box(s,x,PT+.57,.085,1.16,.093,dark);
          for(const y of [.16,.65,1.1])box(s,x,PT+y,.066,.063,3.07,dark);
        }
      }
    }
  }

  // Keep station furniture on the existing deck and outside the door and signal clearance.
  function platform(st,index){
    if(SHENAO||SOUTH_LINK||(PINGXI&&valleyArt&&index>=STATIONS.length-2))return;
    const island=st.plat==='I',side=island?1:-1;
    const tone=JR_CITY?parseInt(ROUTE.color.slice(1),16):AL?0x663a25:JP?0x1a4938:TS?0x9f1726:AP?0x683d86:KY?0x9a2440:BULLET?0x154e88:KK?0x9b1c1d:0x205467;
    const frame=AL?0x4a2919:JP?0x2e423d:0x344451;
    const japan=!BLOCK&&(JP||ROUTE.jpSign);
    if(japan)japaneseStop(st,tone,frame,island);
    const roof=PT+(island?3.55:3.32);
    const span=island?8.8:AP&&index===4?3.8:6.4;
    const x=side*(2.25+span/2),a=st.pos-10,b=st.pos+21;
    const strip=(lat,y,w,h,c)=>box((a+b)/2,lat,y,w,h,b-a,c);
    strip(x,roof+.12,span,.26,frame);
    strip(side*2.27,roof+.09,.16,.36,tone);
    const n=AL||JP?18:10;
    for(let i=0;i<n;i++)strip(side*(2.25+(i+.5)*span/n),roof-.04,span/n*.91,.105,
      AL||JP?(i%4===0?0xb5754b:0x895033):i%4===0?0x71818a:0xadb5b4);
    for(const dx of [-1,1])lamp((a+b)/2,x+dx*span*.36,roof-.145,.15,.064,b-a,AL||JP?0xffdea1:0xedfbff);
    for(const z of [-6,5,17]){
      const s=st.pos+z;
      box(s,x,PT+1.62,.32,3.24,.39,frame);
      box(s,x,PT+.2,.48,.4,.53,0x798081);
      box(s,x,PT+1.75,.34,.29,.41,tone);
      box(s,x,roof-.25,span-.13,.22,.32,frame);
      for(const dx of [-1,1])box(s,x+dx*.67,roof-.62,1.62,.17,.25,frame,dx*.53);
    }
    // Keep the tactile strip and the sightline between the cab and the stop board clear.
    const wood = AL || JP, shade = [0x546e77,0x516875,0x6c8186][index%3];
    const seat = wood ? 0xb67a43 : tone;
    const seating = (s,lat,facing) => {
      for (const z of [-.78,.78]) {
        box(s+z,lat,PT+.21,.12,.42,.12,frame);
        box(s+z,lat,PT+.04,.5,.08,.2,frame);
      }
      box(s,lat,PT+.37,.23,.12,2.34,frame);
      for (const z of [-.9,-.3,.3,.9]) {
        box(s+z,lat,PT+.48,.5,.1,.56,seat);
        box(s+z,lat-facing*.24,PT+.72,.09,.48,.56,seat,facing*.14);
        box(s+z,lat-facing*.225,PT+.93,.1,.04,.55,wood?0xe7bd89:0xb9c9cd);
      }
      for (const z of [-1.16,0,1.16]) {
        box(s+z,lat+.09*facing,PT+.56,.045,.26,.05,shade);
        box(s+z,lat,PT+.69,.42,.045,.05,shade);
      }
    };
    seating(st.pos+7.6,x+side*.5,-side);
    if (!island) {
      // End fence, inset in the concrete edge. The open middle keeps the tracks in view.
      const fence = (l,r,z) => {
        for(const y of [.22,.63,1.08]) box(z,(l+r)/2,PT+y,r-l,.055,.065,frame);
        for(let i=0;i<=5;i++)box(z,l+(r-l)*i/5,PT+.54,.075,1.08,.075,frame);
        for(const lat of [l,r]) {
          box(z,lat,PT+.91,.085,.16,.085,0xffbc38);
          lamp(z,lat,PT+1.115,.09,.045,.09,0xfbd07b);
        }
      };
      const steps=JP&&coastArt&&st.pos===2000;
      fence(steps?-6.44:-8.8,-2.36,st.pos+24.5);
      if (ROUTE.double&&!st.overtake) {
        seating(st.pos+10,LOOP_LAT+5.85,-1);
        fence(LOOP_LAT+2.36,LOOP_LAT+8.8,st.pos+24.5);
      }
    }
    // Riveted edge beams, gutter and illuminated service-line band.
    strip(side*2.29,roof-.12,.095,.085,frame);
    strip(side*2.27,roof+.27,.16,.055,0xb5c0c1);
    for (const z of [0,12]) {
      box(st.pos+z,x,roof-.21,span-.12,.13,.18,frame);
      box(st.pos+z,x+side*.82,roof-.31,.22,.085,.48,0xb0bcbf);
    }
    if (valley || wood) {
      const lat=x+side*.35;
      for(const z of [14.65,19.4]) {
        box(st.pos+z,lat,PT+.28,.76,.56,1.65,wood?0x72472e:0x919b9c);
        box(st.pos+z,lat,PT+.55,.82,.085,1.72,0xccb493);
        for(let k=0;k<6;k++){
          const h=.25+.17*rnd(k+index);
          box(st.pos+z-.65+k*.26,lat,PT+.57+h/2,.64,h,.32,green[(k+index)%5]);
        }
      }
    }
    // Local tourism display at the departure end, using the same art as the side poster.
    const group=new T.Group(),w=island?4.4:3.6,h=w/2.4;
    function part(geo,mat,px,py,pz){
      const o=new T.Mesh(geo,mat);o.position.set(px,py,pz);group.add(o);
    }
    part(new T.BoxGeometry(w+.13,h+.13,.18),M.dark,0,1.53,0);
    part(new T.PlaneGeometry(w,h),prints(st,index),0,1.53,.097);
    for(const dx of [-1,1])part(new T.BoxGeometry(.09,.9,.12),M.post,dx*w*.36,.45,0);
    place(group,st.pos+11.8,side*(island?5.5:4.64),PT,-side*.32);
    scene.add(group);
    if(japan&&island){
      const end=st.pos+24.4;
      for(const y of [.2,.68,1.13])box(end,x,PT+y,8.7,.064,.076,frame);
      for(let i=-3;i<=3;i++)box(end,x+i*1.44,PT+.56,.073,1.13,.078,frame);
    }
    if(!island&&ROUTE.double&&!st.overtake){
      const xx=LOOP_LAT+5.5;
      strip(xx,roof+.16,span,.29,frame);
      strip(xx-span/2,roof+.09,.15,.42,tone);
      for(let s=st.pos-PL+51;s<b;s+=11){
        box(s,xx,PT+1.7,.31,3.44,.35,frame);
        box(s,xx,roof-.2,span-.07,.29,.35,frame);
        box(s,xx,PT+1.68,.34,.25,.37,tone);
      }
      lamp((a+b)/2,xx-span*.35,roof-.05,.16,.08,b-a,0xfff4cd);
    }
  }
  function valleyLine(){
    if(valleyArt){
      valleyArt.station(box,lamp);
      valleyArt.viaduct(box,lamp);
    }
    // 吉安溪、木瓜溪避溢橋、木瓜溪主橋、荖溪。
    const water=new T.MeshPhongMaterial({color:0x387f91,shininess:39});
    const gravel=new T.MeshLambertMaterial({color:0x978e78});
    function simpleBed(a,b){
      ribbon(a,b,5,[[-345,-6.8],[345,-6.8]],gravel);
      // Gravel bars separate the shallow, braided channels.
      for(const [start,end] of [[.11,.21],[.46,.74],[.81,.86]]){
        const strip=ribbon(a+start*(b-a),a+end*(b-a),4,Array.from({length:51},(_,i)=>[13*i-325,-6.65]),water);
        const pos=strip.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          const wave=Math.sin((pos.getX(i)+pos.getZ(i)*.2)*.037)*(b-a)*.052;
          pos.setZ(i,pos.getZ(i)+wave);
        }
        strip.geometry.computeVertexNormals();
      }
      for(let i=0;i<240;i++){
        const s=a+4+rnd(a+i)*(b-a-8),lat=(rnd(i*3)-.5)*410;
        box(s,lat,-6.69,.8+rnd(i)*5,.24,1+rnd(i+35)*2,0xb3ae9b);
      }
    }
    for(const [a,b] of bridges){
      if(valleyArt)valleyArt.riverbed(a,b);else simpleBed(a,b);
      // Drift lines and reeds at both margins, clear of the maintenance walk.
      for(const bank of [a-4,b+4])for(let x=-245;x<=245;x+=4){
        if(Math.abs(x)<9||Math.abs(x+80)<10)continue;
        const k=bank+x;
        shrub(bank+rnd(k)*4-2,x,-.35,2.8+rnd(k+1)*2,1.6+rnd(k+5)*3,k);
        if(rnd(k+18)>.57)tree(bank,x,0,3+rnd(k)*7,k);
      }
      for(const side of [-1,1]){
        ribbon(a,b,4,[[side*1.65,.13],[side*2.52,.13],[side*2.52,.4],[side*1.65,.4]],M.concrete);
        for(const h of [.62,1.04,1.46])ribbon(a,b,4,[[side*2.37,h],[side*2.37,h+.085]],M.post);
        for(let s=a;s<=b;s+=2.5)box(s,side*2.37,.97,.09,1.21,.095,0x445357);
      }
    }
    // The highway runs alongside the railway on the east side of the Mugua.
    for(const [a,b] of bridges.slice(1,3)){
      box((a+b)/2,-80,-.72,12,1.4,b-a,0x858886);
      for(const x of [-86,-74])box((a+b)/2,x,.54,.26,1.08,b-a,0xb6b5aa);
      for(let s=a+9;s<b;s+=26)box(s,-80,-4.2,6.4,6,2.1,0x767a76);
    }
    // Shoufeng viaduct and the canopies of the two larger stations.
    const shoufeng=STATIONS[4].pos;
    for(const side of [-1,1]){
      // Keep the platform edge clear when running through to Fengtian.
      const walls=side>0?[[16220,END+200]]:[[16220,shoufeng-PL]];
      if(side<0&&END>shoufeng)walls.push([shoufeng+56,END-PL]);
      for(const [a,b] of walls)ribbon(a,b,6,[[side*2.6,0],[side*2.76,0],[side*2.76,1.18],[side*2.6,1.18]],M.concrete);
      for(let s=16224;s<END-PL;s+=4){
        if(s>shoufeng-PL&&s<shoufeng+56)continue;
        box(s,side*2.64,.57,.06,1.12,.13,0x778686);
      }
    }
    for(const [station,width] of [[0,34],[shoufeng,20]]){
      for(let s=station-174;s<=station+42;s+=12){
        const rise=station===0?Math.sin((s+174)*.055)*.75:0;
        box(s,0,10+rise,width,.32,12.2,station?0xbabebe:0xe1ded3);
        box(s,0,9.55+rise,width,.6,.26,0x58646a);
        for(const side of [-1,1]){
          box(s,side*8,5, .42,10+rise,.5,0xbcc5c6);
          lamp(s,side*5,9.3+rise,.15,.09,10,0xffefcd);
        }
      }
    }
    // Low concrete road overpass near Pinghe, above the contact wire.
    box(15635,0,8.3,130,1.05,13,0x909596);
    for(const x of [-45,-18,18,45])box(15635,x,4,2,8,9,0xa5a8a8);
    for(const z of [-6,6])box(15635+z,0,9.32,130,1,.28,0xbbbdbb);
    // Shelter belts at field edges, set back from the open floodplain.
    for(const [a,b] of [[4200,6250],[6450,7770],[10100,11500],[12900,15000]]){
      for(let s=a;s<b;s+=32)for(const side of [-1,1]){
        if(crossing(s)||cover(s,side)==='B')continue;
        const x=side*(110+Math.sin(s*.008)*15);
        for(let i=0;i<5;i++)tree(s+6*i,x+rnd(i+s)*5,0,6+rnd(i+s+1)*7,s+i);
      }
    }
    const crop=valleyArt?null:new T.MeshLambertMaterial({map:tex(256,256,(ctx,w,h)=>{
      ctx.fillStyle='#899541';ctx.fillRect(0,0,w,h);
      for(let j=0;j<32;j++)for(let i=0;i<32;i++){
        ctx.fillStyle=['#b4bd51','#c6b94b','#8d9e37','#788f35'][Math.floor(rnd(i+j*44)*4)];
        ctx.fillRect(i*8,j*8,6,7);
      }
    },'tile')});
    for(let s=0;s<END;s+=32)for(const side of [-1,1]){
      if(river(s)||river(s+32)||crossing(s)||crossing(s+32))continue;
      const land=cover(s,side);
      if(land==='f'||(land==='-'&&s>3600)){
        if(valleyArt){valleyArt.paddy(s,side);continue;}
        const x=side<0?-29:46;
        const hue=[0x879844,0xa9ae54,0x6a883c,0x709691][Math.floor(rnd(s+side)*4)];
        box(s+16,side*74,.03,54,.06,31,hue);
        ribbon(s,s+31,3,[[side*12,.09],[x,.09]],crop,{u:.11,v:.11});
        for(let j=0;j<6;j++)box(s+15,side*(12+j*2.74),.17,.13,.24,31,0x64752b);
      }
      if(land==='B'){
        const x=side*(side<0?7.1:12.2);
        if(!atStation(s)&&!atStation(s+32)){
          box(s+16,x,.66,.19,1.32,31,0x77776d);
          for(let j=0;j<4;j++)box(s+j*8,x,.8,.4,1.6,.41,0x696961);
        }
      }
    }
  }
  function forestLine(){
    // 沼平是經過點，沿用原本祝山觀日列車的停靠模式。
    const beams=[];
    const timber=(s,lat,h,sx,sy,sz,c,az=0)=>beams.push({s,lat,h,sx,sy,sz,c,az});
    for(let s=655;s<810;s+=5){
      if(BLOCK){
        timber(s,-5.6,.59,6.9,1.15,5.09,0x776048);
        timber(s,-2.28,1.18,.17,.08,5.07,0xfac956);
      }
      timber(s,-6.1,4.68,7,.29,5.09,0x39271b);
      timber(s,-5.66,2.82,.34,3.48,.34,0x57321d);
      timber(s,-2.63,4.57,.11,.3,5.08,0x87603d);
      timber(s,-5.66,1.3,.46,.38,.45,0x525954);
      timber(s,-5.66,4.3,5.9,.18,.23,0x795033);
      for(const d of [-1,1])timber(s,-5.66+d*.72,3.92,1.75,.15,.21,0x503624,d*.56);
      if(BLOCK&&s%10===0)lamp(s,-4.2,4.18,.16,.08,1.16,0xffdda7);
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
    const signs=[{s:677,lat:-4.48,h:3.41,sx:3.2,sy:.902},{s:751,lat:-4.48,h:3.41,sx:3.2,sy:.902}];
    for(const s of [697.5,732.5,777.5]){
      signs.push({s,lat:-7.72,h:3.09,ry:Math.PI/2,sx:3.42,sy:.967});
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
          windows.push({s:q,lat:-9.096,h:3.52,sx:5.16,sy:4.82,ry:Math.PI/2});
          timber(q,-9.18,6.02,.36,.17,5.42,0x36241f);
          timber(q,-9.11,3.59,.36,5.36,.24,0x754421);
          for(const d of [-1,1])timber(q,-12.04+d*1.95,6.56,4.25,.32,5.72,0x34362b,-d*.31);
          timber(q,-12.04,7.22,.32,.34,5.58,0x373329);
        }
        timber(q,-2.67,4.47,.16,.091,5.14,0xb88e5f);
        for(const lat of [-3.76,-6.84])timber(q,lat,4.45,.13,.16,5.21,0x855633);
        footlights.push({s:q,lat:-5.24,h:1.208,sx:6.42,sz:8.26});
        lamp(q,-4.35,4.12,.19,.09,1.85,0xffce8b);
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
      ribbon(652.5,807.5,1,[[-9.1,1.19],[-2.15,1.19]],floor,{u:1/6.95,v:.21});
      ribbon(652.5,807.5,1,[[-9.1,-.4],[-9.1,1.18],[-2.15,1.18],[-2.15,-.4]],M.concrete,{caps:true});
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
    const ferns=[],rocks=[];
    const retaining=BLOCK?null:new T.MeshLambertMaterial({map:tex(256,768,(c,w,h)=>{
      c.fillStyle='#303a2e';c.fillRect(0,0,w,h);
      for(let i=0;i<6;i++)for(let j=-1;j<12;j++){
        const k=i*17+j,y=(j+i%2*.5)*64;
        c.fillStyle=['#646656','#686c62','#727363','#757468','#505e47'][Math.floor(rnd(k)*5)];
        c.fillRect(i*w/6+1,y+1,w/6-3,61);
        c.fillStyle='#bac49355';c.fillRect(i*w/6+1,y+1,2.5,60);
      }
      for(let i=0;i<3400;i++){
        c.fillStyle=['#25312736','#c8c5a733','#5270356e'][i%3];
        c.fillRect(w*rnd(i),h*rnd(i+311),1+rnd(i+3)*4,1+rnd(i+7)*9);
      }
    },true)});
    let wallStart=null;
    const endWall=s=>{
      if(wallStart===null)return;
      ribbon(wallStart,s,1.5,[[-4.1,-.26],[-4.1,1.29],[-3.38,1.29],[-3.38,-.26]],retaining,{u:.32,v:1/7,caps:true});
      wallStart=null;
    };
    for(let s=26;s<END;s+=3){
      if(atStation(s)||crossing(s)||s>630&&s<830){endWall(s-1.5);continue;}
      const x=-4.6-rnd(s)*2;
      const y=terrainH(s,x);
      if(BLOCK||rnd(s+18)>.65)shrub(s,x,y,.9,.42+rnd(s+3)*1.3,s);
      if(!BLOCK){
        if(rnd(s)>.23)rocks.push({s,lat:x,h:-.16,terr:true,ry:rnd(s)*6,
          sx:.74+rnd(s),sy:.36+rnd(s+13),sz:.45+1.5*rnd(s+9),c:[0x48503b,0x665f44,0x575d51][Math.floor(rnd(s+24)*3)]});
        for(const d of [-1,1]){
          if(d>0&&inLoop(s,30))continue;
          for(let j=0;j<4;j++){
            const n=s*13+d*5+j,lat=d*(j<2?2.25+.7*rnd(n+1):4+rnd(n+7)*6);
            const h=(j<2?.28:.66)+rnd(n+145)*(j<2?.53:1.01);
            ferns.push({s:s+rnd(n+13)*3,lat,terr:true,h:-.07,sy:h,sx:h*1.12,sz:h*1.12,ry:rnd(n)*6,
              c:[0x88af74,0xa4ab78,0xb9c493,0x7ba072][Math.floor(rnd(n+9)*4)]});
          }
        }
      }
      if(!BLOCK){
        if(Math.abs(kAt(s))>.002)wallStart??=s-1.5;
        else endWall(s-1.5);
      }else if(Math.abs(kAt(s))>.002){
        box(s,-3.75,.39,.74,1.62,3.12,0x454e40);
        box(s,-3.75,1.23,.81,.11,3.13,0x6e7357);
      }
      if(!inLoop(s,30)){
        box(s,3.16,.39,.12,.88,.15,0x493a2c);
        box(s,3.16,.79,.14,.13,3.04,0x604535);
        box(s,3.16,.35,.09,.10,3.04,0x53372a);
        if(s%12===2)box(s,3.16,.87,.13,.05,.18,0xd9be80);
      }
    }
    endWall(END);
    if(BLOCK)return;
    const fronds=tex(320,256,(x,w,h)=>{
      x.lineCap='round';
      for(let i=0;i<13;i++){
        const dx=(i%2?1:-1)*(16+rnd(i+9)*127),height=238-Math.abs(dx)*.96-rnd(i+26)*56;
        for(let j=1;j<=19;j++){
          const t=j/19,a=w/2+dx*t,b=h-height*(1.85*t-.97*t*t);
          const span=Math.sin(t*Math.PI)**.58*(8+rnd(i+j)*13);
          x.strokeStyle=['#547232','#8ba156','#b2cb68','#e0df79'][Math.floor(t*2.5+rnd(i+18)*1.5)];
          x.lineWidth=1.7+1.8*(1-t);x.beginPath();
          x.moveTo(a-span,b-7);x.lineTo(a,b);x.lineTo(a+span,b-6);x.stroke();
          x.beginPath();x.moveTo(a,b);x.lineTo(a-dx/19,b+height*(1.9-1.94*t)/19);x.stroke();
        }
      }
    });
    const blades=M.canopy.clone(),p=blades.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)/2.31+.5);
    batch(blades,new T.MeshLambertMaterial({map:fronds,alphaTest:.37}),ferns,230);
    batch(new T.IcosahedronGeometry(1,0),plain,rocks,280);
  }
  function riverside(){
    // 關渡至竹圍的隧道及出洞後河岸。
    const profile=[[-3.8,0],[-3.8,4],[-2,6.3],[6.2,6.3],[8,4],[8,0]];
    const tube=R3x.metroArt?.tunnel(profile,2620,10);
    const wall=tube?.material||new T.MeshLambertMaterial({color:0x22282b,side:T.DoubleSide});
    ribbon(2620,2710,3,profile,wall,tube?.uv);
    for(const s of [2620,2710]){
      box(s,2.1,8,32,4,2,0x555c54);
      for(const side of [-1,1]){
        box(s,2.1+side*10.6,3,9.6,6,2,0x545b54);
        for(let j=0;j<9;j++)shrub(s,2.1+side*(7+j*2),5,4,6+rnd(j)*6,s+j);
      }
    }
    for(let s=2620;s<2710;s+=10)for(const x of [-3.55,7.75])lamp(s,x,4,.22,.12,3.1,0xffebcd);
    if(R3x.metroArt)R3x.metroArt.river(box,lamp,atStation);
    else for(let s=2780;s<5140;s+=6){
      if(atStation(s))continue;
      if(s>3490&&s<4670){
        shrub(s,-16-rnd(s)*8,0,4,3+rnd(s)*4,s);
        shrub(s,-28-rnd(s)*9,0,5,4+rnd(s)*5,s+1);
      }else if(rnd(s)>.65)tree(s,-19,0,5+rnd(s+1)*6,s);
    }
    ribbon(2760,5160,4,[[-13,.08],[-9,.08]],new T.MeshLambertMaterial({color:0x86453b}));
    ribbon(2760,5160,4,[[-11.05,.1],[-10.95,.1]],M.white);
  }
  // Offset of National Freeway 1 relative to the A8–A9 track. It passes underneath.
  function freeway(s){
    return 81-40*smooth(0,600,s)-95*smooth(610,1340,s)-65*smooth(1510,1800,s);
  }
  function streets(){
    if(AP)R3x.metroArt?.airport(api.groundAt,freeway,box,lamp,atStation);
    if(AP||KY){
      const end=AP?1800:3050;
      const gs=AP?-9:-4.8;
      const lat=s=>AP?freeway(s):-49;
      // A textured strip with continuous UVs, also around the curve over the freeway.
      const pos=[],uv=[],idx=[];
      for(let s=0;s<=end;s+=5){
        const f=fr(s),x=lat(s),i=pos.length/3;
        for(const dx of [-12,12]){
          pos.push(f.x+f.rx*(x+dx),gs+.23,f.z+f.rz*(x+dx));
          uv.push(dx/12+1,s/13);
        }
        if(s>0)idx.push(i-2,i,i-1,i-1,i,i+1);
        for(const dx of [-12,0,12])box(s,x+dx,gs-visElev(s)+.62,.38,.91,5.18,0x727878);
        if(KY){
          box(s,x,gs-.52,24,1.34,5.13,0x77797c);
          if(s%30===0)box(s,x,gs-4.1,4,7.3,3,0x727880);
        }
        if(s%45===0){
          box(s,x+11.6,gs-visElev(s)+4,.18,8,.18,0x58626b);
          lamp(s,x+10.4,gs-visElev(s)+8,2.63,.19,.25,0xffdfa6);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(idx);g.computeVertexNormals();
      const road=new T.Mesh(g,coastArt?.asphalt||M.road);road.receiveShadow=true;scene.add(road);
    }
    if(KK){
      for(let x=11;x<=45;x+=4.5){
        const s0=-210,s1=300;
        const roadbed=ribbon(s0,s1,4,[[x-2.14,0],[x+2.14,0]],M.ballast,{u:.22,v:.2});
        const rails=[-.57,.57].map(dx=>ribbon(s0,s1,4,[[x+dx,0],[x+dx+.13,0]],M.steel));
        for(const m of [roadbed,...rails]){
          const pos=m.geometry.attributes.position;
          for(let i=0;i<pos.count;i++)pos.setY(i,m===roadbed?-7.78:-7.64);
          m.geometry.computeVertexNormals();
        }
      }
      for(let s=0;s<315;s+=36){
        for(const x of [9,48])box(s,x,-3.37-elevAt(s),.38,9,.38,0x50595e);
        box(s,28.5,1.14-elevAt(s),39,.43,.34,0x50595e);
      }
    }
    if(AL)return;
    for(let s=0;s<END-18;s+=18)for(const side of [-1,1]){
      if(river(s)||AP&&s>4350||KY&&((s>720&&s<1200)||(s>2300&&s<2580)))continue;
      if(cover(s,side)!=='B'&&!(KK&&s<500)&&!(KY&&s<690))continue;
      const base=KK?-8-elevAt(s):KY?-12:AP?-9:.03;
      const near=side===1&&ROUTE.double?16:9;
      const outer=JP&&side<0?Math.min(32,near+54):near+54;
      if(JP&&side<0&&((s>460&&s<910)||(s>1400&&s<2650)))continue;
      if(coastArt){
        // A narrow local road connects the lots. Keep the lawn and urban grid visible beyond it.
        if(KY||KK&&s<490)continue;
        box(s+9,side*(near+3.7),base-.078,7.4,.22,18.2,0x676b6c);
      }else if(valleyArt)valleyArt.street(s,side,near,outer,box);
      else box(s+9,side*(near+outer)*.5,base-.078,outer-near,.22,18.2,0x787a74);
      if(atStation(s)||crossing(s)||KK&&s<490||KY||AP)continue;
      // Leave the shared street's shop entrances open along both sidewalks.
      if(JP&&coastArt&&ROUTE.street&&s+18>ROUTE.street.s&&s<ROUTE.street.e)continue;
      const x=side*(near-1.5);
      if(JP||valley){
        box(s+9,x,base+.51,.26,1.05,18.13,0x777871);
        if(valleyArt)box(s+9,x,base+1.05,.34,.078,18.15,0x465b60);
        for(let i=0;i<3;i++)shrub(s+i*5.8,x+side,base+.65,1.08,1.55+rnd(s+i),s+i);
        if(rnd(s+2)>.38)tree(s+5,x+side*2.23,base,4+rnd(s)*4,s+99);
      }
    }
  }
  // The inner loop and Chuo Rapid share the approach to Kanda. From there
  // one follows the Ueno viaduct and the other the Kanda River and moat.
  function commuter(a,b){
    const loop=ROUTE.key==='yamanote';
    // Local tracks and their gantries alongside the rapid line.
    const pairs=loop?[[a,b,1]]:[[a,1530,1],[2180,b,-1]];
    for(const [start,end,side] of pairs){
      for(const x of [22*side,26.3*side]){
        ribbon(start,end,4,[[x-2.2,-1.12],[x+2.2,-1.12]],M.ballast,{u:.4,v:.18});
        for(const d of [-.55,.55])ribbon(start,end,4,[[x+d,-1],[x+d+.12,-1]],M.steel);
      }
      for(let s=start;s<end;s+=31){
        for(const x of [19,29])box(s,side*x,2.6,.19,7.8,.19,0x596970);
        box(s,side*24,6.4,10.3,.32,.21,0x768489);
        for(const x of [22,26.3])box(s,side*x,5,.04,2.63,.04,0x3f4948);
      }
    }
    for(const side of [-1,1]){
      for(let s=a;s<b;s+=24){
        const x=side<0?-3:loopLat(s)+3;
        if(atStation(s))continue;
        box(s,x,1.54,.13,.86,.16,0x48545d);
        lamp(s,x,1.56,.16,.19,.17,0xfff3ca);
        if(s%3===0)box(s,x,.69,.4,1.18,1.6,0x788785);
      }
    }
    // Steel spans over the railway, with the edge trough and handrail.
    function overpass(s,tone,depth,rail=false){
      box(s,1,9.55,109,1.17,depth,tone);
      for(const side of [-1,1]){
        const z=s+side*depth/2;
        box(z,1,11.31,109,.15,.18,0x869695);
        box(z,1,9.88,109,.16,.23,0xd8d4c4);
        for(let x=-51;x<55;x+=3){
          box(z,x,10.65,.13,1.43,.16,0x576673);
          box(z,x,9.55,.24,1.25,.21,tone);
        }
      }
      const supports=tokyoArt?(loop?[-14,17.72]:[-17.33,s<6300?9.03:21.3]):[-14,16];
      for(const x of supports)box(s,x,1.2,1.46,15.9,depth*.81,0xaaa99a);
      if(rail){
        for(let x=-41;x<=46;x+=21){
          box(s,x,13.35,.21,6.6,.24,0x516062);
          box(s,x,16.4,.21,.32,depth,0x516062);
        }
        for(const d of [-2.3,2.3])box(s+d,1,15,104,.046,.046,0x344344);
      }
    }
    if(loop){
      // Sobu Line crossing and luminous signs in Akihabara.
      overpass(1930,0x387263,10,true);
      const stores=[];
      for(let j=0;j<15;j++){
        const s=1570+j*38,x=-17-rnd(j)*4,h=14+rnd(j+1)*13;
        if(tokyoArt){
          stores.push({s,lat:x,h:h/2-6,sx:8,sy:h,sz:12,c:0xfff3e6});
          tokyoArt.shop(j,s,x,h,box,lamp);
          continue;
        }
        box(s,x,h/2-6,8,h,12,0x78919c);
        for(let z=-2;z<h-7;z+=3.2){
          box(s-6.03,x,z,7.4,1.75,.11,0x3e5766);
          box(s,x+4.05,z,.12,1.74,11.8,0x244050);
        }
        const tint=[0x0470ad,0xbf2633,0x1f8173,0xe97a1c][j%4];
        box(s,x+4.1,4,1.1,13,2.1,tint);
        for(let k=0;k<5;k++)lamp(s-.02,x+4.7,k*2.3-.3,.2,1.35,1.52,k===0?tint:0xffeed8);
        box(s,x+1,h-4,4.7,3.6,.38,tint);
        lamp(s-.21,x+1,h-4,3.9,.36,.09,0xffffec);
      }
      if(tokyoArt)batch(cube,tokyoArt.facades[0],stores,680);
      // Ameyoko market awnings, then the wooded west side of Ueno.
      ribbon(2850,3530,5,[[-18,-7.7],[-5,-7.7]],M.road,{u:1/12,v:1/15});
      for(let s=2890;s<3420;s+=7){
        box(s,-15,-3.57,5,1.3,6.95,rnd(s)>.44?0xb84235:0x247369);
        lamp(s,-12.5,-4.06,.31,.22,6.9,0xffc170);
      }
      for(let s=3480;s<5210;s+=7){
        box(s,-35,-4.29,39,9,8.1,0x425b45);
        tree(s,-18-rnd(s)*28,-.4,6+rnd(s+2)*8,s);
      }
      overpass(3920,0x53755a,8);
      overpass(4920,0x596d72,9);
    }else{
      const waterTex=tex(256,256,(x,w,h)=>{
        x.fillStyle='#37757a';x.fillRect(0,0,w,h);
        for(let j=0;j<300;j++){
          x.fillStyle=j%3?'#88c3bb65':'#2559688f';
          x.fillRect(w*rnd(j),h*rnd(j+23),1.8,2+rnd(j+35)*18);
        }
      },true);
      const water=new T.MeshBasicMaterial({map:waterTex});
      // The Kanda River at Ochanomizu and the outer moat beyond Iidabashi.
      for(const [start,end,w] of [[1990,3610,47],[4350,6280,73]]){
        ribbon(start,end,5,[[10,-6.52],[w,-6.52]],tokyoArt?.water||water,tokyoArt?{u:1/(w-10),v:1}:{u:1/24,v:1/36});
        if(tokyoArt)tokyoArt.bank(start,end,w,box);
        else ribbon(start,end,5,[[9,-.62],[10,-7],[w,-7],[w+2,-1.8]],M.concrete);
        for(let s=start;s<end;s+=8){
          if(!tokyoArt)box(s,w+8,-4,13,6.5,8.4,0x53674a);
          tree(s,w+4+rnd(s)*6,-1,(tokyoArt?8:6)+rnd(s+32)*7,s);
          if(!tokyoArt&&start>4000&&rnd(s)>.32)trees.push({s,lat:w+4,h:6,sx:3,sy:3,sz:4,c:0xf6c6c4});
        }
      }
      overpass(2350,0xa19880,12);
      overpass(2810,0x45807b,10);
      overpass(4360,0x72898a,13);
      overpass(5570,0x517b6c,10);
      overpass(7020,0x797f7d,16);
      overpass(9820,0x68727e,18);
      for(let s=7470;s<8920;s+=9)tree(s,-39-rnd(s)*32,-5,11+rnd(s+18)*7,s);
    }
  }
  function tokyo(a,b){
    tokyoArt?.alongLine(a,b,box,lamp,atStation,batch);
    // Paving blocks and lane markings break up the view down from the viaduct.
    const blocks=tokyoArt?.paving()||tex(512,512,(x,w,h)=>{
      x.fillStyle='#49545b';x.fillRect(0,0,w,h);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const u=i*128,v=j*128;
        x.fillStyle='#b4b5a7';x.fillRect(u+12,v+12,104,104);
        x.fillStyle=['#92918c','#858985','#878f8a','#797f80'][(3*i+j)%4];
        x.fillRect(u+15,v+15,98,98);
        x.fillStyle='#e6d9ba';x.fillRect(u+5,v+20,1,85);x.fillRect(u+20,v+5,85,1);
        for(let z=0;z<6;z++)x.fillRect(u+17,v-10+z*3.5,6,1.9);
      }
    },true);
    const floor=new T.MeshBasicMaterial({map:blocks});
    tokyoArt?.shadeFloor?.(floor);
    const ground=ribbon(a,b,6,[[-510,-8],[510,-8]],floor,{u:1/156,v:1/156,continuous:HANEDA});
    if(HANEDA){
      const p=ground.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const s=a+(b-a)*Math.floor(i/2)/(p.count/2-1);
        p.setY(i,Math.min(-12,elevAt(s)-.46));
      }
    }
    ribbon(a,b,4,[[-4,-.22],[9,-.22]],M.concrete);
    for(let s=a;s<b;s+=4){
      if(airportTunnel(s)||atStation(s))continue;
      for(const d of [-1,1]){
        const x=d<0?-3.35:loopLat(s)+3.35;
        if(tokyoArt){tokyoArt.edge(s,x,d,box);continue;}
        box(s,x,.52,.3,1.48,4.12,0x9da7a6);
        box(s,x,1.26,.34,.1,4.12,0x616c72);
        if(BULLET){
          box(s,x,1.68,.11,.78,4.13,0xafbfbe);
          box(s,x,1.68,.2,.87,.14,0x6c797e);
        }
      }
    }
    if(JR_CITY){commuter(a,b);return;}
    // Utility masts, fencing and the narrow service road under the city viaduct.
    const edge=HANEDA?1120:b,y=HANEDA?-12:-8;
    if(!tokyoArt)ribbon(a,edge,4,[[-15,y+.15],[-6,y+.15]],M.road,{u:1/9,v:1/12});
    for(let s=a;!tokyoArt&&s<edge;s+=17){
      if(atStation(s))continue;
      box(s,-5.2,y+4,.26,8,.26,0x626e73);
      box(s,-6.51,y+8,2.82,.14,.19,0x47545a);
      lamp(s,-7.55,y+7.88,1.12,.14,.27,0xffedc8);
      if(rnd(s+3)>.36)tree(s+3,-5.55,y,6.2+rnd(s+59)*4,s);
      const x=rnd(s+18)>.5?-12.4:-8.4;
      box(s,x,y+.8,1.9,1.27,4.22,0x3e4b57);
      box(s,x,y+1.43,1.82,.2,2.86,rnd(s)>.46?0xe8e4d7:0x22364a);
    }
    if(BULLET){
      for(const stop of STATIONS){
        const begin=stop.pos-412,end=stop.pos+45;
        ribbon(begin,end,4,[[-5.92,.09],[-2.1,.09]],M.ballast,{u:.28,v:.18});
        for(const x of [-4.72,-3.29])ribbon(begin,end,4,[[x,.2],[x,.43],[x+.12,.43]],M.steel);
        for(const x of [-10.4,24]){
          for(let s=stop.pos-412;s<stop.pos+45;s+=12){
            box(s,x,1.35,8.9,.59,12.1,0x8b9095);
            box(s,x,4.25,.5,5.4,.5,0x70848a);
            box(s,x,6.86,9.7,.38,12.11,0x8196a0);
            lamp(s,x-2.3,6.55,.28,.13,11.35,0xeaffff);
            box(s,x,4.22,.55,.41,.55,0x145292);
          }
        }
      }
      // Along the JR corridor, conventional trains run beside the viaduct.
      for(let i=0;i<4;i++){
        const x=20+i*4.6,y=i<2?-1.4:-2.3;
        ribbon(a,b,5,[[x-2.35,y],[x+2.35,y]],M.ballast,{u:.4,v:.18});
        for(const d of [-.55,.55])ribbon(a,b,5,[[x+d,y+.13],[x+d+.14,y+.13]],M.steel);
        if(i===0||i===3)for(let s=a;s<b;s+=32){
          box(s,x-1.99,y+3.6,.19,7.2,.19,0x696d70);
          box(s,x+.14,y+6.4,4.5,.13,.15,0x7b8588);
        }
      }
      return;
    }
    // Keikyu Kamata and Kojiya have an open strip of daylight between the platforms.
    for(const stop of STATIONS.slice(0,2)){
      const lo=stop.pos-PL+25, hi=stop.pos+16;
      for(let s=lo;s<hi;s+=6){
        const mid=loopLat(s)/2;
        box(s,mid,7.53,18.8,.26,.3,0xb4bdbe);
        box(s,mid,7.3,13.6,.17,.16,0x717e84);
        for(const d of [-1,1]){
          const x=mid+d*5.9;
          box(s,x,6.72,5.16,.18,6.1,0xa2a8a6,d*.18);
          box(s,x-d*2.53,6.49,.2,.81,.24,0xe8eeec);
          box(s,x+d*1.7,4.09,.3,5.65,.27,0x687782);
          lamp(s,x-d*1.77,6.1,.21,.11,5.81,0xfff5dc);
          box(s,x-d*.87,2.22,.14,.96,5.84,0xafb8c0);
          box(s,x-d*.87,2.74,.15,.11,5.84,0xdcdad6);
        }
      }
    }
    for(const [s0,s1] of [[1320,1730],[2140,2350],[2650,2760]]){
      for(const x of [-3.95,8.15]){
        for(const h of [.86,1.14,1.33])ribbon(s0,s1,3,[[x,h],[x,h+.083]],M.dark);
        for(let s=s0;s<s1;s+=6)box(s,x,1.2,.16,.92,.11,0x505966);
      }
    }
    const shell=new T.MeshBasicMaterial({color:0x252d34});
    for(const [start,end] of [[1730,2140],[2760,b]]){
      const width=12;
      ribbon(start,end,4,[[-width,-.45],[-width,7.25],[20,7.25],[20,-.45]],shell);
      const stops=STATIONS.filter(st=>st.pos>start&&st.pos<end);
      tokyoArt?.bore(start,end,stops,box,lamp);
      for(let s=start;s<end;s+=5){
        const stop=stops.find(st=>s>=st.pos-151&&s<=st.pos+54);
        const x1=stop?-10.2:-4.6,x2=stop?18.2:loopLat(s)+4.6;
        for(const [x,d] of [[x1,1],[x2,-1]]){
          box(s,x,3.4,.46,7.5,5.16,stop?0xcbd0c9:0x333c46);
          box(s,x+d*.28,3.42,.13,.34,5.15,stop?0xc4203e:0x151d28);
          box(s,x+d*.4,3.47,.26,7,.15,stop?0x818b92:0x515960);
          box(s,x+d*.49,1.22,.47,.12,5.13,0x69737d);
          if(stop||s%20===0)lamp(s,x+d*.75,4.85,.22,.17,stop?4.95:2.6,0xfff7da);
        }
        box(s,2.1,6.95,29,.32,.34,0x414850);
        if(stop)for(const x of [-1.7,2.8,7])lamp(s,x,6.54,.2,.12,4.89,0xfdf6dd);
      }
      for(const s of [start,end]){
        if(s>=b)continue;
        box(s,2.1,8.55,38,3,1.4,0x959b98);
        for(const x of [-11.8,16])box(s,x,3.16,14.7,7.8,1.4,0x878d8d);
      }
    }
    for(const [s0,s1,reverse] of [[1310,1730,false],[2140,2380,true],[2640,2760,false]]){
      for(let s=s0;s<s1;s+=4){
        const t=smooth(s0,s1,s),h=.45+6.8*(reverse?1-t:t);
        for(const x of [-4.28,8.48])box(s,x,h/2,.51,h,4.22,0xa3a7a6);
      }
    }
    // Buffer stops at the end of the airport branch.
    box(END+50,2,3.4,36,8,1,0x242932);
    for(const x of [0,loopLat(END+14)]){
      box(END+14,x,1.05,2.05,.28,.46,0xd9c4a0);
      for(const d of [-1,1])lamp(END+13.68,x+d*.78,1.15,.18,.18,.06,0xff4f31);
    }
  }
  function finish(){
    if(!ROUTE.journey&&!BULLET&&!HANEDA&&!JR_CITY&&!PINGXI)streets();
    town();
    if(valley)valleyLine();
    if(TS)riverside();
    if(AL&&!ROUTE.journey)forestLine();
    if(ROUTE.journey){
      const api={batch,T,scene,tex,box,lamp,inst,ribbon,M,tree,shrub,facade};
      islandLandscape(api);
      if(!AL)islandLandmarks(api);
      if(SHENAO)shenaoStations(api);
      else if(SOUTH_LINK)southStations(api);
    }
    if(AP){
      for(let s=4580;s<END-130;s+=9){
        for(const x of [-6,10.2]){
          box(s,x,2.95,.35,6,.27,0x303b46);
          box(s,x,1.1,.62,2.21,9.1,0x202e3b);
          lamp(s,x*.96,4.18,.18,.13,2.7,0xdff6ff);
        }
        box(s,2.1,6.13,16.4,.37,.32,0x3b4651);
      }
    }
    if(!coastArt&&(KY||ROUTE.key==='keikyu')){
      for(const [a,b] of KY?[[735,1195],[2308,2572]]:[[230,400]]){
        const steel=KK?0x26554f:0x627789;
        for(const side of [-1,1]){
          const x=side<0?-3.05:LOOP_LAT+3.05;
          for(let s=a;s<b;s+=6){
            box(s,x,1.02,.22,2.1,.25,steel);
            box(s,x,2.04,.32,.23,6.09,steel);
            box(s,x,1.32,.23,.13,6.1,steel);
          }
        }
      }
    }
    if(!ROUTE.journey&&!AL&&!BULLET&&!HANEDA&&!JR_CITY&&!PINGXI)for(let s=4;s<END;s+=9)for(const side of [-1,1]){
      if(R3x.metroArt&&(AP||TS&&s>2700))continue; // 河濱單車道及國道沿線已按路緣獨立種植
      if(coastArt?.blocked(s,side*12)||atStation(s)||river(s)||crossing(s)||AP&&s>4350||JP&&side<0||KK&&s<550)continue;
      const ground=KK?-8-elevAt(s):KY?-12:AP?-9:0;
      const land=cover(s,side);
      const x=side*(ROUTE.double?side>0?15:10:side>0?12:7);
      if(land==='T'||(KY&&side===1&&s>1200&&s<2100)||AP&&s<1700&&rnd(s+2)>.67){
        tree(s,x+side*rnd(s)*9,ground,(KY?10:AP?4.8:6)+rnd(s+3)*4,s);
      }else if(land!=='~'&&rnd(s)>.46){
        shrub(s,x,ground,2,1.2+rnd(s)*1.45,s);
      }
    }
    coastArt?.finish({batch,box,lamp,atStation,crossing});
    tokyoArt?.finish(batch);
    batch(cube,plain,boxes,740,true);
    batch(cube,new T.MeshBasicMaterial({toneMapped:false}),lights,720);
    batch(M.canopy||cube,M.leaves||M.crown,trees,620,true);
    batch(new T.ConeGeometry(.75,1,4).rotateY(Math.PI/4),M.metalRoof,roofs,840,true);
  }
  const api={tokyo,freeway,platform,finish,lighting,nearby,homes,cedars,pines,cover,river,get office(){return facade(18,true);}};
  return api;
}
