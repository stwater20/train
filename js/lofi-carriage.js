// A pair of reversible, motorised railcars. Local +X points out of the cab.
// Keep opaque details in batches so both cars can share the mobile draw budget.
export function makeCarriage(T, scene, img, index){
  const group=new T.Group(), winter=scene==='snow', day=scene==='valley';
  if(index)group.rotation.y=Math.PI;
  const lacquer=day?0x006358:winter?0x9c2541:0xd74829;
  const cream=day?0xffebc3:winter?0xf1e4d4:0xffca89;
  const trim=day?0x60bba1:winter?0xd49c58:0xfea45d;
  const metal=0x858599, dark=0x171c2b, rubber=0x0d1020;
  const roof=winter?0x91a0bd:day?0x888b94:0x646078;
  const frost=winter?0xeaf6ff:0xb5a8a1;
  function canvas(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d');
  }
  function map(g,pixel=true){
    const texture=new T.CanvasTexture(g.canvas);
    texture.encoding=T.sRGBEncoding;
    if(pixel)texture.magFilter=T.NearestFilter;
    texture.anisotropy=2;
    return texture;
  }
  function batch(){
    const positions=[],colors=[],indices=[],uv=[],paint=new T.Color();
    function quad(a,b,c,d,col,u=0,v=0,w=1,h=1){
      const i=positions.length/3;
      positions.push(...a,...b,...c,...d);
      indices.push(i,i+1,i+2,i,i+2,i+3);
      paint.set(col);
      if(T.ColorManagement?.legacyMode)paint.convertSRGBToLinear();
      for(let j=0;j<4;j++)colors.push(paint.r,paint.g,paint.b);
      uv.push(u,v,w,v,w,h,u,h);
    }
    function finish(mat){
      const g=new T.BufferGeometry();
      for(const [name,data,itemSize] of [['position',positions,3],['color',colors,3],['uv',uv,2]]){
        g.setAttribute(name,new T.Float32BufferAttribute(data,itemSize));
      }
      g.setIndex(indices);g.computeVertexNormals();
      mat.vertexColors=true;
      const mesh=new T.Mesh(g,mat);
      mesh.castShadow=mesh.receiveShadow=true;
      group.add(mesh);
      return mesh;
    }
    return {quad,finish};
  }
  const shell=batch(),lights=batch(),side=batch(),front=batch(),q=shell.quad;
  // Extruded sections run from low x to high x. Points wind from bottom
  // right to upper right, then over the roof and down the other side.
  function box(x,y,z,w,h,d,col){
    const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,k=z+d/2;
    q([a,c,k],[b,c,k],[b,e,k],[a,e,k],col);
    q([b,c,f],[a,c,f],[a,e,f],[b,e,f],col);
    q([b,c,k],[b,c,f],[b,e,f],[b,e,k],col);
    q([a,c,f],[a,c,k],[a,e,k],[a,e,f],col);
    q([a,e,k],[b,e,k],[b,e,f],[a,e,f],col);
    q([a,c,f],[b,c,f],[b,c,k],[a,c,k],col);
  }
  // Circular details on the nose (axis X) or wheel faces (axis Z).
  function disc(x,y,z,r,col,axis='x',out=1,layer=shell){
    const p=a=>axis==='x'?[x,y+r*Math.sin(a),z+r*Math.cos(a)*out]:[x-r*Math.cos(a)*out,y+r*Math.sin(a),z];
    const mid=[x,y,z];
    for(let i=0;i<8;i++){
      const a=-i*Math.PI/4;
      layer.quad(mid,p(a),p(a-Math.PI/8),p(a-Math.PI/4),col);
    }
  }
  // The painted panels are cropped from the HD sprites. The glazing has
  // its own light map so passing shadows can shade the paint independently.
  const art=canvas(768,128), bulbs=canvas(768,128);
  for(const ctx of [art,bulbs]){
    ctx.scale(768/1068,128/200);
    ctx.translate(-1052,-275);
  }
  art.drawImage(img,1052,275,1068,200,1052,275,1068,200);
  if(winter){
    art.fillStyle='#982440';art.fillRect(1052,409,1068,66);
    art.fillStyle='#6b1535';art.fillRect(1052,469,1068,6);
    art.fillStyle='#efcc85';art.fillRect(1052,398,1068,5);
    art.fillStyle='#ecf5ff';art.fillRect(1052,275,1068,10);
    for(const x of [1095,1159,1950,2002]){
      art.fillStyle='#241829';art.fillRect(x,407,4,65);
      art.fillStyle='#ffc478';art.fillRect(x+4,410,2,57);
    }
    for(let x=1210;x<1910;x+=84){
      art.fillStyle='#ac3556';art.fillRect(x,417,2,48);
      art.fillStyle='#5d102b';art.fillRect(x+2,417,2,48);
    }
    // Small brass snowflake on the centre panel.
    art.save();art.translate(1537,440);art.fillStyle='#ffdf95';
    for(let i=0;i<6;i++){
      art.rotate(Math.PI/3);art.fillRect(-2,0,4,22);
      art.fillRect(-7,14,14,3);
    }
    art.restore();
  }
  const panes=[[1105,1147],[1188,1257],[1278,1355],[1377,1454],[1478,1557],[1580,1661],[1682,1766],[1788,1870],[1962,1991],[2034,2113]];
  for(const [i,[x,x1]] of panes.entries()){
    const h=i===0||i>=8?64:80;
    bulbs.drawImage(img,x,302,x1-x,h,x,302,x1-x,h);
    art.fillStyle=day?'#b1e4ff46':'#ffdfb12e';
    art.beginPath();art.moveTo(x+6,302);art.lineTo(x+23,302);
    art.lineTo(x,331);art.lineTo(x,311);art.fill();
  }
  for(const s of [-1,1]){
    const a=-9.71,b=9.43,z=s*1.45;
    side.quad([a,1.04,z],[b,1.04,z],[b,3.46,z],[a,3.46,z],0xffffff);
    // Sill, gutter and polished handrails.
    box(-.14,1.022,z,19.15,.07,.055,dark);
    box(-.14,3.46,z,19.15,.065,.05,frost);
    for(const x of [-8.42,6.83]){
      box(x,.94,z,1.34,.105,.15,metal);
      for(const d of [-.68,.68])box(x+d,1.91,z+s*.035,.048,1.37,.035,0xeac697);
    }
  }
  side.finish(new T.MeshPhongMaterial({map:map(art),side:T.DoubleSide,emissive:0xffffff,
    emissiveMap:map(bulbs),emissiveIntensity:day?.12:winter?1.3:1.05,shininess:24,specular:0x282539}));
  // One batch of glazing, cut to the painted apertures. A passing lamp
  // touches successive panes but never crosses a pillar or a door frame.
  const glazing=batch();
  for(const sign of [-1,1])for(const [i,[x,x1]] of panes.entries()){
    const z=1.458*sign,top=3.46-31*2.42/200;
    const bottom=top-(i===0||i>=8?56:72)*2.42/200;
    const l=-9.71+19.14*(x-1048)/1068,r=-9.71+19.14*(x1-1056)/1068;
    glazing.quad([l,bottom,z],[r,bottom,z],[r,top,z],[l,top,z],0xffffff);
  }
  const glass=glazing.finish(new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{offset:{value:0},angle:{value:0},amount:{value:1},
      travel:{value:index?-1:1},daylight:{value:day?1:0}},
    vertexShader:`
      varying vec2 pane; varying float along;
      uniform float travel;
      void main(){
        pane=uv;
        along=position.x*travel;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 pane; varying float along;
      uniform float offset,angle,amount,travel,daylight;
      void main(){
        float rim=smoothstep(0.,.13,min(pane.x,1.-pane.x));
        float high=pane.y-.5;
        float a=along+offset-angle*2.8-high*travel*.32;
        float dx=mod(a+13.75,27.5)-13.75;
        float glint=1./(1.+5.*dx*dx);
        float tint=(.035+.14*pane.y*pane.y)*(.7+abs(angle));
        vec3 sky=vec3(.45,.75,1.)*tint;
        vec3 beam=mix(vec3(1.,.63,.21),vec3(.76,.91,1.),daylight);
        float reflection=glint*(.65+.35*high)*(1.-daylight*.52);
        gl_FragColor=vec4(sky+beam*reflection,amount*(.66+.34*rim));
      }`
  }));
  glass.castShadow=glass.receiveShadow=false;
  glass.material.forceSinglePass=true;
  glass.name='side-glazing';
  // Curved eaves and tapered corners where the side wraps onto the cab.
  box(-.12,2.24,0,19.28,2.4,2.86,cream);
  box(-.15,1.436,0,19.23,.78,2.88,lacquer);
  const crown=[[1.48,3.47],[1.46,3.59],[1.37,3.72],[1.21,3.81],[.84,3.88],[0,3.91],[-.84,3.88],[-1.21,3.81],[-1.37,3.72],[-1.46,3.59],[-1.48,3.47]];
  for(let i=1;i<crown.length;i++){
    const [z,y]=crown[i-1],[zz,yy]=crown[i];
    const a=-9.79,b=9.52;
    q([a,y,z],[b,y,z],[b,yy,zz],[a,yy,zz],winter&&i>1&&i<10?frost:roof);
    for(const x of [a,b])q([x,3.44,z],[x,y,z],[x,yy,zz],[x,3.44,zz],roof);
  }
  box(9.68,.595,0,.125,.142,2.33,dark);
  for(const s of [-1,1]){
    box(9.779,.74,s*.81,.065,.22,.59,0x3c4458);
    box(9.808,.695,s*.81,.07,.035,.56,0xadb2bf);
    box(9.811,.805,s*.81,.064,.035,.56,0xadb2bf);
  }
  // Front is wrapped around a shallow octagonal cross section.
  const outline=[[9.43,1.45],[9.58,1.4],[9.69,1.28],[9.73,1.13],[9.73,-1.13],[9.69,-1.28],[9.58,-1.4],[9.43,-1.45]];
  for(let i=1;i<outline.length;i++){
    const [x,z]=outline[i-1],[xx,zz]=outline[i];
    for(const [a,b,col] of [[1,1.13,dark],[1.13,1.86,lacquer],[1.86,1.94,cream],[1.94,2.01,trim],[2.01,3.45,cream],[3.45,3.52,trim],[3.52,3.61,roof]]){
      q([x,a,z],[xx,a,zz],[xx,b,zz],[x,b,z],col);
    }
    q([x,3.61,z],[xx,3.61,zz],[9.48,3.79,zz*.77],[9.48,3.79,z*.77],roof);
  }
  // Two windshields with recessed gaskets, reflected sky and wiper arms.
  const cab=canvas(128,64);
  cab.fillStyle='#141725';cab.fillRect(0,0,128,64);
  for(let j=0;j<2;j++){
    const left=3+j*63;
    const glass=cab.createLinearGradient(0,2,0,61);
    glass.addColorStop(0,day?'#0a1945':'#10142f');
    glass.addColorStop(.6,day?'#205093':winter?'#243864':'#69404c');
    glass.addColorStop(1,day?'#85bfea':winter?'#96746e':'#e78b51');
    cab.fillStyle=glass;cab.fillRect(left,3,58,58);
    cab.fillStyle='#919cd0a6';
    for(let y=3;y<56;y++){
      cab.fillRect(left+36-Math.round(y*.57),y,6,1);
      cab.fillRect(left+47-Math.round(y*.57),y,2,1);
    }
    cab.fillStyle='#090e1c';cab.fillRect(left,54,58,7);
    for(let y=0;y<31;y++)cab.fillRect(left+41-y,54-Math.floor(y*.68),3,2);
    cab.fillRect(left+6,33,30,2);
  }
  front.quad([9.754,2.09,1.21],[9.754,2.09,-1.21],[9.754,3.36,-1.21],[9.754,3.36,1.21],0xffffff);
  front.finish(new T.MeshBasicMaterial({map:map(cab)}));
  box(9.72,2.72,0,.06,1.32,2.48,dark);
  box(9.769,2.72,0,.033,1.28,.066,metal);
  box(9.71,3.43,0,.17,.07,2.43,roof);
  // Destination roll between the two marker lights.
  const roll=canvas(88,26);
  roll.fillStyle='#171628';roll.fillRect(0,0,88,26);
  roll.fillStyle=day?'#fff0c4':'#ffc668';roll.font='bold 21px sans-serif';
  roll.textAlign='center';roll.fillText(winter?'雪  國':day?'田  園':'海  線',44,21);
  const board=batch();
  board.quad([9.798,3.43,.56],[9.798,3.43,-.56],[9.798,3.76,-.56],[9.798,3.76,.56],0xffffff);
  board.finish(new T.MeshBasicMaterial({map:map(roll)}));
  box(9.70,3.595,0,.17,.39,1.2,dark);
  box(9.70,3.79,0,.2,.046,1.26,frost);
  for(const s of [-1,1]){
    const z=.99*s;
    disc(9.737,1.72,z,.21,rubber);
    disc(9.752,1.72,z,.17,metal);
    disc(9.774,1.72,z,.133,index?0xff3529:0xfff8d6,'x',1,lights);
    disc(9.744,1.42,z,.073,index?0xff5743:0x83272c,'x',1,lights);
    box(9.743,1.19,s*.94,.12,.08,.66,metal);
  }
  for(let i=0;i<4;i++)box(9.744,1.43+i*.084,0,.03,.043,.97,dark);
  // Gangway, couplings, underfloor machinery and bogies.
  box(-9.89,2.23,0,.34,2.72,1.9,rubber);
  box(-9.8,2.28,0,.09,2.94,2.19,metal);
  box(0,.99,0,19.46,.24,2.66,dark);
  box(9.53,.75,0,.45,.58,2.42,metal);
  box(9.78,.72,0,.54,.25,.76,rubber);
  box(10.04,.72,0,.11,.33,.52,metal);
  for(let j=0;j<6;j++){
    const x=j*1.76-4.44;
    box(x,.61,0,1.68,.58,2.22,j%3===0?0x41465b:0x2d323e);
    for(const s of [-1,1])for(let k=0;k<6;k++){
      box(x,.414+k*.079,s*1.12,1.36,.04,.03,j%2?dark:0x5c6074);
    }
  }
  for(const x of [-6.94,6.94]){
    box(x,.62,0,4.29,.45,2.22,dark);
    for(const s of [-1,1]){
      box(x,.52,s*1.17,3.87,.26,.19,0x3c4357);
      box(x,.76,s*1.16,3.97,.075,.21,0x747789);
      for(const d of [-1.26,1.26]){
        const cx=x+d;
        disc(cx,.44,s*1.28,.44,rubber,'z',s);
        disc(cx,.44,s*1.29,.386,0x656473,'z',s);
        disc(cx,.44,s*1.30,.326,dark,'z',s);
        box(cx,.47,s*1.31,.51,.38,.18,0x494960);
        disc(cx,.47,s*1.407,.128,0x8c7b6e,'z',s);
      }
      for(let j=0;j<4;j++)box(x,.37+j*.086,s*1.31,.39,.042,.09,0x807264);
    }
  }
  // Recessed fans, cooling fins and a dusting of snow on roof seams.
  for(const x of [-5.04,4.77]){
    box(x,3.91,0,3.67,.14,1.96,dark);
    box(x,4.008,0,3.47,.2,1.87,roof);
    box(x,4.11,0,3.28,.05,1.74,frost);
    for(const d of [-.81,.81]){
      box(x+d,4.142,0,1.28,.024,1.21,dark);
      for(let i=-4;i<=4;i++)box(x+d+i*.131,4.166,0,.046,.03,1.2,metal);
      for(const s of [-1,1])box(x+d,4.013,s*.941,1.28,.086,.01,dark);
    }
  }
  for(const x of [-8.28,-1.84,.24,2.1,7.85]){
    box(x,3.94,0,.92,.16,1.08,roof);
    box(x,4.035,0,.79,.052,.97,frost);
  }
  shell.finish(new T.MeshPhongMaterial({side:T.DoubleSide,shininess:28,specular:0x393846}));
  lights.finish(new T.MeshBasicMaterial({side:T.DoubleSide}));
  const glow=canvas(64,64),a=glow.createRadialGradient(32,32,0,32,32,32);
  for(const [p,alpha] of [[0,1],[.13,.79],[.24,.43],[.48,.18],[1,0]])a.addColorStop(p,'rgba(255,255,255,'+alpha+')');
  glow.fillStyle=a;glow.fillRect(0,0,64,64);
  const lens=new T.SpriteMaterial({map:map(glow,false),color:index?0xff3625:0xffcb72,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:day?.45:.93});
  for(const s of [-1,1]){
    const flare=new T.Sprite(lens);
    flare.position.set(9.815,1.72,s*.99);flare.scale.setScalar(index?.74:day?.91:1.7);
    group.add(flare);
  }
  return group;
}
