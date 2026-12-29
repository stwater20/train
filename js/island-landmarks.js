'use strict';
/* Scenic variants. Distances and sight lines are composed for the simulator.
   Each lot shares one tangent, so roof beams and sash bars stay attached on curves. */
function islandLandmarks({T,scene,tex,ribbon,box,lamp,tree,shrub}){
  const id=ROUTE.journey?.id;
  if(!id)return;
  const st=i=>STATIONS[i].pos,between=(i,t)=>st(i)+(st(i+1)-st(i))*t;
  const cream=0xeee7ce,ink=0x253c45,wood=0x75472d,reed=0xb68d54,
    stone=0x96968c,roof=0x364a50,steel=0x586970,brick=0xa35039,blue=0x497a88,
    red=0xb53c29,lit=0xffe7a4;
  const materials={light:new T.MeshBasicMaterial({toneMapped:false})};
  const shapes={},groups=new Map(),dummy=new T.Object3D(),m=new T.Matrix4();
  const half=Math.PI/2;
  // Local coordinates are along the track, out from the centre, and up.
  function lot(s,x,h=0){
    const side=Math.sign(x),f={...fr(s)};
    const base=new T.Matrix4().makeRotationY(-f.th);
    base.setPosition(f.x+x*f.rx,f.y+h,f.z+x*f.rz);
    return (d,u,y,length,width,height,color,kind='wall',tilt=0,pitch=0,yaw=0)=>{
      dummy.position.set(side*u,y,-d);
      dummy.scale.set(width,height,length);
      dummy.rotation.set(pitch,yaw,tilt*side,'YXZ');
      dummy.updateMatrix();
      const key=kind+':'+Math.floor(s/900);
      if(!groups.has(key))groups.set(key,{kind,items:[]});
      groups.get(key).items.push([m.multiplyMatrices(base,dummy.matrix).clone(),color]);
    };
  }
  function mill(s,x,paint=wood,tiles=roof,n=6){
    const b=lot(s,x),len=n*2.5;
    b(0,0,1.84,len,6,3.72,paint);
    b(0,0,.3,len+.45,6.38,.72,stone);
    for(const d of [-1,1]){
      b(0,d*1.76,4.31,len+1.33,3.99,.21,tiles,'wall',-d*.38);
      b(0,d*3.54,3.6,len+1.42,.17,.23,ink);
    }
    for(let i=0;i<5;i++)b(0,0,3.79+i*.24,len,5.75-i*1.16,.28,paint);
    b(0,0,5.094,len+1.55,.39,.24,tiles);
    for(let j=0;j<n;j++){
      const z=(j-(n-1)/2)*2.5;
      const door=j===Math.floor(n*.5);
      b(z,-3.04,door?1.59:2.12,1.96,.1,door?2.99:1.69,ink);
      for(let k=-2;k<=2;k++){
        b(z+k*.368,-3.105,2.12,.316,.048,1.43,door?wood:j%3?0x497378:0xd5bc84);
      }
      b(z,-3.178,2.23,2.04,.14,.064,wood);
      b(z,-3.49,3.32,2.49,.87,.13,tiles,'wall',.2);
      b(z+1.18,-3.78,1.61,.134,.136,3.27,wood);
      if(j%2)b(z,-3.5,3.08,.73,.16,.095,lit,'light');
    }
  }
  function stacks(s,x){
    const b=lot(s,x);
    for(let row=0;row<4;row++)for(let k=0;k<6-row;k++){
      const u=(k-(5-row)/2)*.53;
      b(0,u,.27+.45*row,.52,.52,7.6,k%2?wood:0x925537,'round',0,half);
      for(const d of [-1,1])b(3.81*d,u,.27+.45*row,.414,.414,.048,reed,'round',0,half);
    }
    for(const d of [-1,1])b(0,d*1.64,.67,.32,.18,1.34,steel);
  }
  function silos(s,x,n,height,tint){
    const b=lot(s,x),len=n*4.55;
    for(let j=0;j<n;j++){
      const z=(j-(n-1)*.5)*4.55;
      b(z,0,height*.5,4.33,4.33,height,tint,'round');
      b(z,0,height+.72,4.58,4.58,1.62,steel,'cone');
      for(let k=1;k<=5;k++)b(z,0,height*k/5,4.39,4.39,.085,stone,'round');
      b(z,-2.16,height*.51,.14,.15,height,cream);
    }
    b(0,0,height+1.7,len+1,.84,.46,steel);
    b(-len*.5,0,height*.55,1.29,1.46,1.1*height,0x868886);
    b(-len*.5,0,height+2,2.14,2.39,2.08,tint);
    b(-len*.5,0,height+3.12,2.42,2.61,.23,red);
  }
  function grove(s,x,n,step=7){
    for(let i=0;i<n;i++){
      const z=s+i*step,k=Math.floor(z);
      tree(z,x+.92*Math.cos(k),0,5+3*rnd(k),k);
      shrub(z+3,x-Math.sign(x)*2,0,1.5,1+rnd(k+1),k+77);
    }
  }
  function palms(s,x,n){
    for(let i=0;i<n;i++){
      const b=lot(s+i*8,x+Math.sin(i*2)),h=5.9+2*Math.sin(i*7);
      b(0,0,h*.5,.32,.32,h,0x765842,'round');
      for(let j=0;j<8;j++){
        const a=j*.785+i,r=1.12;
        b(r*Math.sin(a),Math.sign(x)*r*Math.cos(a),h+.24*Math.sin(j),.62,2.73,.24,
          [0x466e3b,0x799134,0x355a38][j%3],'rock',Math.sin(j)*.24,0,a);
      }
    }
  }
  function coast(s,n){
    for(let i=0;i<n;i++){
      const z=s+i*19,x=29+rnd(i+9)*12,b=lot(z,x,-4);
      for(let j=0;j<6;j++){
        const q=i*36+j;
        b(j*2,2*Math.cos(q),-.31,3+rnd(q)*3,4+rnd(q+1)*4,1.7+rnd(q+4)*5,
          [0x64635f,0x837b6e,0x715f51][j%3],'rock',rnd(q),q,q);
        b(j*2,3.58+2*Math.cos(q),.07,4,.78,.11,0xb3e5df,'rock');
      }
    }
  }
  function fishingBoat(s,x,c){
    const b=lot(s,x,-4);
    b(0,0,.14,12,3.6,1.85,c,'rock');
    b(0,0,.74,9.92,3.06,.29,cream);
    b(-2.1,0,1.54,2.87,2.36,1.58,cream);
    b(-2.1,0,1.93,2.91,2.39,.59,ink);
    b(-2.1,0,2.42,3.48,2.83,.21,c);
    b(-1.01,0,3.72,.1,.1,3.31,steel);
    b(-1.01,0,5.01,1.86,.12,.14,cream);
    for(let i=0;i<3;i++)b(1.2+i*1.1,-.99,1.1,.65,.62,.56,0xe57b32,'rock');
    for(let k=0;k<9;k++)b(-6+k*1.42,1.33*Math.sin(k+1),.056,3.44,.48,.068,0xc5ebe2,'rock');
  }
  function seawall(s,n){
    for(let j=0;j<n;j++){
      const z=s+j*5;
      box(z,18.5,.087,5.69,.24,5.24,0x846e5b);
      for(let i=0;i<6;i++)box(z,16.16+i*.91,.217,.87,.027,5.12,0xab8869);
      for(const x of [16,21]){
        box(z,x,.72,.156,1.23,.16,0x504738);
        box(z,x,1.32,.193,.146,5.17,0x635648);
        for(const y of [.51,.88])box(z,x,y,.039,.032,5.17,steel);
      }
      if(j%7===1)box(z,16,1.43,.21,.12,.23,cream);
      if(j%4===1||j%3===0)shrub(z,13.2,.02,1.6,.55+.64*rnd(j),34+j);
      if(j%4===2)shrub(z,22,-.11,1.5,.68,j+762);
    }
  }
  function school(s,x,levels,n,paint,glass){
    const b=lot(s,x),length=n*3.1,h=3.44*levels;
    b(0,0,.03,length+3.8,11,.28,stone);
    b(0,.6,h/2,length,7.5,h,paint);
    b(0,0,h+.13,length+1,9.6,.31,cream);
    b(-length*.28,0,h+.92,4,6,1.8,stone);
    for(let i=0;i<levels;i++){
      const y=i*3.44;
      b(0,-3.19,y+1.82,length-.7,.14,2.1,glass);
      b(0,4.39,y+1.82,length-.7,.11,1.75,glass);
      for(const d of [-1,1]){
        b(d*(length/2+.05),.6,y+1.91,.14,5.84,1.65,glass);
        b(d*(length/2+.13),.6,y+1.11,.31,6.03,.12,cream);
        for(let j=-1;j<=1;j++)b(d*(length/2+.14),.6+j*1.47,y+1.91,.18,.18,1.67,steel);
      }
      b(0,-3.57,y+.16,length+1,1.98,.31,cream);
      for(let j=0;j<n;j++){
        const d=(j-(n-1)/2)*3.1;
        b(d,-3.32,y+1.82,2.91,.12,.095,steel);
        b(d,-3.94,y+1.82,.31,.96,3.51,paint);
        if((i*53+j*7)%8===2)b(d-.8,-3.33,y+2.34,1.21,.11,.94,0xffe4b1,'light');
      }
    }
    b(0,-4.66,3.49,8.48,2.91,.22,glass);
    b(0,-6.11,3.49,8.65,.11,.36,cream);
    for(const d of [-1,1]){
      b(d*3.61,-5.78,1.75,.21,.23,3.47,steel);
      shrub(s+d*length*.34,x-Math.sign(x)*4.79,.2,1.7,1.3,s+d);
    }
  }
  function viaduct(s,n,x,h){
    // Sloped approaches close both ends of the elevated road. On the coast
    // the approach narrows back to a solid embankment at the shoreline.
    for(const d of [-1,1])for(let j=1;j<=12;j++){
      const z=s+10*((d>0?n-1:0)+d*j),a=h*(1-(j-.5)/12);
      const slope=-d*Math.atan(h/120);
      box(z,x,a-.44,8.7,1.22,11.14,0xb5b3aa,0,slope);
      box(z,x,a+.24,8.77,.196,11.19,0x575c5d,0,slope);
      for(const u of [-1,1])box(z,x+u*4.25,a+.68,.28,.91,11.17,cream,0,slope);
      if(j>5)box(z,x,(a-5.6)*.5,8.36,a+4.88,11.13,stone);
      else if(j===3)box(z,x,a*.5-2.46,2.44,a+3.56,2.84,stone);
    }
    for(let i=0;i<n;i++){
      const z=s+i*10;
      box(z,x,h-.44,8.7,1.22,10.89,0xb5b3aa);
      box(z,x,h+.24,8.77,.195,10.94,0x575c5d);
      for(const d of [-1,1]){
        box(z,x+d*4.25,h+.68,.28,.91,10.97,cream);
        box(z,x+d*1.4,h+.35,.12,.04,4.83,cream);
      }
      if(i%3===0){
        box(z,x,h*.5-2.91,2.33,h+2.95,2.28,stone);
        box(z,x,h-1.45,7.64,1.17,3.14,0x91918d);
        box(z,x+3.84,h+2.93,.12,5.13,.12,steel);
        lamp(z,x+3.5,h+5.55,.97,.23,.32,lit);
      }
      if(i%8===3){
        const b=lot(z,x,h);
        b(0,-2,1,4.21,1.81,.95,i<8?0xd2d1cb:red);
        b(-.1,-2,1.63,2.52,1.48,.58,ink);
        b(-.1,-2,1.95,2.52,1.52,.105,cream);
      }
    }
  }
  function rice(s,side,n){
    for(let j=0;j<n;j++){
      const z=s+j*36,x=side*14.3,b=lot(z,x);
      b(0,0,.11,34,12.18,.25,0x8f8d53);
      b(0,0,.263,33.46,11.77,.075,0x678e81);
      const ripe=j%4<2;
      for(let k=0;k<22;k++){
        const c=ripe?[0xb5a139,0xc8b740,0x9a9426]:[0x81a536,0x5e9027,0x81a941];
        b(0,(k-10.5)*.514,.38,33,.48,.29,c[k%3],'grain');
      }
      if(j%4===2){
        b(-10,-6.23,1.83,.13,.13,3.73,wood);
        b(-10,-6.23,3.24,1.98,.12,.12,wood);
        b(-10.7,-6.23,3.61,.95,.34,.7,0xf5eed2);
        b(-10.7,-6.23,3.99,1.19,.62,.14,red);
        shrub(z+12,x,0,1.9,1.4,j+33);
      }
    }
  }
  function wind(s,x,angle){
    const b=lot(s,x,x>26?-4:0),h=51;
    b(0,0,h/2,2.8,2.8,h,0xe6e4d9,'tower');
    b(0,0,h,2.46,5.36,2.62,cream);
    b(0,-2.95,h,2.4,2.69,2.46,cream,'rock');
    for(let k=0;k<3;k++){
      const a=angle+k*2.0944;
      for(let i=0;i<3;i++){
        const r=5.58+i*8.84;
        b(-Math.sin(a)*r,-3.24,h+Math.cos(a)*r,2.15-i*.69,.53,9.11,0xf4f0e4,'wall',0,a);
      }
    }
  }
  function pond(s,x){
    const b=lot(s,x);
    b(0,0,.17,69,13,.42,0x838178);
    b(0,0,.39,67,12,.09,0x52908a,'pond');
    b(0,6.54,.72,69,.29,.16,wood);
    b(0,6.54,1.16,69,.32,.19,wood);
    for(let j=-16;j<=16;j++)b(j*2,6.54,.74,.2,.23,1.18,wood);
    mill(s+8,-28,wood,0x5a5550,13);
    mill(s-23,-34,0x956138,steel,5);
    grove(s-41,-42,16,5);
    grove(s-33,-24,4,3.2);
    for(let k=0;k<8;k++)shrub(s-30+k*8,-7,.04,1.26,.68+rnd(k)*.47,k+18);
    for(let j=0;j<17;j++){
      const z=(rnd(j+33)-.5)*55,u=(rnd(j+92)-.5)*9;
      b(z,u,.453,4+rnd(j)*6,.112,.019,0x88bdb5);
    }
    for(let j=0;j<15;j++){
      const angle=.18*Math.sin(j+2),u=(j%5-2)*.62,z=-19+18*Math.floor(j/5);
      b(z,u,.5,.44,.44,6.2,j%2?wood:0x876043,'round',0,half,angle);
      for(const d of [-1,1])b(z-3.1*d*Math.cos(angle),u-3.1*d*Math.sin(angle),.5,.37,.37,.046,reed,'round',0,half,angle);
    }
    for(const d of [-1,1]){
      for(const k of [-1,1])b(k*1.38,d*6.12,4.59,.35,.37,9.35,0xab541f);
      b(0,d*6.12,8.75,3.42,.57,.64,reed);
    }
    b(0,0,9.26,.77,14.9,.66,0xa44a1e);
    for(let j=0;j<11;j++)b(0,j-5,9.58,.84,.2,.12,cream);
    for(const d of [-1,1])for(let j=0;j<14;j++)b(0,d*6.13,.41+j*.59,2.7,.12,.114,stone);
    b(0,-1.7,8.83,1.53,1.34,.88,steel);
    b(0,-1.7,6.17,.079,.08,5,ink);
    b(0,-1.7,3.78,.52,.52,6.57,wood,'round',0,half);
  }
  function footbridge(s,x){
    const b=lot(s,x),orange=0xc55536;
    // A level river must clear the uphill edge of the sloping terrain strip.
    b(0,2,.04,58,68,.57,0x5f9591,'pond');
    for(let i=0;i<126;i++){
      const z=(rnd(i)-.5)*51,u=rnd(i+29)*62-29;
      b(z,u,.34,.12,1.4+rnd(i+15)*3,.026,0x75aca4,'rock',0,0,.07*Math.cos(i));
      const end=(i%2?1:-1)*(28+rnd(i+61)*6);
      b(end,u,.23,3,5,rnd(i)*1.27+.52,0x827f72,'rock',.34*i);
      if(i%2===0)b(z,-32+1.7*Math.sin(i),.15,2.58+rnd(i)*2,3.17,1.64*rnd(i),i%4?0x767365:0x8c866e,'rock',.53*i);
    }
    for(const d of [-1,1]){
      grove(s+d*39-7,x+6,5,3.2);
      for(let j=0;j<17;j++)shrub(s+d*(32+4*rnd(j)),x-23+j*2.76,.07,2.38,1.7+j%3,j+151);
      for(let j=0;j<19;j++)b(d*(34+j*.36),0,2.63-j*.14,.4,3.07,.44,0x807262);
    }
    grove(s-36,x+44,19,4.1);
    grove(s-33,x+52,12,5.9);
    for(let j=0;j<25;j++)shrub(s-30+2.5*j,x+36.7,.06,2.5,1.24+2*rnd(j+81),j+122);
    for(let j=0;j<12;j++)shrub(s-30+5*j,11,.01,2.66,.46+.73*rnd(j+89),j+19);
    for(const d of [-1,1]){
      for(const u of [-1.46,1.46]){
        b(d*32,u,5,.62,.62,11.34,orange);
        b(0,u,3.72,66,.1,.12,orange);
      }
      b(d*32,0,10,.68,4.14,.7,orange);
      b(d*32,0,1.36,3,4.14,3,stone);
    }
    b(0,0,2.78,69,3,.41,wood);
    for(let j=-43;j<=43;j++)b(j*.761,0,2.99,.72,3.1,.06,0xaa7743);
    for(let j=-16;j<=16;j++){
      const z=j*2,f=4.33+5.94*(z/32)**2;
      for(const d of [-1,1]){
        b(z,d*1.46,(2.78+f)/2,.083,.084,f-2.78,orange);
        b(z,d*1.46,f,2.22,.161,.18,orange,'wall',0,Math.atan(z*.0116));
        b(z,d*1.46,3.33,2.05,.057,.074,orange);
      }
    }
  }
  function workshop(s,x){
    const b=lot(s,x);
    b(0,1.1,7,41,9,14,0xac6754);
    for(let j=-6;j<=6;j++){
      const z=j*3.06;
      b(z,-3.53,7.52,2.44,.39,10.31,0x3d5a68);
      for(let k=0;k<8;k++)b(z,-3.8,3+k*1.28,2.51,.17,.125,steel);
      b(z,-3.8,7.52,.11,.22,10.71,cream);
    }
    b(0,1.1,14.19,42.2,10.2,.38,steel);
    for(let j=0;j<3;j++){
      b(0,-1+j*2.43,15,39,.14,1.84,blue);
      b(0,.22+j*2.43,15,40,3.09,.23,roof,'wall',-.58);
    }
  }
  function solar(s,x,rows){
    for(let i=0;i<rows;i++){
      const b=lot(s+i*9,x);
      for(const k of [-4,0,4])b(0,k,.91,.18,.18,1.92,steel);
      b(0,0,1.61,4.38,12.23,.12,stone,'wall',0,.26);
      for(let k=0;k<10;k++)for(const d of [-1,1]){
        b(d*1.04,(k-4.5)*1.197,1.72+d*.276,2.06,1.16,.07,k%4?0x204368:0x305976,'wall',0,.26);
      }
    }
  }
  // Motifs by station. Compact structures leave the adjoining platform and the
  // diverging track unobstructed. Shen’ao has the sea on the left.
  switch(id){
    case 'shenao':{
      mill(184,-15,brick,roof,8);stacks(210,-12);
      // The former power plant and the fishing village are separate from the
      // open coast. All three are on the left of a train bound for Badouzi.
      const p=st(1),e=END;
      function surface(name,w,h,draw){
        const map=tex(w,h,(g,a,b)=>{
          g.save();g.scale(a/w,b/h);draw(g,w,h);g.restore();
          for(let i=0;i<a*b*.14;i++){
            g.fillStyle=i%2?'#ffffff12':'#050d1721';
            g.fillRect(a*rnd(i),b*rnd(i+5),1+2*rnd(i+61),.7+2*rnd(i+8));
          }
        },true);
        materials[name]=new T.MeshLambertMaterial({map});
      }
      surface('render',256,256,(g,a,b)=>{
        g.fillStyle='#eae9e2';g.fillRect(0,0,a,b);
        for(let i=0;i<120;i++){
          g.fillStyle=i%2?'#776e5d0d':'#fffefa30';
          g.fillRect(a*rnd(i+53),0,rnd(i+82)*5,b*rnd(i+7));
        }
        for(let k=0;k<12;k++){
          g.fillStyle='#797c752a';g.fillRect(k*a/12,0,1,b);
          g.fillRect(0,k*b/12,a,1);
        }
      });
      surface('clad',256,256,(g,a,b)=>{
        g.fillStyle='#e6e8db';g.fillRect(0,0,a,b);
        for(let i=0;i<24;i++){
          g.fillStyle='#858880';g.fillRect(0,i*b/24,a,2);
          g.fillStyle='#fffef1';g.fillRect(0,i*b/24+2,a,1);
        }
      });
      surface('panes',256,256,(g,a,b)=>{
        const sky=g.createLinearGradient(0,0,0,b);
        sky.addColorStop(0,'#c7ddde');sky.addColorStop(.55,'#718e9a');sky.addColorStop(.61,'#537375');sky.addColorStop(1,'#283f47');
        g.fillStyle=sky;g.fillRect(0,0,a,b);
        for(let i=0;i<5;i++){
          g.fillStyle=i%2?'#bcc9c94b':'#0b252d46';g.fillRect(i*a/5,0,a/5,b);
          g.fillStyle='#243943';g.fillRect(i*a/5,0,4,b);g.fillRect(0,i*b/5,a,3);
          g.fillStyle='#bbbbb4';g.fillRect(i*a/5+4,0,2,b);
        }
      });
      // Paired rows of steel sash windows in the retained factory hall.
      const hall=lot(p-94,-76),silver=0xc5c8c4;
      hall(0,0,9.36,78,29,19.42,0xb5b4ac,'render');
      hall(0,0,18.94,79,30.44,.61,roof);
      hall(0,-14.67,1,79,.86,2.1,steel);
      for(let i=0;i<12;i++){
        const z=(i-5.5)*6.38;
        hall(z-3.15,-14.6,9.82,.54,1.27,18.58,silver);
        for(const y of [5.95,14.03]){
          hall(z,-14.81,y,5.48,.52,7.33,0x34454c);
          hall(z,-15.1,y,5.19,.17,7.03,0xb9c3c7,'panes');
          hall(z,-15.23,y-3.69,5.83,.63,.16,cream);
        }
        hall(z,0,20.14,5.97,28,2.54,0x77858b,'clad');
        hall(z,-14.08,20.23,5.55,.3,1.97,0x8cabba,'panes');
      }
      // Low slate-clad gallery, full-height glazed lobby and deep entrance canopy.
      const wing=lot(p-32,-64);
      wing(0,0,6.71,44,19,13.8,0x777e80,'clad');
      wing(0,-9.71,6.29,42,.49,11.95,ink);
      for(let k=0;k<8;k++){
        wing(k*5.12-17.92,-10.03,6.45,4.97,.17,11.21,0xbbdbe1,'panes');
        wing(k*5.12-20.46,-10.3,6.65,.28,.81,13.39,steel);
      }
      wing(0,0,13.7,45,21,.46,0x526169);
      wing(0,-12.1,4.92,36,5.35,.42,silver);
      for(const z of [-15,-7,7,15]){
        wing(z,-14,2.36,.27,.27,4.74,stone,'round');
        wing(z,-12.14,4.67,5.31,.2,.09,lit,'light');
      }
      wing(0,-8.36,.013,49,21,.31,0xb0aca2,'render');
      wing(0,-10.91,9.51,26,.35,3.11,0x263940);
      const plaque=tex(1024,128,(g,a,b)=>{
        g.fillStyle='#263940';g.fillRect(0,0,a,b);
        g.font='bold 64px sans-serif';g.textAlign='center';g.fillStyle='#e7e2cc';
        g.fillText('國立海洋科技博物館',a/2,71);
        g.font='22px sans-serif';
        g.fillText('NATIONAL MUSEUM OF MARINE SCIENCE & TECHNOLOGY',a/2,108);
      });
      const label=new T.Mesh(new T.PlaneGeometry(23.5,2.94),new T.MeshBasicMaterial({map:plaque}));
      place(label,p-32,-52.887,9.51,half);scene.add(label);

      // Small plots step up the hillside. Ceramic tiles, additions on the roof,
      // projecting balconies, barred windows, water tanks and steel shutters.
      function village(s,x,n){
        const tones=[0xe8dfbf,0xd7c1ac,0xc1d4cf,0xe2dcd4,0xd6ae99,0xbcc4bb];
        for(let i=0;i<n;i++){
          const seed=s+i*31,w=7.5+1.87*rnd(seed),floors=1+Math.floor(rnd(seed+12)*3);
          const h=floors*3.2,b=lot(s+10*i,x-rnd(seed+3)*1.4);
          const coat=tones[(i+s)%tones.length],tile=[0x345f68,0x85493e,0x777b72][i%3];
          b(0,0,h/2-.3,w,8,h+.64,coat,'render');
          b(0,0,h+.12,w+.4,8.53,.23,tile);
          b(0,-4.13,1.44,w*.55,.28,2.72,0x708080,'clad');
          b(-w*.39,-4.12,1.33,w*.16,.24,2.62,ink);
          b(0,-4.74,2.97,w+.18,1.75,.13,tile,'wall',.18);
          b(0,-5.59,2.72,w+.18,.12,.24,tile);
          for(let j=1;j<floors;j++){
            const y=3.2*j;
            for(const u of [-1,1]){
              b(u*w*.23,-4.06,y+1.63,w*.413,.18,1.82,ink);
              b(u*w*.23,-4.19,y+1.63,w*.389,.1,1.64,0xd1d5cf,'panes');
              b(u*w*.23,-4.3,y+.67,w*.44,.62,.12,cream);
              b(u*w*.501,0,y+1.64,.14,3.8,1.58,0xa2afb4,'panes');
            }
            if((i+j)%2){
              b(0,-4.44,y,w+.37,1.1,.2,silver);
              b(0,-4.98,y+.43,w+.37,.15,.81,coat);
              b(0,-4.98,y+.96,w+.37,.08,.1,steel);
            }
            b(-w*.39,-4.42,y+.94,.88,.58,.57,0xd6d0bb);
            b(-w*.39,-4.73,y+.96,.44,.44,.06,steel,'round',0,half);
          }
          if(i%3!==1){
            b(.5,1,h+1.17,w*.81,5.45,2.17,0xb3b7ad,'clad');
            b(.5,1,h+2.39,w*.92,6.21,.17,tile,'clad',.113);
            b(-1,-2.66,h+.99,1.36,1.36,1.63,silver,'round');
            for(let j=0;j<4;j++)b(-1,-2.66,h+.33+j*.46,1.41,1.41,.051,steel,'round');
          }else for(const d of [-1,1])b(0,d*2.21,h+.82,w+.76,4.93,.24,tile,'clad',-d*.31);
        }
      }
      village(4433,-29,11);village(4438,-39,10);

      // North coast highway. Continuous road markings follow the rail alignment.
      surface('asphalt',384,384,(g,w,h)=>{
        g.fillStyle='#585e61';g.fillRect(0,0,w,h);
        for(const x of [64,131,243,310]){
          g.fillStyle='#12192229';g.fillRect(x,0,21,h);
        }
        g.fillStyle='#e4ddcb';for(const x of [37,342])g.fillRect(x,0,5,h);
        g.fillStyle='#f4b642';for(const x of [186,194])g.fillRect(x,0,4,h);
      });
      const start=4545,end=e+260;
      // The approach through the village descends to meet the lower coastal road.
      const ramp=ribbon(4400,start,3,[[-22,.06],[-11,.06]],materials.asphalt,{u:1/11,v:1/11});
      const pos=ramp.geometry.attributes.position;
      for(let k=0;k<pos.count;k++)pos.setY(k,pos.getY(k)-1.86*smooth(.18,1,Math.floor(k/2)/(pos.count/2-1)));
      ramp.geometry.computeVertexNormals();
      ribbon(start,end,3,[[-22,-1.8],[-11,-1.8]],materials.asphalt,{u:1/11,v:1/11});
      ribbon(start,end,3,[[-22.91,-6],[-22.91,-1.59],[-21.42,-1.59],[-21.42,-1.88]],materials.render,{u:.32,v:.24});
      for(let s=start+1;s<end;s+=3){
        const b=lot(s,-22,-1.8);
        b(0,.53,.67,.19,.21,.98,steel);
        b(0,.47,1.14,3.17,.13,.11,silver);
        b(0,.47,.75,3.17,.09,.07,steel);
        b(0,.47,.49,3.17,.09,.07,steel);
        b(0,-.58,.215,2.98,.02,.13,(s-start)%6===1?cream:stone);
        if((s-start)%36===1){
          b(0,-.04,.74,.31,.31,1.12,steel,'round');
          b(0,-.04,3.98,.137,.137,7.67,silver,'round');
          b(0,-.87,7.99,.113,1.83,.106,silver,'wall',-.31);
          b(0,-2.03,8.24,.41,1.06,.15,steel);
          b(0,-2.03,8.16,.34,.93,.04,lit,'light');
        }
      }
      for(const [s,x,c] of [[4582,-18.41,cream],[4634,-14.61,0x982f23],[4671,-18.41,blue],[4751,-14.61,cream],[4812,-18.41,ink]]){
        const b=lot(s,x,-1.8);
        b(0,0,.54,4.41,1.81,.65,c);
        b(0,0,1,3.36,1.71,.51,ink);
        b(0,0,.22,4.27,1.79,.09,0x303639);
        b(.18,0,1, .17,1.74,.55,0x323a3d);
        b(.92,0,.97,.27,2.05,.15,c);
        b(0,0,1.33,2.76,1.73,.2,c);
        for(const d of [-1,1]){
          b(1.56*d,0,1.11,.25,1.76,.78,c,'wall',0,-d*.59);
          b(2.21*d,0,.41,.07,1.8,.14,steel);
          for(const u of [-1,1]){
            b(d*1.44,u*.87,.32,.64,.64,.16,0x1c2633,'round',half);
            b(d*1.44,u*.96,.32,.38,.38,.06,silver,'round',half);
            b(d*2.21,u*.56,.66,.05,.47,.18,(x<-16)===(d>0)?red:lit);
          }
        }
      }
      // Bedding planes, streaks of iron and dark wet rock at the tide line.
      surface('reef',192,192,(g,w,h)=>{
        g.fillStyle='#dad2bd';g.fillRect(0,0,w,h);
        for(let k=0;k<40;k++){
          g.fillStyle=k%2?'#71554247':'#fff5d944';
          g.fillRect(0,h*rnd(k+41),w,1+3*rnd(k));
        }
      });
      const geo=shapes.reef=new T.DodecahedronGeometry(.58,0),v=geo.attributes.position;
      for(let i=0;i<v.count;i++){
        const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
        v.setXYZ(i,x+.072*Math.sin(z*19+y*7),y+.049*Math.cos(x*17+z*9),z+.087*Math.sin(x*11+y*8));
      }
      geo.computeVertexNormals();
      for(let s=start+2;s<end;s+=4){
        const b=lot(s,-25,-5);
        for(let j=0;j<5;j++){
          const t=s+27*j,u=j*(1.93+1.71*Math.cos(s/17))+rnd(t+5);
          const high=j===0?4.43:3.37-j*.5;
          b(0,u,-.18,5+4*rnd(t),3.35+3*rnd(t+3),high*(1+rnd(t+1)*.29),
            [0xb8ab8d,0x979690,0x806e5c,0x67696a,0x484d4d][j],'reef',.18,.1*rnd(t),rnd(t+82)*.79);
          if(j===4)b(.2,u+1,.03,5.53,3.49,.14,0xc6e0dc,'rock',0,0,rnd(t));
        }
      }
      break;
    }
    case 'neiwan':{
      stacks(115,-13);mill(143,-15,brick);stacks(161,-15);
      grove(240,15,14);rice(between(0,.37),-1,6);
      grove(st(1)-170,-14,24);mill(st(1)-35,15);
      grove(between(1,.43),-13,17);
      silos(st(2)-166,15,5,17.3,0xbdb8a9);
      workshop(st(2)-108,15.3);
      grove(st(2)+94,15,19);
      // Timber booking office and flowering trail at Hexing.
      const hx=st(3);
      mill(hx-27,-15,0xc7a674,roof,7);
      for(let j=0;j<16;j++){
        const z=hx-184+j*8;
        const b=lot(z,-14);
        b(0,0,2.3,.28,.28,4.74,wood);
        for(let k=0;k<6;k++)b(1.8*Math.sin(k),1.61*Math.cos(k),4.51+rnd(j+k)*1.39,
          3.6,2.5,2.55,[0xd78b95,0xefbec2,0xdcaab2][(k+j)%3],'rock',k);
      }
      grove(st(4)-173,14,24);
      for(let j=0;j<3;j++)mill(st(4)+114+j*27,-15,j===1?brick:wood,j?roof:red);
      footbridge(END-283,46);
      for(let j=0;j<6;j++)mill(END-142+j*19,-15,[brick,wood,0xd9b987][j%3],j%2?roof:0x634537,5+j%2);
      break;
    }
    case 'jiji':{
      mill(-27,-15,0xc2a781,roof,8);
      for(const x of [-13,15])grove(113,x,51,6.44);
      rice(1260,1,6);rice(1660,-1,7);
      palms(2163,-13,13);
      grove(3920,14,29);
      for(let i=0;i<4;i++)mill(st(1)-212+i*38,i%2?15:-15,i%2?0xb75b42:cream,roof);
      const b=lot(st(1)+141,-14);
      // Fired clay and kiln chimney by Shuili.
      for(let j=0;j<5;j++){
        b(j*3,0,1.46,4.27,4.57,3.7,brick,'rock',0,.14);
        b(j*3,-1.65,.71,1.93,.36,2.05,ink);
      }
      b(15,0,5.6,2.11,2.11,11.6,0x863f2e,'tower');
      grove(st(1)+480,14,27);
      pond(END-236,-14.4);mill(END-168,-15,wood,steel,13);
      for(let j=0;j<6;j++)stacks(END-138+12*j,-14);
      mill(END-43,-15,wood,roof,7);
      break;
    }
    case 'south':
      viaduct(192,38,25.4,9.66);
      for(const [s,n] of [[720,21],[1700,16],[3270,25],[4820,13],[6410,17],[8320,25],[9780,16]])coast(s,n);
      for(const s of [640,2140,3560,5660,7102,9210])palms(s,-14,18);
      for(const s of [2150,4632,8210])fishingBoat(s,97,blue);
      palms(END-413,14,14);mill(END-143,-15,0xd2a568,red,8);
      break;
    case 'chishang':
      silos(256,-15,3,11,0xd8cfae);mill(294,-15,brick,roof,8);
      for(const [s,d,n] of [[432,1,14],[610,-1,11],[2352,1,13],[2888,-1,10],[4198,1,8],
        [6520,-1,13],[7400,1,14],[9000,-1,13],[10880,1,16],[11120,-1,11]])rice(s,d,n);
      for(const z of [1300,3436,5098,6060,8184,9960]){
        tree(z,-14,0,10.6,z);
        mill(z+136,15,0xc4966c,0x763d2f,4);
      }
      grove(st(1)-235,-12,21);silos(END-371,15,6,13,cream);mill(END-318,15,brick);
      break;
    case 'shalun':
      rice(281,1,8);rice(860,-1,11);solar(1730,-15,12);
      school(st(1)-318,-15,5,13,0xa45a45,0x396375);
      school(st(1)-227,-15,3,9,brick,ink);
      palms(st(1)-185,-14,18);
      rice(st(1)+255,1,13);solar(3912,14,18);solar(4198,-15,14);
      viaduct(END-730,32,16,8.3);
      school(END-316,-15,4,14,cream,blue);
      school(END-137,15,3,16,0xb5cccd,0x41889d);
      break;
    case 'coast':
      mill(-37,-15,0xbc9965);coast(250,15);
      for(let j=0;j<6;j++)wind(831+j*319,152+j%3*13,j*1.81);
      seawall(718,48);fishingBoat(849,88,red);
      workshop(st(1)-993,-15);
      for(let j=0;j<3;j++){
        const b=lot(st(1)-941+j*28,-15);
        for(let i=0;i<9;i++)b(0,0,4+i*8,6-i*.25,6-i*.25,8,i<5||i%2===0?cream:0xba493b,'round');
        b(0,0,72.3,4.21,4.21,.61,red,'round');
      }
      silos(st(1)-790,-15,5,18.4,0xc6c9bc);
      palms(st(1)-543,14,21);grove(st(1)+251,-15,18);
      coast(7140,23);coast(8320,11);rice(9410,-1,14);
      mill(END-312,-15,brick,roof,9);grove(END-227,-14,14);
      break;
    case 'liujia':
      for(let j=0;j<10;j++)school(211+j*102,j%2?-15:15,4+j%5,5+j%4,j%2?0xc1a080:cream,blue);
      viaduct(st(1)-717,21,15.7,9.3);grove(st(1)-230,-14,21);
      for(let j=0;j<5;j++)school(st(2)-728+j*115,j%2?-15:15,6+j%5,10,0x96afbf,j%2?ink:blue);
      palms(st(2)-171,-14,16);
      workshop(st(3)-276,15.2);mill(st(3)-183,-15,brick);
      rice(st(3)+320,-1,7);rice(st(3)+952,1,9);
      viaduct(END-909,54,16,8.6);
      school(END-246,-15,5,11,0x92b6b9,ink);
      school(END-105,15,4,23,cream,0x668ca0);
      break;
    case 'chengzhui':
      silos(184,15,4,12,stone);mill(253,15,brick,blue,10);
      viaduct(735,21,-15,8.36);
      rice(1040,1,5);rice(1326,1,4);rice(1457,-1,8);
      grove(END-237,-13,22);
      mill(END-41,-15,0xb3986b,roof,9);
      break;
    default:return;
  }
  const daylight=new T.MeshLambertMaterial();
  // Break up sunlit rice rows and water without instancing a mesh per stalk.
  function textured(kind){
    const field=kind==='grain';
    const map=tex(512,512,(ctx,w,h)=>{
      ctx.fillStyle=field?'#e6dbb1':'#c2dbd8';ctx.fillRect(0,0,w,h);
      for(let i=0;i<13050;i++){
        const a=rnd(i+13052)*w,b=rnd(i)*h;
        ctx.fillStyle=i%2?'#fffbd1a4':'#2f342c36';
        if(field)ctx.fillRect(a,b,1.3,2+rnd(i+11)*11);
        else ctx.fillRect(a,b,1.3+rnd(i+11)*8,.7);
      }
    },true);
    map.repeat.set(field?1:3,field?12:9);
    return new T.MeshLambertMaterial({map});
  }
  for(const {kind,items} of groups.values()){
    const g=shapes[kind]??=(kind==='round'?new T.CylinderGeometry(.5,.5,1,14):
      kind==='tower'?new T.CylinderGeometry(.28,.5,1,12):
      kind==='cone'?new T.ConeGeometry(.5,1,14):
      kind==='rock'?new T.DodecahedronGeometry(.56):new T.BoxGeometry());
    if(kind==='grain'||kind==='pond')materials[kind]??=textured(kind);
    const mesh=new T.InstancedMesh(g,materials[kind]||daylight,items.length);
    const tint=new T.Color();
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.setHex(color));});
    mesh.receiveShadow=true;
    mesh.castShadow=kind!=='light';
    // Older three.js versions do not compute instance bounds automatically.
    if(mesh.computeBoundingSphere)mesh.computeBoundingSphere();
    else mesh.frustumCulled=false;
    scene.add(mesh);
  }
}
