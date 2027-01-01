/* Independent passenger interiors. Local -Z points toward the front of the train. */
'use strict';

export function buildRailCoach({T,group,batch,box,tube,shape,pad,padGeo,strip,steel,rubber,doors}){
  const highSpeed=ROUTE.key==='shinkansen';
  const cypress=!highSpeed&&TRAIN.key!=='dl';
  const panel=highSpeed?0xf2f0e9:cypress?0xe2b07a:0xeaeae1;
  const edge=cypress?0x844823:0x98a5ac;
  const X=highSpeed?1.64:1.41;
  const doorZ=highSpeed?11.06:8.36;
  const trim=0x525e67;

  // Single sliding leaf on the Shinkansen, paired hinged leaves on the mountain railway.
  function entrance(side,end){
    const z=end*doorZ, w=highSpeed?.94:1.6;
    const jamb=highSpeed?panel:edge;
    box(jamb,side*X,2.18,z,.12,.46,w);
    box(highSpeed?0xffbd36:0xe6a93c,side*(X-.125),.018,z,.14,.02,w);
    for(const d of [-1,1]){
      const jambZ=z+d*(w/2+.02),handleZ=jambZ+d*.083;
      box(edge,side*X,.98,jambZ,.115,1.96,.046);
      box(trim,side*(X-.053),.98,jambZ-d*.017,.025,1.96,.012);
      tube(cypress?0xad8552:steel,side*(X-.144),1.239,handleZ,.017,.946);
      for(const sign of [-1,1]){
        const y=1.239+sign*.466;
        tube(edge,side*(X-.101),y,handleZ,.017,.093,0,Math.PI/2);
        box(trim,side*(X-.072),y,handleZ,.014,.054,.055);
      }
      box(0x758390,side*(X-.067),.088,jambZ+d*.107,.022,.167,.171);
    }
    box(trim,side*(X-.073),1.955,z,.03,.029,w+.082);
    const slide=new T.Group();
    slide.position.set(side*X,0,z);
    group.add(slide);
    const leaf=(holder,width,dz)=>{
      const a=batch(holder),skin=cypress?0xb97b45:steel;
      a.box(skin,0,.41,dz,.074,.82,width);
      a.box(skin,0,1.827,dz,.074,.246,width);
      for(const d of [-1,1]){
        a.box(skin,0,1.26,dz+d*(width/2-.082),.074,.89,.164);
        a.box(trim,-side*.031,1.26,dz+d*(width/2-.173),.027,.89,.025);
        a.box(trim,-side*.031,1.26+d*.433,dz,.027,.023,width-.335);
      }
      a.box(rubber,0,.975,dz+width/2-.011,.08,1.95,.021);
      a.finish();
    };
    if(highSpeed){
      leaf(slide,w,0);
      doors.push({side,slide,base:z,leaf:-end,travel:w});
      return;
    }
    const fold=new T.Group();
    slide.position.z=z-end*w/2;
    slide.add(fold);
    fold.position.z=end*w/2;
    leaf(slide,w/2,end*w/4);
    leaf(fold,w/2,end*w/4);
    doors.push({side,slide,base:slide.position.z,leaf:end,travel:0,setOpen(fraction){
      const a=-side*end*fraction*1.50;
      slide.rotation.y=a;
      fold.rotation.y=-2*a;
    }});
  }

  if(highSpeed){
    // Tokaido N700S, ordinary car 2: Tokyo -> Shinagawa. A/B/C on the
    // Pacific side, D/E on the mountain side. All textures are drawn here.
    // https://style.design-the-sight.com/?p=3416
    // https://www.jr-odekake.net/railroad/shinkansen/seat/standard/
    // https://travel.jr-central.co.jp/plan/tokushu/shinkansen/seat/
    const pitch=1.04, rows=20, seats=[-1.285,-.777,-.269,1.285,.777];
    const rowZ=j=>(j-9.5)*pitch-.06, seatCenter=j=>rowZ(j)+.107, aisleX=.254;
    const matrix=new T.Matrix4(), row=batch(group);
    function canvasMap(w,h,paint){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      paint(canvas.getContext('2d'),w,h);
      const map=new T.CanvasTexture(canvas);
      map.encoding=T.sRGBEncoding;map.anisotropy=4;
      return map;
    }
    function geometry(pos,idx,uv,col){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      g.setIndex(idx);g.computeVertexNormals();
      return g;
    }
    function instanced(geo,material,name){
      const mesh=new T.InstancedMesh(geo,material,rows*5);
      mesh.name=name;
      for(let j=0;j<rows;j++)for(let i=0;i<5;i++){
        matrix.makeScale(i===1?1.034:1,1,1);
        mesh.setMatrixAt(j*5+i,matrix.setPosition(seats[i],0,seatCenter(j)));
      }
      group.add(mesh);
    }
    // Long, broken bands of blue yarn. Keep the broad bands below the
    // weave so the distant rows retain the same hues when mipmapped.
    const weave=canvasMap(256,512,(c,w,h)=>{
      c.fillStyle='#145692';c.fillRect(0,0,w,h);
      const dye=['#123472','#2777b1','#1954a0','#3a86bb','#154886','#195692','#2486c0'];
      for(let i=0;i<3700;i++){
        c.fillStyle=dye[Math.floor(rnd(i+437)*dye.length)];
        c.fillRect(Math.floor(rnd(i)*320)-64,Math.floor(rnd(i+556)*h),10+rnd(i+22)*78,i%3?1:2);
      }
      for(let i=0;i<14000;i++){
        c.fillStyle=i%2?'#c6eeff44':'#0019465a';
        c.fillRect(rnd(i)*w,rnd(i+300)*h,.9,2.4);
      }
      for(const x of [6,249]){
        c.fillStyle='#00183155';c.fillRect(x,0,2,h);
        c.fillStyle='#a3dbe277';c.fillRect(x+2,0,1,h);
      }
    });
    const fabric=new T.MeshBasicMaterial({map:weave,vertexColors:true,toneMapped:false,fog:false});
    // Build a single swept section per cushion. Profile coordinates are
    // [height, half width, front z, rear z, centre recess].
    const profile=[
      [.444,.200,.110,.235,.015],[.484,.227,.069,.254,.014],
      [.53,.231,.066,.266,.013],[.625,.23,.074,.278,.030],
      [.789,.23,.111,.295,.030],[1.02,.231,.151,.325,.033],
      [1.139,.232,.126,.341,.043],[1.228,.24,.097,.352,.044],
      [1.272,.237,.092,.355,.038],[1.304,.221,.105,.346,.032],
      [1.317,.197,.135,.334,.018]
    ];
    function cushion(profile,back){
      // Interpolate across the smooth front face and turn just inside
      // the piped edges. Darker contact patches beneath the tray and bib.
      const loop=[[-.90,.012],[-.62,0],[0,0],[.62,0],[.90,.012],[.98,.062],[1,.18],[1,.87],
        [.96,.963],[.87,1],[0,1],[-.87,1],[-.96,.963],[-1,.87],[-1,.18],[-.98,.062]];
      const p=[],idx=[],uv=[],col=[],n=loop.length;
      profile.forEach(([y,w,front,rear,bow],j)=>{
        loop.forEach(([u,t],i)=>{
          const z=front+(rear-front)*t+bow*(1-t)*(1-u*u);
          const h=back?y:y-.014*(1-u*u);
          p.push(u*w,h,z);
          const wrap=Math.sign(u)*(Math.min(.41,.43*Math.abs(u))+.056*t);
          uv.push(.5+wrap,back?(y-.43)*1.071+t*.04:.47+z*.83+h*.36);
          const fold=back&&y>1.02&&t<.2?.18*(1-Math.abs(u)):0;
          const brightness=back?.63+.37*(y-.6)+.15*u*u-fold:.56+1.6*(y-.38)-.34*z;
          const k=brightness*(t>.93&&y<1.21?.71:1)*(j===0?.64:1)*(t>.01&&t<.99?.72:1);
          col.push(k,k,k);
          const a=n*j+i,b=n*j+(i+1)%n;
          if(j)idx.push(a-n,a,b-n,b-n,a,b);
        });
      });
      const last=n*(profile.length-1);
      for(let i=1;i<n-1;i++)idx.push(0,i,i+1,last,last+i+1,last+i);
      return geometry(p,idx,uv,col);
    }
    instanced(cushion(profile,true),fabric,'n700s-backrests');
    instanced(cushion([[.377,.202,-.302,.14,0],[.404,.228,-.327,.154,0],
      [.472,.23,-.322,.146,0],[.504,.223,-.310,.14,0],[.522,.2,-.276,.112,0]],false),fabric,'n700s-seat-bases');

    // The head cloth is draped over the cushion. The curved lower hem,
    // contact shadow and small rear lap remain visible from either side.
    {
      const p=[],idx=[],col=[];
      const bands=[[1.045,.136,.72],[1.05,.136,.91],[1.138,.121,.71],
        [1.227,.091,.94],[1.27,.086,.95],[1.306,.098,1],[1.323,.131,1.06],
        [1.323,.327,1.06],[1.307,.355,.94],[1.291,.36,.87]];
      const n=9;
      bands.forEach(([y,z,l],j)=>{
        for(let i=0;i<n;i++){
          const u=2*i/(n-1)-1,warp=Math.max(0,1-u*u),front=j<6;
          const bend=front?warp*.019+.011:0;
          const x=u*(.158+.008*Math.min(1,j*.26));
          p.push(x,y-(j<3?.012:0)*warp,z+bend);
          const fold=front?Math.sin(4*u*u-y*21)*(.18-.02*j)-warp*.075:0;
          const k=l+fold;
          col.push(k,k*.926,k*.82);
          const a=j*n+i;
          if(j&&i)idx.push(a-n-1,a-1,a-n,a-n,a-1,a);
        }
      });
      const cloth=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide});
      instanced(geometry(p,idx,null,col),cloth,'n700s-linen');
    }

    // Rounded, shallow extrusions are much cheaper here than subdividing
    // a box for each of the 100 folding tables, arm caps and sockets.
    function trimShape(points,depth,curveSegments=2){
      const shape=new T.Shape();
      for(let i=0;i<points.length;i++){
        const a=points[i];
        if(a.length===4)shape.quadraticCurveTo(...a);
        else if(i===0)shape.moveTo(...a);
        else shape.lineTo(...a);
      }
      shape.closePath();
      return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments});
    }
    const tray=trimShape([[-.199,-.089],[-.199,.096],[-.199,.12,-.175,.12],
      [-.03,.12],[0,.10,.03,.12],[.175,.12],[.199,.12,.199,.096],
      [.199,-.089],[.194,-.12,.169,-.12],[-.169,-.12],[-.194,-.12,-.199,-.089]],.026);
    const holder=trimShape([[-.060,0],[-.060,.052],[-.06,.076,0,.076],[.06,.076,.06,.052],[.06,0]],.023);
    const arm=trimShape([[-.245,.434],[-.207,.612],[-.198,.67,-.127,.681],
      [.127,.686,.235,.64],[.248,.634,.246,.617],[.244,.574],[.175,.59],
      [.089,.629,-.101,.614],[-.145,.609,-.15,.565],[-.158,.477],[.077,.372],[-.125,.36]],.055);
    const top=trimShape([[-.171,.679],[.077,.70,.236,.648],[.253,.642,.251,.613],
      [.224,.615],[.095,.663,-.171,.666]],.055);
    const cap=new T.SphereGeometry(.023,8,6);
    const pearl=0xffeacf,shadow=0xba9e84;
    for(const side of [-1,1]){
      const place=side<0?seats.slice(0,3):seats.slice(3),mid=(place[0]+place.at(-1))/2;
      row.box(0x46505b,mid,.34,.04,.49*place.length,.069,.42);
      for(const d of [-1,1]){
        const leg=mid+d*(place.length*.25-.16);
        row.box(trim,leg,.19,.06,.062,.30,.24);
        row.box(0x353f48,leg,.045,.01,.09,.08,.43);
      }
      for(const x of place){
        row.shape(tray,0xf5e4cb,x,.995,.333,1,1,1,.131);
        row.box(0xb4a894,x,.878,.327,.352,.012,.026,.13);
        row.box(0xfbebcf,x,.891,.338,.351,.017,.013,.13);
        row.shape(holder,shadow,x,1.11,.343,1,1,1,.114);
        row.shape(holder,pearl,x,1.116,.348,.91,.88,1,.114);
        row.box(0x9f8060,x,1.13,.38,.019,.06,.022,.13);
        row.box(pearl,x,1.133,.389,.016,.06,.011,.135);
        row.box(pearl,x+side*.169,1.149,.35,.013,.049,.024,.055);
        row.box(0x18345b,x,.645,.289,.354,.159,.035,.141);
        row.box(0x303944,x,.731,.303,.356,.016,.035);
        for(const d of [-1,1]){
          row.box(0xd5cabd,x+d*.189,.767,.314,.014,.265,.021,.137);
          row.box(pearl,x+d*.189,.897,.341,.021,.042,.019,.14);
        }
        const ax=x-side*.255;
        row.shape(arm,0xe8d3b6,ax-.027,0,0,1,1,1,0,Math.PI/2);
        row.shape(top,pearl,ax-.027,0,0,1,1,1,0,Math.PI/2);
        row.box(0xb3a594,ax,.597,-.245,.04,.026,.006);
        row.box(0xf4e9d8,ax,.597,-.249,.033,.021,.004);
        for(const d of [-1,1])row.box(trim,ax+d*.007,.598,-.252,.003,.012,.002);
      }
      row.shape(arm,0xe0cdb3,side*1.53-.027,0,0,1,1,.84,0,Math.PI/2);
      row.shape(top,pearl,side*1.53-.027,0,0,1,1,.84,0,Math.PI/2);
      row.shape(cap,pearl,place.at(-1)-side*.194,1.326,.256,1,1,1);
    }
    for(const g of [tray,holder,arm,top,cap])g.dispose();
    const seating=row.finish(rows);
    seating.name='n700s-standard-abc-de';
    for(let j=0;j<rows;j++)seating.setMatrixAt(j,matrix.makeTranslation(0,0,seatCenter(j)));

    const trays=canvasMap(768,384,(c,w,h)=>{
      c.fillStyle='#f4ead4';c.fillRect(0,0,w,h);
      c.font='bold 28px sans-serif';c.fillStyle='#25272d';
      c.fillText('← 博多   Hakata',32,38);c.fillText('東京   Tokyo →',536,38);
      c.fillStyle='#292c2a';c.fillRect(25,56,716,105);
      for(const [i,x] of [28,544].entries()){
        c.fillStyle='#fff6e6';c.fillRect(x,59,194,99);
        c.fillStyle='#2c3037';c.font='bold 32px sans-serif';
        c.fillText((i?3:1)+'号車',x+55,121);
      }
      c.fillStyle='#fff6e6';c.font='bold 48px sans-serif';c.fillText('2号車',322,124);
      c.font='bold 25px sans-serif';
      for(const [i,text] of ['車内ではお静かに','荷物の置き忘れにご注意ください','次の停車駅は車内の表示でご確認ください'].entries()){
        const y=182+i*63;
        c.fillStyle=['#c74b38','#414d4b','#305897'][i];c.fillRect(29,y,50,50);
        c.fillStyle='#fff';c.fillText(['！','▣','i'][i],45,y+34);
        c.fillStyle='#302f29';c.fillText(text,112,y+34);
      }
    });
    const leaflet=new T.PlaneGeometry(.29,.145);
    leaflet.rotateX(.131);leaflet.translate(0,.993,.36);
    instanced(leaflet,new T.MeshBasicMaterial({map:trays,toneMapped:false}),'n700s-trays');
    const meshPocket=canvasMap(256,128,(c,w,h)=>{
      c.fillStyle='#142344';c.fillRect(0,0,w,h);
      for(let i=-100;i<375;i+=9){
        c.strokeStyle='#5a6a7d';c.lineWidth=1.1;
        c.beginPath();c.moveTo(i,0);c.lineTo(i+95,h);c.moveTo(i,0);c.lineTo(i-95,h);c.stroke();
      }
    });
    const net=new T.PlaneGeometry(.339,.152);
    net.rotateX(.141);net.translate(0,.645,.309);
    instanced(net,new T.MeshBasicMaterial({map:meshPocket,toneMapped:false}),'n700s-pockets');

    // Deep flared reveals taper toward the glass. Matched to the window
    // centres of the outside texture; lightSaloon also uses these apertures.
    const panes=[],windowBand=batch(group);
    const reveal=(()=>{
      const points=[],idx=[],n=24;
      const rings=[
        [.52,.566,.006,.091],[.507,.554,.02,.094],[.332,.39,.17,.094],
        [.299,.35,.142,.087],[.269,.314,.12,.029],[.263,.306,.119,.021]
      ];
      for(const [j,[w,h,r,z]] of rings.entries()){
        for(let k=0;k<n;k++){
          const a=(Math.floor(k/6)+(k%6)/5)*Math.PI/2;
          const x=(k<6||k>=18?1:-1)*(w-r)+Math.cos(a)*r;
          const y=(k<12?1:-1)*(h-r)+Math.sin(a)*r;
          points.push(x,y,z+.019*y);
          if(j){
            const m=(j-1)*n+k,t=(j-1)*n+(k+1)%n;
            idx.push(m,t,m+n,t,t+n,m+n);
          }
        }
      }
      return geometry(points,idx);
    })();
    const seal=new T.Shape();
    function outline(t,w,h,r){
      t.moveTo(-w+r,-h);t.lineTo(w-r,-h);t.quadraticCurveTo(w,-h,w,-h+r);
      t.lineTo(w,h-r);t.quadraticCurveTo(w,h,w-r,h);t.lineTo(-w+r,h);
      t.quadraticCurveTo(-w,h,-w,h-r);t.lineTo(-w,-h+r);t.quadraticCurveTo(-w,-h,-w+r,-h);
      return t;
    }
    outline(seal,.276,.32,.127);
    seal.holes.push(outline(new T.Path(),.2495,.297,.105));
    const gasket=new T.ExtrudeGeometry(seal,{depth:.033,bevelEnabled:false,curveSegments:6});
    const rack=trimShape([[-.324,.021],[-.312,-.021,-.175,-.054],[.291,-.071],
      [.32,-.041],[.32,.043],[-.304,.043]],1);
    for(const side of [-1,1]){
      const x=side*X;
      for(const end of [-1,1]){
        entrance(side,end);
        box(panel,x,1.2,end*10.49,.12,2.4,.33);
        box(panel,x,1.2,end*12,.12,2.4,.92);
      }
      const rot=-side*Math.PI/2;
      windowBand.shape(reveal,0xfaf2e3,side*1.649,1.283,0,1,1,1,0,rot);
      windowBand.shape(gasket,0x3d4141,side*1.653,1.283,0,1,1,1,0,rot);
      windowBand.box(0xb1a897,side*1.553,1.284,.518,.015,1.16,.006);
      windowBand.box(0xe6decf,side*1.606,1.585,0,.034,.039,.392);
      windowBand.box(0x85837c,side*1.59,1.568,0,.019,.008,.38);
      windowBand.box(0xefe9db,side*1.509,.953,0,.128,.033,.545);
      windowBand.box(0xcabcab,side*1.499,.938,0,.106,.02,.54);
      windowBand.box(0xc2b7aa,side*1.539,1.582,.424,.051,.022,.038);
      windowBand.box(0xf7f1e8,side*1.518,1.61,.424,.022,.072,.029,.1);
      box(0xe4dece,x,.371,0,.126,.75,20.93);
      box(0x937e69,side*1.56,.068,0,.054,.136,20.93);
      box(0xe7dfce,x,2.09,0,.12,.58,20.93);
      box(0xbbb4aa,side*1.566,1.828,0,.19,.073,20.93);
      // The continuous rounded luggage shelf has a recessed shadow
      // underneath. A separate cove light brightens just before the stop.
      shape(rack,0xeee3cd,side*1.222,1.935,-side*10.43,1,1,20.86,0,side<0?Math.PI:0);
      box(0x807665,side*.899,1.962,0,.024,.014,20.86);
      box(0xd6cebd,side*.895,1.971,0,.021,.012,20.86);
      box(0x776f63,side*1.54,1.983,0,.087,.075,20.86);
      box(0xd8c6af,side*1.535,2.139,0,.128,.36,20.86,0,0,side*.22);
      box(0xf7ecdb,side*1.45,2.267,0,.126,.241,20.86,0,0,side*.92);
      box(0xffedd1,side*1.246,2.352,0,.411,.083,20.86,0,0,side*-.13);
      box(0xc5b9a8,side*.733,2.27,0,.114,.064,20.89);
      box(0x867b6c,side*.74,2.255,0,.1,.016,20.89);
      box(0xffe6c6,side*.759,2.23,0,.036,.009,20.89);
      box(0xf6e4c8,side*.387,2.344,0,.65,.025,20.86,0,0,side*.085);
      box(0xd6c6ae,side*.041,2.32,0,.078,.016,20.86,0,0,side*.085);
      box(0xfff9eb,side*.014,2.311,0,.006,.009,20.86);
    }
    reveal.dispose();gasket.dispose();rack.dispose();
    const wall=windowBand.finish(rows);
    for(let j=0;j<rows;j++){
      const z=rowZ(j);
      wall.setMatrixAt(j,matrix.makeTranslation(0,0,z));
      panes.push([z,.499,.986,1.58]);
    }
    for(let j=-5;j<=5;j++)for(const side of [-1,1])
      box(0xd7ccba,side*.351,2.327,j*1.82,.66,.013,.016,0,0,side*.085);

    // Curved warm-white indirect ceiling and the lighter lip of the overhead bins.
    const glow=canvasMap(128,2,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,0);
      for(const [t,s] of [[0,'#d3c4af'],[.17,'#ffefd4'],[.27,'#fff9e0'],[.4,'#fffffc'],
        [.5,'#fffffd'],[.62,'#fff0d0'],[1,'#b6a88f']])g.addColorStop(t,s);
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
    const ceiling=new T.MeshBasicMaterial({map:glow,toneMapped:false});
    const strips=new T.PlaneGeometry(.655,20.92);
    const rackFace=new T.PlaneGeometry(.48,20.86,5,1),shades=[];
    for(let k=0;k<12;k++){
      const value=[1,.95,.78,.6,.51,.40][k%6];shades.push(value,value,value);
    }
    rackFace.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    const rackLight=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    const cruise=new T.Color('#cfc4b1'),approach=new T.Color('#fffae0');
    for(const side of [-1,1]){
      for(const [geo,mat,x,y] of [[strips,ceiling,.762,2.306],[rackFace,rackLight,1.245,1.87]]){
        const m=new T.Mesh(geo,mat);
        m.rotation.x=Math.PI/2;m.scale.x=side;m.position.set(side*x,y,0);
        group.add(m);
      }
    }
    function updateLuggageLight(){
      const d=STATIONS[S.next]?.pos-S.pos;
      rackLight.color.lerpColors(cruise,approach,Number.isFinite(d)?1-smooth(70,700,d):0);
    }

    // One atlas for the seat numbers under both shelves. Reading order
    // flips on the far side to keep window / middle / aisle consistent.
    {
      const p=[],uv=[],idx=[];
      const map=canvasMap(1024,1024,c=>{
        for(let j=0;j<rows;j++)for(const side of [-1,1]){
          const u=side<0?0:512,v=j*50,letters=side<0?'ABC':'DE';
          c.fillStyle='#ddd4c4';c.fillRect(u,v,512,50);
          c.fillStyle='#212023';c.font='700 31px sans-serif';
          c.fillText(j+1,u+11,v+37);
          for(let i=0;i<letters.length;i++){
            const t=u+83+i*144;
            c.font='bold 40px sans-serif';c.fillText(letters[i],t,v+40);
            c.font='bold 18px sans-serif';
            c.fillText(({A:'窓側',B:'中央',C:'通路側',D:'通路側',E:'窓側'})[letters[i]],t+37,v+22);
            c.font='17px sans-serif';
            c.fillText(({A:'Window',B:'Center',C:'Aisle',D:'Aisle',E:'Window'})[letters[i]],t+37,v+42);
          }
          const a=p.length/3;
          for(const [r,s] of [[0,0],[1,0],[0,1],[1,1]]){
            p.push(side*(.949+.038*s),1.927-.052*s,rowZ(j)+side*.396*(r-.5));
            uv.push((u+2+508*r)/1024,1-(v+1+48*s)/1024);
          }
          idx.push(a,a+2,a+1,a+1,a+2,a+3);
        }
      });
      const m=new T.Mesh(geometry(p,idx,uv),new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide}));
      group.add(m);
    }

    // Light-coloured vestibule doors and the wide black LCD header are
    // at the ends of the saloon, between the seats and boarding doors.
    const partition=new T.Group();
    group.add(partition);
    const signMap=canvasMap(1024,160,()=>{});
    const displayFace=new T.MeshBasicMaterial({map:signMap,toneMapped:false});
    const poster=canvasMap(384,272,(c,w,h)=>{
      const sky=c.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,'#0c477f');sky.addColorStop(.73,'#8ebfda');sky.addColorStop(1,'#ffa869');
      c.fillStyle=sky;c.fillRect(0,0,w,h);
      c.fillStyle='#fff5c8';c.beginPath();c.arc(290,99,36,0,7);c.fill();
      c.fillStyle='#346496';c.beginPath();c.moveTo(0,209);c.lineTo(177,84);c.lineTo(360,210);c.fill();
      c.fillStyle='white';c.beginPath();c.moveTo(117,126);c.lineTo(177,84);
      c.lineTo(239,127);c.lineTo(188,108);c.lineTo(197,127);c.lineTo(162,107);c.fill();
      c.fillStyle='#214f75';c.fillRect(0,207,w,65);
      c.fillStyle='#ff9d66';c.fillRect(0,209,w,4);
      c.fillStyle='#fff';c.font='bold 31px sans-serif';c.fillText('東海道新幹線',20,48);
      c.font='21px sans-serif';c.fillText('TOKYO      SHINAGAWA',24,248);
    });
    const print=new T.MeshBasicMaterial({map:poster,toneMapped:false});
    const doorGlass=trimShape([[-.131,.37],[-.12,.541,-.08,.542],[.08,.542],[.12,.54,.132,.37],
      [.125,-.37],[.116,-.535,.08,-.538],[-.08,-.538],[-.116,-.535,-.125,-.37]],.023);
    for(const side of [-1,1]){
      const host=side<0?partition:group,wall=batch(host),z=side*10.476;
      wall.box(0xebe3d4,0,1.176,z,3.19,2.352,.083);
      wall.box(0x98907f,0,.074,z-side*.054,3.19,.148,.029);
      wall.box(0x998e79,aisleX,.997,z-side*.055,.901,2,.048);
      wall.box(0xf8ecdc,aisleX,.993,z-side*.077,.84,1.978,.04);
      wall.shape(doorGlass,0x283242,aisleX,1.151,z-side*.132,1,1,1);
      wall.box(0x292322,0,2.155,z-side*.114,3.15,.316,.184);
      wall.box(0xab9d80,0,1.989,z-side*.123,3.14,.022,.185);
      for(let k=0;k<4;k++)for(const d of [-1,1])
        wall.box(0x130f0d,d*.824,2.088+k*.04,z-side*.208,.176,.023,.01);
      wall.box(0x837c71,-.65,1.536,z-side*.054,.79,.562,.035);
      wall.box(0xe7decd,1.002,1.538,z-side*.052,.458,.407,.032);
      for(let j=0;j<5;j++)wall.box(j?0xc3b9a7:0x9f5251,1.002,1.673-j*.061,z-side*.07,.374,.026,.013);
      wall.finish();
      for(const [m,x,y,d,w,h] of [[print,-.65,1.536,.075,.76,.532],[displayFace,0,2.155,.214,1.346,.237]]){
        const face=new T.Mesh(new T.PlaneGeometry(w,h),m);
        face.position.set(x,y,z-side*d);face.rotation.y=side>0?Math.PI:0;
        host.add(face);
      }
    }
    doorGlass.dispose();
    function drawSign(_,next){
      const c=signMap.image.getContext('2d');
      c.fillStyle='#080d14';c.fillRect(0,0,1024,160);
      c.fillStyle='#1986c9';c.fillRect(9,9,116,142);
      c.fillStyle='#fcfcff';c.font='bold 106px sans-serif';c.fillText('2',34,119);
      c.fillStyle='#94f1d5';c.font='bold 45px sans-serif';c.fillText('号車',152,71);
      c.fillStyle='#e9efed';c.font='32px sans-serif';c.fillText('Car 2',154,123);
      c.fillStyle='#698185';c.fillRect(279,10,3,140);
      c.fillStyle='#f4f5fb';c.font='bold 54px sans-serif';c.fillText('新大阪方面   Shin-Osaka',318,66,672);
      c.fillStyle='#ffbf81';c.font='bold 53px sans-serif';c.fillText((S.doors?'停車中  ':'次は  ')+next.ja+'   '+next.en,318,139,672);
      signMap.needsUpdate=true;
    }

    // Cut away the forward partition only for the reverse-facing preview
    // shot, whose camera is just inside the vestibule.
    const seatZ=rowZ(14);
    const seated={x:seats[3],y:1.223,z:seatZ+.014,yaw:1.253,tilt:-.062};
    return {doorZ,seatZ,seated,eyeX:1.30,portraitX:0,eyeY:1.266,aisleX,doorEyeX:.66,doorAngle:Math.PI/2,
      offset:39.85,cabinLength:25,panes,glassX:1.666,doorScreens:true,drawSign,
      updateInterior(){partition.visible=S.seat!==2;updateLuggageLight();}};
  }

  // The regular Alishan Express is an air-conditioned 1+2 coach. This
  // represents a 24-seat bay. The blue print, armrests, cream curtains
  // and high racks follow the 2024 trip photos. The cloth motif is drawn here.
  // https://wayfarer.idv.tw/Taiwan/2024/0715/0715.htm
  // https://www.travel-taiwan-rail.idv.tw/Taiwan_trains/page/AlishanExpress.htm
  // https://www.xinmedia.com/article/200897
  if(forestExpress()){
    const pitch=1.82,panes=[],linen=0xd4c6ab,ink=0x314348,wall=0xe2dccd;
    const aisleX=-.304,positions=[-1.013,.397,1.013],width=2*pitch;
    const row=batch(group);
    const cushion=(...args)=>row.shape(padGeo,...args);
    const cloth=document.createElement('canvas');
    cloth.width=256;cloth.height=128;
    const c=cloth.getContext('2d');
    c.fillStyle='#f6f6ee';c.fillRect(0,0,256,128);
    for(let j=0;j<5;j++){
      const x=22+52*j;
      c.fillStyle=j%2?'#9dc5bd':'#cae0ce';
      c.beginPath();c.moveTo(x-47,109);c.lineTo(x,19+j%3*13);c.lineTo(x+48,109);c.fill();
    }
    c.fillStyle='#4b4276';c.fillRect(48,82,152,12);c.fillRect(62,49,83,34);c.fillRect(134,25,57,59);
    c.fillRect(131,20,66,6);c.fillRect(70,33,15,24);c.fillRect(65,30,25,7);
    c.fillStyle='#e6e9e2';c.fillRect(143,33,36,25);
    for(const x of [86,123,164]){
      c.fillStyle='#333550';c.beginPath();c.arc(x,94,17,0,7);c.fill();
      c.fillStyle='#a25662';c.beginPath();c.arc(x,94,11,0,7);c.fill();
    }
    const print=new T.CanvasTexture(cloth);print.encoding=T.sRGBEncoding;
    const covers=new T.InstancedMesh(new T.PlaneGeometry(.49,.189),
      new T.MeshBasicMaterial({map:print,toneMapped:false}),24);
    const transform=new T.Matrix4();
    for(const [i,x] of positions.entries()){
      cushion(0x496781,x,.429,-.12,.563,.129,.824);
      cushion(0x445d60,x,.803,.312,.548,.791,.235,.116);
      cushion(0x587da2,x,.812,.19,.562,.832,.21,.119);
      for(const d of [-1,1]){
        cushion(0x3a607b,x+d*.24,.826,.137,.083,.742,.175,.125);
        row.box(0x273a45,x+d*.203,.18,0,.071,.362,.31);
        row.tube(0xa19b86,x+d*.165,.911,.523,.021,.141,Math.PI/2);
      }
      row.tube(0xd5cfba,x,.913,.589,.026,.367,0,Math.PI/2);
      row.box(0x384347,x,.593,.443,.451,.263,.03,.117);
      for(let j=-6;j<=6;j++)for(const d of [-1,1])
        row.box(0x968f75,x+.031*j,.587,.462,.005,.21,.006,.114,0,d*.26);
      row.box(0xaba590,x,.694,.488,.425,.027,.024,.111);
      cushion(0xeeeee3,x,1.151,.262,.496,.19,.484,.128);
      for(let j=0;j<8;j++){
        transform.makeRotationX(.12).setPosition(x,1.128,(j-3.5)*pitch+.52);
        covers.setMatrixAt(j*3+i,transform);
      }
    }
    covers.frustumCulled=false;group.add(covers);
    for(const x of [-1.297,-.716,.097,.705,1.299]){
      row.box(ink,x,.499,.106,.046,.311,.13);
      cushion(0x615b53,x,.642,-.097,.077,.068,.596);
      row.box(0xb9b9a7,x,.608,-.097,.073,.031,.58);
    }
    const seats=row.finish(8);seats.frustumCulled=false;
    for(let j=0;j<8;j++)seats.setMatrixAt(j,transform.makeTranslation(0,0,(j-3.5)*pitch));
    for(const side of [-1,1]){
      const x=side*X;
      strip(wall,x,.418,.14,.836);
      strip(wall,x,2.095,.14,.591);
      strip(0xc8bea8,side*1.034,1.929,.592,.093);
      strip(0x766e5d,side*.72,1.948,.069,.128);
      strip(linen,side*.732,2.203,.057,.331);
      strip(0xd1ccc2,side*1.035,2.298,.705,.168);
      strip(0x898879,side*1.305,.882,.089,.035);
      for(const end of [-1,1]){
        entrance(side,end);
        box(wall,x,1.18,end*7.42,.14,2.36,.29);
        box(wall,x,1.18,end*9.38,.14,2.36,.44);
      }
      for(let j=0;j<4;j++){
        const z=(j-1.5)*width;
        if(side>0)panes.push([z,width-.397,.875,1.748]);
        for(const d of [-1,1]){
          box(wall,x,1.32,z+d*1.742,.14,1.018,.156);
          box(ink,side*1.319,1.312,z+d*1.649,.052,.946,.059);
          box(ink,side*1.318,1.312+d*.46,z,.052,.057,3.29);
          box(0xd0c7b4,side*1.253,1.787,z,.122,.073,3.56);
          box(0xebe4d4,side*1.224,.838,z,.212,.046,3.61);
          for(let k=0;k<7;k++){
            const u=side*(1.246-(k%2)*.039),v=z+d*(1.534+.042*k);
            box([0xa18f75,0xe1ceb0,0xb9a78b][k%3],u,1.324,v,.059,.944,.06);
          }
          box(0x95785d,side*1.177,1.128,z+d*1.668,.068,.053,.326);
        }
        for(let k=-2;k<=2;k++)box(0x636355,side*1.134,1.873,z+k*.069,.122,.024,.034);
        box(0xf2eed9,side*.955,1.871,z,.141,.025,.365);
        box(0x929185,side*.998,2.16,z+1.75,.465,.417,.035);
      }
    }
    // A channel down the centre of the roof, lighting, and the end bulkheads.
    strip(0xc7bfae,0,2.35,.491,.076);
    strip(0x73838a,0,.01,2.82,.016);
    for(let j=-5;j<=5;j++){
      box(0x8c887f,0,2.293,j*1.65,.416,.073,1.319);
      box(0xfffae6,0,2.249,j*1.65,.28,.047,1.222);
    }
    for(const d of [-1,1]){
      box(wall,0,1.19,d*9.548,2.81,2.38,.083);
      box(ink,aisleX,.996,d*9.491,.921,1.993,.048);
      box(linen,aisleX,.975,d*9.448,.884,1.932,.044);
      box(0x405151,aisleX,1.323,d*9.396,.712,.806,.064);
    }
    const seated={x:1.013,y:1.18,z:1.5*pitch-.083,glassZ:pitch,yaw:.773,tilt:-.068};
    return {doorZ,seatZ:pitch+.51,panes,seated,eyeX:.471,portraitX:.089,eyeY:1.286,aisleX,doorEyeX:.132,doorAngle:Math.PI/2};
  }

  // https://ice2006.pixnet.net/blog/posts/42462715
  // Zhushan cars have seven high windows with sliding top lights, facing benches and end doors.
  // The cypress variant models the heritage bench coaches, not the Formosensis dining train.
  const pitch=2.08;
  const strapAnchors=cypress?null:Array.from({length:21},(_,i)=>(i-10)*.68);
  box(cypress?0x99623e:0x87bcca,0,-.03,0,2.84,.07,19.2);
  if(cypress)for(let j=-9;j<=9;j++)strip(0x5c3722,j*.14,.006,.008,.004);
  for(const end of [-1,1]){
    box(panel,0,1.196,end*9.55,2.85,2.398,.096);
    box(edge,0,.995,end*9.483,1.035,1.992,.059);
    box(cypress?0xb77b4b:0xc4cdd0,0,.99,end*9.443,.959,1.965,.036);
    box(rubber,0,1.316,end*9.418,.697,.912,.021);
    box(0x424e59,0,1.316,end*9.394,.63,.842,.016);
    box(0x756757,.394,.964,end*9.395,.056,.244,.035);
  }
  strip(cypress?0xe0ae78:0xe6e5db,0,2.365,2.85,.05);
  for(const side of [-1,1]){
    const x=side*X;
    strip(panel,x,2.171,.14,.438);
    strip(cypress?0x996336:0xcbd3d0,side*1.197,2.24,.47,.059);
    for(const end of [-1,1]){
      entrance(side,end);
      box(panel,x,.995,end*7.42,.136,2.01,.28);
      box(panel,x,.995,end*9.38,.136,2.01,.44);
    }
    for(let j=-3;j<=3;j++){
      const z=j*pitch;
      box(panel,x,.43,z,.14,.86,pitch);
      box(panel,x,1.932,z,.14,.134,pitch);
      for(const d of [-1,1]){
        box(panel,x,1.359,z+d*.968,.14,1.027,.144);
        box(edge,side*1.329,1.36,z+d*.885,.067,1.047,.056);
        box(rubber,side*1.365,1.36,z+d*.846,.025,.962,.02);
        box(edge,side*1.328,1.365+d*.496,z,.065,.06,1.8);
        box(edge,side*1.32,1.644,z+d*.065,.026,.074,.054);
        box(cypress?0xe0af68:0xd0d6d7,side*1.298,1.635,z+d*.065,.035,.022,.067);
      }
      box(edge,side*1.327,1.59,z,.084,.048,1.75);
      box(edge,side*1.337,1.71,z,.044,.24,.046);
      for(const d of [-1,1]){
        const v=z+d*.893;
        box(cypress?0xaa7044:steel,side*1.278,1.353,v,.026,.98,.046);
        box(cypress?0x724125:0x52636d,side*1.289,1.565+d*.021,z,.019,.012,1.746);
        box(cypress?0x5f3823:0x56636b,side*1.287,1.35,v+d*.024,.017,.91,.009);
        box(cypress?0xfcbd7f:0xf0f1e8,side*1.263,1.33,v-d*.011,.009,.917,.008);
      }
      box(0x516168,side*1.292,1.633,z,.059,.038,.173);
      box(cypress?0xdba971:0xe1e6e3,side*1.263,1.639,z,.027,.026,.135);
      box(cypress?0x88502a:0x829196,side*1.233,.807,z,.171,.023,2.064);
      box(cypress?0xedc599:0xe2e4e3,side*1.271,.836,z,.159,.038,2.07);
      if(cypress){
        for(let k=0;k<5;k++){
          const tone=[0xd99350,0xe6aa68,0xdc9d57][(k+j+3)%3];
          box(tone,side*(.756+.115*k),.435,z,.108,.076,pitch-.01);
          box(tone,side*(1.24+k*.016),.49+.072*k,z,.062,.067,pitch-.01);
        }
        for(const d of [-1,1])box(edge,side*.97,.2,z+d*.819,.48,.4,.067);
        tube(0x6d472f,side*.909,1.97,z,.026,pitch,Math.PI/2);
        box(edge,side*1.131,1.979,z+.925,.464,.049,.048);
        for(let k=0;k<13;k++)box(0xb38c5e,side*1.135,1.973,z-.96+k*.16,.464,.015,.025);
        for(let k=0;k<5;k++)box(0xbd9668,side*(.97+.077*k),1.966,z,.017,.017,pitch);
      }else{
        const color=j===-3?0xa35132:0x54c6af;
        box(0x708984,side*1.029,.201,z,.544,.396,pitch);
        pad(color,side*1.012,.423,z,.632,.113,pitch+.003);
        pad(color,side*1.27,.629,z,.122,.369,pitch+.003,0,0,-side*.165);
        box(0x6f847d,side*.758,.095,z,.022,.137,pitch);
        for(let k=-4;k<=4;k++)box(0x455b59,side*.754,.27,z+k*.059,.009,.04,.026);
        if(j%2===0){
          tube(steel,side*.713,1.082,z+.995,.022,2.146);
          tube(trim,side*.713,2.15,z+.995,.035,.059);
          tube(edge,side*.713,.036,z+.995,.049,.059);
        }
      }
      if(side<0)box(cypress?0xa36a3e:0xb2bcba,0,2.323,z+.981,2.65,.037,.055);
      box(cypress?0x865731:0xbac1bf,side*.628,2.317,z,.208,.063,1.79);
      box(0xfff3ce,side*.628,2.278,z,.151,.028,1.71);
    }
    if(!cypress){
      tube(steel,side*.713,2.151,0,.023,14.55,Math.PI/2);
      for(let j=-3;j<=3;j+=2)tube(steel,side*.713,2.231,j*pitch,.019,.21);
    }
    for(const end of [-1,1]){
      tube(edge,side*.715,1.065,end*7.243,.033,2.108);
      box(edge,side*1.028,.552,end*7.233,.624,.712,.045);
      box(panel,side*1.028,.549,end*7.261,.57,.65,.024);
    }
  }
  // Lateral bench at the centre of a window bay. Coordinates are in the
  // narrow coach's local space, before its width and length are scaled.
  const seated={x:cypress?.986:1.012,y:cypress?1.166:1.176,z:pitch*2,yaw:-1.40,tilt:-.085};
  return {doorZ,seatZ:pitch*2,seated,eyeX:.241,eyeY:1.285,aisleX:0,doorEyeX:.15,doorAngle:Math.PI/2,
    strapAnchors,strapX:.713,strapY:2.151,strapColor:0x28457a,strapPriority:0x28457a,
    isPriority:()=>false,handle(parts,ring){
      parts.tube(steel,0,-.021,0,.03,.048);
      parts.box(0x2d4674,0,-.119,0,.034,.196,.026);
      parts.shape(ring,0x224682,0,-.254,0,1.09,1,1,0,Math.PI/2);
    }};
}
