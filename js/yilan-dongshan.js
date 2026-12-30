'use strict';
// 冬山 • The platform edges and four contact wires share the track datum.
// Architecture and photographs of the canopy, seats and forecourt
// https://architdz.com/portfolio/2008-鐵路宜蘭線冬山站站場提高改建/
// https://commons.wikimedia.org/wiki/File:台鐵冬山車站月台向南拍攝.jpg
// https://commons.wikimedia.org/wiki/File:冬山車站月台向北拍攝.jpg
// https://commons.wikimedia.org/wiki/File:TRA_Dongshan_Station.JPG
// TRA 冬山站雨棚薄膜更新修復工程, figs. 3.2 and 4.1, staggered E/M/W panels
// https://www.railway.gov.tw/tra-tip-web/tip/file/661eda3c-cbec-4479-8175-3a47dc5157ee#page=49
function dongshanStation(api,st,sign,pools){
  const {T,scene,tex,batch,lamp,shrub,tree,ribbon,M}=api;
  const {lot,flush}=touristLots(api);
  const a=platformEntry(st),b=platformEnd(st),mid=(a+b)/2,f=lot(mid,0);
  const axis=2.1,half=7.5,floor=-9.36;
  const steel=0x54616b,iron=0x364048,zinc=0x9da7aa,cream=0xe5e1d3;
  const blue=0x3f627a,red=0xb33832,glass=0x557277,stone=0xaca89f;
  const sides=[-1,1];
  // Station is on a straight. A single tangent also keeps the steel shoes,
  // roof seams and the cutouts in the platforms coincident at every joint.
  function surface(tag,pos,idx,material,uv){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
    mesh.name='dongshan-'+tag;
    mesh.castShadow=mesh.receiveShadow=tag!=='boards';
    scene.add(mesh);R3x.yilanTiles.push([mesh,a,b]);
  }
  function trellis(){
    // The ribs lean out beyond both parapets, then spring back across the
    // tracks. The radii and bay pitch are fitted to the simulated deck.
    const angle=t=>.56*t+(Math.abs(t)>2?Math.sign(t)*.40*(Math.abs(t)-2):0);
    const arc=(q,t,h=0)=>[q,axis+(19.12+h)*Math.sin(angle(t)),3.36+(9.46+h)*Math.cos(angle(t))];
    const frame=[],fi=[],cloth=[],ci=[],uv=[];
    // Sweep the four faces separately to keep a crisp steel section through
    // the curved knees. All principal arches share one indexed mesh.
    function member(q,r,t,u,n,w,depth){
      const base=frame.length/3;
      for(let k=0;k<=n;k++){
        const v=k/n,s=q+(r-q)*v,j=t+(u-t)*v;
        const p=f.point(...arc(s,j)),h=f.point(...arc(s,j,.01)).sub(p).normalize();
        const tangent=f.point(...arc(s+(r-q)*.001,j+(u-t)*.001)).sub(p);
        const side=tangent.clone().cross(h).normalize();
        h.crossVectors(side,tangent).normalize().multiplyScalar(depth/2);
        side.multiplyScalar(w/2);
        for(const i of [0,1,1,2,2,3,3,0]){
          const pt=p.clone().addScaledVector(side,i<2?1:-1).addScaledVector(h,i===1||i===2?1:-1);
          frame.push(pt.x,pt.y,pt.z);
        }
        if(k)for(let i=0;i<8;i+=2){
          const v=base+k*8+i;
          fi.push(v-8,v,v+1,v-8,v+1,v-7);
        }
      }
    }
    for(let j=-8;j<=8;j++){
      const q=j*15;
      for(const d of sides){
        const x=axis+d*16.86;
        member(q,q,d*2,d*3,12,.43,.59);
        f(q,x,-1.48,1.19,1.34,.75,stone);
        f(q,x,-1.14,.93,1.12,.12,iron);
        for(const e of sides){
          if(Math.abs(j+e)>8)continue;
          member(q,q+e*15,0,2*d,13,.33,.47);
        }
        // Arches at the two open ends close the diagonal grid.
        if(Math.abs(j)===8)member(q,q,0,2*d,16,.34,.44);
        if(j<8){
          member(q+half,q+half,0,d,6,.14,.19);
          f.bar(arc(q+half,0,-.07),[q+half+d*half,axis,8.58],.16,iron);
          f.bar(arc(q+half,d,-.14),[q,axis,8.58],.14,iron);
          f.bar(arc(q+half,d,-.14),[q+15,axis,8.58],.14,iron);
        }
        const dir=Math.abs(j)===8?-Math.sign(j):d;
        f.bar([q,axis,8.58],arc(q+dir*half*.72,d*.72,-.16),.16,iron);
      }
      f(q,axis,8.58,.61,.98,.32,steel);
      if(j<8)f(q+half,axis,8.58,15.02,.21,.24,iron);
      // The portal is built into the roof itself. Two suspension points
      // share the central fan. The outer two hang from the curved shoulders.
      if(j%2===0){
        f(q,axis,8.43,.16,6.82,.19,iron);
        for(const d of sides)for(const outer of [false,true]){
          const x=axis+d*(outer?13.5:2.1),arm=x+d*(outer?1.74:1.03);
          if(outer){
            const end=arc(q+(j===8?-half:half),d,-.14);
            f.bar(arc(q,d*2),end,.17,steel);
            f.bar(arc(q,d*2),[q,arm,8.34],.14,iron);
            f.bar(end,[q,arm,8.34],.11,iron);
          }
          f(q,arm,7.41,.13,.13,1.99,steel);
          f.bar([q,arm,8.34],[q,x,RT+6.3],.085,zinc);
          for(const y of [RT+6.3,RT+5.46]){
            f.bar([q,arm,y+.1],[q,x,y],.074,iron);
            for(let i=1;i<=4;i++)f(q,arm-d*i*.077,y+.08,.16,.045,.16,0x8c6750);
          }
        }
      }
    }
    surface('arches',frame,fi,new T.MeshLambertMaterial({color:0x717e86,side:T.DoubleSide}));
    // 12 centre diamonds, 11 each side and 10 scallops per edge. Shape
    // each patch in the same arc coordinates as the crossing steel.
    function panel(q,side,edge){
      const n=8,base=cloth.length/3;
      for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
        const u=i/n,v=j/n;
        const l=edge?2*u-1:u+v-1;
        const t=edge?side*(1+Math.abs(l)+(1-Math.abs(l)-.18*(1-l*l))*v):side+u-v;
        const y=.263+.17*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
        const p=f.point(...arc(q+half*l,t,y));
        cloth.push(p.x,p.y,p.z);uv.push(u,v);
        if(i&&j){
          const k=base+i*(n+1)+j;
          ci.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
        }
      }
      if(edge)for(let j=-5;j<5;j++){
        const rim=u=>arc(q+half*u,side*(2-.18*(1-u*u)),.21);
        f.bar(rim(j/5),rim((j+1)/5),.125,steel);
      }
    }
    for(let i=-6;i<6;i++)panel(i*15+half,0,false);
    for(const d of sides){
      for(let i=-5;i<=5;i++)panel(i*15,d,false);
      for(let i=-5;i<5;i++)panel(i*15+half,d,true);
    }
    const weave=tex(256,256,(c,w,h)=>{
      c.fillStyle='#f4f0e5';c.fillRect(0,0,w,h);
      for(let i=0;i<2300;i++){
        c.fillStyle=i%2?'#fffee716':'#60472309';
        c.fillRect(w*rnd(i+64),h*rnd(i+27),2+rnd(i+91)*8,4);
      }
      c.strokeStyle='#82775e61';c.lineWidth=1.3;c.strokeRect(1,1,w-2,h-2);
      c.beginPath();c.moveTo(w,0);c.lineTo(0,h);c.stroke();
    });
    const ptfe=new T.MeshLambertMaterial({map:weave,emissiveMap:weave,side:T.DoubleSide});
    ptfe.onBeforeRender=()=>ptfe.emissive.setHex(ENV.key==='night'?0x312c26:ENV.key==='dusk'?0x705e50:0xa8a5ad);
    surface('membrane',cloth,ci,ptfe,uv);
  }
  // One atlas for both faces of the numbered lamp standards, the four
  // departure boards, exit arrows, two kite murals and the street lettering.
  const boards=[],indices=[],uv=[];
  const atlas=tex(1024,1024,(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle';
    const txt=(s,x,y,size,col,max)=>{
      c.fillStyle=col;c.font='bold '+size+'px sans-serif';c.fillText(s,x,y,max);
    };
    c.fillStyle='#f6f4e9';c.fillRect(0,0,w,h);
    for(let i=0;i<12;i++)txt(i+1,42+i*84,44,64,'#b92929',78);
    for(const [i,id] of ['2A','2B','1B','1A'].entries()){
      const y=88+i*136;
      c.fillStyle='#e7e4d9';c.fillRect(0,y,560,131);
      txt(id,68,y+40,55,'#15232a',124);
      txt(i<2?'往蘇澳、花蓮':'往宜蘭、臺北',68,y+90,20,'#132329',117);
      txt('車次　　 開往　　 車種　　 備註',340,y+21,22,'#14242a',398);
      for(const r of [0,1]){
        const yy=y+41+r*44;
        c.fillStyle=i===0||i===2?'#1a3028':'#827a6d';c.fillRect(136,yy,411,38);
        if(i===0||i===2)txt(r?'         區間車      Local Train':i?'↑　羅東　 宜蘭　 臺北':'↑　蘇澳新　 蘇澳',340,yy+21,25,r?'#ff795c':'#90eb60',400);
      }
    }
    c.clearRect(560,88,464,541);
    // Painted mountain and wave motif on the fin of the kite seats.
    c.save();c.beginPath();c.moveTo(565,580);c.lineTo(568,233);
    c.lineTo(785,94);c.lineTo(1017,235);c.lineTo(1000,578);
    c.lineTo(793,481);c.closePath();c.clip();
    c.fillStyle='#e3d2a1';c.fillRect(560,90,464,509);
    for(let i=0;i<9;i++){
      c.fillStyle=['#76569d','#cd6b41','#ccaf41','#608749','#28756d','#315273','#509ab0','#90537d','#e9ad82'][i];
      c.beginPath();c.moveTo(550,610);
      for(let x=550;x<=1030;x+=5)c.lineTo(x,165+i*38+31*Math.sin(x*.018+i*.51)+11*Math.cos(x*.042));
      c.lineTo(1030,610);c.fill();
    }
    c.restore();
    c.fillStyle='#f8ca38';c.fillRect(0,642,210,101);txt('↓ 出口',105,694,54,'#192a2e',195);
    c.clearRect(0,752,w,272);
    txt('冬 山 車 站',512,843,166,'#f1dcab',958);
    txt('Dongshan Station',512,968,91,'#f3e7c0',935);
  });
  function face(q,x,y,w,h,r,u,v,du,dv){
    const k=boards.length/3;
    for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
      const d=w*(i-.5);
      const p=f.point(q+d*Math.sin(r),x+d*Math.cos(r),y+h*(j-.5));
      boards.push(p.x,p.y,p.z);uv.push((u+du*i)/1024,1-(v+dv*(1-j))/1024);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function standard(q,x,d,car){
    f(q,x,PT+1,.52,.55,2,blue);
    f(q,x,PT+2.53,.16,.17,2.04,steel);
    f(q,x,PT+3.38,.47,.54,.69,blue);
    f(q,x,PT+3.26,.15,5.26,.14,iron);
    for(const e of sides){
      f(q,x+e*.19,PT+2.43,.06,.05,1.67,zinc);
      f.bar([q,x,PT+3.54],[q,x+e*.87,PT+4.12],.079,iron);
      lamp(mid+q,x+e*.88,PT+4.1,.53,.095,.24,0xfff0ca);
      f(q,x+e*2.45,PT+3,.09,.42,.46,steel);
      for(const l of sides)face(q+l*.05,x+e*2.45,PT+3,.37,.39,l<0?0:Math.PI,1+(car-1)*84,1,82,81);
    }
    if(car%2){
      f(q-.33,x,PT+.81,.17,.51,1.62,red);
      for(const h of [.44,.96,1.19])f(q-.425,x,PT+h,.025,.15,.044,cream);
    }
    if(car===5||car===9)for(const e of sides){
      const xx=x+e*1.32;
      for(const z of sides)f(q,xx+z*.8,PT+3.04,.045,.054,.42,iron);
      f(q,xx,PT+2.65,.14,2.04,.54,iron);
      const i=(d>0?2:0)+(d===e?1:0);
      for(const l of sides)face(q+l*.075,xx,PT+2.65,2,.49,l<0?0:Math.PI,2,89+136*i,555,129);
    }
    pools.push([mid+q,x,21,8,PT+.047,0xdbede8]);
  }
  function seats(q,x,kite){
    for(let i=-1;i<=1;i++){
      const s=q+i*.56,tint=kite?[0xe5a62d,0xc8bc30,0xc24478][i+1]:0x367eaf;
      f(s,x,PT+.48,.53,.62,.11,tint);
      f(s,x+.27,PT+.71,.52,.11,.48,tint,'box',-.13);
      f(s+.24,x,PT+.65,.038,.45,.04,zinc);
    }
    for(const e of sides)f(q+e*.62,x,PT+.24,.095,.53,.46,zinc);
    if(kite){
      f(q,x+.36,PT+1.48,.087,.07,2.85,steel);
      for(const l of sides)face(q,x+.36+.04*l,PT+2,2.2,2.58,l*Math.PI/2,562,89,460,504);
    }
  }
  function stairs(lo,hi,x,d){
    const q=d>0?lo:hi,len=hi-lo;
    f((lo+hi)/2,x,.055,len,2.78,.07,iron);
    for(let i=0;i<10;i++){
      f(q+d*(i+.5)*.33,x,PT-.08-i*.165,.334,2.67,.16,0x9e9b90);
      f(q+d*(i+.08)*.33,x,PT-.008-i*.165,.047,2.62,.033,cream);
    }
    // Side walls and handrails descend from each landing to the open hall.
    for(const z of sides){
      const xx=x+z*1.39;
      f((lo+hi)/2,xx,PT+.35,len,.13,.74,0x839696);
      for(const y of [.74,.99])f((lo+hi)/2,xx,PT+y,len,.068,.067,iron);
      for(let i=0;i<=10;i++)f(lo+len*i/10,xx,PT+.54,.069,.087,1.05,steel);
      f.bar([q,xx,PT+.94],[q+3.32*d,xx-z*.14,PT-.72],.073,zinc);
      f(q,xx,PT+1.51,.14,.16,3.02,blue);
    }
    f(q,x,PT+2.81,.13,2.94,.46,blue);
    for(const z of sides)face(q+z*.081,x,PT+2.8,.91,.43,z<0?0:Math.PI,1,643,208,99);
    const bottom=q+len*d;
    f(bottom,x,PT*.5,1.18,2.87,PT,glass);
    f(bottom,x,PT+.5,.15,2.82,1,steel);
    // The viaduct slab separates the concealed middle flight.
    for(let j=0;j<41;j++){
      f(bottom-d*(j+.5)*.31,x,floor+.08+j*.17,.316,2.68,.17,stone);
    }
    for(const z of sides)for(const dy of [-.18,1])
      f.bar([bottom,x+z*1.28,floor+dy],[bottom-12.71*d,x+z*1.28,floor+6.97+dy],.1,iron);
  }
  const signs=[];
  function platform(d){
    const x=axis+d*7.8,len=b-a;
    // The slab is split around the stairwells. A recessed riser, coping,
    // warning studs, drainage slots and course lines run along both faces.
    for(const z of sides){
      const edge=x+4.01*z;
      f(0,x+z*2.65,(PT-.21)/2,len,2.45,PT-.16,0x8c8981);
      f(0,x+z*2.71,PT-.105,len,2.60,.21,0xc6c1b6);
      f(0,edge-z*.13,PT+.007,len,.26,.014,cream);
      ribbon(a,b,6,[[edge-z*.31,PT+.012],[edge-z*.62,PT+.012]],M.tact,{u:3,v:3});
      for(const i of [.88,1.66])f(0,edge-z*i,PT+.007,len,.042,.013,0x817f76);
      for(let j=-26;j<=26;j++){
        f(j*5,edge-z*.026,PT-.09,.016,.069,.19,0x817d76);
        f(j*5,edge-z*.124,PT-.63,.28,.041,.21,iron);
      }
      // End gates sit well inside the yellow strips.
      const q=z*(len/2-.38);
      for(let i=-3;i<=3;i++)f(q,x+i,PT+.51,.08,.08,1.02,iron);
      for(const h of [.45,1.01])f(q,x,PT+h,.076,6.1,.072,iron);
    }
    for(const [s,t] of [[-len/2,-10],[7,33],[50,len/2]]){
      f((s+t)/2,x,PT/2,t-s,2.82,PT,0xb8b3a9);
    }
    stairs(-10,7,x,1);stairs(33,50,x,-1);
    f(20,x,(floor+PT+3.69)/2,3.29,2.84,PT+3.69-floor,glass);
    f(20,x,PT+3.78,3.48,3.07,.22,steel);
    for(const e of sides){
      for(const u of [-1,0,1])f(20+1.58*u,x+1.43*e,PT+1.83,.1,.1,3.64,zinc);
      for(const y of [.1,1.13,2.35,3.59])f(20,x+1.44*e,PT+y,3.29,.08,.1,iron);
      for(const h of [floor,PT])f(20+1.656*e,x,h+1.11,.08,1.48,2.22,zinc);
    }
    [-112,-92,-72,-52,-32,-14,11,29,53,73,93,113].forEach((q,i)=>standard(q,x,d,12-i));
    for(const q of [-103,-61,-23,62,103]){
      f(q,x,PT+1.96,3.2,.14,1.39,blue);
      for(const e of sides){
        f(q+1.34*e,x,PT+.68,.096,.092,1.38,zinc);
        signs.push({s:mid+q,lat:x+e*.078,h:PT+1.96,ry:e*Math.PI/2});
      }
    }
    for(const q of [-86,-76,-47,-36,-18,56,69,91])seats(q,x,q===-47||q===56);
    for(const q of [-120,-96,-66,-41,79,97,122]){
      f(q,x,PT+.06,2.6,1.37,.14,0x9c745c);
      for(let i=-1;i<=1;i++)shrub(mid+q+i*.76,x,PT+.1,.79,.56,q+i);
      if(Math.abs(q)<102)tree(mid+q,x,PT+.1,3.9,q+412);
    }
  }
  function forecourt(){
    // The ticket office is a free-standing brick pavilion under the
    // viaduct. The passage on its north side stays open to the east.
    f(20,15,floor-.12,99.78,73.86,.24,0xb3b1a3);
    f(20,48.9,floor+.02,99.77,6.07,.04,0x797c79);
    f(20,32.3,floor+.022,43.55,14.75,.044,0xb68976);
    // Outer supports at -26 and +66 are part of the river viaduct.
    for(const q of [11.5,28.5]){
      f(q,axis,-2.38,2.08,32.3,.69,stone);
      for(const d of sides){
        const x=axis+7.8*d;
        f(q,x,floor+.24,2.46,3.38,.48,0x878481);
        for(const z of sides)f.bar([q,x+z*.59,floor],[q,x+z*4.92,-2.64],1.12,0xb5b3aa,'box',1.75);
      }
    }
    for(const q of [-16.5,56.5]){
      f(q,13,floor+2.56,13.8,7.48,5.12,0x875239);
      f(q,13,floor+5.26,14.38,8.43,.29,steel);
      for(let j=1;j<24;j++)f(q,16.76,floor+j*.213,13.82,.045,.019,0xb18461);
      for(const i of [-4,0,4]){
        f(q+i,16.84,floor+1.76,3.28,.16,1.91,glass);
        f(q+i,16.95,floor+1,3.57,.33,.12,cream);
        f(q+i,16.96,floor+1.98,.083,.09,1.72,zinc);
      }
      if(q>0)face(q,16.91,floor+3.92,7.1,1.89,Math.PI/2,1,752,1022,271);
    }
    for(let j=-2;j<=2;j++){
      f(20+j*1.23,15.69,floor+.5,.36,1.46,1,steel);
      f(20+j*1.23,15.69,floor+1.04,.38,1.49,.12,blue);
      lamp(mid+20+j*1.23,16.43,floor+.96,.055,.069,.19,0x71de75);
    }
    for(const q of [-9,8,20,31,46]){
      lamp(mid+q,15,-2.37,.44,.09,2.35,0xffedcd);
      pools.push([mid+q,15,21,17,floor+.08,0xffddad]);
      f(q,21,floor+.43,.78,.78,.81,cream,'taper');
      shrub(mid+q,21,floor+.85,1.16,.71,813+q);
    }
    // Stacked kites on a low round plinth. Swept ribbon tails reach
    // the paving on each side of the sculpture.
    const q=24,x=32;
    f(q,x,floor+.32,6.34,5.7,.62,stone,'round');
    f(q,x,floor+.92,4.98,4.44,.64,0x9f9884,'round');
    for(let i=0;i<3;i++){
      const s=q+i*1.13,y=floor+3.39+i*1.26;
      f.bar([q,x,floor+1],[s,x,y+.29],.11,zinc);
      for(const d of sides){
        face(s,x+d*.071,y,5.32-i*.72,3.88-i*.65,d*Math.PI/2,562,89,460,504);
        let p=[s+d*(2.44-i*.32),x,y+.89];
        for(let j=1;j<=13;j++){
          const end=[s+d*(2.44-i*.32+.18*j+.32*Math.sin(1.3*j+i)),x+.46*Math.sin(.54*j+i),y+.89-(y+.83-floor)*j/13];
          f.bar(p,end,.085,[0xe1c831,0xc93665,0x3288aa][i]);p=end;
        }
      }
    }
    for(const s of [-23,-13,2,40,58]){
      f(s,42,floor+.14,8.33,2.02,.27,0x91664f);
      for(let j=-3;j<=3;j++)shrub(mid+s+j,42,floor+.3,1.17,.81,710+j+s);
      tree(mid+s,42,floor+.24,6.8+s*.014,110+s);
    }
    for(const s of [46,52,58]){
      f(s,28,floor+1.64,.24,.24,3.28,blue);
      for(const d of sides){
        f.bar([s,28,floor+2.3],[s+d*2.5,28,floor+3.63],.13,blue);
        f(s+d*1.42,28,floor+3.79,2.89,4.32,.14,cream,'box',0,-d*.089);
      }
    }
  }
  trellis();
  for(const d of sides)platform(d);
  forecourt();
  batch(new T.PlaneGeometry(3.11,1.31),sign,signs,490);
  surface('boards',boards,indices,new T.MeshLambertMaterial({map:atlas,emissiveMap:atlas,emissive:0x444444,alphaTest:.4}),uv);
  flush();
}
