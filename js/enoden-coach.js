/* 江ノ電　藤沢方面の先頭２車体。連接部の回転盤が原点、藤沢方が −Z、海側が −X。
   車両限界は江ノ電博物館の全幅・全長、窓割りと室内は写真からの近似。
   305・10   https://www.uraken.net/rail/chiho/enoden/300.html と 10.html
   305 側面  https://railfile.jp/enoden/car/2011/07/305.html
   305 車端  https://sgutetukenob.livedoor.blog/archives/4048836.html
   1000 一次車 https://ameblo.jp/seventhheaven1992/entry-12805983060.html
   500 二代目 https://style.design-the-sight.com/?p=15392 */
const stock={
  e300: {half:12.05,width:2.50,wall:0xebe4cf,trim:0x857e71,cloth:0x297450,priority:0x986e9d,floor:'#856545',panes:[1,1,1,1,1]},
  e1000:{half:12.70,width:2.45,wall:0xf0ebdf,trim:0xb5aba0,cloth:0x568e7a,priority:0xba8bc3,floor:'#af9980',panes:[1,1,1]},
  e10:  {half:12.70,width:2.554,wall:0xe8d9be,trim:0x633e2a,cloth:0x327780,priority:0xb98bd4,floor:'#b98d68',panes:[.55,1,1,.55]},
  e500: {half:12.70,width:2.50,wall:0xf4f1e7,trim:0xb1b4ae,cloth:0x73a3ad,priority:0xcda6c8,floor:'#c3b096',panes:[.55,1,1,.55]}
};
const sides=[-1,1],pi=Math.PI;
function paint(T,w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const texture=new T.CanvasTexture(canvas);
  texture.encoding=T.sRGBEncoding;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=4;
  return texture;
}

// One indexed mesh for the rolled edges, stitching and curved seat backs.
// Map the fabric around the cushion profile, including the front lip.
function cushions(T,group,pinstripes){
  const vertices=[],uv=[],colours=[],indices=[];
  const colour=new T.Color();
  function section(x,z,angle,width,cloth,high=false){
    const ca=Math.cos(angle),sa=Math.sin(angle);
    colour.setHex(cloth);
    const path=[[0,.345,.52],[-.013,.40,.79],[-.008,.436,1.01],[.018,.458,1.16],[.062,.463,1.1],
      [.34,.44,.92],[.37,.434,.64],[.37,.466,.7],[.362,.503,.92],[.375,.62,1.03],
      [.427,high?1.05:.842,1.04],[.44,high?1.09:.877,1.17],[.48,high?1.105:.89,1.1],
      [.54,high?1.10:.883,.88],[.56,high?1.054:.86,.83],[.539,.344,.67],[0,.345,.52]];
    const start=vertices.length/3;
    for(const [s,bend] of [[0,1],[.012,.32],[.032,0],[width-.032,0],[width-.012,.32],[width,1]]){
      let v=0;
      path.forEach(([x1,y1,light],k)=>{
        if(k)v+=Math.hypot(x1-path[k-1][0],y1-path[k-1][1]);
        const u=s-width/2,dx=x1+(x1<.4?.011:0)*bend,y=y1-(y1>.40?.016:0)*bend;
        const n=vertices.length/3;
        vertices.push(x+ca*dx+sa*u,y,z-sa*dx+ca*u);
        uv.push(s*3.6,v*3.6);
        const a=light*(1-.32*bend);
        colours.push(colour.r*a,colour.g*a,colour.b*a);
        if(s>0&&k){
          const p=n-path.length;
          indices.push(p-1,p,n,n,n-1,p-1);
        }
      });
    }
    // Cap each region of the L-shaped cross section independently.
    for(const offset of [start,start+5*path.length]){
      for(const [a,b] of [[0,6],[6,15]])for(let i=a+1;i<b;i++)indices.push(offset+a,offset+i,offset+i+1);
      indices.push(offset,offset+6,offset+15);
    }
  }
  function finish(){
    const map=paint(T,128,128,c=>{
      c.fillStyle='#eeeeec';c.fillRect(0,0,128,128);
      for(let i=0;i<4300;i++){
        c.fillStyle=i%2?'#ffffffc0':'#09142d44';
        c.fillRect(rnd(i)*128,rnd(i+429)*128,1.3,2.1);
      }
      if(pinstripes)for(let i=0;i<128;i+=8){
        c.fillStyle='#fffeed93';c.fillRect(i,0,1,128);
        c.fillStyle='#1024223c';c.fillRect(i+1,0,2,128);
      }
    });
    const g=new T.BufferGeometry();
    for(const [attr,values,n] of [['position',vertices,3],['uv',uv,2],['color',colours,3]])
      g.setAttribute(attr,new T.Float32BufferAttribute(values,n));
    g.setIndex(indices);
    const seat=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true,toneMapped:false,fog:false}));
    seat.name='enoden-moquette';group.add(seat);
  }
  return {section,finish};
}

export function buildEnodenCoach({T,group,batch,box,tube,shape,pad,doors,TRAIN}){
  const key=TRAIN.key,old=key==='e300',retro=key==='e10',modern=key==='e500',single=old||key==='e1000';
  const {half,width,wall,trim,cloth,priority,floor,panes}=stock[key];
  const end=half-(old?1.05:1.38),inner=width/2-.134,steel=0xbcc2bf,shadow=0x57605d,inky=0x252a2b;
  const doorWidth=old?.947:single?1.035:1.23,near=old?3.67:single?2.9:3.45,far=end-(old?1.58:single?2.32:2.03);
  const a=near+doorWidth/2,b=far-doorWidth/2,centre=(a+b)/2;
  const strapX=inner-.57,strapY=2.045,strapAnchors=[],signZs=[-far,-near,near,far];
  const sill=old?.935:.916,top=old?1.82:1.845,headerY=2.028;
  const seats=cushions(T,group,key==='e1000');
  const ribbon=(c,x,y,w,h)=>box(c,x,y,0,w,h,end*2);
  const front=single?null:{x:-.742,y:1.246,z:-end+.69};
  const mat=paint(T,384,768,c=>{
    c.fillStyle=floor;c.fillRect(0,0,384,768);
    if(old)for(let i=0;i<384;i+=24){
      c.fillStyle='rgba(45,26,6,'+.2*rnd(i)+')';c.fillRect(i,0,24,768);
      c.fillStyle='#4c311cd0';c.fillRect(i,0,1.9,768);
      c.fillStyle='#fceed94a';c.fillRect(i+2,0,1,768);
      const z=rnd(i+10)*768;
      c.fillStyle='#4c311cd0';c.fillRect(i,z,24,1);
      for(const dx of [4,19])for(const y of [z-4,z+4])c.fillRect(i+dx,y,1.5,1.5);
    }
    for(let i=0;i<19000;i++){
      c.fillStyle=i%2?'#ffffff21':'#241e1527';c.fillRect(rnd(i)*384,rnd(i+121)*768,1,old?rnd(i+731)*40:1.8);
    }
    const shade=c.createLinearGradient(0,0,384,0);
    for(const [f,c] of [[0,'#151113d9'],[.238,'#291e19a1'],[.365,'#38241a1f'],[.5,'#fff6dd12'],[.635,'#38241a1f'],[.762,'#291e19a1'],[1,'#151113d9']])shade.addColorStop(f,c);
    c.fillStyle=shade;c.fillRect(0,0,384,768);
  });
  mat.repeat.y=5;
  const deck=new T.Mesh(new T.PlaneGeometry(width,end*2),new T.MeshBasicMaterial({map:mat,toneMapped:false,fog:false}));
  deck.rotation.x=-pi/2;deck.position.y=.002;deck.name=old?'enoden-timber':'enoden-linoleum';group.add(deck);
  ribbon(shadow,0,-.035,width,.07);
  ribbon(retro?0xf1dfbd:0xe9e6dc,0,2.253,width,.106);
  // A thin turntable and folded bellows through the centre of the two bodies.
  tube(steel,0,.008,0,.585,.01);tube(inky,0,.015,0,.569,.007);tube(0x978878,0,.02,0,.56,.006);
  for(const s of sides){
    for(let i=-4;i<=4;i++)box(i%2?0x433e37:0x69645b,s*.573,1,i*.043,.043,2,.044);
    for(const d of sides){
      const z=d*.242;
      box(wall,s*.86,.484,z,.604,.965,.081);
      box(wall,s*.86,1.975,z,.606,.46,.081);
      for(const j of [-1,1])box(wall,s*.86+j*.258,1.356,z,.088,.795,.081);
      box(trim,s*.56,1,z,.028,2,.1);
    }
    box(wall,0,2.108,s*.242,1.13,.183,.077);
    // Access hatches in the floor at the two entrances.
    for(const z of [s*near,s*far]){
      for(const j of sides){
        box(steel,j*.387,.009,z,.014,.01,.604);
        box(steel,0,.009,z+j*.301,.783,.01,.014);
        box(shadow,j*.312,.011,z,.029,.009,.069);
      }
    }
  }
  box(0x514f4a,0,2.1,0,1.14,.146,.45);

  // Recessed window openings have two lips and a real view into the scene.
  const frames=new Map();
  function aperture(w,h,r,lip,arch=false){
    const id=[w,h,r,lip,arch].join();
    if(frames.has(id))return frames.get(id);
    const outline=new T.Shape(),x=w/2,y=h/2;
    outline.moveTo(-x,-y);outline.lineTo(-x,y);outline.lineTo(x,y);outline.lineTo(x,-y);outline.closePath();
    const cut=new T.Path(),u=x-lip,v=y-lip;
    cut.moveTo(-u+r,-v);cut.lineTo(u-r,-v);cut.quadraticCurveTo(u,-v,u,-v+r);
    if(arch){
      cut.lineTo(u,v-.075);cut.quadraticCurveTo(0,v+.061,-u,v-.075);
    }else{
      cut.lineTo(u,v-r);cut.quadraticCurveTo(u,v,u-r,v);
      cut.lineTo(-u+r,v);cut.quadraticCurveTo(-u,v,-u,v-r);
    }
    cut.lineTo(-u,-v+r);cut.quadraticCurveTo(-u,-v,-u+r,-v);cut.closePath();
    outline.holes.push(cut);
    const g=new T.ShapeGeometry(outline,6);frames.set(id,g);return g;
  }
  const openings=[];
  function pane(s,z,w,pocket){
    if(s===1)openings.push([z,w-.076,sill+.038,top-.038]);
    const yaw=-s*pi/2,x=s*inner;
    const sash=(low,high,r,arch=false)=>{
      const y=(low+high)/2,h=high-low;
      shape(aperture(w,h,r,.021,arch),trim,x,y,z,1,1,1,0,yaw);
      shape(aperture(w,h,r,.038,arch),inky,x+s*.009,y,z,1,1,1,0,yaw);
    };
    if(old&&!pocket){
      sash(sill,1.531,.017);sash(1.55,top,.063);
      box(steel,x,1.54,z,.044,.034,w);
      for(const j of sides)box(steel,x-s*.028,1.474,z+j*w*.38,.031,.021,.075);
    }else sash(sill,top,retro?.016:modern?.028:old?.063:.108,retro);
    box(trim,x-s*.019,sill,z,.076,.032,w+.023);
    box(steel,x-s*.027,sill+.018,z,.058,.007,w);
    if(!old&&!retro){
      box(0xdddcd3,x-s*.006,top-.051,z,.027,.058,w-.051);
      box(shadow,x-s*.018,top-.088,z,.032,.014,w-.059);
      for(const j of sides)box(steel,x-s*.029,top-.138,z+j*w*.32,.031,.024,.063);
    }
  }
  function wallBay(s,d,lo,hi,ratios){
    const c=d*(lo+hi)/2,w=hi-lo;
    const panel=(y,z,h,l)=>box(wall,s*(inner+.06),y,z,.116,h,l);
    panel(sill/2,c,sill,w);panel((top+1.99)/2,c,1.99-top,w);
    const step=w/ratios.reduce((sum,n)=>sum+n,0),gap=old?.093:.103;
    let u=lo;
    for(const ratio of ratios){
      const l=ratio*step;
      for(const t of [u+gap/4,u+l-gap/4])panel((sill+top)/2,d*t,top-sill,gap/2);
      // On 305 the window on the articulation side of each door is fixed,
      // with the single leaf retracting behind it. Other panes are split.
      pane(s,d*(u+l/2),l-gap,ratios.length>1&&Math.abs(u+l-hi)<.001);
      u+=l;
    }
    if(retro)for(let i=.12;i<w;i+=.128)box(0xbd8856,s*(inner-.002),.461,d*(lo+i),.011,.884,.126);
    box(trim,s*(inner-.008),.05,c,.03,.1,w);
  }
  function doorway(s,z){
    const w=doorWidth/(single?1:2),skin=retro?0x8c5836:old?0x95938b:modern?0xf6f4ea:0xacafae;
    const edge=single?.09:.081,low=single?.823:.72,high=1.774;
    for(const leaf of single?[-Math.sign(z)]:sides){
      const slide=new T.Group(),b=batch(slide),x=-s*.031;
      slide.name='enoden-door';
      b.box(skin,0,low/2,0,.06,low,w);
      b.box(skin,0,(high+1.951)/2,0,.06,1.951-high,w);
      for(const j of sides)b.box(skin,0,(low+high)/2,j*(w-edge)/2,.06,high-low,edge);
      b.shape(aperture(w-edge*2,high-low,single?.108:.068,.026,retro),inky,x,(low+high)/2,0,1,1,1,0,-s*pi/2);
      b.box(inky,0,.975,-leaf*(w-.014)/2,.068,1.95,.015);
      b.box(steel,x,.064,0,.01,.084,w-.023);
      if(modern)b.box(0xd1ae32,x,1.33,leaf*(w-.079)/2,.01,.728,.019);
      if(retro)for(let j=0;j<3;j++)b.box(0x744629,x,.421,j*(w-.114)/3,.009,.495,(w-.151)/3);
      b.finish();
      slide.position.set(s*(inner+.066),0,z+(single?0:leaf*w/2));
      group.add(slide);doors.push({slide,side:s,leaf,base:slide.position.z,travel:w+.01});
    }
    for(const j of sides){
      const p=z+j*(doorWidth+.04)/2;
      box(trim,s*(inner-.018),.98,p,.062,1.96,.042);
      box(steel,s*(inner-.047),.98,p,.011,1.96,.016);
      tube(steel,s*(inner-.065),1.264,p+j*.044,.013,.6);
    }
    box(shadow,s*inner,1.965,z,.143,.052,doorWidth+.067);
    box(steel,s*(inner+.03),.012,z,.176,.022,doorWidth);
    for(let j=-2;j<=2;j++)box(shadow,s*(inner+.03+j*.03),.025,z,.008,.006,doorWidth);
    if(!retro&&!old){
      box(trim,s*(inner-.03),headerY,z,.123,.194,.988);
      box(inky,s*(inner-.096),headerY,z,.018,.164,.921);
    }
  }

  // Open chromed armrests on 305 and 1000, panel ends on the newer sets.
  const bend=new T.TorusGeometry(.117,.015,6,8,pi/2);
  function bench(s,d,lo,hi,n,reserved){
    const c=d*(lo+hi)/2,l=hi-lo,leading=inner-.562;
    const fabric=reserved?priority:cloth;
    const steelBox=old?0x5d5247:retro?0x83593e:0x858887;
    box(steelBox,s*(inner-.239),.193,c,.468,.346,l);
    box(0x3a3936,s*(inner-.24),.06,c,.47,.074,l-.016);
    box(steel,s*(inner-.25),.338,c,.552,.026,l);
    for(let i=0;i<n;i++){
      const z=d*(lo+(i+.5)*l/n);
      seats.section(s*leading,z,s<0?pi:0,l/n-.004,fabric);
      for(let j=0;j<5;j++)box(0x444647,s*(inner-.478),.125+j*.034,z,.012,.019,l/n*.76);
    }
    for(const z of [d*lo,d*hi]){
      if(single){
        tube(steel,s*leading,.277,z,.015,.54);
        shape(bend,steel,s*(leading+.117),.546,z,1,1,1,0,s>0?pi:0);
        tube(steel,s*(leading+.338),.663,z,.015,.442,0,pi/2);
      }else{
        pad(steel,s*(inner-.283),.537,z,.55,.39,.041);
        pad(retro?0xa97146:wall,s*(inner-.284),.536,z,.516,.351,.046);
      }
      if(!old){
        tube(retro?0xba9867:steel,s*(leading+.155),1.258,z,.014,1.292);
        tube(steel,s*(leading+.348),1.063,z,.013,.39,0,pi/2);
      }
    }
  }
  function forwardSeats(s,z,facing,reserved){
    const fabric=reserved?priority:cloth;
    const n=s===-1?2:1,x=s*(inner-n*.202-.036);
    for(let k=0;k<n;k++){
      const sx=s*(inner-.237-k*.403);
      seats.section(sx,z-facing*.249,-facing*pi/2,.404,fabric,true);
      pad(fabric,sx,1.125,z+facing*.239,.33,.243,.12,-facing*.113);
      tube(steel,sx,1.187,z+facing*.337,.014,.256,0,pi/2);
      for(const j of sides)tube(steel,sx+j*.119,1.187,z+facing*.291,.013,.089,pi/2);
    }
    box(shadow,x,.188,z,n*.387,.318,.437);
    box(retro?0xaa7247:wall,x,.468,z+facing*.31,n*.406,.359,.05);
    for(const j of sides){
      const sx=x+j*n*.204;
      pad(retro?0xb37844:steel,sx,.463,z,.041,.397,.522);
      pad(retro?0xc58c52:0x654733,sx,.673,z,.058,.049,.453);
    }
  }
  function rack(s,d,lo,hi){
    const z=d*(lo+hi)/2;
    for(let j=0;j<5;j++)tube(retro?0x9a704b:steel,s*(inner-.052-j*.064),1.892,z,.011,hi-lo,pi/2);
    box(trim,s*(inner-.342),1.907,z,.031,.064,hi-lo);
    for(const u of [lo,(lo+hi)/2,hi]){
      box(trim,s*(inner-.179),1.878,d*u,.365,.041,.026);
      tube(trim,s*(inner-.173),1.955,d*u,.012,.355,0,s*1.136);
    }
  }
  // The partition and windscreen are separate openings. The view from the
  // seaward pair of seats goes through both, down the moving track.
  function cab(d){
    const split=d*end,face=d*(half-.146),yaw=d===-1?0:pi;
    const edge=retro?0x593a29:old?0x817e72:0x939993;
    function partition(z,skin,low,high,pillars){
      box(skin,0,low/2,z,width,low,.062);
      box(skin,0,(high+2.23)/2,z,width,2.23-high,.062);
      for(const x of pillars)box(skin,x,(low+high)/2,z,.072,high-low,.066);
    }
    partition(split,wall,.878,1.83,[-inner,-.304,.304,inner]);
    partition(face,edge,.948,1.904,old?[-inner,-.383,.383,inner]:[-inner,inner]);
    for(const s of sides){
      const z=(split+face)/2;
      const gap=Math.abs(face-split);
      box(edge,s*inner,.463,z,.064,.926,gap);
      box(edge,s*inner,1.924,z,.064,.362,gap);
      for(const j of sides)box(edge,s*inner,1.325,z+j*(gap/2-.094),.064,.85,.193);
      box(inky,s*(inner-.033),.929,z,.034,.025,gap);
      box(inky,s*(inner-.033),1.744,z,.034,.025,gap);
      box(inky,s*(inner-.033),1.427,face,.041,.953,.091);
      box(trim,s*.291,.945,split-d*.028,.02,1.89,.028);
      if(!old){
        tube(steel,s*.339,1.019,split-d*.062,.015,.392);
        for(const y of [.84,1.198])tube(steel,s*.339,y,split-d*.041,.013,.067,pi/2);
      }
      const w=inner-.304;
      shape(aperture(w,.962,.059,.041,retro),trim,s*(inner+.304)/2,1.353,split-d*.041,1,1,1,0,yaw);
    }
    box(modern?wall:edge,0,.424,split-d*.04,.568,.85,.049);
    shape(aperture(.601,.96,.049,.063,retro),edge,0,1.353,split-d*.041,1,1,1,0,yaw);
    box(steel,0,.067,split-d*.064,.568,.091,.016);
    if(old){
      // The area behind 305's partition has equipment chests, not seats.
      for(const s of sides){
        box(wall,s*.715,.422,split-d*.15,.785,.843,.25);
        box(steel,s*.715,.85,split-d*.159,.793,.023,.28);
        for(const j of sides)box(trim,s*.715+j*.384,.415,split-d*.277,.016,.821,.019);
      }
      for(const y of [1.082,1.274])for(const j of [-1,0,1]){
        tube(steel,j*.692,y,split-d*.089,.012,j===0?.537:.744,0,pi/2);
      }
    }
    box(0x39494a,0,.47,face-d*.255,width,.938,.513);
    box(0x202f33,0,.937,face-d*.247,width,.043,.541);
    box(old?0x68695b:0x374549,d*.503,.972,face-d*.186,.757,.129,.264);
    box(0x202829,d*.503,.961,face-d*.327,.738,.118,.027);
    pad(old?0x4f5548:0x2a3b42,d*.502,.799,split+d*.27,.389,.488,.121,-d*.112);
    pad(old?0x405046:0x1e2d35,d*.502,.805,split+d*.224,.342,.423,.061,-d*.112);
    tube(inky,d*.648,.995,face-d*.055,.007,.631,0,d*1.491);
    tube(inky,d*.66,.978,face-d*.072,.011,.472,0,-d*1.462);
    box(edge,0,2.086,(face+split)/2,width,.369,Math.abs(face-split));
  }
  for(const d of sides){
    cab(d);
    const mainCount=old?11:9;
    for(let j=0;j<mainCount;j++)strapAnchors.push(d*(a+.206+j*(b-a-.412)/(mainCount-1)));
    if(!retro)for(let j=0;j<(old?6:4);j++)strapAnchors.push(d*(.62+j*.428));
    for(const s of sides){
      wallBay(s,d,.227,near-doorWidth/2,old?[1,1,1]:single?[1,1]:[1,.55]);
      wallBay(s,d,a,b,panes);
      wallBay(s,d,far+doorWidth/2,end,[1]);
      doorway(s,d*near);doorway(s,d*far);
      bench(s,d,a+.124,b-.124,old?4:3,false);
      rack(s,d,a+.027,b-.027);
      rack(s,d,.29,near-doorWidth/2-.065);
      if(retro){
        forwardSeats(s,d*.643,-d,d===-1);
        forwardSeats(s,d*(near-doorWidth/2-.455),d,d===-1);
      }else bench(s,d,.351,near-doorWidth/2-.107,2,d===-1);
      if(old)continue;
      if((d===-1&&!single)||retro){
        forwardSeats(s,d*(end-.708),-d,false);
      }else if(d===1&&s===1){
        // Wheelchair bay behind the Kamakura cab.
        tube(steel,s*(inner-.096),.768,d*(end-.819),.019,1.328,pi/2);
      }else bench(s,d,far+doorWidth/2+.096,end-.106,modern?2:1,false);
    }
  }
  bend.dispose();
  for(const g of frames.values())g.dispose();
  seats.finish();

  // Fluted ceiling, luggage racks, light boxes and strap fittings.
  for(const s of sides){
    ribbon(wall,s*(inner+.011),2.1,.139,.224);
    ribbon(trim,s*(inner-.049),1.997,.051,.029);
    ribbon(wall,s*(inner-.153),2.17,.323,.123);
    ribbon(retro?0x5b4633:0xb1b2a7,s*.692,2.16,.192,.088);
    ribbon(retro?0xffefb8:0xfffef2,s*.692,2.108,.149,.031);
    for(let j=0;j<3;j++)ribbon(shadow,s*(.31+j*.034),2.192,.019,.018);
    for(const d of sides){
      const lo=retro?a-.33:.35,hi=b+.432;
      tube(retro?0xa78251:steel,s*strapX,strapY,d*(hi+lo)/2,.019,hi-lo,pi/2);
      for(const z of [lo,centre,hi])tube(trim,s*strapX,2.112,d*z,.015,.156);
    }
    for(const z of strapAnchors)tube(steel,s*strapX,strapY,z,.024,.043,pi/2);
    for(let i=-8;i<=8;i++)box(trim,s*.692,2.104,i*1.233,.189,.034,.024);
  }
  for(const d of sides)for(const z of [d*.315,d*(far-.66)]){
    tube(steel,0,2.152,z,.014,1.06,0,pi/2);
    for(const x of sides)tube(steel,x*.434,2.17,z,.012,.066);
    box(trim,0,1.879,z,1.012,.009,.011);
  }
  let handleGeometry;
  if(!retro){
    const path=new T.CatmullRomCurve3([[-.061,-.042],[0,-.047],[.061,-.042],[.059,.001],[0,.072],[-.059,.001]]
      .map(([x,y])=>new T.Vector3(x,y,0)),true);
    handleGeometry=new T.TubeGeometry(path,30,.011,7,true);
  }
  function handle(p,ring,reserved){
    p.box(reserved?0xf1ad38:retro?0xae7c46:0xc9c4b5,0,-.089,0,.03,.168,.016);
    p.box(retro?0xdab877:steel,0,-.094,0,.041,.104,.022);
    p.box(retro?0xe6dcbd:0x466d7b,0,-.094,0,.027,.089,.024);
    for(let i=0;i<4;i++)p.box(retro?0xac8454:0xe2edeb,0,-.065-i*.018,0,.014,.009,.025);
    p.shape(handleGeometry||ring,reserved?0xf1ad38:0xfff8dd,0,-.227,0,1,1,1);
  }

  // A hand-drawn travel card at the gangway in place of third-party ads.
  const paper=paint(T,768,206,c=>{
    c.fillStyle='#fff1cf';c.fillRect(0,0,768,206);
    c.fillStyle='#83bfcb';c.fillRect(0,0,290,206);
    c.beginPath();c.arc(98,76,47,0,2*pi);c.fillStyle='#ffe6a0';c.fill();
    c.fillStyle='#286871';c.fillRect(0,143,290,63);
    c.fillStyle='#376657';c.beginPath();c.moveTo(12,149);
    c.bezierCurveTo(78,130,108,77,194,85);c.lineTo(288,139);c.lineTo(288,148);c.fill();
    c.fillRect(155,46,8,39);c.fillRect(149,43,20,7);c.fillRect(157,17,4,29);
    for(let i=0;i<30;i++){c.fillStyle='#d6efe5';c.fillRect(252*rnd(i),152+50*rnd(i+99),17,2);}
    c.fillStyle='#194941';c.font='bold 79px serif';c.fillText('江の島へ',331,109);
    c.fillStyle='#ae6233';c.fillRect(335,128,357,3);
    c.font='bold 26px sans-serif';c.fillText('E N O S H I M A    /    E N 0 6',337,171,380);
  });
  const advert=paint(T,768,206,c=>{
    c.fillStyle='#164867';c.fillRect(0,0,768,206);
    c.fillStyle='#e1c998';c.fillRect(19,27,3,152);
    c.fillStyle='#fde4a6';c.font='bold 65px serif';c.fillText('湘南、海の旅',49,101,382);
    c.fillStyle='#f6f4dc';c.font='bold 24px sans-serif';c.fillText('鎌倉高校前  ・  七里ヶ浜',52,153,380);
    c.fillStyle='#9fc7d5';c.fillRect(473,0,295,206);
    c.fillStyle='#f4d3ad';c.beginPath();c.arc(715,58,38,0,pi*2);c.fill();
    c.fillStyle='#3e6d8c';c.beginPath();c.moveTo(473,136);c.lineTo(584,35);c.lineTo(620,35);c.lineTo(768,146);
    c.lineTo(768,206);c.lineTo(473,206);c.fill();
    c.fillStyle='#fffcf2';c.beginPath();c.moveTo(531,83);c.lineTo(584,35);c.lineTo(620,35);
    c.lineTo(679,79);c.lineTo(630,61);c.lineTo(610,79);c.lineTo(583,55);c.fill();
    c.fillStyle='#268290';c.fillRect(473,134,295,72);
    for(let i=0;i<31;i++){c.fillStyle='#dfefdc';c.fillRect(473+260*rnd(i),136+68*rnd(i+18),26,2);}
    for(const n of [518,677]){
      c.fillStyle='#fff8ed';c.beginPath();c.moveTo(n,172);c.lineTo(n+26,172);c.lineTo(n+26,122);c.fill();
      c.fillStyle='#c75f4a';c.fillRect(n,174,33,5);
    }
  });
  function display(board){
    const material=new T.MeshBasicMaterial({map:paper,toneMapped:false,fog:false});
    const sea=new T.MeshBasicMaterial({map:advert,toneMapped:false,fog:false});
    for(const d of sides){
      board(0,2.015,d*.315,d<0?0:pi,1.008,.269,material);
      board(0,2.015,d*(far-.66),d<0?0:pi,1.008,.269,sea);
      board(0,2.015,d*(far-.657),d<0?pi:0,1.008,.269,material);
      if(old||retro)board(0,2.003,d*(end-.09),d<0?0:pi,1.126,.176);
    }
    if(!old&&!retro)for(const s of sides)for(const z of signZs)
      board(s*(inner-.107),headerY,z,-s*pi/2,.88,.138);
  }
  // Keep the game's stop / exit assistance on a cream destination plate in
  // the old cars and in the door-header displays on the later ones.
  function drawSign(c,stop,side){
    const heritage=old||retro,ink=heritage?'#1c422f':'#095c52';
    c.fillStyle=ink;c.fillRect(0,0,1024,160);
    c.fillStyle=heritage?'#fff0cf':'#fbffff';c.fillRect(185,6,833,148);
    c.textBaseline='middle';c.textAlign='center';
    c.font='bold 48px '+SHARE_FONT;c.fillText(stop.no,92,52,170);
    c.font='bold 36px '+SHARE_FONT;
    c.fillText(S.doors?L('停靠','At','停車中'):L('下一站','Next','次は'),92,111,168);
    c.fillStyle=ink;c.font='bold 79px '+SHARE_FONT;c.fillText(stop.ja,503,57,552);
    c.font='bold 36px '+SHARE_FONT;c.fillText(L(stop.name,stop.en,stop.en),503,123,557);
    c.fillRect(812,25,3,110);c.font='bold 48px '+SHARE_FONT;
    c.fillText(side<0?L('左門','Left','左側'):L('右門','Right','右側'),911,80,168);
  }
  // Share the real cab's instrument textures. A small replica behind the
  // partition follows the driver's controls without a second render pass.
  let replica,previousLight;
  const surfaces=[deck.material,group.getObjectByName('enoden-moquette').material];
  function onBuilt(body){
    const {color,position}=body.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const x=Math.abs(position.getX(i)),y=position.getY(i),z=Math.abs(position.getZ(i));
      const recess=1-.19*Math.max(0,(x-.71)/.54)*Math.max(0,1-3*Math.abs(y-1.945));
      const cabin=z>end?.69:1;
      const light=(.83+.17*Math.max(0,1-Math.abs(y-1.28)))*recess*cabin;
      color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light);
    }
    surfaces.push(body.material,...doors.map(d=>d.slide.children[0].material));
  }
  function updateInterior(dt){
    const evening=ENV.key==='dusk',night=ENV.key==='night';
    if(ENV.key!==previousLight){
      previousLight=ENV.key;
      for(const m of surfaces)m.color.setHex(night?0xe6dccd:evening?0xffe6ca:ENV.key==='rain'?0xe1ebef:0xffffff);
    }
    if(S.seat===2||!replica||R3.cabUI?.group.name!=='driver-'+key){
      const cab=R3.cabUI;
      if(!replica&&!cab?.group.getObjectByName('enoden-sill'))return;
      cab.update(dt);
      if(!replica){
        replica=new T.Group();
        for(const m of cab.group.children)if(m.isMesh&&m.visible&&m.name.startsWith('enoden-'))replica.add(m.clone());
        replica.scale.setScalar(.00057);
        replica.position.set(-.507,.923,-half+.51);
        group.add(replica);
      }
    }
  }
  // Locate both eye points between the actual window posts.
  const windowZ=-(centre+(single?0:(b-a)/6.2));
  const x=inner-.265,benchZ=windowZ+.926;
  return {
    panes:openings,offset:half,doorZ:-near,doorAngle:pi/2,doorEyeX:-.15,seatZ:windowZ,eyeX:.279,eyeY:1.32,glassX:width/2,
    benchZ,seated:{x,y:1.199,z:benchZ,glassZ:windowZ,yaw:-Math.atan2(x+inner,benchZ-windowZ),tilt:-.068},
    front,signZs,display,drawSign,strapX,strapY,strapAnchors,isPriority:z=>!retro&&z<0&&z>-near,
    handleGeometry,handle,onBuilt,updateInterior
  };
}
