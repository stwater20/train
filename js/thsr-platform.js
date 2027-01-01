// Car 5 event. A theatrical platform set, not a survey of each station.
// Lighting trusses, tiled core, bench and opposite side train reference:
// commons.wikimedia.org/wiki/File:01_HSR_Taipei_Station_-_Taiwan_High_Speed_Rail_in_Taipei.jpg
export function platformScene(exit,station,tools){
  const {group,mesh,box,cyl,orb,disc,plane,texture,shadow,write,gradient,grain,sign,
    steel,chrome,black,stem,light,glow,bulb}=tools;
  const T=THREE;
  const platform=group(exit);
  const underground=['南港','台北','板橋','桃園'].includes(station.name);
  const sky=light(underground?0x263240:0xd2e5ef);
  const truss=0x303540, rubber=0x111821;
  const lamp=light(0xfff7db);
  const floor=texture(1536,768,(c,W,H)=>{
    c.fillStyle='#595d5e';c.fillRect(0,0,W,H);
    for(let r=0;r<12;r++)for(let j=0;j<24;j++){
      const f=(j*151+r*37+(j*r)%23)%17;
      c.fillStyle='rgb('+(158+f)+','+(153+f)+','+(145+f)+')';
      c.fillRect(j*64+1,r*64+1,63,63);
      c.fillStyle='#fff7f45a';c.fillRect(j*64+1,r*64+1,63,1.6);
    }
    grain(c,W,H);
    for(const y of [63,716]){
      c.fillStyle='#e9ae3e';c.fillRect(0,y-13,W,26);
      for(let x=0;x<W;x+=4)for(let k=-9;k<=9;k+=6){
        c.fillStyle='#8e5f28';c.fillRect(x,y+k+1,2.8,2);
        c.fillStyle='#f9d489';c.fillRect(x,y+k,2.8,2);
      }
      c.fillStyle='#ebf1de';c.fillRect(0,y-21,W,3);
    }
    for(const d of [0,1]){
      c.fillStyle='#d06d32';
      for(const x of [304,654,858,1212])c.fillRect(x,462,3,306);
      c.fillRect(d?858:304,462,352,4);
    }
    gradient(c,W,H,true,[[0,'#07111da8'],[.26,'#141b2c50'],[.43,'#ffefd746'],[.54,'#3f444330'],[.68,'#fff4d530'],[1,'#25344578']]);
    for(const y of [286,478,615]){
      const l=c.createLinearGradient(0,y-24,0,y+24);
      l.addColorStop(0,'#ffffef00');l.addColorStop(.5,'#ffffef40');l.addColorStop(1,'#ffffef00');
      c.fillStyle=l;c.fillRect(0,y-24,W,48);
    }
  });
  box(platform,floor,0,-.055,-3.53,14.4,.11,7.2);
  box(platform,sky,0,2,-11,32,8,.3);
  const roof=texture(512,256,(c,w,h)=>{
    c.fillStyle='#323942';c.fillRect(0,0,w,h);
    for(let i=0;i<32;i++){
      c.fillStyle='#151822';c.fillRect(0,i*8,w,3);
      c.fillStyle='#525461';c.fillRect(0,i*8+3,w,1);
    }
  });
  box(platform,roof,0,3.95,-4,22,.12,12);
  for(let k=-3;k<=3;k++){
    for(const y of [3.26,3.73])box(platform,truss,k*2.5,y,-4,.095,.092,10);
    for(let n=0;n<12;n++)box(platform,stem,k*2.5,3.49,.27-n*.78,.066,.073,.902).rotation.x=n%2?.55:-.55;
  }
  for(const z of [-1.35,-3.69,-6.15,-8.67]){
    box(platform,truss,0,3.144,z,19,.188,.41);
    box(platform,steel,0,3.04,z,19,.039,.22);
    box(platform,lamp,0,3.012,z,19,.025,.18);
    for(let k=-5;k<=5;k++)box(platform,truss,k*1.85+.61,3.006,z,.035,.049,.282);
  }
  // The distant train has a curved aluminium shell, with individual panes,
  // two rubber seals per door and line lights reflected along the windows.
  const train=texture(2048,512,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#585969'],[.24,'#d6d6df'],[.27,'#fffdfb'],[.33,'#e6e4f2'],[.64,'#dedee5'],[.66,'#ffffff'],[.8,'#bebdca'],[1,'#3c4657']]);
    c.fillStyle='#252334';c.fillRect(0,330,w,18);c.fillStyle='#f17e28';c.fillRect(0,348,w,53);
    for(let j=0;j<12;j++){
      const x=78+158*j,door=j===3||j===11;
      if(door){
        c.strokeStyle='#3a4757';c.lineWidth=4;c.beginPath();c.roundRect(x-40,103,126,364,13);c.stroke();
      }
      c.fillStyle='#6c7780';c.beginPath();c.roundRect(x-4,179,door?62:96,117,18);c.fill();
      const g=c.createLinearGradient(0,189,0,291);
      g.addColorStop(0,'#171e2b');g.addColorStop(.48,'#536070');g.addColorStop(.55,'#8e8c85');g.addColorStop(1,'#263749');
      c.fillStyle=g;c.beginPath();c.roundRect(x,183,door?54:88,109,15);c.fill();
      c.fillStyle='#ebe1bc';c.fillRect(x+8,196,door?39:73,5);
      c.fillStyle='#172c39';c.fillRect(x+8,241,20,48);if(!door)c.fillRect(x+54,241,20,48);
    }
    c.fillStyle='#d8eff64f';c.fillRect(0,208,w,11);
  },true);
  box(platform,train,0,1.45,-8.95,15.5,3.62,2.12);
  const tile=texture(384,960,(c,w,h)=>{
    c.fillStyle='#363837';c.fillRect(0,0,w,h);
    for(let i=0;i<16;i++)for(let j=0;j<42;j++){
      c.fillStyle=['#565759','#57565a','#57595b','#575556'][(j+i*7)%4];
      c.fillRect(i*24,j*23,23,22);
    }
    gradient(c,w,h,false,[[0,'#0f182148'],[.29,'#ffffff11'],[.92,'#0f121523'],[1,'#ffffff38']]);
  });
  for(const x of [-5.3,-1.75,1.75,5.3]){
    const core=group(platform,x,0,-4.95);
    box(core,tile,0,1.62,0,1.12,3.24,.94);
    box(core,steel,0,.09,0,1.168,.18,.98);
    shadow(core,0,.004,0,2.8,2.4);
    for(const d of [-1,1])box(core,chrome,d*.548,1.57,.476,.013,2.87,.014);
    if(x<0){
      box(core,steel,0,1.465,.48,.822,1.34,.032);
      plane(core,texture(318,504,(c,w,h)=>{
        c.fillStyle='#e9e5d8';c.fillRect(0,0,w,h);
        c.fillStyle='#29354a';c.fillRect(0,0,w,91);
        write(c,'旅 客 資 訊',w/2,33,32,'#fafafa',260);
        write(c,'Passenger Information',w/2,66,18,'#eff0e4',300);
        c.fillStyle='#d86931';c.fillRect(39,115,7,354);
        for(let j=0;j<12;j++){
          c.fillStyle='#485460';c.fillRect(32,124+30*j,20,14);
          c.fillRect(71,127+30*j,j%3===0?80:56,8);c.fillRect(186,127+30*j,j%5===0?74:55,6);
        }
      }),0,1.465,.501,.771,1.275);
      sign(core,0,2.41,.481,.56,.296,station.name,station.en);
      continue;
    }
    box(core,steel,0,.951,.478,.798,1.486,.041);
    box(core,black,0,.87,.501,.695,1.165,.012);
    box(core,steel,0,.87,.51,.679,1.149,.01);
    box(core,0xa13528,0,1.064,.52,.442,.289,.022);
    sign(core,0,1.09,.536,.382,.152,'消防栓','HYDRANT','#9b2b1c');
    disc(core,light(0xff4427),.228,1.574,.521,.052,.027);
    box(core,black,0,.546,.524,.147,.068,.016);
    sign(core,0,1.991,.481,.56,.37,station.name,station.en);
  }
  // Brushed steel bench at the island centre, with perforated shells.
  const perforated=texture(128,128,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#c4c6c3'],[.4,'#949ea1'],[.86,'#6b737a'],[1,'#c5c9c7']]);
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      c.fillStyle='#303740';c.fillRect(i*8+1,j*8,4,4);
      c.fillStyle='#eeeeef';c.fillRect(i*8+1,j*8+4,4,1);
    }
  });
  const bench=group(platform,-.08,0,-4.56);
  box(bench,stem,0,.34,0,2.03,.091,.127);
  shadow(bench,0,.007,0,3.54,1.32);
  for(const d of [-1,1]){
    box(bench,chrome,.784*d,.176,0,.1,.347,.13);box(bench,stem,.784*d,.035,0,.137,.06,.486);
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.539;
    box(bench,perforated,x,.42,0,.503,.043,.452);
    box(bench,perforated,x,.701,-.251,.503,.537,.043).rotation.x=-.19;
    box(bench,chrome,x,.966,-.306,.508,.021,.043);
    for(const s of [-1,1]){
      const px=x+s*.247;
      box(bench,chrome,px,.694,-.234,.018,.573,.047).rotation.x=-.19;
      cyl(bench,chrome,px,.64,-.018,.015,.412).rotation.x=Math.PI/2;
      cyl(bench,chrome,px,.518,.184,.015,.259);
    }
  }
  const board=group(platform,0,2.397,-3.865);
  for(const d of [-1,1])cyl(board,stem,d*.689,.48,0,.021,.64);
  box(board,truss,0,0,0,2.268,.649,.151);
  plane(board,texture(1280,328,(c,w,h)=>{
    c.fillStyle='#0b1928';c.fillRect(0,0,w,h);
    c.fillStyle='#ec7a27';c.fillRect(0,303,w,16);
    c.fillStyle='#535866';c.fillRect(272,34,3,235);c.fillRect(1006,34,3,235);
    write(c,'月台',131,84,53,'#c3cdda',173);write(c,'Platform',131,166,39,'#f6f4f0',230);
    write(c,'高鐵',131,237,42,'#ffbd68',187);
    write(c,station.name,639,110,138,'#fffdf5',624);
    write(c,station.en,639,232,61,'#e6edef',627,500);
    write(c,'車廂',1145,78,41,'#e2e8ef',158);write(c,'Car',1145,125,33,'#e2e8ef',177);
    write(c,'5',1145,220,115,'#ffbc5e',210);
  },true),0,0,.078,2.203,.563);
  const key=new T.DirectionalLight(0xc3e0ff,underground?.87:1.12);
  key.position.set(3.6,3.9,-6);exit.add(key);
  bulb(exit,-1,2.95,-1.68,0xffebce,1.77,5.39);
  bulb(exit,.8,1.98,-3.37,0xffdec8,.84,3.48);
  return buildOfficer(platform,tools);
}

// Tapered sections for uniform tailoring, legs, jacket, gloves and peaked cap.
// Keep the outline continuous at the knee, armhole, collar and boot cuff.
function buildOfficer(platform,tools){
  const {group,mesh,box,cyl,orb,disc,texture,gradient,grain,sign,shadow,chrome}=tools;
  const T=THREE, officer=group(platform,.13,0,-2.465,-.34);
  const cloth=texture(192,192,(c,w,h)=>{
    c.fillStyle='#1f2e41';c.fillRect(0,0,w,h);grain(c,w,h);
    for(let i=0;i<w;i+=3){c.fillStyle='#0715271a';c.fillRect(i,0,1,h)}
  });
  const vest=texture(256,256,(c,w,h)=>{
    gradient(c,w,h,true,[[0,'#bacb37'],[.38,'#d6df38'],[.8,'#a6b72a'],[1,'#748426']]);
    for(let i=0;i<w;i+=4)for(let j=0;j<h;j+=4){c.fillStyle='#14251559';c.fillRect(i+(j%8?2:0),j,2,2)}
  });
  const border=0x182331,leather=0x111620,silver=0xc4cebe,gloves=0xdee0db,skin=0xb67752;
  const boot=new T.MeshPhongMaterial({color:0x141820,specular:0x495162,shininess:31,toneMapped:false});
  function cut(g,m,rings,crease=0){
    const pos=[],uv=[],idx=[],n=28;
    for(let j=0;j<rings.length;j++){
      const [y,w,d,cz=0,cx=0,bend=0]=rings[j];
      for(let k=0;k<=n;k++){
        const a=k*2*Math.PI/n,b=j*(n+1)+k;
        const f=1+crease*(.48*Math.cos(7*a+2*j)+Math.sin(5*a-.71*j)+.6*Math.sin(12*a+.36*j));
        pos.push(cx+w*Math.sin(a)*f,y+bend*Math.cos(a),cz+d*Math.cos(a)*f);
        uv.push(k/n,j/(rings.length-1));
        if(j&&k)idx.push(b-n-2,b-n-1,b,b-n-2,b,b-1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    return mesh(g,geo,m,0,0,0);
  }
  function piping(g,m,points,r){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(g,new T.TubeGeometry(curve,14,r,6,false),m,0,0,0);
  }
  shadow(officer,.035,.006,-.06,1.53,1.03);
  shadow(officer,.011,.009,-.057,.821,.65);
  const arms=[];
  for(const d of [-1,1]){
    const leg=group(officer,d*.145,0,d*.085,d===1?-.15:.36);
    shadow(leg,0,.007,-.052,.225,.42);
    const shoe=group(leg,0,0,0);
    cut(shoe,boot,[[.012,0,0],[.016,.064,.147,-.06],[.03,.066,.146,-.06],[.037,.062,.141,-.06],
      [.054,.062,.142,-.06],[.07,.058,.126,-.053],[.09,.056,.089,-.023],[.145,.055,.066],[.205,.06,.067]]);
    cut(leg,cloth,[[.1,.064,.075],[.118,.077,.086,-.004,0,.008],[.138,.069,.077,.004,-.002,-.015],
      [.155,.077,.083,0,0,.012],[.193,.064,.074,.009],[.295,.071,.078,.005,-d*.013],
      [.411,.076,.078,-.009,-d*.021],[.453,.071,.071,-.012,-d*.024,-.006],
      [.467,.078,.082,-.014,-d*.026,.017],[.491,.073,.079,-.017,-d*.027,-.012],
      [.527,.079,.084,-.016,-d*.033],[.64,.086,.095,-.009,-d*.041],
      [.788,.099,.115,-.041*d,-d*.053],[.884,.105,.132,-.101*d,-d*.056],[.939,.095,.112,-.102*d,-d*.058]],.029);
    piping(leg,border,[[d*.068,.16,0],[d*.049,.48,0],[d*.048,.76,-d*.055],[d*.047,.91,-d*.101]],.003);
    const arm=group(officer,d*.205,1.385,0);
    const fore=group(arm,0,-.281,.005);
    arms.push([arm,fore]);
    cut(arm,cloth,[[-.333,.042,.04],[-.294,.061,.069],[-.276,.07,.073],[-.252,.063,.068,.009,0,.021],
      [-.246,.078,.08],[-.183,.073,.079],[-.137,.075,.09],[-.046,.085,.091],
      [.01,.083,.086,0,-.009*d],[.052,.068,.062,0,-d*.031],[.067,.012,.02,0,-d*.067]],.028);
    const patch=group(arm,d*.076,-.103,.012,d*1.18);
    disc(patch,border,0,0,0,.046,.008);disc(patch,0x977530,0,0,.005,.04,.003);
    disc(patch,0x293952,0,0,.007,.035,.004);disc(patch,0xd1ad56,0,0,.011,.016,.003);
    cut(fore,cloth,[[-.272,.044,.043],[-.245,.049,.046],[-.223,.045,.044,0,0,.009],
      [-.205,.054,.057,0,0,-.012],[-.183,.051,.054],[-.123,.06,.059],[-.037,.065,.068],
      [-.005,.067,.06],[.032,.055,.046],[.047,.025,.02]],.036);
    cyl(fore,border,0,-.247,0,.049,.051,.047);
    disc(fore,0x485260,0,-.25,.049,.008,.003);
    cyl(fore,gloves,0,-.276,0,.04,.029,.037);
    const glove=group(fore,0,-.314,0,d<0?-.64:-.12);
    glove.rotation.x=d<0?-.35:-.1;
    orb(glove,gloves,0,-.009,0,.028,.064,.046);
    for(let j=0;j<4;j++){
      const finger=group(glove,0,-.054,-.029+j*.019);
      finger.rotation.z=-d*.083;finger.rotation.x=(1.35-j)*.083;
      orb(finger,gloves,0,-.019,0,.013,.046-.005*Math.abs(1-j),.011);
    }
    orb(glove,gloves,-d*.025,-.023,-.041,.016,.042,.017).rotation.x=.4;
  }
  cut(officer,cloth,[[.8,.154,.111],[.872,.198,.148],[.969,.181,.115],[1.15,.188,.134],
    [1.292,.214,.14],[1.389,.231,.125],[1.442,.195,.103],[1.49,.079,.08],[1.494,0,0]],.014);
  cut(officer,vest,[[.968,.184,.126],[.997,.192,.133],[1.042,.184,.134],[1.159,.194,.142],
    [1.259,.211,.154],[1.377,.223,.136],[1.419,.213,.128],[1.46,.125,.085],[1.461,.082,.071]],.009);
  for(const y of [1.062,1.146]){
    const r=y===1.062?.195:.203;
    const band=(m,w,a)=>cut(officer,m,[[y-w,r+a,.148+a],[y+w,r+a+.003,.149+a]]);
    band(border,.036,0);band(silver,.026,.002);
  }
  for(const d of [-1,1]){
    for(const [x,w,m] of [[.137,.066,border],[.137,.043,silver]]){
      const offset=m===silver?.003:0;
      const side=group(officer,x*d,1.225,.125+offset,d*.51);
      box(side,m,0,0,0,w,.404,.008);
      const strap=box(side,m,.006*d,.203,-.064,w,.134,.009);
      strap.rotation.x=-1.37;
    }
  }
  sign(officer,0,1.313,.163,.289,.129,'鐵路警察','RAILWAY  POLICE','#152333');
  cut(officer,leather,[[.91,.196,.151],[.921,.2,.154],[.984,.197,.147],[.994,.193,.14]]);
  for(let j=-2;j<=2;j++){
    const gear=group(officer,.079*j,.949,.153-.017*j*j,j*.37);
    box(gear,leather,0,0,0,.065,.117,.046);
    box(gear,border,0,.019,.026,.067,.05,.014);disc(gear,0x444b50,0,.009,.035,.007,.004);
  }
  const radio=group(officer,.167,1.081,.127,.49);
  box(radio,leather,0,0,0,.074,.15,.056);
  for(let i=0;i<5;i++)box(radio,0x3a414e,0,i*.01,.031,.053,.004,.009);
  cyl(radio,leather,.026,.134,0,.007,.134);
  piping(radio,leather,[[-.022,.064,0],[-.053,.118,.017],[-.036,.206,.022],[.012,.312,-.014]],.006);
  cyl(officer,skin,0,1.502,0,.072,.118);
  cyl(officer,border,0,1.478,0,.105,.049,.114);
  const head=group(officer,0,1.631,-.014);
  cut(head,skin,[[-.126,.018,.024,-.069],[-.108,.061,.055,-.044],[-.082,.079,.071,-.033],
    [-.034,.096,.094,-.016],[.021,.094,.106,-.003],[.088,.083,.097],[.116,.059,.065],[.131,0,0]]);
  cut(head,0x241e1f,[[-.084,.072,.034,.046],[-.058,.089,.052,.043],[-.017,.099,.068,.033],[.057,.105,.099,.009],[.119,.086,.087]],.021);
  for(const d of [-1,1]){
    orb(head,skin,d*.094,-.02,.006,.018,.033,.019);
    orb(head,0x8e5542,d*.105,-.019,.009,.008,.018,.011);
  }
  orb(head,boot,0,.025,-.099,.114,.013,.104).rotation.x=-.117;
  cut(head,border,[[.021,.105,.119],[.054,.109,.121],[.07,.136,.132],[.113,.135,.15,0,0,-.013],[.131,.119,.133,0,0,-.016],[.138,0,0]]);
  cyl(head,0xb8a571,0,.046,0,.112,.009).scale.z=1.1;
  // Feet are planted. The door opens, then the officer turns and gestures.
  function escortPose(t){
    const p=Math.min(1,Math.max(0,(t-.1)/.74));
    const phase=p*p*(3-2*p);
    officer.rotation.y=-.15-.29*phase;
    head.rotation.y=-.64+.51*phase;
    head.rotation.x=.035+.106*Math.sin(phase*Math.PI);
    arms[0][0].rotation.z=-.25-.72*phase;arms[0][1].rotation.z=-.16-.42*phase;
    arms[0][1].rotation.x=.35-.21*phase;
    arms[1][0].rotation.z=.21;arms[1][1].rotation.z=-.16;
    arms[1][1].rotation.x=.23;
  }
  escortPose(0);
  return {officer,escortPose};
}
