'use strict';
// TRA North-Link album, pp. 29–30. Heren has its office on the seaward
// island and a small subway entrance beside the road. Chongde depicts
// the existing cream building before the proposed move to the south.
// https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=29
// https://mnya.tw/yo/word/1349.html
// https://jp-shitman.blogspot.com/2013/07/blog-post_6121.html
// https://jp-shitman.blogspot.com/2013/07/blog-post_23.html
// Island widths and building offsets adjusted to the game's track centres.
// Relative lengths checked against © OpenStreetMap contributors.
function cliffFascia({T,batch,tex},width,height,name,items){
  const map=tex(1024,128,(g,w,h)=>{
    g.fillStyle='#dddcd4';g.fillRect(0,0,w,h);
    const step=h*.14;
    g.fillStyle='#b6b4aa';
    for(let x=0;x<w;x+=step)g.fillRect(x,0,1.8,h);
    for(let y=0;y<h;y+=step)g.fillRect(0,y,w,1.8);
    g.textAlign='center';g.textBaseline='middle';g.font='bold 71px serif';
    for(let j=0;j<2;j++){
      const x=w*(.34+.32*j);
      g.fillStyle='#38312a';g.fillRect(x-42,24,84,84);
      g.fillStyle='#e8c486';g.fillText(name[j],x,66);
    }
  });
  const material=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x353535});
  batch(new T.PlaneGeometry(width,height),material,items,310);
}

function cliffPlatform(api,{lot,st,start,end,mid,x,left,right,west,board,benches,pillars,underpass,pools,panel}){
  const {T,ribbon,shrub}=api,heren=st.name==='和仁',east=!west;
  const f=lot(mid,x,PT),sides=[-1,1],wing=(right-left)*.5-.13;
  const cream=0xe5e0cc,stone=0xb7b2a3,blue=0x365266,iron=0x515a5b;
  const light=0xffeed3,slate=0x6c7e7c,green=0x567a70,ivory=0xefece1;
  // Heren's two short roofs cover the lifts, stairways and ticket room.
  // On the exposed island ends use the line of individual lanterns.
  const count=heren?(west?2:4):10,span=8.1,half=count*span;
  const lo=mid-half,hi=mid+half;
  const roof=new T.MeshLambertMaterial({color:heren?0xbdb9ad:0xe3dfd4,side:T.DoubleSide});
  const height=heren?4.36:3.94,h=PT+height;
  const slope=heren?0:.14;
  ribbon(lo-.62,hi+.62,4,[[left+.13,h],[x,h-slope],[right-.13,h],
    [right-.13,h+.24],[x,h+.24-slope],[left+.13,h+.24]],roof,{closed:true,caps:true,cast:true});
  for(const d of sides){
    const u=x+d*wing;
    ribbon(lo-.62,hi+.62,4,[[u,h-.17],[u,h+.3],[u-d*.16,h+.3],[u-d*.16,h-.17]],roof,{closed:true,caps:true});
    f(0,d*(wing-.44),height-.233,2*half,.16,.21,heren?slate:stone);
  }
  const ends=[];
  for(const d of sides){
    f(d*(half+.53),0,height-.09,.34,2*wing,.78,ivory);
    ends.push({s:mid+d*(half+.716),lat:x,h:h-.09,ry:d<0?0:Math.PI});
  }
  cliffFascia(api,wing*2,.78,st.name,ends);
  if(heren&&east){
    // Yellow access ladder and rooftop tanks on platform 2.
    const ladder=lot(hi+1.02,x-2.56,PT);
    for(const d of sides)ladder(0,d*.31,2.73,.058,.055,5.46,0xc38431,'round');
    for(let j=0;j<17;j++)ladder(0,0,.31*(j+1),.04,.64,.052,0xc38431);
    for(let j=0;j<4;j++){
      const h=3.18+.73*j;
      for(const d of sides)ladder(.32,d*.31,h,.67,.053,.053,0xc38431);
      ladder(.64,0,h,.057,.68,.06,0xc38431);
    }
    for(const q of [-24,18]){
      f(q,0,height+1,2.67,2.67,1.72,0x9e9f98,'round');
      for(const y of [.39,1.08,1.84])f(q,0,height+y,2.75,2.75,.088,ivory,'round');
    }
  }
  for(let k=-count;k<=count;k++){
    const q=k*span;
    if(!(heren&&east&&k>=0&&k<=2)){
      const offset=heren&&east?2.56:1.68;
      for(const u of sides){
        const lateral=u*offset;
        f(q,lateral,(height-slope)*.5,.58,.58,height-slope,ivory,heren?'round':'box');
        f(q,lateral,.35,.62,.62,.7,stone,heren?'round':'box');
        f(q,lateral,height-.47,.7,.75,.28,cream);
        if(k%2===0)pillars.push({s:mid+q,lat:x+Math.sign(x)*u*(offset+.313),h:PT+1.81,ry:Math.sign(x)*u*Math.PI/2});
      }
      f(q,0,height-.25,.4,wing*2,.29,ivory);
    }
    if(k===count)continue;
    for(const d of sides){
      const lateral=d*(wing-.95);
      f(q+4,lateral,height-.37,3.23,.38,.15,iron);
      f(q+4,lateral,height-.45,3,.31,.085,light,'arch');
    }
    pools.push([mid+q+4,x,12,wing*2.1,PT+.057,0xffe2b6]);
    if(!heren&&k>2-count&&k%3!==0)benches(mid+q+4,x);
  }
  for(const d of sides){
    const tip=d<0?start+9:end-9;
    board(tip,x);
    if(!heren)board(mid+d*2.5*span,x);
    for(let s=mid+d*(half+9);(tip-s)*d>6;s+=d*18.5){
      const g=lot(s,x,PT);
      g(0,0,2.11,.116,.116,4.22,slate,'round');
      g(0,0,.32,.26,.26,.64,stone,'taper');
      g(0,0,4.22,.43,.43,.15,green,'round');
      g(0,0,4.49,.39,.39,.48,light,'arch');
      g(0,0,4.81,.67,.67,.14,green,'taper');
      pools.push([s,x,13,8,PT+.051,0xffe5b1]);
      if(!heren||Math.abs(tip-s)<14)continue;
      if(Math.abs(mid-s)<half+14)board(s+6.8*d,x);
      else{
        g(4,0,.18,.9,.9,.34,stone,'taper',Math.PI);
        shrub(s+4,x,PT+.33,1.29,.85,s);
      }
    }
  }
  const stairs=heren?-span:(1-count)*span;
  underpass(mid+stairs,x);
  // A narrow glazed elevator shaft and an amber exit board alongside the
  // stair. All uprights are kept behind the raised warning strip.
  const shaft=heren?(east?-2.1*span:1.44*span):stairs+span;
  f(shaft,0,1.61,2.93,2.71,3.16,cream);
  f(shaft,0,3.23,3.17,2.98,.22,iron);
  for(const d of sides){
    f(shaft,d*1.38,1.69,2.53,.12,2.42,blue);
    f(shaft,d*1.49,1.69,.11,.1,2.46,stone);
    f(stairs+2.1,d*1.52,2.28,3.28,.16,.84,0x233339);
    panel(mid+stairs+2.1,x+Math.sign(x)*d*1.615,PT+2.28,3.23,.8,Math.sign(x)*d,(c,w,h)=>{
      c.fillStyle='#222d34';c.fillRect(0,0,w,h);
      c.textBaseline='middle';c.textAlign='center';c.fillStyle='#ffcd61';
      c.font='bold 182px system-ui';c.fillText('出口 Exit',w/2,h/2,w-50);
    });
  }
  if(!heren)return;
  // The smaller hut on No. 1 contrasts with the office on No. 2.
  const office=east?12:5.43,w=east?5.73:3.72,len=east?22.6:7.86;
  f(office,0,1.68,len,w,3.38,0xddd8c9);
  f(office,0,3.52,len+.92,w+.72,.27,stone);
  f(office,0,3.7,len+1.04,w+.83,.13,green);
  const bays=east?7:3;
  for(const d of sides){
    const u=d*w*.5;
    f(office,u,.34,len,.19,.67,0x938e84);
    for(let j=0;j<bays;j++){
      const q=office+(j-(bays-1)*.5)*len/bays;
      if(j===1){
        f(q,u+d*.11,1.32,1.79,.22,2.65,iron);
        for(const i of sides)f(q+i*.42,u+d*.24,1.68,.74,.13,1.71,blue);
      }else{
        f(q,u+d*.064,1.86,2.18,.16,1.64,blue);
        f(q,u+d*.17,1.86,.081,.072,1.72,cream);
        f(q,u+d*.19,1.03,2.39,.49,.13,stone);
      }
    }
    const edge=office+d*len*.5;
    f(edge,0,1.86,.2,w-.83,1.58,blue);
    for(const k of [-1,0,1])f(edge+d*.13,k*w*.22,1.86,.081,.13,1.58,cream);
    f(edge+d*.29,0,2.87,.86,w,.15,green);
    if(east){
      const dir=d*Math.sign(x);
      f(office-3,u+d*.19,2.94,3.65,.28,.74,blue);
      panel(mid+office-3,x+dir*(w*.5+.347),PT+2.94,3.59,.7,dir,(c,W,H)=>{
        c.fillStyle='#284d5a';c.fillRect(0,0,W,H);
        c.fillStyle='#fff4d9';c.textAlign='center';c.font='bold 174px system-ui';
        c.fillText('售票處  Tickets',W*.5,H*.77,W-63);
      });
    }
  }
  benches(mid+(east?28:15),x);
}
function cliffStation(api,{lot,mid,pools,panel,lamp,floor,st}){
  const {ribbon,M,tree,shrub}=api;
  const heren=st.name==='和仁',sides=[-1,1];
  const c=heren?mid-28:mid-93,reach=heren?42:69;
  const f=lot(c,0),start=heren?41:32,end=heren?68:74;
  const stone=0xd0cabd,ivory=0xf2ecdb,cream=0xe3d9b8,gray=0xb7b2a6,bronze=0x866b3e;
  const dark=0x2e3e46,glass=0x35596a;
  const road=end-4.6;
  ribbon(c-reach,c+reach,3,[[start,.028],[end,.028]],floor,{u:.3,v:.3});
  ribbon(c-reach,c+reach,3,[[road-4,.066],[road+4,.066]],M.asphalt);
  for(let s=-reach+4;s<reach;s+=8)f(s,road,.077,3.85,.153,.024,0xd6a950);
  for(const d of sides){
    lamp(c+(reach-6)*d,road-5.44,.09,true);
    for(let i=0;i<6;i++){
      const q=d*(reach-i*2.3-1);
      shrub(c+q,start+4,.14,3.2,1.48,c+q);
      if(i%2===0)tree(c+q,start+8,.12,5.92+2*rnd(q),c+q*3);
    }
    for(let j=0;j<5;j++)f((heren?12:25)*d,road+(j-2)*1.43,.092,2.7,.53,.037,ivory);
  }
  if(heren){
    // Tiled canopy over the descending stair beside the road.
    f(0,49,.52,7.82,10.91,1.02,stone);
    f(0,44.27,2.84,6.94,3.11,4.03,ivory);
    f(0,49.3,4.96,8.73,13.5,.7,ivory);
    f(0,46,2.42,3.51,.29,2.78,dark);
    f(0,48.11,1.05,3.62,4.5,.1,dark);
    for(const d of sides){
      f(3.85*d,49.7,.67,.33,12.71,1.35,gray);
      for(const u of [46.37,50,53.56]){
        f(2.57*d,u,2.87,.52,.52,3.81,ivory,'round');
        f(2.57*d,u,4.51,.72,.76,.27,cream);
        if(d>0)f(0,u,4.51,8.58,.36,.3,cream);
      }
      f(1.95*d,48.27,1.48,.19,4.72,.84,gray);
      f(1.95*d,48.27,1.97,.11,4.83,.13,dark);
      f(3.51*d,52.51,2,.08,4.47,.08,dark);
      f.bar([3.51*d,54.58,2],[3.51*d,56.9,1.1],.085,dark);
      for(let i=0;i<6;i++)f(3.51*d,54.5+.41*i,1.52-i*.183,.065,.065,.97,dark);
    }
    for(let i=0;i<7;i++)f(0,48.2+.32*i,1.123,3.42,.167,.071,gray);
    for(let j=0;j<6;j++)f(0,54.56+.38*j,.91-.16*j,7.12,.4,.19,ivory);
    cliffFascia(api,8.69,.73,'和仁',[{s:c,lat:56.09,h:4.96,ry:Math.PI/2}]);
    panel(c,53.783,4.45,4.01,.47,1,(ctx,w,h)=>{
      ctx.fillStyle='#ece9db';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#694a30';ctx.textAlign='center';ctx.font='bold 191px serif';
      ctx.fillText('Heren Station',w/2,h*.74,w-75);
    });
    for(const d of sides){
      f(d*7.94,47.92,.43,5.27,8.46,.75,gray);
      for(let j=0;j<3;j++)shrub(c+d*(6.77+j*1.91),50,.79,2.39,1.27,j+c);
      tree(c+8.45*d,46.74,.79,6.62,c+8.45*d);
      for(let j=0;j<4;j++){
        const u=d*(15+j*3.34);
        f(u,51,.064,.13,6,.055,ivory);
        f(u+1.5*d,48.03,.078,3,.14,.062,ivory);
      }
    }
    pools.push([c,54,8,7,1.15,0xffd98c]);
    return;
  }
  // Chongde's front has pale bands of brick, a recessed walkway and four
  // individually framed roof signs. The outer cross beams project into
  // the plaza, leaving a gap above the original entrance doors.
  const x=40.86;
  f(0,x,3.77,37.98,13.47,7.71,cream);
  f(0,x,7.79,38.23,13.8,.28,ivory);
  f(0,x,.41,38.13,13.8,.75,gray);
  for(const d of sides){
    const out=x+6.75*d;
    for(let j=-3;j<=3;j++){
      const z=j*5.26;
      f(z,out+d*.142,6.06,4.91,.21,1.52,glass);
      f(z,out+d*.275,6.06,.16,.157,1.67,ivory);
      for(const k of [-1,1])f(z+k*2.47,out+d*.23,6.19,.34,.43,3.21,ivory);
      f(z,out+d*.27,5.31,4.86,.33,.18,ivory);
      const y=j===0?2.28:2.6;
      f(z,out+d*.14,y,4.66,.28,j===0?4.16:3.43,j===0?dark:glass);
      for(const k of [-1,0,1])f(z+k*1.25,out+d*.32,y,.082,.118,3.31,bronze);
      f(z,out+d*.34,3.55,4.66,.16,.126,bronze);
    }
    f(0,out+d*.52,4.91,38.2,1.39,.53,ivory);
    f(0,out+d*.29,7.91,38.23,.73,.23,ivory);
    for(let i=0;i<9;i++)f(0,out+d*.082,7.01+i*.084,37.52,.05,.023,0xc7bb9d);
  }
  f(0,50.41,.32,37.22,5.66,.55,gray);
  for(let i=0;i<4;i++)f(0,53.49+.34*i,.52-.126*i,37.25,.36,.18,gray);
  f(0,50.07,4.86,37.38,5,.38,ivory);
  for(let j=-3;j<=3;j++){
    const q=5.26*j;
    if(j===-2){
      f(q,52.28,3.08,2.23,.98,5.32,0xa65237);
      for(let k=0;k<4;k++){
        const y=4.55-k*1.13;
        f(q,52.81,y,1.2,.126,1.12,ivory);
        panel(c+q,52.893,y,1.14,1.1,1,(ctx,w,h)=>{
          ctx.scale(4,1);ctx.fillStyle='#a65237';ctx.font='bold 200px serif';
          ctx.textAlign='center';ctx.fillText('崇德車站'[k],w/8,198);
        });
      }
    }else{
      for(const k of sides)f(q+k*2.37,52.33,2.68,.46,.58,4.35,ivory);
    }
    f(q,50.74,4.52,1.63,.38,.11,0xffebbb,'arch');
    if(j%2)pools.push([c+q,51,8,8,.63,0xffe7ab]);
  }
  for(let j=0;j<4;j++){
    const z=(j-1.5)*5.26;
    for(const t of sides)f(z+t*1.21,46.33,8.39,.136,.26,.99,dark);
    f(z,46.32,10.01,2.63,.35,2.49,dark);
    f(z,46.55,10.01,2.44,.18,2.32,ivory);
    f(z,46.66,9.09,2.39,.11,.25,0xd62f2b);
    panel(c+z,46.738,10.12,2.23,1.85,1,(ctx,w,h)=>{
      ctx.fillStyle='#f6f4e9';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#174584';ctx.textAlign='center';ctx.textBaseline='middle';
      if(j<3){
        ctx.scale(3.4,1);ctx.font='bold 240px serif';ctx.fillText('崇德站'[j],w/6.8,h*.52);
      }else{
        ctx.scale(2.2,1);ctx.font='bold 90px sans-serif';
        ctx.fillText('Chongde',w/4.4,h*.33,w/2.2-36);
        ctx.fillText('Station',w/4.4,h*.74,w/2.2-56);
      }
    });
  }
  // Entry rail, ramp, flagpole and hedges between the road and office.
  f(13,56.1,.28,9.17,2.31,.38,gray,'box',0,.047);
  f(-13,55,5.2,.14,.14,10.27,dark,'round');
  for(let j=0;j<3;j++){
    shrub(c-15+j*1.89,55,.11,2.78,1.73,c+j);
    tree(c-21+j*1.54,52,-.12,8.96+1.37*j,j+c);
  }
  for(const d of sides){
    f(13,56.1+d*1.12,1.09,9.13,.08,.11,dark,'box',0,.047);
    for(let j=0;j<6;j++)f(8.47+j*1.78,56.1+d*1.12,.79+.08*j,.085,.085,.94,dark);
    for(let j=0;j<4;j++){
      const q=d*(21.4+j*3.32);
      f(q,49,.47,2.76,3.54,.79,gray);
      shrub(c+q,49,.84,3.26,1.58,c+q);
      if(j===1)tree(c+q,49,.84,6.9,c+3*q);
    }
    lamp(c+d*32,53,.17,true);
  }
}
