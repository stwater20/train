/* Landscape for the track board. All dimensions are in tile units.
   Landscape colours/positions stay fixed when undoing or replaying a route. */
(() => {
  'use strict';
  const seasons = {
    spring: {
      grass: [0x89b660,0x82ae5a,0x79a954,0x81b258], turf: 0x4e8b48,
      leaves: [0x4c9344,0x77ae44,0xa4c747], blossom: [0xe88896,0xffb3b2,0xffd9bf],
      pine: [0x175b42,0x247449,0x4a9f54], water: 0x248fa7, shore: 0x52c0b8,
      stone: [0x7e847e,0x979991,0xaba998], roof: [0x325575,0x436a8d,0x557ba1]
    },
    coast: {
      grass: [0xb2bf72,0xb5bf77,0xa7b36c,0xb4ba68], turf: 0x899342,
      leaves: [0x208e69,0x49ab6e,0x88c967], blossom: [0x72984b,0xa5be48,0xe3d252],
      pine: [0x206561,0x258575,0x40a886], water: 0x1c81ae, shore: 0x4dc5c3,
      stone: [0xb19a79,0xcdb58e,0xe0c7a2], roof: [0x9b4332,0xc85c40,0xe07849]
    },
    autumn: {
      grass: [0xbc984b,0xb59645,0xc69f56,0xbda053], turf: 0x96793b,
      leaves: [0xc44930,0xe96234,0xff9243], blossom: [0xda7d2b,0xf6a52a,0xffce4e],
      pine: [0x395d46,0x547d46,0x7da343], water: 0x387d95, shore: 0x79b6ae,
      stone: [0x88786d,0xa08e77,0xb29f83], roof: [0x314756,0x4c6370,0x60798a]
    },
    dusk: {
      grass: [0x76a88f,0x80ac91,0x759f90,0x80af94], turf: 0x518174,
      leaves: [0x39707a,0x409692,0x69b392], blossom: [0x9162a1,0xc580a8,0xea9fa9],
      pine: [0x24465a,0x356378,0x488083], water: 0x4f80aa, shore: 0x79b6bf,
      stone: [0x666885,0x8185a0,0x9c98a6], roof: [0x333f65,0x485381,0x6976a7]
    }
  };

  // A slight bevel catches the sun but keeps a continuous flat track bed.
  function turfGeometry(T) {
    const vertices = [], indices = [];
    for (const [b, y] of [[.497,-.084],[.497,-.024],[.476,0]]) {
      const a = b - .044;
      for (const [x,z] of [[a,b],[b,a],[b,-a],[a,-b],[-a,-b],[-b,-a],[-b,a],[-a,b]]) {
        vertices.push(x,y,z);
      }
    }
    for (let i=0;i<16;i++) {
      const j = i%8 === 7 ? i-7 : i+1;
      indices.push(i,j,i+8, j,j+8,i+8);
    }
    for (let i=17;i<23;i++) indices.push(16,i,i+1);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    g.dispose();
    return flat;
  }

  window.makeLand = (T, group, level) => {
    const {rows,theme} = level;
    const quality=window.railFX?.level??1;
    const W=rows[0].length, H=rows.length, c=seasons[theme] || seasons.spring;
    let seed=73;
    for (const row of rows) for (const s of row) seed = (Math.imul(seed,31)+s.charCodeAt(0))>>>0;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pick=a=>a[Math.floor(rand()*a.length)];
    const sign=()=>rand()<.5?-1:1;
    const batches = new Map(), motion=[], contacts=[];
    const mat = new T.MeshLambertMaterial();
    const lit = new T.MeshBasicMaterial();
    const palette = new Map();
    function pigment(hex) {
      if (!palette.has(hex)) {
        const color = new T.Color(hex);
        if (T.ColorManagement.legacyMode) color.convertSRGBToLinear();
        palette.set(hex,color);
      }
      return palette.get(hex);
    }
    const stamp = new T.Object3D();
    function transform(x,y,z,w,h,d,ry=0,rx=0,rz=0) {
      stamp.position.set(x,y,z);
      stamp.rotation.set(rx,ry,rz,'YXZ');
      stamp.scale.set(w,h,d);
      stamp.updateMatrix();
      return stamp.matrix;
    }
    function add(type,color,...pose) {
      if (!batches.has(type)) batches.set(type,[]);
      batches.get(type).push([color,transform(...pose).clone()]);
    }
    const box=(...args)=>add('box',...args);
    const fleck=(...args)=>add('detail',...args);
    const shine=(...args)=>add('light',...args);
    const stone=(...args)=>add('stone',...args);
    const wood = 0x77442c, cream=0xffe1ae;
    function lump(x,y,z,size,color) {
      stone(color,x,y,z,size,size*(.58+rand()*.48),size*(.74+rand()*.35),rand()*6,rand()*.3,rand()*.3);
    }
    function flowers(x,z,n) {
      const color=pick([0xfffadd,0xffcc48,0xfffadd,0xfa8a78]);
      for(let i=0;i<n;i++) {
        const a=i*2.4, r=.035+.054*rand(), y=.038+rand()*.034;
        const px=x+r*Math.cos(a), pz=z+r*Math.sin(a);
        fleck(c.turf,px,y*.5,pz,.012,y,.012);
        fleck(i===1?cream:color,px,y,pz,.042,.026,.042,a);
      }
    }
    function pasture(x,z) {
      // Keep the middle and the four possible track connections unobstructed.
      for (let i=0;i<5;i++) {
        const px=x+sign()*(.17+rand()*.24), pz=z+sign()*(.15+rand()*.27);
        fleck(i%2?c.turf:cream,px,.002,pz,.026+rand()*.058,.003,.015+rand()*.01,rand()*.6);
      }
      const px=x+sign()*.34, pz=z+sign()*.34;
      if(rand()<.22) flowers(px,pz,3);
      else for(let i=-1;i<2;i++) fleck(c.turf, px+.025*i,.022,pz,.015,.038+rand()*.038,.019,0,0,-i*.46);
    }
    function tree(x,z,h,fir) {
      contacts.push([x,z,h*.95,h*.9]);
      box(wood,x,h*.23,z,.085*h,.46*h,.085*h);
      if(fir) {
        for(let i=0;i<3;i++) {
          const w=h*(.63-.108*i);
          add('fir',c.pine[i],x,h*(.395+i*.188),z,w,h*.475,w,rand());
        }
      } else {
        const a=rand()<.38 ? c.blossom : c.leaves;
        stone(a[0],x,h*.601,z,.84*h,.57*h,.77*h,rand()*2);
        for(let i=0;i<5;i++) {
          const t=i*2.4, r=.21*h;
          lump(x+Math.sin(t)*r,h*(.63+i*.032),z+Math.cos(t)*r,h*(.38+rand()*.12),a[i%2+1]);
        }
        lump(x,h*.866,z,h*.44,a[2]);
        if(a===c.blossom) for(let i=0;i<7;i++)
          fleck(a[2],x+(rand()-.5)*.66,.009,z+(rand()-.5)*.66,.045,.012,.035,i);
      }
    }
    function grove(x,z) {
      const mountains = rand()<.24;
      const side=sign();
      if (mountains) {
        for(let i=0;i<3;i++) {
          const height = i ? .24+rand()*.22 : .54+rand()*.22;
          add('crag',c.stone[i],x+side*(i*.19-.2),height*.5,z+(.14*i-.19),.54,height,.51,rand()*2,0,.08*side);
        }
        tree(x+side*.26,z-.26,.58+rand()*.21,true);
      } else {
        const fir = rand()<(theme==='autumn'?.24:.59);
        tree(x-.155*side,z-.14,.79+.26*rand(),fir);
        tree(x+.226*side,z+.08,.54+.26*rand(),rand()<.65);
        if(rand()<.5) tree(x-side*.23,z+.245,.46,true);
      }
      for(let i=0;i<5;i++){
        const a=1.24*i;
        lump(x+Math.cos(a)*.36,.05,z+Math.sin(a)*.36,.14+rand()*.134,pick(i<2?c.stone:c.leaves));
      }
      flowers(x-.13,z+.328,4);
    }
    // Local pools of light stay on the platform and porch as the camera
    // turns. A single instanced pass handles all lamps, without extra lights.
    const lights=[];
    const dusk=theme==='dusk';
    function addBloom(){
      if(!lights.length)return;
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
      const g=canvas.getContext('2d');
      const falloff=g.createRadialGradient(32,32,0,32,32,32);
      falloff.addColorStop(0,'#ffe59eee');falloff.addColorStop(.34,'#fbb74e93');
      falloff.addColorStop(1,'#fc6a1400');
      g.fillStyle=falloff;g.fillRect(0,0,64,64);
      const texture=new T.CanvasTexture(canvas);
      texture.encoding=T.sRGBEncoding;
      const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,opacity:dusk?.68:.19});
      const glow=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,lights.length);
      lights.forEach(([x,z,r],i)=>glow.setMatrixAt(i,transform(x,.013,z,r,r*.81,1,0,-Math.PI*.5)));
      group.add(glow);
    }
    // Grounding at tree roots and deep eaves on the sunward side, where
    // the directional shadow runs off the tile. One draw, no shadow pass.
    function contactShadows(){
      if(!quality||!contacts.length)return;
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
      const g=canvas.getContext('2d'),shade=g.createRadialGradient(32,32,0,32,32,32);
      shade.addColorStop(0,'#0a1927a5');shade.addColorStop(.42,'#0f21316b');shade.addColorStop(1,'#15263100');
      g.fillStyle=shade;g.fillRect(0,0,64,64);
      const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
      const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
      const shadeMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,contacts.length);
      contacts.forEach(([x,z,w,h],i)=>shadeMesh.setMatrixAt(i,transform(x,.003,z,w,h,1,0,-Math.PI*.5)));
      shadeMesh.renderOrder=-1;group.add(shadeMesh);
    }
    // Fir boughs have a bright, slightly uneven skirt and a recessed,
    // darker underside. Reuse this profile for every tier in the forest.
    function boughs(){
      const rings=[],idx=[],n=quality===2?16:10;
      for(const [j,[r,y]] of [[0,-.42],[.5,-.5],[.36,-.18],[0,.5]].entries()){
        for(let i=0;i<n;i++){
          const angle=(i+.32*j)/n*2*Math.PI;
          const radius=r*(i%2?.83:1);
          rings.push(Math.cos(angle)*radius,y+(i%2&&j===1?.131:0),Math.sin(angle)*radius);
          if(j){
            const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
            idx.push(a,a+n,b,b,a+n,b+n);
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(rings,3));
      geo.setIndex(idx);const flat=geo.toNonIndexed();geo.dispose();
      flat.computeVertexNormals();return flat;
    }
    // One contiguous river surface in world coordinates. A baked shoal
    // follows both banks even around a convex corner or under a bridge.
    function waterFinish(geometry){
      const res=quality===2?88:52;
      const tile=document.createElement('canvas');tile.width=res*W;tile.height=res*H;
      const g=tile.getContext('2d');
      const grad=g.createLinearGradient(0,0,res*W,res*H);
      grad.addColorStop(0,dusk?'#9fa5db':'#54c3ca');
      grad.addColorStop(.54,dusk?'#435990':'#186e98');grad.addColorStop(1,dusk?'#7081a9':'#49adba');
      g.fillStyle=grad;g.fillRect(0,0,tile.width,tile.height);
      g.scale(res,res);
      let seq=911;
      const next=()=>((seq=Math.imul(seq,1664525)+1013904223>>>0)/4294967296);
      for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(rows[z][x]==='~'){
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const bank=rows[z+dz]?.[x+dx];if(!bank||bank==='~')continue;
          const u=x+.5+dx*.5,v=z+.5+dz*.5;
          const shore=g.createLinearGradient(u,v,u-dx*.38,v-dz*.38);
          shore.addColorStop(0,'#143759bc');shore.addColorStop(.26,dusk?'#aca2df5a':'#77ddd999');shore.addColorStop(1,'#ddffff00');
          g.fillStyle=shore;g.fillRect(x,z,1,1);
        }
        for(let j=0;j<66;j++){
          const u=x+next(),v=z+next();
          g.fillStyle=j%3?'#1d467832':'#feffd871';
          g.fillRect(u,v,.023+next()*.142,.006+next()*.018);
        }
      }
      const uv=[],v=geometry.attributes.position;
      for(let i=0;i<v.count;i++)uv.push(.5+v.getX(i)/W,.5-v.getZ(i)/H);
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      const map=new T.CanvasTexture(tile);map.encoding=T.sRGBEncoding;
      return new T.MeshLambertMaterial({map});
    }
    // Low-contrast turf and darker cut edges are visible when looking close
    // along the board. The centre stays unobstructed for track selection.
    function groundFinish(geometry){
      const tile=document.createElement('canvas');tile.width=tile.height=96;
      const g=tile.getContext('2d');
      let seed=232;
      const noise=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296);
      const shade=g.createRadialGradient(46,46,23,48,48,64);
      shade.addColorStop(0,'#fff');shade.addColorStop(.74,'#eef6ee');shade.addColorStop(1,'#cfdddc');
      g.fillStyle=shade;g.fillRect(0,0,96,96);
      for(let j=0;j<290;j++){
        g.fillStyle=j%3?'#3b663313':'#8a64431c';
        g.fillRect(Math.floor(96*noise()),Math.floor(96*noise()),noise()*4,noise()*2);
      }
      const uv=[],a=geometry.attributes.position;
      for(let j=0;j<a.count;j++)uv.push(.5+a.getX(j),.5+a.getZ(j));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      const map=new T.CanvasTexture(tile);map.encoding=T.sRGBEncoding;
      return new T.MeshLambertMaterial({map});
    }
    function house(x,z) {
      lights.push([x,z+.32,.88]);
      contacts.push([x,z-.042,1.3,1.18]);
      const dark=0x63392a, wall=pick([0xffedc3,0xfbd39a,0xeeb375]), tile=c.roof;
      const rz=z-.061;
      if(!quality)fleck(c.turf,x,.003,rz,.79,.005,.64);
      box(0x827670,x,.043,rz,.713,.086,.57);
      box(wall,x,.26,rz,.658,.37,.508);
      for(const dx of [-.31,.31]) for(const dz of [-.25,.25])
        box(dark,x+dx,.262,rz+dz,.039,.378,.036);
      for(const y of [.131,.404])box(wood,x,y,rz,.676,.044,.53);
      // Timber door, glazed bays, porch, entry path and split rail hedge.
      box(dark,x,.212,rz+.263,.135,.259,.028);
      shine(0xffdf78,x,.254,rz+.279,.081,.101,.012);
      box(0xe8b558,x+.045,.185,rz+.283,.015,.022,.019);
      for(const dir of [-1,1]) {
        const sx=x+dir*.183;
        box(wood,sx,.26,rz+.265,.172,.158,.024);
        shine(0xffd567,sx,.255,rz+.276,.132,.116,.009);
        fleck(dark,sx,.255,rz+.285,.012,.12,.01);
        fleck(dark,sx,.269,rz+.285,.136,.012,.01);
        if(quality){
          box(0x806047,sx,.16,rz+.301,.181,.044,.061);
          for(let j=-1;j<=1;j++){
            stone(c.leaves[0],sx+.055*j,.193,rz+.299,.087,.061,.071);
            fleck(j?0xf4584d:0xffedac,sx+.055*j,.218,rz+.321,.033,.031,.036);
          }
          box(dark,sx,.257,rz-.26,.159,.134,.021);
          shine(0xffca7b,sx,.259,rz-.273,.127,.106,.013);
          box(wood,sx,.261,rz-.281,.014,.114,.013);
        }
        box(wood,x+dir*.333,.275,rz,.023,.144,.24);
        for(const dz of [-.056,.056]) shine(0xffc55c,x+dir*.346,.274,rz+dz,.012,.106,.098);
        for(let i=0;i<3;i++)box(wood,x+dir*(.21+i*.102),.078,z+.398,.033,.156,.035);
        for(const y of [.051,.122])box(0xcf9153,x+dir*.315,y,z+.389,.278,.019,.02);
        lump(x+dir*.35,.08,z+.282,.199,pick(c.leaves));
      }
      box(wood,x,.091,rz+.292,.61,.046,.112);
      for(let i=0;i<3;i++) box(c.stone[2],x,.037-i*.014,z+.291+i*.078,.195-i*.015,.059-i*.017,.071);
      box(wood,x,.46,rz,.683,.057,.511);
      for(let i=0;i<4;i++) box(wall,x,.516+i*.05,rz,.647,.052,.432-i*.11);
      // The overlapping roof courses follow each pitched plane.
      for(const sign of [-1,1]) {
        const tilt=sign*.673;
        box(tile[0],x,.574,rz+sign*.177,.837,.065,.464,0,tilt);
        for(let i=0;i<5;i++) {
          const d=.052+i*.072;
          box(tile[1+i%2],x,.758-d*.794,rz+sign*d,.814,.029,.098,0,tilt);
        }
        for(let i=-6;i<=6;i++) fleck(tile[0],x+.062*i,.628,rz+sign*.179,.014,.014,.454,0,tilt);
        for(const dx of [-.411,.411]) box(cream,x+dx,.556,rz+sign*.177,.021,.023,.462,0,tilt);
        const lantern=x+sign*.319;
        box(dark,lantern,.354,z+.309,.018,.095,.017);
        shine(theme==='dusk'?0xffcf4a:0xf16a37,lantern,.276,z+.309,.071,.091,.071);
        for(const dy of [-.029,.029])fleck(0xbc4a28,lantern,.276+dy,z+.309,.074,.007,.074);
        fleck(dark,lantern,.223,z+.309,.045,.016,.045);
      }
      box(tile[0],x,.765,rz,.874,.054,.066);
      // Ridge caps and an attic window at either gable end.
      for(const dir of [-1,1]){
        const sx=x+dir*.328;
        box(dark,sx,.534,rz,.024,.112,.152);
        shine(0xffd784,sx+dir*.013,.534,rz,.018,.074,.118);
        fleck(dark,sx+dir*.024,.534,rz,.01,.076,.011);
      }
      for(let i=-3;i<=3;i++)fleck(tile[2],x+.106*i,.793,rz,.013,.016,.071);
      box(0xad6b4e,x-.219,.727,rz-.119,.091,.202,.101);
      box(dark,x-.219,.835,rz-.119,.119,.044,.128);
      flowers(x+.21,z+.297,4);
    }
    // Pick one shoreline obstacle for a landmark. Its footprint is still
    // blocked, and neither shoreline nor any neighbouring path is changed.
    function waterfront() {
      let nearest = Infinity, point = null;
      const cells=[], banks=[];
      rows.forEach((row,z)=>[...row].forEach((tile,x)=>{
        if (tile==='~') cells.push([x,z]);
        if (tile==='#'||tile==='H') banks.push([x,z]);
      }));
      for (const [x,z] of banks) for (const [u,v] of cells) {
        const d=(x-u)**2+(z-v)**2;
        if (d<nearest) {
          nearest=d;
          point=[x,z];
        }
      }
      return point;
    }
    function beacon(x,z) {
      const red=0xbd3826, slate=0x394a54, white=0xffefd5;
      const round=(color,y,d,h)=>add('tower',color,x,y,z,d,h,d);
      const phase = 2.4;
      for(let i=0;i<8;i++) lump(x+.34*Math.cos(i*phase),.057,z+.33*Math.sin(i*phase),.183,pick(c.stone));
      round(slate,.063,.535,.126);
      for(let i=0;i<4;i++) round(i%2?red:white,.195+i*.134,.403-i*.044,.135);
      box(slate,x,.201,z+.197,.099,.163,.051);
      for (const s of [-1,1]) box(slate,x+s*.127,.406,z+.097,.045,.071,.051);
      round(slate,.686,.403,.051);
      round(red,.726,.238,.042);
      shine(0xffea8c,x,.824,z,.157,.175,.157);
      for(let i=0;i<4;i++) {
        const a=i*Math.PI*.5+Math.PI*.25;
        box(slate,x+Math.sin(a)*.115,.821,z+Math.cos(a)*.115,.024,.211,.024);
      }
      add('fir',red,x,.968,z,.366,.173,.366,.38);
      box(slate,x,1.061,z,.025,.066,.025);
      for(let i=0;i<3;i++)fleck(cream,x,.046,z+.239+i*.076,.159,.071-i*.025,.072);
    }
    function gate(x,z) {
      lights.push([x-.28,z+.32,.68],[x+.28,z+.32,.68]);
      const ink=0x24253a, red=0xd43c25;
      tree(x-.215,z-.208,.783,true);
      tree(x+.226,z-.204,.948,false);
      for (let i=0;i<4;i++) box(c.stone[2],x,.026,z+.411-i*.142,.358,.045,.138);
      for (const s of [-1,1]) {
        const u=x+.241*s;
        box(0x404255,u,.064,z+.146,.116,.128,.116);
        box(red,u,.344,z+.146,.074,.449,.073);
        box(ink,u,.591,z+.146,.092,.051,.092);
        const px=x+.335*s;
        box(c.stone[0],px,.083,z+.348,.048,.169,.048);
        shine(0xffce5d,px,.202,z+.348,.077,.086,.077);
        add('fir',ink,px,.268,z+.348,.171,.064,.171);
      }
      box(red,x,.474,z+.146,.755,.062,.065);
      box(red,x,.626,z+.146,.861,.053,.086);
      box(ink,x,.676,z+.146,.887,.055,.116);
      box(ink,x,.564,z+.184,.093,.144,.022);
      shine(0xffcc59,x,.564,z+.199,.032,.092,.008);
    }
    function river(x,z) {
      if(!quality)fleck(c.water,x,-.1785,z,1,.037,1);
      // Keep the channel grid visible even in the wide coastal bays.
      for (const k of [-1,1]) for(const j of [-1,1]){
        fleck(c.shore,x+j*.397,-.158,z+k*.446,.125,.003,.022);
        fleck(c.shore,x+j*.446,-.158,z+k*.397,.022,.003,.125);
      }
      // Surface glints are inset so the bridge and water cells stay legible.
      for(let i=0;i<4;i++) {
        motion.push({x:x+(rand()-.5)*.62,y:-.154,z:z+(rand()-.5)*.83,phase:rand()*6,kind:'water',color:i?c.shore:0xc8f9e9});
      }
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const neighbor=rows[z+dz]?.[x+dx];
        if(!neighbor||neighbor==='~') continue;
        const sx=x+dx*.45, sz=z+dz*.45;
        fleck(c.shore,sx,-.158,sz,dx?.1:.998,.003,dx?.998:.1);
        for(let i=-2;i<=2;i++){
          const t=i*.181, r=.068+rand()*.108;
          lump(sx+t*dz,-.119,sz+t*dx,r,pick(c.stone));
          if (i===1 && rand()<.6) for(let j=0;j<4;j++)
            fleck(c.turf,sx+t*dz+j*.015,-.08,sz+t*dx+j*.016,.018,.19+rand()*.11,.021,0,0,.18-j*.1);
        }
      }
    }
    const midX=(W-1)/2, midZ=(H-1)/2;
    const landmark=theme==='coast'?beacon:theme==='dusk'?gate:null;
    const spot=landmark&&waterfront();
    box(0x634638,midX,-.425,midZ,W,.318,H);
    box(0x855538,midX,-.2315,midZ,W,.069,H);
    box(0x392f30,midX,-.606,midZ,W-.079,.059,H-.079);
    box(0xddac69,midX,-.585,midZ,W-.029,.018,H-.029);
    for(let z=0;z<H;z++) for(let x=0;x<W;x++) {
      const tile=rows[z][x];
      if(tile==='~') river(x,z);
      else {
        box(0xa7744b,x,-.153,z,1,.088,1);
        box(c.turf,x,-.084,z,1,.05,1);
        add('turf',pick(c.grass),x,0,z,1,1,1);
        if(spot && spot[0]===x && spot[1]===z) landmark(x,z);
        else if(tile==='#') grove(x,z);
        else if(tile==='H') house(x,z);
        else if(tile==='.') pasture(x,z);
      }
      // Staggered stones along the cut face of the model.
      for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]) {
        if(rows[z+dz]?.[x+dx]) continue;
        for(let i=0;i<4;i++) {
          const t=(rand()-.5)*.795;
          fleck(pick([0x875d41,0x9d7456,0x533935]),x+.5*dx+t*dz,-.31-rand()*.211,z+.5*dz+t*dx,
            dx?.01:.055+rand()*.11,.022+rand()*.046,dx?.055+rand()*.11:.01);
        }
      }
      if((tile==='#'||tile==='H') && (theme==='dusk'||rand()<.23))
        motion.push({x:x+.28*sign(),y:.44+rand()*.34,z:z+.22,phase:rand()*6,kind:'mote',color:theme==='dusk'?0xffed85:cream});
    }
    if(quality&&rows.some(row=>row.includes('~'))){
      const plane=new T.PlaneGeometry(W,H);plane.rotateX(-Math.PI*.5);
      const surface=new T.Mesh(plane,waterFinish(plane));surface.receiveShadow=true;
      surface.position.set(midX,-.16,midZ);group.add(surface);
    }
    contactShadows();addBloom();
    // One instanced draw per primitive, even with dense foliage.
    for (const [type,entries] of batches) {
      let geometry;
      switch(type) {
        case 'turf': geometry=turfGeometry(T);break;
        case 'stone': geometry=new T.DodecahedronGeometry(.5);break;
        case 'fir': geometry=quality?boughs():new T.ConeGeometry(.5,1,8).toNonIndexed(); geometry.computeVertexNormals();break;
        case 'tower': geometry=new T.CylinderGeometry(.5,.5,1,12);break;
        case 'crag': geometry=new T.CylinderGeometry(.286,.5,1,6).toNonIndexed(); geometry.computeVertexNormals();break;
        default: geometry=new T.BoxGeometry();
      }
      const material=type==='turf'?groundFinish(geometry):type==='light'?lit:mat;
      const mesh=new T.InstancedMesh(geometry,material,entries.length);
      mesh.name='land-'+type;
      mesh.castShadow=!['turf','detail','light'].includes(type);
      mesh.receiveShadow=type!=='light';
      entries.forEach(([color,matrix],i)=>{
        mesh.setColorAt(i,pigment(color));
        mesh.setMatrixAt(i,matrix);
      });
      group.add(mesh);
    }
    if (!motion.length) return ()=>{};
    const sparkle=new T.InstancedMesh(new T.BoxGeometry(),lit,motion.length);
    sparkle.name='land-glints';
    sparkle.instanceMatrix.setUsage(T.DynamicDrawUsage);
    motion.forEach(({color},i)=>sparkle.setColorAt(i,pigment(color)));
    group.add(sparkle);
    const update = seconds=>{
      motion.forEach(({x,y,z,kind,phase},i)=>{
        const t=seconds*1.24+phase, a=Math.sin(t), b=Math.cos(t);
        if (kind==='water') sparkle.setMatrixAt(i,transform(x+a*.046,y,z,.135+.083*b,.004,.015));
        else {
          const size=.016+.011*b;
          sparkle.setMatrixAt(i,transform(x+.079*a,y+.08*b,z+.04*a,size,size,size,t));
        }
      });
      sparkle.instanceMatrix.needsUpdate=true;
    };
    update(0);
    return update;
  };
})();
