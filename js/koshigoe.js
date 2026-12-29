/* Enoden street-running section. Road and fixtures follow the same track
   coordinates as the other Koshigoe storefronts and share their clearances. */
export function koshigoe({T,tex,box,lamp,batch,ribbon}){
  const {s:a,e:b}=ROUTE.street,y=RT-.015;
  const asphalt=tex(1024,1024,(c,w,h)=>{
    const rect=(color,x,t,dx,dy)=>{c.fillStyle=color;c.fillRect(x,t,dx,dy);};
    const stripe=(color,x,width)=>rect(color,x-width/2,0,width,h);
    rect('#6d7075',0,0,w,h);
    for(const d of [-1,1]){
      const pos=offset=>w/2+d*offset*w/15;
      // Stone curbs, dark gutter, continuous edge line and faded shoulder.
      stripe('#89877c',pos(6.8),105);
      stripe('#525453',pos(6.39),17);
      stripe('#999586',pos(6.88),45);
      stripe('#627f70',pos(5.89),62);
      stripe('#e1e1d7',pos(5.38),10);
      stripe('#b7b3aa',pos(6.26),3);
      for(let t=0;t<h;t+=64){
        rect('#5b6062',pos(6.92)-21,t,42,2);
        rect('#525457',pos(6.46)-28,t,56,1);
      }
      for(let t=6;t<h;t+=256){
        const x=pos(6.35)-9;
        rect('#212d31',x,t,18,34);
        for(let k=0;k<8;k++)rect('#7e7c76',x,t+k*4,18,2);
      }
      for(const offset of [2.34,4.17]){
        const x=pos(offset),r=23;
        const gradient=c.createLinearGradient(x-r,0,x+r,0);
        gradient.addColorStop(0,'#29273500');gradient.addColorStop(.5,'#2f324c4d');gradient.addColorStop(1,'#29273500');
        rect(gradient,x-r,0,2*r,h);
      }
      stripe('#474b51',pos(.72),8);
      stripe('#808183',pos(.85),4);
      stripe('#575960',pos(1.07),3);
    }
    stripe('#505358',512,56);
    for(let j=0;j<16;j++){
      rect(j%3?'#727272':'#686a69',486,j*64+1,52,62);
      for(const x of [490,534])rect('#444342',x,j*64+5,2,3);
    }
    for(let i=0;i<64000;i++){
      const k=i*13,x=rnd(k)*w,z=rnd(k+5)*h;
      rect(i%2?'#2e312c39':'#dedaca38',x,z,1+2*rnd(k+6),1+rnd(k+3)*4);
    }
  },true);
  ribbon(a,b,2,[[-7.5,y],[7.5,y]],new T.MeshLambertMaterial({map:asphalt}),{u:1/15,v:1/15});

  // All rings are in the YZ plane. Their centre is at the hub, not the rail.
  const covers=[],tires=[],rims=[],frames=[],soft=[],lamps=[],panels=[],cloth=[];
  const circle=new T.CircleGeometry(1,28).rotateX(-Math.PI/2);
  const iron=tex(192,192,(c,w,h)=>{
    c.fillStyle='#34393d';c.fillRect(0,0,w,h);
    for(const r of [92,84,52,21]){
      c.strokeStyle='#828486';c.lineWidth=4;c.beginPath();c.arc(96,96,r,0,2*Math.PI);c.stroke();
    }
    for(let i=0;i<36;i++){
      c.translate(96,96);c.rotate(Math.PI/18);c.translate(-96,-96);
      c.strokeStyle='#696e70';c.lineWidth=3;
      c.beginPath();c.moveTo(95,13);c.lineTo(103,33);c.stroke();
    }
  });
  const shadow=tex(64,64,c=>{
    const g=c.createRadialGradient(32,32,5,32,32,32);
    g.addColorStop(0,'#191421b6');g.addColorStop(1,'#251c2300');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  function cycle(s,x,k){
    const paint=[0x497a87,0xf1d6af,0xb14938,0x40555f][k%4];
    for(const z of [-.55,.55]){
      tires.push({s:s+z,lat:x,h:y+.321});
      rims.push({s:s+z,lat:x,h:y+.321});
      for(let j=0;j<5;j++)box(s+z,x,y+.321,.008,.551,.009,0xbfc3bb,0,j*Math.PI/5);
    }
    // Sloping top tube, fork and chain stays meet the same two wheel hubs.
    const rod=(z0,h0,z1,h1,c,r=.037)=>{
      frames.push({s:s+(z1+z0)/2,lat:x,h:y+(h0+h1)/2,sx:r,sy:Math.hypot(h1-h0,z1-z0),sz:r,
        ax:Math.atan2(z0-z1,h1-h0),c});
    };
    rod(-.55,.32,-.25,.83,paint);rod(-.55,.32,-.05,.28,0x394350);
    rod(-.05,.28,-.25,.83,paint);rod(-.05,.28,.35,.63,paint);
    rod(-.25,.8,.35,.65,paint);rod(.55,.32,.23,1.03,paint);
    box(s-.25,x,y+.885,.15,.074,.23,0x503329);
    box(s+.23,x,y+1.03,.53,.027,.032,0x343b41);
    box(s+.53,x,y+.79,.34,.043,.33,0x65696b);
    for(const d of [-1,1]){
      box(s+.53,x+d*.166,y+.89,.021,.21,.33,0x757e7d);
      box(s+.53+d*.16,x,y+.97,.34,.04,.023,0x676968);
    }
    soft.push({s,lat:x,h:y+.013,sx:.92,sz:2.24});
  }
  const drinks=tex(256,380,(c,w,h)=>{
    const fill=(col,x,t,sx,sy)=>{c.fillStyle=col;c.fillRect(x,t,sx,sy);};
    fill('#e7e6df',0,0,w,h);fill('#3b4a51',7,6,242,184);fill('#aff0f7',11,10,234,176);
    for(let j=0;j<3;j++){
      const top=16+j*54;
      fill('#363737',10,top+39,236,10);fill('#f5f4ed',10,top+49,236,4);
      for(let i=0;i<11;i++){
        const x=17+i*21,n=i+j*11;
        const color=['#e64c35','#276398','#e6aa38','#599959','#d4924c','#2381a8','#7f5951'][Math.floor(rnd(n)*7)];
        fill(color,x,top+9,14,28);fill('#fff7de',x+1,top+15,12,6);
        fill('#f4eadd',x+3,top+(n%3?1:6),8,n%3?8:3);
        fill('#bc311c',x+3,top+41,7,4);
      }
    }
    fill('#416372',166,199,73,53);fill('#262c33',171,204,62,21);fill('#43c997',179,209,39,10);
    fill('#397c99',11,205,144,46);fill('#2a383f',22,279,212,59);fill('#586469',27,284,202,31);
    fill('#384853',0,361,w,19);
  });
  const banner=tex(512,160,(c,w,h)=>{
    c.fillStyle='#fffef9';c.fillRect(0,0,w,h);c.fillStyle='#aaa398';
    c.fillRect(0,10,w,3);c.fillRect(0,h-14,w,3);
    for(let i=1;i<6;i++){c.clearRect(w*i/6-2,15,4,h);c.fillStyle='#807a6d55';c.fillRect(w*i/6-5,10,4,h);}
    c.strokeStyle='#6f6b5f';c.lineWidth=6;
    c.beginPath();c.arc(w/2,h/2,47,0,Math.PI*2);c.stroke();
    for(let j=0;j<3;j++){
      const t=62+j*18;
      c.beginPath();c.moveTo(221,t);
      c.bezierCurveTo(244,t-16,268,t+16,291,t);c.stroke();
    }
  });
  for(let s=a+6;s<b-6;s+=9)for(const d of [-1,1]){
    const seed=s*3+(d>0?1:0),x=6.58+rnd(seed)*1.5,theme=Math.floor(rnd(seed+101)*6);
    // Storefront modules follow the actual shop setback. A narrow entrance
    // or existing streetlight leaves no space for an outside machine.
    const dark=[0x273c49,0x6f3131,0x454d3a,0x426663,0x805138,0x554949][theme];
    const front=d*(x-.68);
    if(theme!==4){
      box(s,front,2.78,1.48,.12,6.67,dark,d*.17);
      box(s,d*(x-1.36),2.528,.08,.31,6.72,dark);
      box(s,d*(x-1.36),2.375,.081,.027,6.72,0xd8c095);
      for(const z of [-2.8,2.8])box(s+z,front,2.47,1.59,.077,.088,0x48433a,-d*.29);
      if(theme===3||theme===1||theme===0){
        box(s,d*(x-.28),2.36,.073,.069,3.37,0x654739);
        cloth.push({s,lat:d*(x-.33),h:1.93,sx:3.16,sy:.91,ry:-d*Math.PI/2,c:theme===1?0xb84932:theme===3?0x487c73:0x36567a});
      }
    }
    const open=z=>Math.abs(((z-a-4)%6+6)%6-3)<1.39&&
      (d<0||Math.abs((z+100)%32-16)<14.6);
    if(x>6.89&&theme===4){
      const q=s+(d>0?1:-1)*1.7;
      if(open(q)){
        const u=d*6.14;
        box(q,u,y+.93,.77,1.86,1.22,0xdee1df);
        box(q,u,y+.87,.79,1.56,1.234,0x387ba2);
        panels.push({s:q,lat:u-d*.405,h:y+.954,sx:1.16,sy:1.78,ry:-d*Math.PI/2});
        lamp(q,u-d*.405,y+1.858,.067,.056,1.19,0xd8feff);
        soft.push({s:q,lat:u,h:y+.014,sx:1.4,sz:1.7});
      }
    }
    if((theme===2||theme===5)&&open(s+1.12))cycle(s+1.12,d*5.88,seed);
    if(theme===1||theme===2){
      lamps.push({s:s-1.95,lat:d*(x-1.04),h:2.09,sx:.19,sy:.275,sz:.19,c:theme===1?0xea4c2b:0xffd8aa});
      box(s-1.95,d*(x-1.04),2.41,.083,.12,.077,0x393a32);
    }
    if(d<0&&s%54===48)covers.push({s:s+1,lat:3.36,h:y+.012});
  }
  batch(circle.scale(.35,1,.35),new T.MeshLambertMaterial({map:iron}),covers,120);
  batch(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),soft,105);
  batch(new T.TorusGeometry(.294,.027,5,18).rotateY(Math.PI/2),new T.MeshLambertMaterial({color:0x1a2426}),tires,125);
  batch(new T.TorusGeometry(.268,.012,4,18).rotateY(Math.PI/2),new T.MeshLambertMaterial({color:0xb9b9b0}),rims,125);
  batch(new T.BoxGeometry(),new T.MeshLambertMaterial(),frames,125);
  batch(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:drinks,emissiveMap:drinks,emissive:0x9aabae}),panels,150);
  batch(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:banner,alphaTest:.4,emissive:0x0d0b07}),cloth,130);
  batch(new T.SphereGeometry(1,10,8),new T.MeshLambertMaterial({emissive:0x853718}),lamps,150);
}
