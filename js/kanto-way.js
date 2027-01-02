// Local geometry follows the same chainage as the train and station stops.
// Dimensions and light levels are artistic estimates. See docs/kanto.md.
const loop=ROUTE.key==='yamanote';
const pairs=STATIONS.filter(st=>st.bypass||st.paired);
const pairedEnd=loop?STATIONS.find(st=>st.ja==='田端')?.pos??END+500:0;
// One pair of outside roads through each modelled throat. Keep the four
// routes separate until clear of both canopies. The simplified turnouts
// are scenic and are not working drawings of JR Central's interlockings.
const bulletFlare=225;
const spread=(s,st)=>smooth(platformEntry(st)-170,platformEntry(st)-40,s)*
  (1-smooth(platformEnd(st)+40,platformEnd(st)+170,s));
export function extraWidth(s){
  if(BULLET){
    for(const st of STATIONS){
      const d=Math.max(platformEntry(st)-s,s-platformEnd(st));
      if(d<bulletFlare)return 4.12*(1-smooth(62,bulletFlare,d));
    }
    return 0;
  }
  if(loop){
    // Northbound Keihin-Tohoku uses the far edge of our left-hand platform.
    let wide=0;
    for(const st of STATIONS)if(st.pos<=pairedEnd)wide=Math.max(wide,spread(s,st));
    return (4.15+6.6*wide)*(1-smooth(pairedEnd+90,pairedEnd+290,s));
  }
  for(const st of pairs){
    const w=spread(s,st);
    if(w>0)return (st.paired?10.75:4.4)*w;
  }
  return 0;
}
// A metre in U runs up the inner face. V follows the line, so the joints
// continue across separate bridge meshes and the widening at the turnouts.
export function parapet(T,tex,block){
  if(block)return null;
  const map=tex(256,512,(c,w,h)=>{
    const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
    const tint=c.createLinearGradient(0,0,w,0);
    for(const [f,r] of [[0,'#3f3d38'],[.18,'#716e69'],[.63,'#95928b'],
        [.89,'#a8a59d'],[.945,'#827f78'],[.97,'#c2bfb4'],[1,'#8e8b82']])
      tint.addColorStop(f,r);
    fill(tint,0,0,w,h);
    for(let i=0;i<125;i++){
      const y=rnd(i)*h;
      fill(i%3?'#3d33280d':'#faf6e411',w*.08,y,w*rnd(i+180)*.81,2+12*rnd(i-66));
      fill('#443a331c',w*(.87-rnd(i+156)*.56),y,w*.6*rnd(i+456),1.2);
    }
    for(let i=0;i<4200;i++)
      fill(i%2?'#44392e46':'#ece5dc3e',rnd(i)*w,rnd(i+412)*h,2,1.5);
    for(let j=0;j<3;j++){
      const y=j*h/3;
      fill('#393a38',0,y,w,2);fill('#d4cbbc',0,y+2,w,1);
      for(const x of [w*.32,w*.74])for(const dy of [30,h/3-30]){
        fill('#dfd8c090',x-3,y+dy-2,5,4);
        fill('#484745',x-1,y+dy-2,5,4);
      }
    }
  },true);
  map.repeat.set(1/(KY?1.3:1.25),1/9);
  return new T.MeshStandardMaterial({map,roughness:.94,side:T.DoubleSide,flatShading:true});
}
export function buildWay({T,M,tex,scene,classic,inst,ribbon,localChunks,block,tread}){
  const {box,lamp,batch}=classic;
  const g=ROUTE.gauge*.5,pcWidth=loop?2:2*g+1.01;
  // JR East's conventional TC cross section. Keep the simulated turnout
  // bearers independent of the bearing pattern on plain line.
  const railStep=loop?.75:BULLET?.61:.6,tieDepth=loop?.355:.233;
  const unit=new T.BoxGeometry(1,1,1);
  const gates=[],conductors=[];
  let deck;
  const metal=new T.MeshLambertMaterial({color:0x643f30,side:T.DoubleSide,vertexColors:!block});
  const chrome=new T.MeshStandardMaterial({color:0xbcbab4,roughness:.32,metalness:.42,side:T.DoubleSide});
  const seat=new T.MeshLambertMaterial({color:0xefe8df});
  const trackTint=new T.Color();
  const light={sky:{value:new T.Color()},glint:{value:new T.Color()},wet:{value:0},
    railSun:{value:new T.Vector3()}};
  // A polished wheel path between two dark rolled lips. The broad glint
  // follows the actual viewing direction and the sun, so turning away or
  // running into shade removes it. No repeated lights on open track.
  function polish(mat){
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,light);
      shader.vertexShader='varying vec2 treadUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n treadUV=uv;');
      shader.fragmentShader='varying vec2 treadUV;uniform vec3 sky,glint,railSun;uniform float wet;\n'+shader.fragmentShader.replace(
        '#include <output_fragment>',
        `vec3 eye=normalize(vViewPosition);
         float incidence=clamp(dot(normal,eye),0.,1.);
         float graze=pow(1.-incidence,3.);
         float lip=smoothstep(.015,.033,abs(treadUV.x-.035));
         float sunward=max(0.,dot(reflect(-eye,normal),mat3(viewMatrix)*railSun));
         float sheen=pow(sunward,12.)+.7*pow(sunward,48.);
         float lightLevel=dot(outgoingLight,vec3(.25,.6,.15));
         float exposure=smoothstep(.04,.65,lightLevel);
         float polish=.95+.05*cos(treadUV.y*2.47+treadUV.x*31.);
         vec3 worn=outgoingLight*mix(vec3(.89,.91,.94),vec3(.39,.29,.22),lip);
         vec3 horizon=sky*graze*(.13+.21*wet)+glint*sheen;
         outgoingLight=worn+horizon*polish*(1.-.84*lip)*(.16+.84*exposure);
         #include <output_fragment>`);
    };
    mat.customProgramCacheKey=()=> 'jp-rail-head';
  }
  polish(chrome);
  if(tread)polish(tread);
  // Soft contact along the platform fascia. Bake this on the existing
  // shoulder vertices once. The centre of an island must stay clear.
  const aprons=STATIONS.map(st=>({a:platformEntry(st),b:platformEnd(st),island:st.plat==='I'}));
  // Indexed strips share the samples on either edge. A single draw per
  // material and section keeps long JR services affordable on phones.
  function profile(a,b,offset,shape,mat,name,step=1.6,texture=1){
    const varying=typeof shape==='function';
    for(let start=a;start<b;start+=360){
      const end=Math.min(start+360,b),steps=Math.ceil((end-start)/step),verts=[],uv=[],ix=[],tones=[];
      let apron=0;
      const same=n=>verts[n]===verts[n-3]&&verts[n+1]===verts[n-2]&&verts[n+2]===verts[n-1];
      for(let i=0;i<=steps;i++){
        const s=start+(end-start)*i/steps,lat=offset(s),f=fr(s);
        const row=varying?shape(s):shape,count=row.length;
        // Long repair patches cross mesh boundaries and differ between
        // parallel tracks. Use static vertex colours, no extra texture reads.
        const patina=mat.vertexColors?rnd(Math.floor(s/13)+Math.round(lat)*371):0;
        while(apron<aprons.length&&s>aprons[apron].b+2)apron++;
        const st=aprons[apron];
        const shade=mat===formation&&st?smooth(st.a-2,st.a+1,s)*(1-smooth(st.b-1,st.b+2,s)):0;
        const far=shade?loopLat(s):0;
        for(let j=0;j<count;j++){
          const [x,y,u=x-row[0][0]]=row[j],k=i*count+j;
          verts.push(f.x+(lat+x)*f.rx,f.y+y,f.z+(lat+x)*f.rz);
          uv.push(u*texture,s*texture);
          if(mat.vertexColors){
            const grain=rnd(Math.round(s*7)+79*j+Math.round(lat)*593);
            if(mat===metal){
              const scale=(.64+.35*patina+.17*grain)*(y>.47?.7:y<.41?.54:1);
              tones.push(scale,scale*.97,scale*.96);
            }else{
              const wall=shade?Math.min(Math.abs(lat+x-(st.island?1.75:-1.75)),
                Math.abs(lat+x-far+(st.island?1.75:-1.75))):0;
              const contact=shade*(1-smooth(.06,1.46,wall));
              const v=(.68+.27*patina+.18*grain)*(mat===formation&&y<.27?.81:1)*(1-.64*contact);
              tones.push(v,v*(1.04-.09*patina),v*(1.12-.2*patina));
            }
          }
          // At heading zero, increasing distance is -Z. Sweep right (+X)
          // before forward so the roadbed has an upward facing front side.
          if(i&&j){
            // Closed gaps produce coincident samples. Skip the zero-area
            // triangles without changing indices at the next open section.
            if(mat===deck&&same(3*k)&&same(3*(k-count)))continue;
            ix.push(k-count-1,k-count,k-1,k-count,k,k-1);
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      if(tones.length)geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.receiveShadow=true;
      scene.add(mesh);localChunks.push([mesh,start,end]);
    }
  }
  // One repeating 4.24 m-wide panel. Chainage, not the start of the mesh,
  // fixes each sleeper shadow to its seat across chunks and through curves.
  const formation=new T.MeshStandardMaterial({roughness:.96,vertexColors:!block});
  function chips(c,w,h){
    c.fillStyle='#514b49';c.fillRect(0,0,w,h);
    const stone=['#777878','#747376','#a09c95','#76777a','#615e5d','#908880','#858283','#575353'];
    // A broken face and a lit arris on each chip. No individual rock meshes.
    for(let j=0;j<2;j++){
      const r=j?2.3:4.5;
      for(let k=0;k<(j?5500:3600);k++){
        const i=k*13+17291*j;
        const x=rnd(i)*w,y=rnd(i+1)*h,a=r*(.52+rnd(i+2)),b=r*(.55+.7*rnd(i+3));
        const d=a*(rnd(i+4)-.5);
        c.fillStyle=stone[Math.floor(rnd(i+5)*stone.length)];
        c.beginPath();c.moveTo(x-a,y+d);c.lineTo(x+d,y-b);c.lineTo(x+a,y-b*.36);
        c.lineTo(x+a*.68,y+b);c.lineTo(x-a*.54,y+b*.8);c.fill();
        c.fillStyle=k%3?'#f5f2e245':'#2c232265';
        c.beginPath();c.moveTo(x-a,y+d);c.lineTo(x+d,y-b);c.lineTo(x+a,y-b*.36);
        c.lineTo(x+d,y-b*.42);c.fill();
      }
    }
  }
  function aggregate(c,w,h){
    const span=4.24,n=6,scaled=w/span;
    chips(c,w,h);
    // Grouted ballast on the Yamanote. Loose stone is exposed at both shoulders.
    if(loop){
      c.fillStyle='#816e5fc2';c.fillRect(w/2-1.15*scaled,0,2.3*scaled,h);
      for(let i=0;i<3500;i++){
        c.fillStyle=i%2?'#4b403341':'#dcd5c539';
        c.fillRect(w*.5+(rnd(i)-.5)*2.3*scaled,rnd(i+76)*h,2,1);
      }
    }
    const stain=c.createLinearGradient(0,0,w,0);
    for(const d of [-1,1]){
      for(const [x,color] of [[0,'#322e2935'],[g-.29,'#6c382048'],[g-.11,'#8e4522aa'],
          [g,'#332217e8'],[g+.095,'#784329a6'],[g+.39,'#a66b402d'],
          [pcWidth/2+.17,'#81777421'],[1.69,'#75777a20'],[2.12,'#312e2e5b']])
        stain.addColorStop(.5+d*x/span,color);
    }
    c.fillStyle=stain;c.fillRect(0,0,w,h);
    for(let j=0;j<=n;j++){
      const y=j*h/n,t=tieDepth*h/n/railStep;
      for(let i=3;i>=0;i--){
        const dw=pcWidth*scaled+5*i;
        c.fillStyle='#2e1e1639';c.fillRect((w-dw)/2,y-t/2-i*3,dw,t+i*6);
      }
    }
  }
  const ties=[],bearers=[],fixings=[],zero=()=>0;
  const paving=s=>CROSSINGS.some(c=>Math.abs(s-c)<4.25);
  function road(a,b,offset,side=0){
    const bedWidth=g+.78,bedTop=loop?.365:.351;
    const bed=[[-2.12,-.14],[-bedWidth,.316],[-pcWidth*.5,bedTop],
      [pcWidth*.5,bedTop],[bedWidth,.316],[2.12,-.14]];
    for(const point of bed)point[2]=point[0]+2.12;
    if(side)for(const point of bed)point[1]-=.008;
    // Across plain double track the shoulders meet in a shallow valley.
    // Let them taper back down to the girder where the lines diverge.
    function shoulder(point,dir,gap){
      const joined=smooth(2.8,3.45,gap)*(1-smooth(4.2,4.62,gap));
      point[0]=dir*clamp(gap*.5+.02,2.12,2.34);
      point[1]=-.14+.35*joined;
    }
    profile(a,b,offset,s=>{
      const flank=extraWidth(s),centre=loopLat(s);
      if(side>=0)shoulder(bed[0],-1,side||offset===zero?flank:centre);
      if(side<=0)shoulder(bed[5],1,side||offset===loopLat?flank:centre);
      return bed;
    },formation,'jp-ballast',2);
    for(const d of [-1,1]){
      const x=d*g;
      profile(a,b,offset,[[x-.075,.39],[x-.017,.42],[x-.017,.475],[x-.036,RT-.006],
        [x+.036,RT-.006],[x+.017,.475],[x+.017,.42],[x+.075,.39]],metal,'jp-rail-web');
      profile(a,b,offset,[[x-.036,RT],[x+.036,RT]],chrome,'jp-running-rail');
    }
    for(let k=Math.ceil(a/railStep);k*railStep<b;k++){
      const s=k*railStep,lat=offset(s);
      if(paving(s))continue;
      // A turnout starts on long bearers shared with the through track.
      // Split into independent sleepers only once their ends clear.
      const gap=extraWidth(s),shared=gap>0&&gap<pcWidth+.1;
      const base=shared&&side?(side>0?loopLat:zero):offset;
      const theta=Math.atan(base(s+.5)-base(s-.5));
      const tone=rnd(k*3+119);
      if(!side||!shared){
        const shift=shared?(offset===zero?-gap:gap)*.5:0;
        (shared?bearers:ties).push({s:s-shift*Math.sin(theta),lat:lat+shift*Math.cos(theta),
          h:.333,sx:pcWidth+Math.abs(shift)*2,sy:.119,sz:tieDepth,ry:-theta,
          c:tone<.31?0x97887b:tone<.68?0xb6a698:0xaba097});
      }
      for(const d of [-1,1]){
        if(side&&(gap<.28||side!==d&&Math.abs(gap-2*g)<.28))continue;
        if(!block)fixings.push({s:s-d*g*Math.sin(theta),lat:lat+d*g*Math.cos(theta),h:.405,
          sx:.31,sy:.038,sz:.18,ry:-theta,c:tone<.45?0x534238:0x604639});
      }
    }
    conductors.push([a,b,offset]);
  }
  function points(st,side,a,b){
    // Paired guard rails protect each crossing nose. Throw rods and drives
    // stay outside the running path, even at the start of a turnout.
    const base=side>0?loopLat:zero;
    for(const [start,dir] of [[a,1],[b,-1]]){
      let n=1;while(n<129&&extraWidth(start+n*dir)<2*g)n+=.25;
      const frog=start+n*dir;
      profile(frog-3.6,frog+3.6,base,[[(.13-g)*side,.419],[(.13-g)*side,.505],[(.19-g)*side,.505]],metal,'jp-check-rail',.5);
      const s=start+dir*11,x=base(s);
      box(s,x,.349,3.03,.072,.114,0x5f5348);
      box(s,x+side*1.62,.45,.54,.43,1.38,0x515457);
      box(s,x+side*1.62,.68,.56,.061,1.43,0x929387);
      for(const d of [-1,1])box(frog+1.3*d,base(frog+1.3*d)+side*1.82,.26,.16,.5,.16,0xf2e6d0);
    }
  }
  // Follow both the diverging tracks and the island platforms. A full-width
  // rectangular slab would project well past the parapet at each throat.
  function viaduct(a,b){
    // One atlas per scene. From left to right: cable lids, loose stone,
    // concrete, and a narrow grated channel. All use 4 m in the V direction.
    const surface=tex(512,512,(c,w,h)=>{
      const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
      if(!block)chips(c,w,h);
      else fill('#5b5651',0,0,w,h);
      fill('#666664',0,0,w*.2,h);
      fill('#5e5d5a',w*.61,0,w*.39,h);
      for(let i=0;i<(block?60:6000);i++)
        fill(i%2?'#d7d0c12b':'#26252640',rnd(i+313)*w,rnd(i+119)*h,1+2*rnd(i+211),2);
      if(block)return;
      const shade=c.createLinearGradient(w*.21,0,w*.6,0);
      shade.addColorStop(0,'#29232142');shade.addColorStop(.72,'#2e27232e');
      shade.addColorStop(.89,'#2925213f');shade.addColorStop(1,'#231d1a7d');
      fill(shade,w*.21,0,w*.39,h);
      fill('#292b2c',w*.61,0,w*.21,3);
      fill('#91908c',w*.61,3,w*.21,2);
      // Recessed finger holes, dark expansion joints and lit edges.
      const lid=w*.195;
      for(let i=0;i<4;i++){
        const y=i*h/4;
        fill(['#96948b82','#8c8b8077','#a0998c93','#b3b2a393'][i],3,y,lid-5,h/4);
        fill('#242729',0,y,lid,3);fill('#c2bbab',0,y+3,lid,2);
        for(const end of [12,lid-18]){
          fill('#aca99b',end-2,y+h/8-7,7,17);
          fill('#333332',end,y+h/8-9,6,17);
        }
      }
      fill('#302f2f',0,0,5,h);fill('#c0baac',5,0,2,h);
      fill('#342f2d',lid-5,0,5,h);fill('#c0baac',lid-7,0,2,h);
      // Slotted drains are set between covers, not painted over the tracks.
      const x=w*.834,d=w*.15;
      fill('#383834',x,0,d,h);
      for(let i=0;i<8;i++){
        const y=i*h/8;
        fill('#79786f',x+4,y,d-8,h/8-4);
        fill('#aba799',x+4,y,d-8,2);
        if(i===2||i===6){
          fill('#1d2224',x+9,y+5,d-18,h/8-13);
          for(let k=9;k<52;k+=7)fill('#727779',x+9,y+k,d-18,2);
          fill('#878985',x+d*.5,y+5,3,h/8-13);
        }else fill('#353739',x+d*.5-12,y+26,24,8);
      }
    },true);
    deck=new T.MeshStandardMaterial({map:surface,roughness:.96,flatShading:true,vertexColors:!block});
    const islands=STATIONS.some(st=>st.plat==='I');
    const flanks=loop||pairs.length>0||BULLET;
    profile(a,b,zero,s=>{
      const w=extraWidth(s),other=loopLat(s),l=-3.65-w,r=other+3.65+w;
      const row=[[l,-1.17,2.46],[l,-.09,3.23],[l+.54,-.09,2.58],[l+.54,.048,.012],
        [l+1.28,.048,.767],[l+1.28,-.09,2.49]];
      // A platform throat can expose many metres of the strip between
      // tracks. Center the drain in each gap and slide the stone shoulders
      // out from under the ballast as the tracks fan out. Avoid stretching
      // a single concrete lid across the full width of the viaduct.
      function gap(x,width){
        const mid=x+width*.5,half=Math.min(.24,width*.5);
        const widthEach=Math.min(1.45,Math.max(0,(width*.5-half-1.8)/3));
        const l=mid-half,r=mid+half,v=2.36-widthEach;
        row.push([l-widthEach*3,-.09,v],[l-widthEach*2,-.09,2.36],[l-widthEach,-.09,v],
          [l,-.09,2.36],[l,-.032,3.34],[r,-.032,3.93],[r,-.09,2.36],
          [r+widthEach,-.09,v],[r+widthEach*2,-.09,2.36],[r+widthEach*3,-.09,v]);
      }
      if(flanks)gap(-w,w);
      if(islands)gap(0,other);
      if(flanks)gap(other,w);
      row.push([r-1.28,-.09,2.49],[r-1.28,.048,.767],[r-.54,.048,.012],
        [r-.54,-.09,2.58],[r,-.09,3.23],[r,-1.17,2.46],[l,-1.17,2.46]);
      return row;
    },deck,'jp-track-deck',2.5,.25);
    if(!KY&&ROUTE.key!=='keikyu')return;
    // The fixed parapets end at the turnouts. Unpaired island platforms
    // also displace the opposing track, but only need a wall on that side.
    for(const st of STATIONS){
      const branch=st.paired||st.bypass;
      if(!branch&&st.plat!=='I')continue;
      const extent=branch?170:130;
      for(const side of branch?[-1,1]:[1]){
        const edge=s=>(side>0?loopLat(s):0)+side*(3.4+extraWidth(s));
        const h=KY?1.1:1.05,d=side*.25;
        const section=[[0,-.11,0],[0,h,h+.11],[d,h,h+.36],[d,-.11,0]];
        profile(platformEntry(st)-extent,platformEnd(st)+extent,edge,
          side<0?section.reverse():section,M.jpParapet||M.concrete,'jp-branch-wall',2);
      }
    }
  }
  // Both stations have a pair of running lines either side of our island,
  // but Tokyo has open sky between the eaves. At Shinagawa all four lines
  // duck under a single roof. Keep the steelwork off the running rails.
  function bulletHall(st){
    const open=st.pos===0,a=platformEntry(st),b=platformEnd(st);
    const outer=loopLat(st.pos)+4.12,near=[];
    const detail=(s,lat,h,sx,sy,sz,c,az=0)=>near.push({s,lat,h,sx,sy,sz,c,az});
    const steel=0x829299,trim=0xd4d8cf,ink=0x424b51;
    const path=tex(128,512,(c,w,h)=>{
      c.fillStyle='#827f79';c.fillRect(0,0,w,h);
      for(let i=0;i<4400;i++){
        c.fillStyle=i%2?'#e4dac72d':'#211f1c31';c.fillRect(rnd(i)*w,rnd(i+63)*h,2,2);
      }
      for(const x of [9,109]){
        c.fillStyle='#f2c350';c.fillRect(x,0,9,h);
        c.fillStyle='#4b4640';c.fillRect(x-5,0,2,h);
      }
      for(let y=0;y<h;y+=128){
        c.fillStyle='#c5bba4';c.fillRect(0,y+3,w,2);c.fillStyle='#292824';c.fillRect(0,y,w,3);
        for(const x of [27,97])c.fillRect(x,y+8,4,4);
      }
    },true);
    const walk=new T.MeshLambertMaterial({map:path});
    // The narrow maintenance path runs down the gap, below rail level.
    for(const x of [-2.06,outer-2.06]){
      ribbon(a-16,b+16,2,[[x-.42,.36],[x+.42,.36],[x+.42,.15],[x-.42,.15]],
        walk,{closed:true,caps:true,u:1/.84,v:1/3.6});
      for(let s=a-12;s<b+14;s+=22.5){
        detail(s,x,.383,.625,.045,.89,ink);
        for(let i=0;i<7;i++)detail(s+i*.115-.34,x,.42,.608,.028,.061,steel);
      }
    }
    if(open){
      const eaves=new T.MeshLambertMaterial({color:trim});
      for(const [x,d,y] of [[2.24,-1,5.51],[11.16,1,5.51],[-5.98,1,6.63]]){
        const w=y>6?.67:1.03,z=6.96,lip=x+d*w;
        ribbon(a+3,b-4,3,[[x,y],[lip,z],[lip,z+.15],[x,y+.15]],eaves,{closed:true,caps:true,cast:true});
        ribbon(a+3,b-4,3,[[lip-.11,z-.21],[lip+.11,z-.21],[lip+.11,z+.15],[lip-.11,z+.15]],
          M.steel,{closed:true,caps:true});
        for(let s=a+5;s<b-5;s+=4){
          detail(s,x+d*w*.5,(y+z)*.5-.08,Math.hypot(w,z-y)+.11,.134,.13,steel,d*Math.atan2(z-y,w));
          detail(s,lip,z-.18,.28,.15,.21,ink);
          box(s,x,y-.12,.29,.14,4.03,steel);
          lamp(s,x,y-.208,.135,.039,3.73,0xfffae4);
        }
      }
    }else{
      const from=a-11,to=b+19;
      ribbon(from,to,3,[[-14.75,8.46],[20.55,8.46],[20.55,8.95],[-14.75,8.95]],
        M.roof,{closed:true,caps:true,cast:true});
      // Ventilated spandrels, high clerestory slots and a continuous
      // cable trunk under the roof. The city still reads through the slots.
      const wall=new T.MeshLambertMaterial({color:0x919da2});
      for(const x of [-14.72,20.28]){
        for(const [lo,hi] of [[.01,3.02],[5.26,6.65],[7.19,8.49]])
          ribbon(from,to,3,[[x,lo],[x,hi]],wall,{cast:true});
        for(let s=from+1.5;s<to;s+=3){
          box(s,x,4.29,.24,8.42,.18,steel);
          box(s,x,3,.36,.07,3.1,trim);
          for(let i=0;i<5;i++)detail(s,x,5.36+i*.254,.21,.11,3.03,ink);
        }
      }
      for(let s=from;s<to;s+=12){
        box(s,2.9,8.11,35.25,.47,.3,ink);
        for(const y of [7.86,8.35])detail(s,2.9,y,35.24,.074,.5,steel);
        for(const x of [-10.4,6.65,20.21]){
          box(s,x,7.18,.53,1.41,.5,steel);
          for(const d of [-1,1])if(x+d*1.8<20.3)box(s,x+d*.93,7.41,2.11,.17,.23,steel,d*.55);
        }
        const run=Math.min(11.92,to-s);
        for(const x of [-2.06,1.84,11.56,outer-2.06]){
          box(s+run/2,x,7.7,.35,.24,run,ink);
          for(let i=0;i<3;i++)lamp(s+run*(i+.5)/3,x,7.564,.18,.044,run*.302,0xfff8e5);
        }
      }
    }
    // Registration arms and green glass suspension strings on the transverse
    // beams. The feeder lines use the same stagger phase as catenary().
    for(let s=a+4;s<b;s+=24){
      const centre=4.89;
      if(open){
        for(const y of [7.49,8.37])box(s,centre,y,30.94,.155,.26,steel);
        for(let i=0;i<31;i++)detail(s,centre+i-15,7.93,1.36,.115,.12,trim,i%2?.72:-.72);
        for(const x of [-10.4,6.65,20.18])box(s,x,4.18,.34,8.36,.36,steel);
      }else box(s,centre,7.57,30.94,.22,.21,steel);
      for(const base of [-4.12,0,outer-4.12,outer]){
        const x=base+.123*Math.cos(s*Math.PI/42),d=base<6?-1:1;
        box(s,x,7.04,.064,.81,.076,ink);
        box(s,x+d*.48,6.78,.059,1.43,.078,steel);
        detail(s,x+d*.24,6.05,.53,.052,.068,ink,d*.34);
        detail(s,x+d*.24,6.51,.72,.054,.068,steel,d*.78);
        for(let i=0;i<4;i++)detail(s,x,7.34-.127*i,.24,.067,.23,0x91c2b2);
      }
    }
    batch(unit,new T.MeshLambertMaterial(),near,150);
  }
  async function line(a,b,progress){
    if(block){
      formation.map=M.ballast.map.clone();
      formation.map.repeat.set(.48,.48);
    }else{
      formation.map=tex(512,512,aggregate,true);
      formation.map.repeat.set(1/4.24,1/(6*railStep));
    }
    await progress(.05);
    road(a,b,zero);
    await progress(.2);
    road(a,b,loopLat);
    await progress(.35);
    viaduct(a,b);
    await progress(.45);
    const ranges=BULLET?STATIONS.map(st=>[platformEntry(st)-bulletFlare,platformEnd(st)+bulletFlare,st]):
      loop?[[a,Math.min(b,pairedEnd+290),null]]:
      pairs.map(st=>[platformEntry(st)-170,platformEnd(st)+170,st]);
    for(const [i,[first,last,st]] of ranges.entries()){
      for(const side of [-1,1]){
        const offset=s=>(side<0?0:loopLat(s))+side*extraWidth(s);
        road(first,last,offset,side);
        if(st)points(st,side,first,last);
      }
      await progress(.45+.2*(i+1)/ranges.length);
    }
    if(BULLET)for(const st of STATIONS)bulletHall(st);
    await progress(.7);
    const tiesTex=tex(256,32,(c,w,h)=>{
      c.fillStyle='#ede8e1';c.fillRect(0,0,w,h);
      for(let i=0;i<700;i++){c.fillStyle=i%2?'#736d603a':'#f8eadc5c';c.fillRect(rnd(i)*w,rnd(i+151)*h,2,1);}
      for(const d of [-1,1]){
        const x=w*(.5+d*g/pcWidth),t=c.createLinearGradient(x-w*.13,0,x+w*.13,0);
        for(const [pos,col] of [[0,'#67503f00'],[.3,'#592e18a0'],[.5,'#191817'],[.7,'#592e18a0'],[1,'#67503f00']])t.addColorStop(pos,col);
        c.fillStyle=t;c.fillRect(x-w*.13,0,w*.26,h);
      }
      for(const [v,thickness,color] of [[0,2,'#3a2a2488'],[2,2,'#fff9dfbb'],[h-4,4,'#31252172']]){
        c.fillStyle=color;c.fillRect(0,v,w,thickness);
      }
      for(let i=0;i<180;i++){
        c.fillStyle=i%2?'#583a266a':'#ecdfbf55';
        c.fillRect(w*rnd(i+90),h*rnd(i+39),1,1+rnd(i+157)*5);
      }
    });
    seat.map=tiesTex;
    batch(unit,seat,ties,285);
    await progress(.82);
    if(bearers.length){
      // The two fixed wear bands on ordinary ties would slide off the
      // rails when stretched to a turnout's changing width.
      const concrete=new T.MeshLambertMaterial();
      concrete.color=seat.color;
      batch(unit,concrete,bearers,285);
    }
    if(!block){
      // Two folded clips share a recessed centre under the rail. Omit the
      // underside buried in the sleeper to retain the old 12-triangle budget.
      const clips=new T.BufferGeometry(),vertices=[],triangles=[];
      for(const [x,y] of [[-.5,-.5],[-.33,1.24],[0,-.5],[.33,1.24],[.5,-.5]])
        vertices.push(x,y,-.5,x,y,.5);
      for(let i=0;i<8;i+=2)triangles.push(i,i+1,i+2,i+1,i+3,i+2);
      for(const i of [0,4])triangles.push(i,i+2,i+4,i+1,i+5,i+3);
      clips.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      clips.setIndex(triangles);
      const plate=clips.toNonIndexed();
      plate.computeVertexNormals();
      batch(plate,new T.MeshLambertMaterial(),fixings,65);
    }
  }
  // Crossed strips stay visible when looking directly up the line. The
  // messenger sags between portals while the lower contact wire stays level.
  function catenary(){
    const wire=new T.MeshLambertMaterial({color:0x302f30,side:T.DoubleSide});
    const first=KY||ROUTE.key==='keikyu'?-100:0;
    if(BULLET){
      // Outboard feeder on the same 42 m span as the portal steelwork.
      // Let it sag from one insulator to the next and follow the flare.
      const a=Math.ceil((platformEnd(STATIONS[0])+10)/42)*42;
      const b=Math.floor((platformEntry(STATIONS[1])-15)/42)*42;
      for(const d of [-1,1]){
        const lat=s=>(d<0?0:loopLat(s))+d*(3.98+extraWidth(s));
        profile(a,b,lat,s=>{
          const t=(s%42)/42,y=7.38-1.42*t*(1-t);
          return [[-.027,y-.021],[.027,y+.021]];
        },wire,'jp-bullet-feeder',2);
      }
    }
    for(const [a,b,offset] of conductors){
      for(let l=a;l<b;l+=420){
        const xyz=[],idx=[],r=Math.min(b,l+420),steps=Math.ceil((r-l)/2.1);
        for(let i=0;i<=steps;i++){
          const s=l+(r-l)*i/steps,f=fr(s),p=(s-first)/42,u=p-Math.floor(p);
          const enclosed=airportTunnel(s),x=offset(s)+(enclosed?0:.123*Math.cos(p*Math.PI));
          const sag=enclosed?.53:.57*u*(1-u);
          for(const [h,w] of [[RT+5.45,.015],[RT+6.3-sag,.012]]){
            const n=xyz.length/3;
            for(const [dx,y] of [[-w,0],[w,0],[0,-w],[0,w]])
              xyz.push(f.x+(x+dx)*f.rx,f.y+h+y,f.z+(x+dx)*f.rz);
            if(i)for(let k=n;k<n+4;k+=2)idx.push(k-8,k,k+1,k-8,k+1,k-7);
          }
        }
        const geom=new T.BufferGeometry();
        geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setIndex(idx);
        geom.computeVertexNormals();
        const mesh=new T.Mesh(geom,wire);mesh.name='jp-overhead';
        scene.add(mesh);localChunks.push([mesh,l,r]);
      }
      for(let k=Math.ceil((a-first)/10.5);first+10.5*k<b;k++){
        const s=first+10.5*k,u=(k+400)%4/4,x=offset(s)+.123*Math.cos(k*Math.PI/4);
        if(airportTunnel(s))continue;
        const drop=.85-.57*u*(1-u);
        box(s,x,RT+5.45+drop/2,.022,drop,.022,0x473c33);
        const clearSpan=(KY||ROUTE.key==='keikyu')?
          !CROSSINGS.some(c=>Math.abs(s-c)<6):
          !STATIONS.some(st=>s>st.pos-PL+10&&s<st.pos+35);
        if(!u&&clearSpan){
          const side=k%8?1:-1;
          // Register the contact wire alternately on either side. The
          // inclined steady arm ends at the stay, not in mid-air.
          box(s,x,6.82,.095,.14,.095,0x3d3f42);
          box(s,x+side*.36,6.07,.746,.05,.06,0x4b5154,.27*side);
          const top=HANEDA?7.86:7.36;
          box(s,x+side*.72,(6.14+top)*.5,.062,top-6.14,.078,0x565b57);
          box(s,x+side*.36,7.04,.845,.05,.058,0x5a6466,.55*side);
          for(let j=0;j<3;j++)box(s,x+side*.72,7.05+j*.092,.18,.055,.18,0xbec5b9);
        }
      }
    }
    // Open-air platforms need overhead support even when the lineside
    // lattice portals stop short of the canopy.
    if(JR_CITY||HANEDA)for(const st of STATIONS){
      for(let s=platformEntry(st)+8;s<platformEnd(st);s+=36){
        if(airportTunnel(s))continue;
        const lip=extraWidth(s),right=loopLat(s)+lip+2.6,left=-lip-2.6;
        box(s,(right+left)/2,7.66,right-left,.25,.19,0x5c6267);
        for(const x of [left,right])box(s,x,3.83,.24,7.66,.22,0x646767);
        for(const x of [0,loopLat(s)])box(s,x,7.16,.081,.99,.081,0x494742);
      }
    }
  }
  // On the JR Yamanote and at the airport, leaves retract into the pockets.
  // Track-coordinate translations keep the gaps on a curved platform aligned.
  const moving=new T.MeshStandardMaterial({color:0xc5cdd0,metalness:.22,roughness:.42});
  // One finish shared by both sliding leaves. The baked seam, recessed
  // face and rubber strips move with the panel, without extra meshes.
  function leafFinish(c,w,h){
    const fill=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
    const steel=c.createLinearGradient(0,0,0,h);
    for(const [y,col] of [[0,'#dce3e0'],[.08,'#acc0c4'],[.38,'#f1f4ef'],[.85,'#dce0db'],[1,'#838f95']])
      steel.addColorStop(y,col);
    fill(0,0,w,h,steel);
    for(let j=0;j<230;j++)fill(0,rnd(j+36)*h,w,.73,j%2?'#ffffff20':'#36485213');
    fill(0,0,w,9,'#485357');fill(0,9,w,3,'#f4faf6');fill(0,h-24,w,24,'#747f80');
    fill(0,h-23,w,3,'#abb8b8');fill(0,h-13,w,3,'#41494c');
    const band=loop?'#8eb638':BULLET?'#535a60':'#24456d';
    fill(0,14,w,15,band);
    c.strokeStyle='#59696e';c.lineWidth=2;
    c.beginPath();c.roundRect(14,42,w-28,h-82,5);c.stroke();
    c.strokeStyle='#f6faf4';c.beginPath();c.roundRect(16,44,w-32,h-86,4);c.stroke();
    if(BULLET){
      const inset=c.createLinearGradient(0,0,w,h);
      for(const [k,col] of [[0,'#222a31'],[.36,'#516675'],[.39,'#71858f'],[.64,'#354650'],[1,'#788485']])
        inset.addColorStop(k,col);
      for(const y of [51,132]){
        fill(23,y,w-46,72,'#4a5355');fill(26,y+3,w-52,66,inset);
        fill(26,y+67,w-52,3,'#bac5c4');
      }
    }
    for(const x of [0,w-6]){
      fill(x,0,6,h,'#354045');fill(x+2,0,1,h,'#66737b');
      for(const y of [49,h-48])fill(x<1?18:w-22,y,4,4,'#74828a');
    }
  }
  const dummy=new T.Object3D();
  // The playable saloon is the second coach. Both its doorways and the
  // platform openings use the same offset from a correctly stopped nose.
  const pitch=ROUTE.trainLen/ROUTE.cars;
  const coachOffset=BULLET?27.35+12.5:loop||HANEDA?1.5*pitch:undefined;
  function barrier(st,index,opposite=false,outer=false){
    // The opposite platform stays shut, even when our own doors are open.
    const side=(platformRight(st)?1:-1)*(opposite?-1:1);
    const lat=outer?-6.03:(opposite?loopLat(st.pos):0)+side*(BULLET?1.91:1.876);
    const count=ROUTE.cars;
    const doorX=loop?[-7.2,-2.4,2.4,7.2]:[-6.3,0,6.3];
    const centers=[];
    if(BULLET){
      // Match the actual door centres of the two end shells and 14 saloons,
      // not a repeating average car length. Mirror the far side's direction.
      const at=d=>centers.push(st.pos-(opposite?ROUTE.trainLen-d:d));
      at(9.63);at(27.35-1.43);
      for(let n=0;n<14;n++){
        const start=27.35+25*n;
        at(start+1.45);at(start+25-1.43);
      }
      at(ROUTE.trainLen-27.35+1.18);at(ROUTE.trainLen-9.63);
    }else for(let n=0;n<count;n++)for(const dx of doorX)centers.push(st.pos-pitch*(n+.5)-dx);
    centers.sort((a,b)=>a-b);
    const half=BULLET?.935:1.045,color=BULLET?0x52565a:loop?0x90b835:0x254570;
    const height=BULLET?1.28:1.32;
    // Tokyo's low, fixed fences leave the boarding gaps clear. Shinagawa
    // has moving leaves in those gaps and stainless steel storage pockets.
    const fixed=BULLET&&index===0,slats=[],fence=[];
    const rail=(s,lat,h,sx,sy,sz,c)=>fence.push({s,lat,h,sx,sy,sz,c});
    let prev=BULLET?platformEntry(st)+.6:centers[0]-half-1.65;
    const end=BULLET?platformEnd(st)-.76:centers.at(-1)+half+1.65;
    for(const c of [...centers,end+half]){
      const len=c-half-prev,mid=prev+len*.5;
      if(fixed){
        const count=Math.ceil(len/1.75),pitch=len/count;
        for(let j=0;j<count;j++){
          const s=prev+(j+.5)*pitch;
          for(const y of [.145,1.06])rail(s,lat,PT+y,.105,.084,pitch+.01,0xb0b4b3);
          for(const d of [-1,1])rail(s+d*(pitch*.5-.045),lat,PT+.546,.093,1.088,.071,0x8b9699);
          if((j===0||j===count-1)&&len>3){
            rail(s,lat,PT+.52,.179,1.034,pitch-.022,0xd2d5d0);
            rail(s,lat,PT+.082,.19,.136,pitch,0x646e72);
          }else for(let n=1;n<9;n++)
            slats.push({s:s+pitch*(n/9-.5),lat,h:PT+.597,sx:.042,sy:.91,sz:.038});
        }
        prev=c+half;continue;
      }
      box(mid,lat,PT+height*.5,.21,height,len,loop?0xeff2ee:0xd5d6cf);
      box(mid,lat,PT+height-.025,.239,.056,len,0x495358);
      if(BULLET){
        for(let z=prev+1.45;z<c-half;z+=1.45){
          slats.push({s:z,lat,h:PT+.67,sx:.216,sy:1.09,sz:.019,c:0x788184});
          slats.push({s:z+.08,lat,h:PT+1.06,sx:.217,sy:.041,sz:.04,c:0x40484b});
        }
      }else box(mid,lat,PT+height-.203,.218,.094,len,color);
      box(mid,lat,PT+.101,.216,.204,len,0x798083);
      if(BULLET&&len>2.1){
        for(const d of [-1,1]){
          const z=mid+d*(len*.5-.36);
          box(z,lat,PT+.93,.217,.245,.233,0x4d6783);
          box(z,lat,PT+.95,.219,.068,.151,0xe2f2ff);
          box(z,lat,PT+1.242,.244,.06,.44,0xddad40);
        }
      }else if(len>2.1){
        box(mid,lat,PT+.52,.221,.73,.022,0x717b7f);
        box(mid-.44,lat-side*.113,PT+.79,.022,.19,.29,color);
      }
      prev=c+half;
    }
    if(fence.length)batch(unit,new T.MeshLambertMaterial(),fence,168);
    if(slats.length)batch(unit,new T.MeshLambertMaterial({color:fixed?0xaeb9bd:0xffffff}),slats,88);
    if(fixed)return;
    if(!moving.map)moving.map=tex(192,256,leafFinish);
    const mesh=new T.InstancedMesh(unit,moving,centers.length*2);
    mesh.name=outer?'jp-adjacent-gates':opposite?'jp-opposite-gates':'jp-platform-gates';mesh.receiveShadow=true;mesh.castShadow=true;
    mesh.frustumCulled=false;
    scene.add(mesh);localChunks.push([mesh,platformEntry(st),platformEnd(st)]);
    gates.push({index,centers,mesh,lat,half,opposite:opposite||outer,amount:-1});
  }
  const falloff=tex(128,128,(c,w,h)=>{
    const ramp=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    for(const [t,col] of [[0,'#ffffff'],[.32,'#ffffffae'],[.64,'#ffffff48'],[1,'#ffffff00']])ramp.addColorStop(t,col);
    c.fillStyle=ramp;c.fillRect(0,0,w,h);
  });
  const litPool=new T.MeshBasicMaterial({map:falloff,color:0xfff1ce,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const pools=[];
  function platform(st,i){
    const a=platformEntry(st),b=platformEnd(st),side=platformRight(st)?1:-1;
    if(!block&&(loop||HANEDA&&i>=5||BULLET)){
      barrier(st,i);
      if(ROUTE.double&&!st.overtake)barrier(st,i,true);
      if(BULLET)barrier(st,i,false,true);
    }
    if(!JP){
      // Foundations, the service conduits at the end face and the yellow
      // stop edge are particularly visible on the approach from the cab.
      const bounds=st.plat==='I'?[[1.75,11.65]]:[[-9,-1.75],[5.95,13.2]];
      for(const [l,r] of bounds){
        const mid=(l+r)*.5,w=r-l;
        ribbon(a,b,3,[[l,-.02],[l,-.66],[r,-.66],[r,-.02]],M.concrete,{caps:true,closed:true});
        for(const s of [a-.1,b+.1]){
          box(s,mid,PT-.21,w+.02,.36,.18,0x706c63);
          box(s,mid,PT-.04,w+.02,.086,.23,0xb1afa6);
          for(let x=l+.52;x<r;x+=1.43)box(s,x,.69,.23,1.38,.15,0x747371);
          for(const y of [.26,.45,.55])box(s,mid,y,w,.063,.22,0x373b40);
          for(const d of [-1,1]){
            box(s,mid+d*(w/2-.32),PT-.043,.43,.09,.27,0xe6b746);
            box(s,mid+d*(w/2-.71),PT-.043,.35,.09,.27,0x353534);
          }
        }
        for(let s=a+2;s<b;s+=20){
          box(s,mid,-1.02,w-.09,.9,1.28,0x656569);
          if(!airportTunnel(s)&&elevAt(s)+ROUTE.elev0>4)box(s,mid,-4.68,1.17,7.22,1.28,0x888a85);
        }
        if(loop||st.paired){
          const edge=side<0&&mid<0?l:r;
          for(const [offset,width,mat] of [[.08,.14,M.white],[.63,.21,M.tact]]){
            const x=edge+(mid<0?offset:-offset);
            ribbon(a,b,2,[[x-width/2,PT+.012],[x+width/2,PT+.012]],mat,{u:5,v:5});
          }
        }
      }
    }
    const strip=JP?6:10;
    for(let s=a+strip*.55;s<b-2;s+=strip){
      for(const x of JP?[side*3.06]:[side*4.07,st.plat==='I'?9.3:8.27])
        pools.push({s,lat:x,h:PT+.028,sx:JP?2.35:4.4,sy:1,sz:strip*1.4});
    }
  }
  let ready=false,headTrain;
  function syncHeadlightColor(){
    headTrain=TRAIN.key;
    const cool=BULLET||headTrain==='e235'||headTrain==='e233'||headTrain==='e233chuo';
    R3.head.color.setHex(JP?0xffedc8:cool?0xf4f9ff:0xfff4e0);
  }
  function lighting(L,wet){
    if(!ready){
      ready=true;
      if(pools.length)batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),litPool,pools,280);
    }
    const fog=R3.scene.fog,night=clamp(L.lamps/1.6,0,1),warm=clamp(1-L.sunDir[1]*2.1,0,1);
    // Warm direct light, cooler sky fill. Keep residual sky light in shadows.
    const day=smooth(.32,1,L.sunI);
    R3.sun.intensity=L.sunI*(1+.28*day);
    R3.hemi.color.setHex(L.hs).lerp(trackTint.setHex(0xafceee),day*.32);
    R3.hemi.groundColor.setHex(L.hg).lerp(trackTint.setHex(0x696161),day*.69);
    R3.hemi.intensity=L.hI*(1-day*.14)+night*.065;
    R3.sun.shadow.bias=-.00024;
    R3.sun.shadow.normalBias=.021;
    if(!HANEDA){
      fog.near=Math.min(fog.near,57+58*day);
      fog.far=Math.min(fog.far,JP?2300:1720);
    }
    // A softer, wider beam keeps the nearest sleepers readable without
    // bleaching the track all the way to the vanishing point.
    R3.head.angle=JP?.254:.29;R3.head.penumbra=JP?.84:.79;R3.head.distance=148;
    syncHeadlightColor();R3.head.intensity=L.head*(JP?.7:1.03);
    R3.stLights.forEach(l=>{l.distance=42;l.intensity=L.lamps*.82;l.color.setHex(BULLET?0xffe8bb:0xe2edff);});
    litPool.opacity=Math.min(.34,L.lamps*.2+wet*.045);
    M.tile.roughness=.82-wet*.49;
    M.tile.emissive.setHex(0x7991a3).multiplyScalar(night*.22);
    M.ballast.color.multiplyScalar(.85-.16*wet);
    formation.color.setHex(0xeee8e3).lerp(trackTint.setHex(0x998f8b),wet);
    formation.roughness=.96-.38*wet;
    if(deck){
      deck.color.setHex(0xf6f3f1).lerp(trackTint.setHex(0xa3a09b),wet);
      deck.roughness=.96-.45*wet;
    }
    seat.color.setHex(0xf4ede7).multiplyScalar(1-.42*wet);
    chrome.roughness=.34-.19*wet;
    light.sky.value.setHex(L.hor).lerp(trackTint.setHex(0xffb872),warm*.53).multiplyScalar(.95);
    light.railSun.value.copy(R3.SUNDIR);
    light.glint.value.setHex(0xfff7df).lerp(trackTint.setHex(0xffb264),warm)
      .multiplyScalar(Math.min(1,L.sunI)*(.35+.39*warm+.23*wet));
    light.wet.value=wet;
  }
  function tick(s){
    if(headTrain!==TRAIN.key)syncHeadlightColor();
    for(const entry of gates){
      const {index,centers,mesh,lat,half,opposite}=entry;
      const amount=!opposite&&S.next===index&&S.doors?smooth(0,.85,Math.min(S.t-(S.boarded[index]??S.t),S.dwell)):0;
      if(amount===entry.amount)continue;
      entry.amount=amount;
      let id=0;
      for(const c of centers)for(const d of [-1,1]){
        place(dummy,c+d*half*(.5+amount),lat,PT+.62,0);
        dummy.scale.set(.09,1.215,half-.018);
        dummy.updateMatrix();mesh.setMatrixAt(id++,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {line,catenary,platform,lighting,tick,width:extraWidth,coachOffset,
    wheelPaths:tread?[chrome,tread]:[chrome]};
}
