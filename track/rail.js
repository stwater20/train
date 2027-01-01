// One grid unit per parcel. The centreline sampler is shared by rails and rolling stock.
(() => {
'use strict';
window.makeRail = (T, group, level) => {
  const quality=window.railFX?.level??1,night=level.theme==='dusk';
  const steel = 0x32404a, brass = 0xffb735, red = 0xd53429, cream = 0xffefc7,
    coal = 0x1f2a34, glass = 0x284758, ash = 0x667984;
  const mat = new T.MeshStandardMaterial({vertexColors:true, roughness:.57});
  const block = new T.BoxGeometry(), tube = new T.CylinderGeometry(1,1,1,12);
  const transform = new T.Matrix4(), vec = new T.Vector3(), col = new T.Color();
  // Merge rigid parts by motion, not by paint. One draw for the entire track.
  function build() {
    const v=[], normals=[], colors=[], idx=[];
    function part(base, c, x,y,z, a,b,d, yaw,roll, pitch=0) {
      const {position, normal}=base.attributes, offset=v.length/3;
      transform.makeRotationFromEuler(new T.Euler(pitch,-yaw,roll,'YXZ'));
      col.set(c);
      if(T.ColorManagement.legacyMode)col.convertSRGBToLinear();
      for(let i=0;i<position.count;i++){
        vec.set(position.getX(i)*a,position.getY(i)*b,position.getZ(i)*d).applyMatrix4(transform);
        v.push(vec.x+x,vec.y+y,vec.z+z);
        vec.fromBufferAttribute(normal,i).applyMatrix4(transform);
        normals.push(vec.x,vec.y,vec.z);
        colors.push(col.r,col.g,col.b);
      }
      const index=base.index;
      if(index) for(let j=0;j<index.count;j++)idx.push(index.array[j]+offset);
      else for(let j=0;j<position.count;j++)idx.push(j+offset);
    }
    return {
      box:(c,x,y,z,a,b,d,yaw=0,roll=0)=>part(block,c,x,y,z,a,b,d,yaw,roll),
      slope:(c,x,y,z,a,b,d,pitch)=>part(block,c,x,y,z,a,b,d,0,0,pitch),
      cyl:(c,x,y,z,r,h,axis='y')=>part(tube,c,x,y,z,r,h,r,axis==='z'?Math.PI/2:0,axis==='y'?0:-Math.PI/2),
      mesh(parent=group){
        const geo=new T.BufferGeometry();
        for(const [k,data] of [['position',v],['normal',normals],['color',colors]])geo.setAttribute(k,new T.Float32BufferAttribute(data,3));
        geo.setIndex(idx);
        const m=new T.Mesh(geo,mat);
        m.receiveShadow=m.castShadow=true;
        parent.add(m);
        return m;
      }
    };
  }

  // Follow a barrel vault with folded sheet metal, dark rain gutters and
  // transverse standing seams. All panels are baked into the vehicle mesh.
  function roof(b,x,y,length,rise,enamel){
    const count=quality===0?4:8;
    const profile=t=>y+rise*(1-t*t);
    const ribs=quality===0?[]:enamel?[-.34,.34]:[-.41,-.15,.15,.41];
    const half=.21;
    for(let i=0;i<count;i++){
      const t=i*2/count-1,u=t+2/count;
      const dz=(u-t)*half,dy=profile(u)-profile(t);
      const angle=Math.atan2(-dy,dz),z=half*(t+u)/2,h=(profile(t)+profile(u))/2;
      const face=enamel?(h>y+.02?0xe4392c:0xb8231d):(night?0xddd1b8:0xe0dac7);
      const span=Math.hypot(dz,dy)+.002;
      b.slope(face,x,h,z,length,.024,span,angle);
      for(const k of ribs)b.slope(enamel?0xff7050:0xaba99a,x+k*length,h+.013,z,.007,.008,span,angle);
    }
    for(const side of [-1,1])b.cyl(steel,x,y-.011,side*.205,.01,length,'x');
  }

  function vehicle(engine){
    const b=build(), {box,cyl}=b;
    // Local +X faces forward. Frame, buffer beams, bogies and motion gear.
    box(coal,0,.146,0,.72,.081,.286);
    for(const end of [-1,1]){
      box(engine?0x97211b:steel,.348*end,.159,0,.046,.092,.38);
      for(const side of [-1,1])cyl(coal,.38*end,.15,side*.113,.03,.04,'x');
    }
    for(const side of [-1,1]){
      for(const x of (engine?[-.23,-.046,.175,.274]:[-.27,-.17,.17,.27])){
        const r=engine&&x<0?.09:.055;
        cyl(coal,x,.086+r,side*.134,r,.045,'z');
        cyl(engine?0xa42720:ash,x,.086+r,side*.16,r*.79,.012,'z');
        cyl(brass,x,.086+r,side*.17,r*.28,.017,'z');
        if(engine&&x<0)for(let j=0;j<3;j++){
          box(0xdf8362,x,.086+r,side*.167,.134,.009,.006,0,j*Math.PI/3);
        }
      }
      if(engine){
        box(brass,-.226,.314,side*.19,.094,.056,.013);
        for(const k of [-1,0,1])box(cream,-.226+k*.019,.314,side*.198,.008,.034,.005);
        box(steel,-.329,.199,side*.21,.11,.022,.051);
        for(const y of [.261,.443])box(brass,-.306,y,side*.19,.012,.012,.014);
        box(cream,-.342,.262,side*.197,.014,.13,.014);
        box(cream,-.224,.444,side*.19,.012,.118,.009);
        for(const y of [.401,.51])box(0xad5c2a,-.226,y,side*.19,.201,.012,.009);
        for(const x of [-.016,.073,.183])cyl(brass,x,.302,side*.137,.013,.012,'z');
        // Copper steam pipe and small brackets along the boiler.
        cyl(0xba6d38,.091,.314,side*.153,.012,.345,'x');
        for(const x of [.019,.215])box(steel,x,.314,side*.154,.022,.031,.032);
      }
    }
    box(engine?red:0x1b735f,0,.211,0,.734,.043,.383);
    box(cream,0,.237,0,.74,.012,.387);
    if(engine){
      // Enamel boiler, smokebox, bell and flared stack.
      cyl(red,.102,.346,0,.139,.425,'x');
      for(const x of [-.056,.116,.235])cyl(brass,x,.346,0,.143,.018,'x');
      cyl(coal,.304,.346,0,.144,.112,'x');
      cyl(ash,.362,.346,0,.116,.009,'x');
      cyl(steel,.37,.346,0,.096,.017,'x');
      cyl(brass,.39,.348,0,.05,.033,'x');
      cyl(cream,.407,.348,0,.039,.008,'x');
      // Headlamp housing, retaining ring and pilot handrails.
      cyl(coal,.355,.495,0,.049,.066,'x');
      cyl(brass,.39,.495,0,.049,.012,'x');
      cyl(cream,.398,.495,0,.038,.009,'x');
      for(const s of [-1,1]){
        box(brass,.338,.284,s*.166,.013,.101,.013);
        box(steel,.317,.339,s*.166,.058,.012,.012);
        cyl(steel,.362,.348,s*.109,.011,.018,'x');
      }
      cyl(coal,.263,.532,0,.052,.173);
      cyl(steel,.263,.607,0,.076,.052);
      cyl(brass,.263,.64,0,.073,.016);
      cyl(coal,.263,.65,0,.057,.012);
      cyl(brass,.033,.497,0,.065,.073);
      cyl(0xffd267,.033,.537,0,.053,.018);
      for(const side of [-1,1]){
        box(brass,.122,.381,side*.151,.37,.014,.013);
        cyl(steel,.232,.211,side*.166,.044,.155,'x');
      }
      box(0xb1211c,-.226,.344,0,.27,.218,.365);
      box(cream,-.226,.45,0,.271,.151,.369);
      box(glass,-.226,.456,0,.196,.102,.373);
      box(glass,-.226,.456,0,.274,.102,.263);
      box(red,-.226,.456,0,.032,.11,.376);
      box(brass,-.226,.317,0,.11,.054,.37);
      // Sunshades, polished window sills, whistle, boiler door and footplate.
      box(coal,-.226,.54,0,.325,.043,.407);
      box(0x89221d,-.226,.56,0,.328,.034,.34);
      roof(b,-.226,.549,.341,.049,true);
      for(const s of [-1,1]){
        box(brass,-.226,.395,s*.196,.246,.014,.013);
        box(0x7bb1ba,-.226,.484,s*.187,.193,.014,.004);
        box(steel,-.226,.522,s*.199,.252,.012,.03);
        box(0xfccb6f,-.244,.259,s*.19,.182,.009,.008);
        cyl(0xffd485,.238,.438,s*.128,.009,.046,'y');
        for(let j=0;j<6;j++)box(steel,.395,.143,s*(.015+j*.024),.025,.089,.011,0,.23);
      }
      cyl(0xc79547,-.056,.496,-.046,.016,.098);
      cyl(0xffc963,-.056,.546,-.046,.025,.012);
      if(quality)for(let n=0;n<12;n++){
        const a=n*Math.PI/6;
        cyl(0xc7cbbb,.372,.346+.104*Math.cos(a),.104*Math.sin(a),.007,.015,'x');
      }
      box(steel,-.239,.615,0,.121,.02,.153);
      box(ash,-.239,.63,0,.102,.014,.129);
      for(let i=-2;i<=2;i++)box(coal,-.239+i*.019,.64,0,.009,.005,.103);
    } else {
      box(0x207766,0,.297,0,.688,.118,.365);
      box(cream,0,.411,0,.688,.17,.365);
      box(brass,0,.34,0,.689,.019,.369);
      for(let i=-2;i<=2;i++){
        box(glass,i*.13,.42,0,.101,.101,.371);
        box(0x689f9f,i*.13,.452,0,.097,.018,.374);
      }
      box(glass,0,.418,0,.691,.101,.189);
      for(const side of [-1,1]){
        box(0xf9ce82,0,.359,side*.19,.671,.013,.01);
        box(0xe4b557,0,.258,side*.186,.687,.009,.008);
        box(0x104136,0,.477,side*.193,.696,.013,.018);
        for(let i=-2;i<=2;i++)box(cream,i*.13,.42,side*.188,.009,.098,.007);
        if(quality)for(let i=-2;i<=2;i++){
          box(0x0f5e54,i*.13,.294,side*.184,.11,.047,.006);
          box(0x389180,i*.13,.276,side*.188,.1,.005,.005);
        }
        for(const n of [-1,1]){
          const x=.306*n;
          box(brass,x,.299,side*.187,.044,.023,.015);
          box(steel,.33*n,.177,side*.199,.083,.015,.076);
        }
      }
      box(0x194c48,0,.504,0,.747,.044,.41);
      box(0xb8b8ac,0,.534,0,.741,.042,.318);
      roof(b,0,.521,.745,.047,false);
      for(const x of [-.2,0,.2]){
        box(steel,x,.584,0,.091,.017,.127);
        box(0x95a5a4,x,.596,0,.085,.016,.12);
        for(let i=-2;i<=2;i++)box(0x425560,x+i*.014,.606,0,.008,.006,.096);
      }
      for(const s of [-1,1])cyl(red,-.353,.302,s*.124,.018,.031,'x');
    }
    return b.mesh();
  }

  function person(i){
    const b=build(),{box,cyl}=b;
    const coat=[0x2168aa,0xf48b28,0x9e456a][i];
    for(const s of [-1,1])box(coal,s*.023,.032,0,.03,.064,.049);
    box(coat,0,.097,0,.095,.097,.072);
    box(0xffcf9a,0,.173,0,.091,.083,.084);
    for(const s of [-1,1])box(coal,s*.019,.174,.043,.009,.012,.006);
    box(0x764126,0,.103,-.049,.072,.08,.038);
    box(0xc08b4a,0,.121,-.068,.075,.029,.005);
    box(cream,0,.139,.038,.058,.012,.006);
    box(0x633d2a,0,.202,0,.1,.03,.093);
    cyl(i===1?cream:brass,0,.231,0,.056,.042);
    box(i===1?cream:brass,0,.216,.019,.114,.012,.113);
    for(const s of [-1,1]){
      box(coat,s*.055,.114,0,.029,.049,.048);
      box(0xffcf9a,s*.055,.084,0,.031,.031,.044);
    }
    return b.mesh();
  }

  function station(kind,x,z){
    const b=build(),{box,cyl}=b;
    const depot=kind==='S'||kind==='F', paint=kind==='F'?0xcf3328:kind==='S'?0x188068:0x266daa;
    box(0x746553,0,.049,0,.8,.098,.188);
    box(0xe6d5ac,0,.11,0,.825,.03,.207);
    for(let i=-3;i<=3;i++)box(0x9c927f,.114*i,.125,-.016,.004,.003,.166);
    for(let i=-2;i<=2;i++)box(0x534940,.162*i,.048,.096,.092,.06,.009);
    box(coal,0,.044,.102,.794,.014,.014);
    box(0xffb633,0,.13,.077,.81,.011,.026);
    for(let n=0;n<7;n++)box(cream,n*.12-.36,.132,.075,.058,.011,.014);
    const post=depot?-.29:-.328;
    cyl(steel,post,.32,-.022,.024,.412);
    cyl(coal,post,.177,-.022,.046,.115);
    if(depot){
      box(paint,post+.119,.46,-.022,.244,.126,.019);
      for(let i=0;i<4;i++)for(let j=0;j<2;j++)
        if(kind==='F'?(i+j)%2:!j)box(cream,post+.03+i*.059,.431+j*.058,-.022,.06,.058,.023);
      cyl(brass,post,.55,-.022,.033,.05);
      // A baggage trolley and travelling trunks.
      box(0x7c472b,.255,.18,-.005,.181,.108,.115);
      box(0xca8342,.255,.244,-.005,.163,.056,.109);
      for(const n of [.212,.296])box(brass,n,.207,-.005,.012,.165,.118);
    } else {
      cyl(cream,post,.468,-.022,.081,.028,'z');
      cyl(paint,post,.468,-.022,.064,.033,'z');
      box(cream,post,.47,-.022,.081,.016,.037);
    }
    const mesh=b.mesh(), people=[];
    for(let i=0;i<Number(kind);i++)people.push(person(i));
    return {x,z,mesh,people,index:-1};
  }
  const stops=[];
  level.rows.forEach((row,z)=>Array.from(row).forEach((c,x)=>{
    if('SF123'.includes(c))stops.push(station(c,x,z));
  }));

  // Rounded corners with constant speed along each arc. Distance values are in tiles.
  const radius=.46, turnCost=radius*(Math.PI/2-2);
  let segments=[], trackMesh;
  function at(d){
    let i=0;
    while(i+1<segments.length && d>segments[i].pre+.5+segments[i].loss)i++;
    const {x,z,ax,az,bx,bz,pre,loss}=segments[i];
    const e=d-pre;
    if(loss===0||e<=-radius)return {x:x+ax*e,z:z+az*e,dx:ax,dz:az};
    if(e>=radius+loss)return {x:x+bx*(e-loss),z:z+bz*(e-loss),dx:bx,dz:bz};
    const angle=1+e/radius, s=Math.sin(angle), c=Math.cos(angle);
    return {x:x+radius*(ax*(s-1)+bx*(1-c)),z:z+radius*(az*(s-1)+bz*(1-c)),
      dx:ax*c+bx*s,dz:az*c+bz*s};
  }
  function drawTile(b,segment){
    const {box}=b,{x,z,pre,loss}=segment, bridge=level.rows[z][x]==='~';
    const start=pre-.5, span=1+loss, count=loss?8:1;
    // Sweep separate caps and rail webs along both sides of the curved centreline.
    for(let j=0;j<count;j++){
      const a=at(start+span*j/count), q=at(start+span*(j+1)/count);
      const beam=(offset,y,height,width,c)=>{
        const x1=a.x-a.dz*offset,z1=a.z+a.dx*offset,x2=q.x-q.dz*offset,z2=q.z+q.dx*offset;
        box(c,(x1+x2)/2,y,(z1+z2)/2,Math.hypot(x2-x1,z2-z1)+.006,height,width,Math.atan2(z2-z1,x2-x1));
      };
      if(!bridge){
        beam(0,.005,.011,.465,0x695f56);
        beam(0,.014,.014,.423,0x938678);
      }
      for(const side of [-1,1]){
        beam(side*.123,.061,.038,.035,steel);
        beam(side*.123,.084,.012,.03,0xd1d8d4);
        if(bridge){
          beam(side*.208,-.052,.123,.049,0x344e4f);
          beam(side*.244,.146,.032,.033,0xc24529);
        }
      }
    }
    const ties=loss?4:6;
    for(let j=0;j<ties;j++){
      const p=at(start+(j+.5)*span/ties), yaw=Math.atan2(p.dz,p.dx);
      box(j%2?0x6d4935:0x785139,p.x,.033,p.z,bridge?.139:.085,.036,bridge?.51:.377,yaw);
      if(quality)for(const side of [-1,1]){
        const o=side*.123;
        box(0x443e3a,p.x-o*p.dz,.052,p.z+o*p.dx,.059,.01,.086,yaw);
        if(quality>1)box(ash,p.x-o*1.25*p.dz,.059,p.z+o*1.25*p.dx,.018,.013,.013,yaw);
        if(!bridge){
          const edge=side*(.202+.022*Math.cos((x+z*33+j)*8.12));
          box(j%3===1?0x665e58:0xb5aaa0,p.x-edge*p.dz,.013,p.z+edge*p.dx,.043,.021,.034,yaw+j);
        }
      }
      if(bridge&&(j===0||j===ties-1||j===2))for(const side of [-1,1]){
        box(0x953322,p.x-side*.244*p.dz,.069,p.z+side*.244*p.dx,.032,.177,.033,yaw);
      }
    }
    if(bridge){
      const p=at(start+span*.5), yaw=Math.atan2(p.dz,p.dx);
      box(0x817d6a,p.x,-.151,p.z,.198,.214,.41,yaw);
      box(0xb8ad93,p.x,-.077,p.z,.24,.083,.534,yaw);
    }
  }

  function placePlatform(stop){
    const {x,z,mesh}=stop;
    stop.index=segments.findIndex(e=>e.x===x&&e.z===z);
    stop.arrival=null;
    const segment=segments[stop.index];
    // Keep the platform on the outside of a bend, within its parcel.
    let tx=1, tz=0, dist=.349;
    if(segment){
      const {ax,az,bx,bz,loss}=segment;
      if(loss){
        const side=(ax*bz-az*bx)*Math.SQRT1_2;
        tx=(ax+bx)*side; tz=(az+bz)*side;
        dist=.173;
      } else if(az){tx=0;tz=-1;}
    }
    mesh.position.set(x+tz*dist,0,z-tx*dist);
    mesh.rotation.y=-Math.atan2(tz,tx);
    mesh.updateMatrix();
    for(const p of stop.people)p.rotation.y=mesh.rotation.y;
  }
  function track(path){
    if(!path.length)return;
    let pre=0;
    const b=build();
    segments=path.map(([x,z],i)=>{
      const last=path[i-1],next=path[i+1];
      const ax=last?x-last[0]:next?next[0]-x:1;
      const az=last?z-last[1]:next?next[1]-z:0;
      const bx=next?next[0]-x:ax, bz=next?next[1]-z:az;
      const loss=(ax*bz-az*bx)?turnCost:0;
      const segment={x,z,ax,az,bx,bz,pre,loss,mid:pre+loss/2};
      pre+=1+loss;
      return segment;
    });
    if(trackMesh){
      group.remove(trackMesh);
      trackMesh.geometry.dispose();
    }
    for(const tile of segments)drawTile(b,tile);
    trackMesh=b.mesh();
    for(const stop of stops)placePlatform(stop);
  }

  const loco=vehicle(true),coach=vehicle(false);
  const rods=build();
  for(const side of [-1,1]){
    rods.box(0xdfe7dc,-.052,.174,side*.19,.437,.023,.015);
    for(const x of [-.23,-.046,.156])rods.cyl(brass,x,.174,side*.198,.021,.018,'z');
  }
  const linkage=rods.mesh(loco);
  linkage.castShadow=false;
  const headlight=new T.SpotLight(0xffcb69,night?3.1:.88,1.74,.52,.62,1.45);
  headlight.position.set(.425,.495,0);headlight.target.position.set(1.43,.014,0);
  loco.add(headlight,headlight.target);
  const lens=new T.Mesh(new T.SphereGeometry(.033,8,6),new T.MeshBasicMaterial({color:0xfff9d2}));
  lens.position.set(.402,.495,0);loco.add(lens);
  // A small, depth-tested halo stays attached to the brass lamp even at
  // grazing angles. Its transparent perimeter fades before the train roof.
  const disk=document.createElement('canvas');disk.width=disk.height=64;
  const brush=disk.getContext('2d');
  const radial=brush.createRadialGradient(32,32,0,32,32,32);
  radial.addColorStop(0,'#fff6cef4');radial.addColorStop(.19,'#ffc55c86');
  radial.addColorStop(.51,'#f9a64024');radial.addColorStop(1,'#ff8f1900');
  brush.fillStyle=radial;brush.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(disk);map.encoding=T.sRGBEncoding;
  const glow=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,
    transparent:true,depthWrite:false,opacity:night?1:.73}));
  glow.position.set(.435,.495,0);glow.scale.setScalar(night?.48:.3);loco.add(glow);
  if(night){
    const b=build();
    for(const side of [-1,1])for(let i=-2;i<=2;i++){
      const x=i*.13;
      for(const dx of [-.025,.025])b.box(0xffcd74,x+dx,.411,side*.187,.038,.071,.004);
    }
    const windows=b.mesh(coach);
    windows.material=new T.MeshBasicMaterial({vertexColors:true});
    windows.castShadow=windows.receiveShadow=false;
  }
  const drawbar=new T.Mesh(block,new T.MeshStandardMaterial({color:steel}));
  group.add(drawbar);
  // A plume made of camera-facing, soft volumetric lobes. No additive
  // blending here: steam should still be visible against the night sky.
  const puffMap=document.createElement('canvas');puffMap.width=puffMap.height=96;
  const air=puffMap.getContext('2d');
  for(let i=0;i<9;i++){
    const x=48+Math.sin(i*2.38)*16,y=48+Math.cos(i*2.38)*16,r=i?21+i%3*4:31;
    const fog=air.createRadialGradient(x,y,1,x,y,r);
    fog.addColorStop(0,'#fffdf2f0');fog.addColorStop(.49,'#f1f6f5be');fog.addColorStop(1,'#dbe7ef00');
    air.fillStyle=fog;air.fillRect(0,0,96,96);
  }
  const vapor=new T.CanvasTexture(puffMap);vapor.encoding=T.sRGBEncoding;
  const steam=Array.from({length:[3,5,7][quality]},()=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map:vapor,depthWrite:false,
      color:night?0xedd7d6:0xfffdf8}));
    group.add(puff);return puff;
  });
  function pose(mesh,distance){
    const a=at(distance-.205), b=at(distance+.205);
    mesh.position.set((a.x+b.x)/2,0,(a.z+b.z)/2);
    mesh.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);
  }
  const clamp=t=>Math.min(1,Math.max(0,t));
  function update(state,seconds,still){
    if(!segments.length)return;
    const {picked=[],progress=0,phase,stopped}=state;
    const u=Math.min(segments.length-1,Math.max(progress,0));
    const i=Math.floor(u), now=segments[i].mid, later=segments[i+1]?.mid??now;
    const distance=now+(u-i)*(later-now);
    pose(loco,distance);
    const crank=distance/.091;
    linkage.position.set(.033*Math.sin(crank),.033*Math.cos(crank),0);
    // The carriage rolls out of the start parcel as the steam engine departs.
    drawbar.visible=coach.visible=distance>.35;
    if(coach.visible){
      const length=clamp((distance-.35)/.5);
      coach.scale.x=length;
      const trailing=distance-.45-length*.41;
      pose(coach,trailing);
      // Increase clearance on the inside of hairpins. The pivoting drawbar
      // follows the end beams even when both cars occupy different curves.
      const clearance=(1-Math.cos(coach.rotation.y-loco.rotation.y))*.34;
      if(clearance>0)pose(coach,trailing-Math.min(clearance,Math.max(trailing,0)));
      const x=loco.position.x-.34*Math.cos(loco.rotation.y);
      const z=loco.position.z+.34*Math.sin(loco.rotation.y);
      const dx=coach.position.x+.34*length*Math.cos(coach.rotation.y)-x;
      const dz=coach.position.z-.34*length*Math.sin(coach.rotation.y)-z;
      drawbar.position.set(x+dx*.5,.153,z+dz*.5);
      drawbar.rotation.y=-Math.atan2(dz,dx);
      drawbar.scale.set(Math.hypot(dx,dz),.047,.062);
    }
    const running=phase==='run'&&!stopped;
    const count=Math.min(steam.length,3+2*(window.railFX?.level??quality));
    for(let k=0;k<steam.length;k++){
      const puff=steam[k];
      puff.visible=k<count;
      if(!puff.visible)continue;
      const t=((still?0:seconds)*1.23+k/count)%1;
      const r=.098+.311*t;
      const retreat=.26-t*(running?.63:.25);
      puff.position.set(loco.position.x+Math.cos(loco.rotation.y)*retreat+.045*t,
        .658+.54*t,loco.position.z-Math.sin(loco.rotation.y)*retreat-.12*t*t);
      puff.material.opacity=.97*Math.sqrt(1-t)*(1-t*t);
      puff.material.rotation=t*1.11+k;
      puff.scale.setScalar(r);
    }

    for(const stop of stops){
      if(!stop.people.length)continue;
      const boarding=phase==='run'&&stopped&&stop.index===progress;
      if(boarding)stop.arrival??=seconds;
      else stop.arrival=null;
      const gone=picked.includes(stop.index);
      stop.people.forEach((p,n)=>{
        const walk=boarding?clamp((seconds-stop.arrival-.14*n)/.53):0;
        p.visible=!gone&&walk<1;
        if(!p.visible)return;
        const along=.066+.172*(n-(stop.people.length-1)/2);
        p.position.set(along,.136+(still?0:.01*Math.sin(3*seconds+n)),.007).applyMatrix4(stop.mesh.matrix);
        if(walk){
          p.position.lerp(loco.position,walk);
          p.position.y+=.245*Math.sin(walk*Math.PI);
        }
        p.scale.setScalar(1-walk*.57);
      });
    }
  }
  return {track,update};
};
})();
