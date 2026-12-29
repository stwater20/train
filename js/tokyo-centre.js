// Tokyo → Kanda. Large, irregular office plots, arcades and the Nihonbashi
// River crossing. Chainages and the span are adapted to the two game alignments.
export const canal=765;

export function marunouchi({T,anchored,facades,tree,lightAtNight,water,tex}){
  const group=new T.Group();
  group.name='marunouchi';
  anchored(group,420,0,0,1230);
  // Use one frame for each plot. On the bend out of Tokyo, window fins,
  // colonnades and canopies must stay on their own wall, not follow the curve.
  group.updateMatrix();
  const inverse=group.matrix.clone().invert(),base=new T.Object3D(),part=new T.Object3D();
  const mass=[],stone=[],lit=[],screens=[],fixtures=[],piers=[];
  function anchor(s,x,y=0){
    place(base,s,x,y);base.updateMatrix();base.matrix.premultiply(inverse);
  }
  function block(list,x,y,z,w,h,d,tint,rx=0,rz=0){
    part.rotation.set(rx,0,rz);
    part.position.set(x,y,z);part.scale.set(w,h,d);part.updateMatrix();
    list.push([part.matrix.clone().premultiply(base.matrix),tint]);
  }
  function finish(list,material,name,shadows=false){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,list.length);
    const color=new T.Color();
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c));});
    mesh.name=name;mesh.castShadow=shadows;mesh.receiveShadow=true;
    group.add(mesh);
  }
  const limestones=[0xe4dccd,0xc5cac9,0xb5b3a9,0xd0c3af,0xb2aa9c];
  const glass=[0x8aafba,0x9bbfbd,0xc2d4e3,0xfff1d6,0xd8e4ee];
  function office(s,side,edge,width,length,height,style,back=false){
    const x=side*(edge+width/2),face=-side*width/2;
    anchor(s,x,-8);
    const wall=limestones[style],tint=glass[style],top=length/2;
    const terrace=Math.min(height*.65,[16,23,12,18,9][style]);
    const inset=back?1:style%2?2.5:5;
    // Stagger the tower cores behind lower stone-clad wings.
    block(mass,0,terrace/2,0,width,terrace,length,wall);
    block(mass,side*inset*.38,(height+terrace)/2,0,width-inset*1.5,height-terrace,length-inset*2,tint);
    block(stone,0,terrace,0,width+.64,.55,length+.68,wall);
    block(stone,side*inset*.38,height+.24,0,width-inset*1.5+.42,.58,length-inset*2+.42,0x848f94);
    block(stone,0,height+1.62,0,width*.57,3.24,length*.61,0x788488);
    if(back)return;
    const rail=face-side*.35;
    // The lower storeys are taller than the rental floors. A double-height
    // glazed lobby sits behind the columns and the cantilevered entrance.
    block(stone,face,3.04,0,.28,6.07,length-.2,0x263948);
    block(stone,rail,5.96,0,1.38,.51,length+.21,wall);
    const bays=Math.round(length/(style===1?3:5.7));
    for(let i=0;i<bays;i++){
      const pitch=length/bays,z=-top+pitch*(i+.5);
      block(fixtures,rail,4.84,z,.045,.12,pitch-.38,0xffedbe);
      block(stone,rail,3.05,z,.32,5.96,.115,0x718084);
      block(stone,rail,terrace*.5,z-pitch*.47,1.01,terrace,.65,wall);
      if(style<2||style===3){
        const dz=z*(length-2*inset)/length;
        block(stone,face+side*(inset*1.13-.23),(terrace+height)/2,dz,
          .56,height-terrace,style===1?.28:.59,style===0?0x71858f:wall);
      }
    }
    for(let y=terrace+3.9;y<height-.5;y+=style===2?3.9:15.6){
      block(stone,side*inset*.38,y,0,width-inset*1.5+.64,.27,length-inset*2+.64,style===2?wall:0x8c989f);
    }
    block(stone,face-side*1.9,4.34,0,3.94,.36,length*.57,0x5c707a);
    block(fixtures,face-side*3.72,4.18,0,.11,.095,length*.56,0xfff2cd);
    block(stone,0,.1,0,width+8,.36,length+3,0xbab7ab);
    const count=Math.max(2,Math.floor(length/12));
    for(let i=0;i<count;i++){
      const ds=(i+.5)*length/count-top;
      const k=s*3+side*13+i;
      tree(s+ds,side*(edge-4.5),-7.57,6.2+5.7*rnd(k),k);
      block(stone,face-side*4.5,.31,ds,2.18,.6,6.3,0x76756e);
      block(stone,face-side*4.5,.78,ds,2.06,.51,6.1,0x425942);
    }
    if(height>62){
      for(const z of [-1,1]){
        block(stone,0,height+4,z*length*.23,.14,2.5,.14,0x647076);
        block(lit,0,height+5.3,z*length*.23,.26,.24,.26,0xff3525);
      }
    }
  }
  // Keep sightlines open to the opposite street and to the water. The front
  // and rear rows have independent plot widths and breaks between buildings.
  const west=[
    [18,49,34,58,55,2],[94,39,37,63,100,1],[174,32,36,65,67,3],
    [247,35,35,49,42,0],[321,38,34,68,105,2],[406,30,33,57,58,1],
    [476,40,31,54,81,0],[548,34,31,61,39,3],[628,38,35,62,107,1],
    [692,35,31,44,64,2],[842,34,33,53,29,4],[901,32,30,39,41,3]
  ];
  const east=[
    [15,48,29,66,42,4],[98,52,29,77,118,0],[193,43,33,72,66,2],
    [280,46,32,64,37,3],[361,51,27,72,91,1],[452,43,33,75,32,2],
    [552,49,29,79,53,4],[648,46,31,82,109,0],[714,42,36,33,30,2],
    [847,46,30,62,37,2],[906,49,27,36,25,0]
  ];
  for(const d of [-1,1]){
    for(const [s,...p] of d<0?west:east)office(s,d,...p);
    for(const s of [10,101,196,282,379,467,548,633,697,855]){
      const k=s*7+d*14;
      office(s,d,89+rnd(k)*8,39,s===697?41:68,s>800?36:52+Math.floor(112*rnd(k+8)),Math.floor(5*rnd(k+6)),true);
    }
  }

  // The elevated expressway passes over all four tracks. Keep the deep
  // crossheads outside the wire envelope, even above the parallel local line.
  anchor(canal,0);
  const wing=R3x.extraWidth?.(canal)||0;
  sotobori(T,group,inverse,tex,lightAtNight,wing);
  // Walkway fascia, channel sections, pipe hangers and the abutments.
  // The smaller rings outside the river span are set back into each bank.
  for(const d of [-1,1]){
    block(piers,2.35,-4.74,d*27.7,13.4+wing*2,7.43,4.31,0x908c81);
    block(stone,-4.54-wing,-4.61,d*25.8,.83,7.43,1.82,0x74716b);
    block(stone,-4.63-wing,-1.88,d*25.8,1.04,.31,2.16,0xafa797);
    block(fixtures,-4.67-wing,-1.69,d*25.8,.85,.14,1.3,0xffdda4);
  }
  for(let j=-12;j<=12;j++){
    const z=j*2.15;
    block(stone,-4.43-wing,-.87,z,.18,1.15,.105,0x5d5851);
    block(stone,-4.46-wing,-1.36,z,.4,.1,.15,0x7e7972);
  }
  for(const y of [-1.21,-.98,-.48])block(stone,-4.38-wing,y,0,.19,.14,54,0xc2bcb0);
  block(stone,-4.32-wing,-.68,0,.064,.13,54,0x534b44);
  const span=372;
  block(stone,0,12.51,0,span,.57,21.4,0xb2b0a7);
  block(stone,0,12.84,0,span,.11,20.8,0x475059);
  block(stone,0,13.19,0,span,.64,.58,0xabadab);
  for(const z of [-8.6,-5,-1.6,1.6,5,8.6]){
    block(stone,0,11.26,z,span,2.04,.56,0x98958b);
    block(stone,0,10.22,z,span,.18,1.09,0xb6b3a6);
  }
  for(const d of [-1,1]){
    for(let x=-180;x<186;x+=10)block(stone,x,12.912,d*5.14,4,.024,.16,0xe9e6d8);
    for(const z of [1,9.2])block(stone,0,12.912,d*z,span,.024,.14,0xf8f6eb);
    block(stone,0,13.35,d*10.3,span,1.33,.71,0xccc9bf);
    block(stone,0,12.55,d*10.69,span,.22,.21,0x757773);
    block(screens,0,15.07,d*10.25,span,2.4,.045,0xb2c6ce);
    for(const y of [14,16.2])block(stone,0,y,d*10.27,span,.115,.17,0x666f75);
    for(let x=-185.5;x<=185.5;x+=3.5){
      block(stone,x,15.06,d*10.25,.12,2.39,.18,0x555e63);
      if(x%21===0){
        block(stone,x,16.95,d*9.64,.16,8,.16,0x6a7275);
        block(stone,x,20.82,d*8.67,.13,.16,2.12,0x637278);
        block(fixtures,x,20.67,d*7.68,.51,.17,1.19,0xffc578);
      }
    }
  }
  for(const x of [-169,-127,-83,-43,46,89,131,169]){
    block(piers,x,.5,0,2.8,17,5.6,0xb1aca4);
    block(stone,x,-7.27,0,3.13,1.22,6.12,0x605e54);
    block(stone,x,8.76,0,3.16,.35,6.43,0x8d887e);
    block(stone,x,9.55,0,3,1.21,19.6,0xb5b0a0);
    for(const d of [-1,1]){
      block(stone,x,7.86,d*4.57,2.72,1.33,6.45,0xb3ae9e,-d*.42);
      block(stone,x,-.3,d*2.97,.25,14.7,.24,0x716f68);
      for(let y=-6;y<=6;y+=2)block(stone,x,y,d*2.94,.37,.12,.39,0x565b5d);
    }
  }
  // Construction joints, tie holes and runoff streaks on the large piers.
  // Bake once for the whole crossing, including the damp band by the water.
  const concrete=tex(256,512,(ctx,w,h)=>{
    ctx.fillStyle='#edebe6';ctx.fillRect(0,0,w,h);
    for(let i=0;i<14500;i++){
      ctx.fillStyle=i%2?'#413d340f':'#ffffff44';
      ctx.fillRect(w*rnd(i),h*rnd(i+5),1+3*rnd(i+12),1+4*rnd(i+18));
    }
    for(let j=0;j<8;j++){
      ctx.fillStyle='#5d53462b';ctx.fillRect(0,j*64,w,1.6);
      for(let k=0;k<4;k++){
        const x=64*k+27;
        ctx.fillStyle='#50453459';ctx.beginPath();ctx.arc(x,j*64+12,1.7,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#50453413';ctx.fillRect(x-1,j*64+13,2,10+28*rnd(j*4+k));
      }
    }
    const fade=ctx.createLinearGradient(0,0,0,h);
    fade.addColorStop(0,'#36332ea9');fade.addColorStop(.25,'#47423b00');
    fade.addColorStop(.74,'#47423b00');fade.addColorStop(1,'#394539c2');
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  });
  finish(piers,lightAtNight(new T.MeshLambertMaterial({map:concrete}),0x132331),'canal-piers',true);
  // Negative v identifies the transverse reach. Horizontal u is in metres
  // so the reflections stay under the piers even at shallow viewing angles.
  const surface=new T.Mesh(new T.PlaneGeometry(span,52),water);
  surface.geometry.attributes.uv.array.set([-span/2,-53,span/2,-53,-span/2,-1,span/2,-1]);
  surface.rotation.x=-Math.PI/2;surface.position.y=-7.52;surface.updateMatrix();
  surface.applyMatrix4(base.matrix);surface.name='nihonbashi-river';group.add(surface);
  for(const d of [-1,1]){
    block(stone,0,-6.94,d*26,span,2.09,.87,0x646862);
    block(stone,0,-5.88,d*26,span,.21,1.14,0xb3b4a9);
    // A second crossing and offset riverfront blocks close the distant bend.
    block(stone,d*115,-3,0,12,2.3,60,0x606d6c);
    block(stone,d*115,-5.09,0,8,5.3,2.6,0x676d67);
    block(stone,d*108.9,-1.52,0,.34,1.04,59,0x9ca899);
    block(fixtures,d*108.7,-1.18,0,.12,.11,59,0xffdb9e);
    for(let j=-2;j<=2;j++){
      const h=23+rnd(d*7+j)*49;
      block(mass,d*(219+rnd(j)*24),h*.5-8,j*37,39,h,34,glass[j+2]);
    }
    for(let j=0;j<8;j++){
      const x=d*(38+12*j);
      for(const bank of [-1,1])tree(canal+bank*29,x,-7.68,6+5*rnd(x+bank),x+d+bank*155);
    }
  }
  // Ryukan Sakura footbridge, seen out of the left window. Ribs turn out
  // towards the top rail. The edge strips warm up with the street lamps.
  block(stone,-28,-2.69,0,6.83,1.03,65,0x858988);
  block(stone,-28,-2.07,0,7.68,.32,65,0xd6d1c2);
  for(const d of [-1,1]){
    const x=-28+d*3.73;
    block(stone,x,-.69,0,.18,.14,65,0xd8dedd);
    block(fixtures,x,-.83,0,.095,.063,65,0xffde9a);
    for(let z=-32;z<=32;z+=.42)block(stone,x-d*.09,-1.33,z,.064,1.27,.075,0xb9c3c6,0,-d*.14);
    for(const end of [-1,1]){
      block(stone,-28+d*1.8,-5.37,end*31.3,1.23,5.22,1.33,0x808a88);
      block(stone,x,-3.4,end*39,.12,5.32,.12,0x555e5d);
      block(fixtures,x,-.66,end*39,.5,.24,.52,0xfff0c9);
    }
  }
  for(const d of [-1,1]){
    for(let j=0;j<30;j++)block(stone,-28,-2.01-j*.19,d*(32.78+j*.31),6.82,.24,.35,0xbfc0b7);
    for(const x of [-31.4,-24.6])block(stone,x,-3.68,d*37.2,.13,.1,11.34,0xccccbf,d*.55);
    for(const x of [-44,-34,-22,47,54,71])tree(canal+d*(33+rnd(x)*10),x,-7.84,7.3+rnd(x+d*11)*5,x*6+d,true);
  }
  finish(mass,facades[1],'otemachi-offices',true);
  finish(stone,lightAtNight(new T.MeshLambertMaterial(),0x182638),'tokyo-structure',true);
  finish(screens,new T.MeshPhongMaterial({transparent:true,opacity:.42,depthWrite:false,shininess:42}),'expressway-screen');
  finish(lit,new T.MeshBasicMaterial(),'marunouchi-marker');
  finish(fixtures,lightAtNight(new T.MeshLambertMaterial(),0xffcf8a),'otemachi-light');
}

// Sotobori railway bridge, seen from the Ryukan Sakura footbridge. The ring
// is a real opening. Each pair of rows follows the alignment and its grade.
function sotobori(T,group,inverse,tex,lightAtNight,wing){
  const face=tex(2048,256,(c,w,h)=>{
    const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
    rect('#a6a095',0,0,w,h);
    for(let j=0;j<24;j++){
      const y=j*16;
      rect('#403b342d',0,y,w,1.1);
      for(let i=-1;i<36;i++){
        const x=i*60+(j%2)*30;
        rect('#4c434130',x,y,1,16);
        rect('#c3b89a25',x+1,y+1,58,1);
      }
    }
    // The stone voussoirs fan out towards the springing points.
    for(let i=-30;i<=30;i++){
      const a=i+.5;
      c.fillStyle=i%3?'#c2bcb1':'#b3ada2';c.strokeStyle='#565453';
      c.lineWidth=1.6;c.beginPath();
      for(const [s,outer] of [[a-1,1],[a,1],[a,0],[a-1,0]]){
        const u=s/28;
        c.lineTo(w*.5+u*861*(1+.028*outer),56+160*u*u-outer*44);
      }
      c.closePath();c.fill();c.stroke();
    }
    for(let i=0;i<2700;i++){
      const x=w*rnd(i+12),y=h*rnd(i-1507);
      rect(i%3?'#41362c13':'#f7f3ef20',x,0,1+rnd(i-10)*6,y);
    }
    for(let i=0;i<28000;i++)rect(i%2?'#352e2520':'#ffffef25',w*rnd(i+2),h*rnd(i-25),1.5,2);
    const stain=c.createLinearGradient(0,0,0,h);
    for(const [k,v] of [[0,'#271d13a8'],[.17,'#24190e17'],[.48,'#24221f14'],[.88,'#192325a0'],[1,'#222627ec']])stain.addColorStop(k,v);
    rect(stain,0,0,w,h);
    // Relief on the centre stone. Keep the mark subdued at normal distance.
    rect('#494338',w/2-23,12,46,44);
    rect('#948d7c',w/2-21,13,42,41);
    c.translate(w/2,32);c.lineWidth=2;
    c.strokeStyle='#47433b';c.beginPath();c.arc(0,0,13,0,2*Math.PI);c.stroke();
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);rect('#565044',-1,2,2,11);}
    c.fillStyle='#484239';c.font='bold 9px serif';c.textAlign='center';c.fillText('年七正大',0,21);
  });
  const pos=[],uv=[],tint=[],index=[];
  // Map the entire elevation once, with no repeating joints in the arch.
  const p=new T.Vector3();
  for(let i=0;i<=96;i++){
    const u=i/48-1,s=canal+u*26,f=fr(s);
    const depth=Math.min(7.65,(56+160*(u*1024/861)**2)/32);
    for(const [k,[x,drop,shade]] of [[-4.24-wing,0,1],[-4.24-wing,depth,1],[-4.24-wing,depth,.39],[9.06+wing,depth,.39],
      [9.06+wing,depth,.88],[9.06+wing,0,.88]].entries()){
      p.set(f.x+f.rx*x,f.y-.85-drop,f.z+f.rz*x).applyMatrix4(inverse);
      pos.push(p.x,p.y,p.z);uv.push(i/96,1-drop/8);tint.push(shade,shade,shade);
      if(i&&k%2){
        const j=i*6+k;
        index.push(j-7,j-6,j,j-7,j,j-1);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',tint,3]])
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,size));
  geometry.setIndex(index);geometry.computeVertexNormals();
  const mat=lightAtNight(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:face,emissiveMap:face}),0x655547);
  const mesh=new T.Mesh(geometry,mat);
  mesh.name='sotobori-arch';mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
}
