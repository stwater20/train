/* The instrument readings use game physics and the simulated timetable.
   Cab photos linked in vehicle-sources.js guide the family layouts. Panel
   sizes and control travel are adapted for the common camera and touch HUD. */
'use strict';
// Local cab switches. Their state belongs to the current run, never the
// saved progress. Both 700T and N700ST read the same three controls.
const thsrConsole=(()=>{
  let panel,run,menu,toggle,light,display,mode,summary,station;
  const settings={lamp:false,level:0,schedule:false};
  const levels=[1,.49,1.34];
  function sync(){
    light.setAttribute('aria-pressed',settings.lamp);
    mode.setAttribute('aria-pressed',settings.schedule);
    display.textContent=[L('標準','Normal','標準'),L('低亮','Dim','暗め'),L('高亮','Bright','明るめ')][settings.level];
    display.setAttribute('aria-label',L('螢幕亮度','Screen brightness','画面の明るさ')+' · '+display.textContent);
  }
  function open(on){
    menu.hidden=!on;toggle.setAttribute('aria-expanded',on);
  }
  function mount(){
    panel=document.createElement('div');panel.className='hsr-console';
    menu=document.createElement('div');menu.id='hsrSwitches';
    function button(parent,label,action){
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.onclick=()=>{action();sync();};parent.append(b);return b;
    }
    toggle=button(panel,L('儀表','Cab','計器'),()=>open(menu.hidden));
    toggle.setAttribute('aria-controls',menu.id);
    panel.append(menu);
    mode=button(menu,L('班表','Schedule','時刻表'),()=>settings.schedule=!settings.schedule);
    light=button(menu,L('閱讀燈','Lamp','手元灯'),()=>settings.lamp=!settings.lamp);
    display=button(menu,'',()=>settings.level=(settings.level+1)%levels.length);
    display.title=L('切換儀表亮度','Change screen brightness','計器の明るさを切替');
    summary=document.createElement('span');
    panel.append(summary);
    document.querySelector('.stage').append(panel);
    document.addEventListener('pointerdown',e=>{
      if(!menu.hidden&&!panel.contains(e.target))open(false);
    },true);
    panel.onkeydown=e=>{
      if(e.key==='Escape'&&!menu.hidden){
        e.preventDefault();e.stopPropagation();open(false);toggle.focus();
      }
    };
  }
  function update(){
    if(!panel)mount();
    if(run!==S){
      run=S;settings.level=0;settings.schedule=settings.lamp=false;
      sync();open(false);
    }
    // Mobile gauges are miniature. When the switch bank is folded away,
    // repeat the next arrival at a readable size along the window edge.
    const next=settings.schedule?STATIONS[S.next]:null;
    if(next!==station){
      station=next;
      summary.hidden=!next;
      summary.textContent=next?stName(next)+'  '+fmtClock(BASE_CLOCK+next.arr):'';
    }
    const hidden=S.phase!=='run'||S.passenger||S.tour||S.film||S.tut||S.replay||S.express||window.__snap;
    if(panel.hidden!==!!hidden)panel.hidden=!!hidden;
    return settings.lamp;
  }
  return {update,get brightness(){return levels[settings.level]},
    get schedule(){return settings.schedule&&!S.express}};
})();

// Powder coating reflects broad bands of sky across the worktop. Keep these
// separate from the illuminated displays, including on the two Japanese desks
// which set their own ambient exposure. No additional geometry or light pass.
function lightCabDesk(T,ui,hasAmbience=false){
  const incoming=new T.Vector3(),warm=new T.Vector3(),inv=new T.Quaternion();
  const uniforms={cabRay:{value:incoming},cabTint:{value:warm},cabPower:{value:new T.Vector3()},cabBrightness:{value:1}};
  const setup=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`
      varying vec3 deskP,deskN;
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      deskP=mvPosition.xyz;
      deskN=normalMatrix*normal;
    `);
    shader.fragmentShader=`
      varying vec3 deskP,deskN;
      uniform vec3 cabTint,cabPower,cabRay;
      uniform float cabBrightness;
    `+shader.fragmentShader.replace('#include <output_fragment>',`
      vec3 n=normalize(deskN);
      vec3 eye=normalize(-deskP);
      float day=cabPower.x;
      float sun=cabPower.y;
      float side=deskP.x*(cabRay.x<0.?-1.:1.);
      // Soft silhouette of the pillar, moving with the angle to the sun.
      float mask=side+.37*(deskP.z+1.2)+.29*deskP.y-.55*abs(cabRay.x);
      float beam=sun*smoothstep(-.40,-.12,mask)*(1.-smoothstep(.37,.5,mask));
      float across=1.-smoothstep(.22,1.41,abs(side));
      #ifdef DESK_SCREEN
        #ifdef TRA_DESK
          outgoingLight*=cabBrightness;
        #endif
        float rim=1.-smoothstep(.0,.064,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)));
        outgoingLight*=1.-rim*.22;
        // The glass edge catches a faint glint. Preserve dial legibility.
        float edge=1.-smoothstep(.0,.32,abs(vUv.x-.21-.38*vUv.y));
        outgoingLight+=vec3(.006,.011,.016)*edge*day+beam*cabTint*.009;
        #ifdef HSR_DESK
          outgoingLight*=cabBrightness;
          float glass=1.-smoothstep(.0,.17,abs(deskP.x+.49*deskP.y-.19));
          outgoingLight+=vec3(.012,.015,.019)*glass*glass*day;
        #endif
      #else
        float top=clamp(n.y,0.,1.);
        float up=clamp(n.y*.53+n.z*.32+.50,0.,1.);
        float reflection=clamp(dot(n,normalize(eye+vec3(.32,.65,.19))),0.,1.);
        float gloss=pow(reflection,20.);
        float occlusion=.77+.23*across;
        // A long recess below the instrument binnacle and a rolled leading edge.
        float seam=1.-smoothstep(.035,.155,abs(deskP.z+1.22));
        float edge=1.-smoothstep(.0,.036,abs(deskP.z+.879));
        occlusion*=1.-top*(.5*seam+.14*edge);
        float charge=dot(outgoingLight,vec3(.23,.68,.09));
        vec3 room=mix(vec3(.23,.26,.34),vec3(.96,1.,1.04),day);
        #ifdef DESK_AMBIENT
          room=mix(vec3(1.),room,.32);
        #endif
        outgoingLight*=occlusion*((.42+.66*up)*room+cabTint*beam*(.45+.82*top));
        outgoingLight+=cabTint*(.009+day*.054)*gloss;
        outgoingLight+=vec3(.055,.094,.122)*(.2+.8*day)*top*(.56+.43*across);
        outgoingLight+=vec3(.03,.065,.073)*(1.-day)*across*top*(1.-smoothstep(.0,.19,abs(deskP.z+1.08)));
        // A fine, static stipple on the low-gloss enamel.
        vec2 grain=floor(deskP.xz*510.+deskP.y*223.);
        float noise=fract(52.982*fract(dot(grain,vec2(.06711,.00584))))-.5;
        outgoingLight*=1.+.069*noise*smoothstep(.026,.125,charge);
        #ifdef HSR_DESK
          // Two warm pools from the reading lights spill over the controls
          // and the screen surrounds. Keep glare off the actual displays.
          vec2 spot=vec2(abs(deskP.x)-.43,deskP.z+1.14)*vec2(1.7,2.5);
          float pool=1.-smoothstep(.05,1.24,length(spot));
          outgoingLight+=vec3(1.,.70,.39)*cabPower.z*pool*(.018+.45*charge+.095*top+.033*gloss);
        #endif
      #endif
      #include <output_fragment>
    `);
  };
  const seen=new Set();
  ui.group.traverse(m=>{
    const mat=m.material;
    if(!mat?.isMeshBasicMaterial||!m.geometry.attributes.normal||seen.has(mat))return;
    seen.add(mat);
    const image=mat.map?.image;
    if(image?.height===224||image?.height===384&&image.width<=640)mat.defines={...mat.defines,DESK_SCREEN:1};
    else if(hasAmbience)mat.defines={...mat.defines,DESK_AMBIENT:1};
    if(THSR)mat.defines={...mat.defines,HSR_DESK:1};
    if(TRA_LINE)mat.defines={...mat.defines,TRA_DESK:1};
    mat.onBeforeCompile=setup;
  });
  const update=ui.update;
  ui.update=(...args)=>{
    if(THSR){
      const lamp=thsrConsole.update();
      const amount=1-Math.exp(-Math.max(0,args[0]||0)*18);
      uniforms.cabPower.value.z+=(+lamp-uniforms.cabPower.value.z)*amount;
      uniforms.cabBrightness.value=thsrConsole.brightness;
    }
    update(...args);
    if(!R3)return;
    incoming.copy(R3.SUNDIR).applyQuaternion(inv.copy(R3.cam.quaternion).invert());
    const sun=R3.sun;
    const covered=railAtmosphere.inside(S.pos);
    const shade=R3.atmosphere?.shade??+covered;
    const night=ENV.key==='night'?1:ENV.key==='dusk'?.49:ENV.night?1-dawnK():0;
    const day=(1-shade)*(1-night);
    if(TRA_LINE)uniforms.cabBrightness.value=TRAIN.key==='emu800'?.66+.34*day:ui.loco?.61+.39*day:ui.intercity?.73+.27*day:1;
    const last=STATIONS[S.next-1],next=STATIONS[S.next];
    const distance=Math.min(Math.abs(S.pos-(last?.pos??-Infinity)),Math.abs(S.pos-(next?.pos??Infinity)));
    const awning=.26+.74*smooth(25,105,distance);
    const spill=covered?0:clamp((sun.intensity-.22)*.93,0,1)*awning;
    warm.set(sun.color.r,sun.color.g,sun.color.b);
    uniforms.cabPower.value.set(day,spill,uniforms.cabPower.value.z);
  };
  return ui;
}

// Keep the number steady at whole km/h, but let the pointer travel between
// those readings. Quantise the texture cache at the width of the scale.
function speedPosition(kmh,limit,range){
  const top=S.express?expressScale(limit).max:range;
  return Math.round(350*clamp(kmh/top,0,1));
}
function drawSpeedPointer(c,x,y,h,color){
  c.fillStyle='#07141c';c.fillRect(x-6,y-2,12,h+4);
  c.fillStyle=color;c.fillRect(x-4,y,8,h);
}
// The 700T trainer shows a green ATC target above an amber moving bar,
// a digital repeater and a dark pressure gauge (TVBS, 2026-01-28).
// https://news.tvbs.com.tw/life/3113196
// Adapt those cues for the game, including the larger N700ST concept desk.
// Numbers are simulation values. The stop-distance strip is a driving aid.
const thsrInstruments=(()=>{
  const white='#edf5f8',green='#94fb95',yellow='#ffca58',red='#ff785f',steel='#b2c5d5';
  const label=(c,s,x,y,px,color,max,align='center')=>{
    c.font='bold '+px+'px Arial,'+SHARE_FONT;
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,max);
  };
  const block=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function ground(c){
    c.save();
    const {width,height}=c.canvas,k=Math.min(width/384,height/224);
    block(c,0,0,width,height,'#070e17');
    c.translate((width-384*k)/2,(height-224*k)/2);
    c.scale(k,k);
  }
  function speed(c,v,limit,mode,over,km,range,position){
    ground(c);
    const scale=S.express?expressScale(limit):null;
    const top=scale?.max??range,step=scale?.major??50;
    const atc=over?red:green,lit=over?red:yellow;
    const target=17+350*clamp(limit/top,0,1);
    // At approach speeds the marker can sit on the left. Keep the digits
    // centred inside the glass and the pointer on the correct graduation.
    const r=scale?58:44,center=clamp(target,r+6,378-r);
    const tab=center<167?375:10,align=center<167?'right':'left';
    label(c,'ATC',tab,26,22,atc,64,align);
    label(c,mode,tab,61,31,mode==='EB'?red:white,59,align);
    c.strokeStyle=atc;c.lineWidth=3;
    c.beginPath();
    if(scale)c.roundRect(center-r,9,r*2,76,15);
    else c.arc(center,48,40,0,2*Math.PI);
    c.stroke();
    label(c,limit,center,50,scale?Math.min(36,181/String(limit).length):40,atc,r*2-12);
    c.fillStyle=atc;c.beginPath();c.moveTo(target-8,94);c.lineTo(target+8,94);c.lineTo(target,106);c.fill();
    block(c,17,108,350,16,'#2e4054');
    const ticks=top/step;
    const fill=position??350*clamp(v/top,0,1);
    block(c,17,108,fill,16,lit);
    for(let i=0;i<=ticks*10;i++){
      const x=17+i*35/ticks;
      block(c,x,108,1,16,'#09152871');
      if(!(i%5))block(c,x,108,1.5,i%10?4:8,white);
      if(!(i%10)){
        const value=i*step/10;
        label(c,value>=1000?value/1000+'k':value,x,137,16,white,Math.min(34,343/ticks));
      }
    }
    drawSpeedPointer(c,17+fill,106,19,white);
    // Leave room for the seven-digit speed range of Zero Train.
    const start=scale?124:151;
    block(c,start,155,373-start,61,'#202e3d');
    block(c,start,155,373-start,2,'#8799a6');
    const size=scale?Math.min(64,307/String(v).length):64;
    label(c,v,307,189,size,lit,299-start,'right');
    label(c,'km/h',364,201,20,white,54,'right');
    label(c,km+' km',13,193,scale?22:25,steel,start-24,'left');
    c.restore();
  }
  function distance(stop){
    if(!stop)return '—';
    const d=stop.pos-S.pos;
    if(d>=1000)return (d/1000).toFixed(1)+' km';
    if(d>=100)return Math.round(d)+' m';
    if(d< -15)return '—';
    return (d<0?'+':'')+Math.abs(d).toFixed(1)+' m';
  }
  function route(c,stop,clock,dist){
    ground(c);
    const arrived=S.doors||S.phase==='end';
    const overshot=dist.startsWith('+');
    block(c,0,0,384,47,'#253a50');
    label(c,arrived?L('停靠','At','停車中'):L('下一站','Next','次は'),15,24,24,white,126,'left');
    label(c,clock,369,25,30,white,184,'right');
    label(c,stop?stName(stop):'—',192,100,64,white,355);
    block(c,12,147,360,2,'#394b59');
    const target=S.express?L('距車站','To station','駅まで'):L('距停車點','To stop','停止位置');
    label(c,arrived?L('車門','Doors','ドア'):target,14,184,23,steel,109,'left');
    label(c,arrived?(S.doors?L('開啟','Open','開'):L('關妥','Closed','閉')):dist,
      371,185,45,arrived?(S.doors?yellow:green):overshot?red:yellow,233,'right');
    c.restore();
  }
  function statusKey(){
    return thsrConsole.schedule?'plan/'+S.next+'/'+Math.floor(S.t)+'/'+Math.ceil(S.dwell):'monitor';
  }
  function timetable(c){
    const stop=STATIONS[S.next],arrive=stop?.arr??0;
    const seconds=S.doors?Math.ceil(S.dwell):Math.round(arrive-S.t);
    const late=seconds<0&&!S.doors;
    const m=Math.abs(seconds);
    const time=(late?'+':'')+Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
    block(c,0,0,384,47,'#253a50');
    label(c,S.doors?L('關門倒數','Doors close in','戸閉まで'):late?L('超過預定','Past due','予定超過'):
      L('距預定到站','Arrival due in','到着予定まで'),14,25,24,white,222,'left');
    label(c,time,369,25,30,late?red:yellow,130,'right');
    // Use only upcoming scheduled stops. The end of a practice run may
    // be earlier than Zuoying.
    const stops=STATIONS.slice(S.next,S.next+(S.practice?1:3));
    stops.forEach((s,i)=>{
      const y=78+i*55,fg=i?steel:white;
      block(c,0,y-26,384,52,i?'#0c1929':'#173345');
      if(!i)block(c,0,y-26,5,52,yellow);
      label(c,stName(s),15,y,30,fg,188,'left');
      label(c,fmtClock(BASE_CLOCK+s.arr),369,y,29,i?fg:yellow,163,'right');
    });
    if(stops.length===1){
      label(c,S.practice?L('單站練習','Practice','一区間練習'):L('終點站','Terminus','終着駅'),15,135,24,steel,342,'left');
      label(c,fmtClock(BASE_CLOCK+S.t),370,193,25,white,174,'right');
      label(c,L('現在時刻','Clock','現在時刻'),15,193,24,steel,167,'left');
    }
  }
  function status(c,model,bc,alert){
    ground(c);
    if(thsrConsole.schedule&&!alert){timetable(c);c.restore();return;}
    block(c,0,0,384,47,'#253a50');
    label(c,model,15,25,28,white,137,'left');
    label(c,L('車輛監控','Train monitor','車両情報'),370,25,22,white,185,'right');
    const doors=S.doors?yellow:green;
    for(let i=0;i<12;i++){
      const u=13+i*30;
      label(c,i+1,u+13,68,17,white,25);
      c.fillStyle='#9bafbf';c.beginPath();
      c.roundRect(u,82,27,26,[i===0?18:3,i===11?18:3,1,1]);c.fill();
      block(c,u+3,91,21,9,'#1c3345');
      block(c,u+2,111,23,5,doors);
    }
    label(c,S.doors?L('車門開啟','Doors open','開扉'):L('車門關妥','Doors closed','閉扉'),14,145,27,doors,216,'left');
    block(c,264,127,106,36,alert?'#681b10':'#143429');
    label(c,'ATC',317,146,25,alert?red:green,97);
    block(c,13,172,358,2,'#394b59');
    label(c,'BC   '+bc+' kPa',369,199,26,steel,216,'right');
    c.restore();
  }
  return {speed,distance,route,status,statusKey};
})();

function buildCabDesk({T,tex,cam,FONT}){
  if(TRAIN.master&&typeof buildMetroDesk==='function')return lightCabDesk(T,buildMetroDesk({T,tex,cam,FONT}));
  if(ROUTE.key==='enoden'&&window.buildEnodenDesk)return lightCabDesk(T,window.buildEnodenDesk({T,tex,cam,FONT}),true);
  if((KY||KK)&&window.buildKantoDesk)return lightCabDesk(T,window.buildKantoDesk({T,tex,cam}),true);
  const group=new T.Group();cam.add(group);
  const mesh=(parent,geo,mat,x,y,z,rx=0)=>{
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);m.rotation.x=rx;m.renderOrder=3;parent.add(m);
    return m;
  };
  const ink=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const body=ink(0x35424a),edge=ink(0x1d2529),metal=ink(0x828d8e),grip=ink(0x121719);
  const block=(p,m,x,y,z,w,h,d,rx=0)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z,rx);
  const map=(p,texture,x,y,z,w,h,rx=0)=>mesh(p,new T.PlaneGeometry(w,h),
    new T.MeshBasicMaterial({map:texture,toneMapped:false}),x,y,z,rx);
  // Build a continuous folded lip around a panel. The sloping inner wall
  // meets the glass below the lip. No extra layer over the screen or dial.
  function frameShape(profile){
    const vertices=[],colors=[];
    let previous;
    for(const [w,h,r,z,shade] of profile){
      const ring=[];
      for(let i=0;i<4;i++)for(let j=0;j<=3;j++){
        const a=Math.PI*.5*(i+j/3);
        ring.push([(i===0||i===3?1:-1)*(w/2-r)+r*Math.cos(a),
          (i<2?1:-1)*(h/2-r)+r*Math.sin(a),z]);
      }
      if(previous)for(let j=0;j<ring.length;j++){
        const next=(j+1)%ring.length;
        vertices.push(...previous[j],...previous[next],...ring[next],...previous[j],...ring[next],...ring[j]);
        for(let k=0;k<6;k++)colors.push(shade,shade,shade);
      }
      previous=ring;
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    return g;
  }
  const trim=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const rim=frameShape([
    [.347,.211,.012,.001,0],[.346,.21,.011,.015,.017],[.339,.204,.01,.023,.085],
    [.335,.20,.009,.024,.14],[.324,.19,.006,.024,.029],[.319,.185,.004,.021,.009]
  ]);
  const deck=block(group,body,0,-.783,-1.05,3.5,.111,.69,.18);
  if(THSR){
    // Fold the worktop down from the instrument sill. This gives the
    // independent controls room to travel without sinking into the deck.
    deck.position.y=-.83;
    const bank=tex(768,96,(c,w,h)=>{
      const finish=c.createLinearGradient(0,0,0,h);
      for(const [at,color] of [[0,'#1b252e'],[.04,'#74848a'],[.14,'#43505a'],[.89,'#2f3c46'],[1,'#141c22']])finish.addColorStop(at,color);
      c.fillStyle=finish;c.fillRect(0,0,w,h);
      const rim=c.createLinearGradient(0,10,0,84);
      rim.addColorStop(0,'#e0e9ef');rim.addColorStop(.6,'#51616b');rim.addColorStop(1,'#a0abb4');
      for(const [i,cap] of ['#20272d','#b63630','#20272d','#3a708d','#50846d','#3a708d'].entries()){
        const u=92+110*i+(i>2?34:0);
        for(const [y,r,color] of [[52,40,'#101a1f'],[47,36,rim],[46,31,'#10171b'],[41,28,cap]]){
          c.fillStyle=color;c.beginPath();c.arc(u,y,r,0,2*Math.PI);c.fill();
        }
        c.strokeStyle='#e9f6ff8c';c.lineWidth=3;
        c.beginPath();c.arc(u,41,24,3.9,5.4);c.stroke();
      }
    });
    block(deck,edge,0,.061,-.155,.724,.011,.099);
    map(deck,bank,0,.067,-.155,.718,.095,-Math.PI/2);
  }
  block(group,edge,0,-.684,-1.36,3.5,.036,.048);
  const panel=new T.Group();group.add(panel);
  panel.position.set(0,-.607,-1.229);panel.rotation.x=-.225;
  const fascia=tex(1792,288,()=>{});
  const surround=block(panel,edge,0,0,-.033,1.546,.247,.062);
  const skin=map(panel,fascia,0,0,.001,1.532,.237);
  const lip=mesh(panel,frameShape([[1.555,.26,.014,-.035,0],[1.555,.26,.014,-.008,.041],
    [1.546,.25,.012,.003,.16],[1.533,.237,.006,.004,.04]]),trim,0,0,0);
  const wings=[],handles=[];
  for(const side of [-1,1]){
    const wing=new T.Group();wings.push(wing);group.add(wing);
    wing.position.set(side*.883,-.695,-1.195);
    block(wing,body,0,0,0,.405,.095,.246,.12);
    block(wing,metal,0,.052,-.099,.39,.007,.013);
    for(let j=0;j<4;j++){
      const x=side*(.035+.043*j);
      mesh(wing,new T.CylinderGeometry(.019,.022,.014,16),edge,x,.049,.025);
      mesh(wing,new T.CylinderGeometry(.014,.014,.012,16),j===3?ink(0xac4733):metal,x,.062,.025);
    }
    const base=new T.Group();group.add(base);
    base.position.set(side*.49,-.739,-.993);
    const foot=block(base,edge,0,0,0,.157,.061,.247,.17);
    block(base,metal,0,.031,0,.093,.006,.205,.17);
    block(base,grip,0,.036,0,.038,.006,.19,.17);
    const pivot=new T.Group();base.add(pivot);
    pivot.name=side<0?'cab-left':'cab-right';
    const shaft=block(pivot,metal,0,.088,0,.024,.169,.026);
    const rod=mesh(pivot,new T.CylinderGeometry(.021,.021,.136,18),grip,0,.171,0);
    rod.rotation.z=Math.PI/2;
    const cap=mesh(pivot,new T.SphereGeometry(.028,16,12),grip,0,.174,0);
    for(const sign of [-1,1]){
      const rim=mesh(rod,new T.CylinderGeometry(.022,.022,.009,18),metal,0,sign*.057,0);
      rim.name='grip-ring';
    }
    handles.push({base,foot,pivot,rod,cap,shaft});
  }
  const faces=[];
  for(let i=0;i<4;i++){
    const texture=tex(384,224,()=>{});
    const unit=new T.Group();panel.add(unit);
    mesh(unit,rim,trim,0,0,0);
    map(unit,texture,0,0,.021,.319,.185);
    faces.push({unit,texture,ctx:texture.image.getContext('2d')});
  }
  // Thin turned collars sit proud of the painted face. One mesh and one
  // draw for all rings, allocated when the corresponding stock is driven.
  const lampCenters=[73,192,311];
  let collars,limitedCollars,geCollars,ppCollars;
  function instrumentCollars(type){
    const positions=[],colors=[];
    const geometry=new T.BufferGeometry();
    function ring(x,y,r,d,segments){
      let last;
      for(const [radius,height,shade] of [[r,0,.035],[r-d*.25,.003,.18],[r-d*.6,.005,.43],
          [r-d*.85,.005,.1],[r-d,.001,.018]]){
        const circle=[];
        for(let j=0;j<=segments;j++){
          const theta=Math.PI*2*j/segments;
          circle.push([x+radius*Math.cos(theta),y+radius*Math.sin(theta),height]);
          if(!j||!last)continue;
          const k=shade*(.7+.35*Math.sin(theta)+.25*Math.sin(3*theta+.8));
          positions.push(...last[j-1],...last[j],...circle[j],...last[j-1],...circle[j],...circle[j-1]);
          for(let i=0;i<6;i++)colors.push(k*.93,k,k*1.08);
        }
        last=circle;
      }
    }
    // Keep the raised metal outside the dial face at the steepest phone FOV.
    if(type==='chu'||type==='ppush'){
      const x=type==='chu'?.18:-.54;
      for(const side of [-1,1])ring(x+side*.319/4,0,.077,.0035,48);
      if(type==='chu')ring(.54-.319*80/384,0,.089,.0035,48);
    }else ring(.18,0,.092,.0035,48);
    if(type==='limited'){
      for(const v of [50,124,197])ring(.18+.319*(38/384-.5),.185*(.5-v/224),.017,.004,24);
    }else if(type==='emu800')for(const u of lampCenters)ring(.54+.319*(u/384-.5),.185*(.5-177/224),.027,.007,24);
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return mesh(panel,geometry,trim,0,0,.0213);
  }
  let profile;
  const palette={
    // enamel, desk, bezel, reference layout, independent controls
    train:['#6a8695',0x425867,0x24343e,['pressure','atp','snd','cars'],false],
    emu800:['#354047',0x242e34,0x11181c,['pressure','atp','snd','cars'],false],
    emu500:['#788577',0x43544c,0x252e29,['pressure','dial','snd','switches'],false],
    dr1000:['#7b8784',0x4a5754,0x222b2b,['pressure','dial','snd','cars'],false],
    emu900:['#838e97',0x424f58,0x243239,['atp','dial','cars','timetable'],false],
    // TRA locomotives use a retrofitted ATP alongside conventional instruments.
    chu:['#252628',0x242426,0x171819,['paper','atp','locoPair','geSpeed'],true],
    ppush:['#404959',0x303b49,0x191e29,['locoPair','atp','ppMonitor','ppRadio'],true],
    // TEMU2000: Executive Yuan, driver’s desk diagram, p.61. The right-hand
    // pressure pair is reduced to BC, the only pressure the game models.
    taroko:['#625e5f',0x737578,0x292527,['radio','atp','pressure','tcms'],true],
    puyuma:['#574f49',0x544e4a,0x252120,['radio','atp','pressure','tcms'],true],
    emu3000:['#464a51',0x999fa6,0x161a20,['timetable','atp','pressure','tcms'],false],
    t700:['#48525a',0x475460,0x1d242b,['pressure','bar','route','cars'],true],
    n700s:['#9caaba',0x53637a,0x253142,['cars','bar','pressure','route'],true],
    e235:['#858e92',0x444f55,0x242c32,['atp','route','cars','timetable'],false],
    jr:['#67727a',0x415059,0x202d36,['dial','route','cars','timetable'],false],
    oldjr:['#81a290',0x4d6c60,0x213833,['pressure','dial','paper','switches'],true],
    keikyu:['#83948e',0x455c53,0x283635,['pressure','dial','paper','cars'],false],
    coastal:['#acb4a6',0x637668,0x263a32,['pressure','dial','paper'],true],
    e300:['#dfdacc',0xa39b8f,0x4c5349,['pressure','ivory','paper'],true],
    metro:['#768a90',0x465d66,0x192733,['cars','atp','route'],false],
    lrt:['#5b7680',0x3a505b,0x1b292d,['route','dial','cars'],false],
    diesel:['#668377',0x385b4f,0x21342d,['pressure','ivory','paper'],true],
    steam:['#624c3b',0x433631,0x171714,['paper','ivory','pressure'],true]
  };
  const layout=key=>Object.hasOwn(palette,key)?key:AL?'diesel':JP?'coastal':TRA_LINE?'train':
    key.startsWith('kk')?'keikyu':ROUTE.mrt?(['danhai','ankeng','urbos'].includes(key)?'lrt':'metro'):
    TRAIN.sound==='resistor'?'oldjr':'jr';
  const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const dot=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
  const label=(c,s,x,y,px,col,max=350,align='center')=>{
    c.font='bold '+px+'px '+FONT;c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';
    c.fillText(s,x,y,max);
  };
  function switchDesk(){
    const family=TRAIN.sound==='steam'?'steam':layout(TRAIN.key);
    const [enamel,paint,rim,types,dual]=palette[family];
    const pairedRight=family==='puyuma'||family==='taroko';
    ui.intercity=pairedRight||family==='emu3000';
    ui.loco=family==='chu'||family==='ppush';
    const classic=types.includes('paper')&&!pairedRight,steam=family==='steam';
    if(family==='emu800'&&!collars)collars=instrumentCollars('emu800');
    if(collars)collars.visible=family==='emu800';
    if(ui.intercity&&!limitedCollars)limitedCollars=instrumentCollars('limited');
    if(limitedCollars)limitedCollars.visible=ui.intercity;
    if(family==='chu'&&!geCollars)geCollars=instrumentCollars('chu');
    if(family==='ppush'&&!ppCollars)ppCollars=instrumentCollars('ppush');
    if(geCollars)geCollars.visible=family==='chu';
    if(ppCollars)ppCollars.visible=family==='ppush';
    body.color.setHex(paint);edge.color.setHex(rim);metal.color.setHex(steam?0xb38b4f:0xa1a9ab);
    deck.rotation.x=THSR?.31:classic?.125:.18;
    const scale=types.length===3?.796:1;
    lip.scale.x=surround.scale.x=skin.scale.x=scale;
    const x=fascia.image.getContext('2d');
    const g=x.createLinearGradient(0,0,0,288);
    for(const [t,c] of [[0,'#e5e5dc'],[.023,'#333e41'],[.067,enamel],[.74,enamel],[1,'#243137']])g.addColorStop(t,c);
    rect(x,0,0,1792,288,g);
    if(family==='t700'||family==='emu800'||ui.intercity||ui.loco){
      // Rolled sill and inset equipment plates, lit by the cab shader.
      for(let i=0;i<4;i++){
        const u=48+i*427;
        const bevel=x.createLinearGradient(u,0,u+421,53);
        for(const [at,col] of [[0,'#14191d'],[.013,'#677077'],[.2,pairedRight||ui.loco?enamel:'#343b40'],[.84,pairedRight?'#45403d':'#454c50'],[1,'#161d22']])bevel.addColorStop(at,col);
        rect(x,u,17,421,248,bevel);
        rect(x,u+3,19,415,2,'#9ba2a4');rect(x,u+4,260,412,3,'#1d242c');
      }
      for(let i=0;i<14500;i++)rect(x,rnd(i)*1792,rnd(i+37)*288,1,1,i%2?'#ffffff20':'#00000028');
    }
    if(steam)for(let i=0;i<155;i++)rect(x,rnd(i)*1550,rnd(i+23)*282,238,1,'#120d0766');
    const sections=types.length;
    // Vent slots below the screens and countersunk, slotted fasteners.
    for(let i=0;i<sections;i++){
      const center=896+(i-(sections-1)/2)*(sections===3?548:421);
      for(let j=-9;j<=9;j++){
        const left=center+j*15;
        rect(x,left,274,10,5,'#ebfaff57');rect(x,left,273,10,4,'#101717c9');
      }
    }
    for(let i=0;i<=sections;i++){
      const u=41+1710*i/sections;
      rect(x,u,15,3,260,'#121a1d88');rect(x,u+3,15,2,260,'#fdfdfd3f');
      for(const y of [29,258]){
        x.save();x.translate(u-13,y);
        dot(x,0,1,9,'#17181a');dot(x,0,0,7,steam?'#efba72':'#b5bcbe');
        dot(x,0,1,5,steam?'#906435':'#66747b');
        x.rotate(.8*Math.sin(y+i*12));rect(x,-5,-1,10,2,'#1f2528');x.restore();
      }
    }
    fascia.needsUpdate=true;
    faces.forEach((face,i)=>{
      face.kind=types[i];face.key=null;
      face.unit.visible=!!face.kind;
      // On the EMU800 the driver reads the station display to the left of
      // ATP, and the pressure gauge to its right. Preserve texture identity
      // when switching to a different consist in replay.
      const slot=family==='emu800'?[2,1,0,3][i]:i;
      face.unit.position.x=(slot-(sections-1)/2)*(sections===3?.373:.36);
      face.unit.scale.setScalar(face.kind==='paper'?.94:1);
      face.unit.rotation.z=face.kind==='paper'?.025:0;
    });
    wings.forEach((wing,i)=>{
      wing.position.x=(i?1:-1)*(.74*scale+.185);wing.rotation.y=(i?-1:1)*(classic?.11:.28);
    });
    handles.forEach(({base,pivot,cap,rod},i)=>{
      base.visible=!i||dual;
      // Keep both handles clear of the left and right instruments at full travel.
      // The ball-ended brake is outboard of the horizontal traction grip.
      base.position.x=pairedRight?.962-i*.172:(i?1:-1)*(family==='t700'?.515:scale*.776);
      if(family==='t700')base.position.y=-.852;
      cap.visible=(classic||pairedRight)&&!i;rod.visible=!cap.visible;
      pivot.rotation.x=0;
    });
    group.name='driver-'+TRAIN.key;
    const model=({chu:'E200',ppush:'E1000',puyuma:'TEMU2000',taroko:'TEMU1000',t700:'700T'})[family]||TRAIN.key.toUpperCase();
    profile={key:TRAIN.key,family,dual,classic,steam,model};
  }
  function dial(c,value,ivory,pressure,limit){
    const scale=S.express&&!pressure?expressScale(limit):null;
    const hsr=profile.family==='t700';
    const max=pressure?(hsr?500:600):scale?.max??gaugeMax;
    const ticks=scale?5*max/scale.major:pressure?max/20:max===40?40:30;
    const x=scale||hsr?117:192,y=112;
    const emu=profile.family==='emu800';
    rect(c,0,0,384,224,profile.steam?'#2e2721':emu?'#151c20':'#263236');
    const light=profile.steam?'#ba945e':'#879596';
    const bg=ivory?(emu?'#ecebdf':'#f2e9cf'):'#0e171d',fg=ivory?'#2b3233':hsr?'#ffdf98':'#f7fcf9';
    const ring=c.createLinearGradient(x-26,y-108,x+26,y+108);
    for(const [u,color] of [[0,'#faf2d5'],[.18,light],[.63,'#31393c'],[.95,light],[1,'#596163']])ring.addColorStop(u,color);
    dot(c,x,y,111,'#080e10');dot(c,x,y,107,ring);dot(c,x,y,102,'#14191b');dot(c,x,y,100,bg);
    if(hsr){
      const glow=c.createRadialGradient(x,y+78,3,x,y+78,131);
      glow.addColorStop(0,'#cf6e204a');glow.addColorStop(1,'#b5633100');
      dot(c,x,y,99,glow);
      c.strokeStyle='#b78043';c.lineWidth=2;
      c.beginPath();c.arc(x,y,98,.75*Math.PI,2.25*Math.PI);c.stroke();
    }
    const inset=c.createRadialGradient(x,y+8,65,x,y+8,109);
    inset.addColorStop(0,'#00000000');inset.addColorStop(1,'#00000085');
    dot(c,x,y,100,inset);
    for(let i=0;i<=ticks;i++){
      const a=Math.PI*(.75+1.5*i/ticks),u=Math.cos(a),v=Math.sin(a);
      c.strokeStyle=fg;c.lineWidth=i%5?1.6:3;c.beginPath();c.moveTo(x+95*u,y+95*v);
      c.lineTo(x+(i%5?87:81)*u,y+(i%5?87:81)*v);c.stroke();
      if(!(i%5))label(c,scale?max*i/ticks/1000:Math.round(max*i/ticks),x+68*u,y+68*v,hsr?19:17,fg,35);
    }
    if(scale){
      const a=dialAngle(limit,max);
      dot(c,x+92*Math.cos(a),y+92*Math.sin(a),5,'#ef6942');
    }
    const angle=dialAngle(pressure?value:S.v*3.6,max);
    drawInstrumentNeedle(c,x,y,angle,94,ivory?'#a22016':hsr?'#f5fcff':'#ffb448',ivory);
    if(scale){
      label(c,'×1000',x,181,20,fg,85);
      label(c,value,304,102,51,'#fff4da',145);
      label(c,'km/h',304,156,23,light,95);
    }else{
      label(c,value,x,148,hsr?30:33,fg,75);
      label(c,pressure?(emu?'kPa':'BC kPa'):'km/h',x,182,pressure?22:19,fg,94);
    }
    if(!hsr)for(const u of [20,364])for(const v of [20,204])dot(c,u,v,5,light);
  }
  const signal=PROTECTION;
  // GE has a row of dark dials and a separate bank of telltales (TTSB,
  // fig. 1.5-7, E400). The simulator models one BC pressure, no reservoir
  // pressure or motor current. LOAD is net game tractive effort as a percent.
  function locoDial(c,x,r,value,max,unit,ink,step){
    const y=112,pp=profile.family==='ppush';
    const rim=c.createLinearGradient(x-42,y-r,x+42,y+r);
    for(const [at,col] of [[0,'#b8b8ab'],[.24,'#3f4242'],[.68,'#111516'],[.95,'#adaea1'],[1,'#353739']])rim.addColorStop(at,col);
    dot(c,x,y,r,'#080a0a');dot(c,x,y,r-2,rim);dot(c,x,y,r-7,'#090b0d');
    const glass=c.createRadialGradient(x-7,y-15,10,x,y,r-8);
    glass.addColorStop(0,pp?'#252938':'#2e2e29');glass.addColorStop(.8,pp?'#181b22':'#191b1b');
    glass.addColorStop(1,'#050607');dot(c,x,y,r-9,glass);
    // Leave a clear lower sector for the numeric readout even at full
    // deflection. Four intervals per 20 give a 5 km/h speed division.
    const angle=v=>Math.PI*(5/6+4/3*clamp(v/max,0,1));
    const divisions=step===20?4:5,ticks=Math.round(divisions*max/step);
    const scale=unit==='km/h'&&S.express?1000:1;
    const fg=pp?'#e2edf8':'#f8eed3';
    if(pp){
      c.strokeStyle='#616673';c.lineWidth=11;
      c.beginPath();c.arc(x,y,r-17,angle(0),angle(max));c.stroke();
    }
    for(let i=0;i<=ticks;i++){
      const a=angle(i*max/ticks),nx=Math.cos(a),ny=Math.sin(a);
      const minor=i%divisions,line=minor?5:11;
      c.strokeStyle=fg;c.lineWidth=minor?1.6:3;
      c.beginPath();c.moveTo(x+(r-12)*nx,y+(r-12)*ny);
      c.lineTo(x+(r-12-line)*nx,y+(r-12-line)*ny);c.stroke();
      if(!minor)label(c,i/divisions*step/scale,x+(r-34)*nx,y+(r-34)*ny,16,fg,31);
    }
    // Keep the value below the hub, away from the sweep of the needle.
    drawInstrumentNeedle(c,x,y,angle(value),r-13,ink);
    const width=scale===1?61:95;
    rect(c,x-width/2,y+24,width,31,'#686c66');rect(c,x-width/2,y+23,width,31,'#0a0d0e');
    label(c,Math.round(value),x,y+38,28,fg,width-5);
    label(c,scale===1?unit:'×1000 km/h',x,y+65,16,fg,r-10);
    c.beginPath();c.arc(x,y,r-10,3.46,5.84);c.lineWidth=4;c.strokeStyle='#e9f6ff29';c.stroke();
  }
  function locoPair(c,bc,load){
    const pp=profile.family==='ppush';
    rect(c,0,0,384,224,pp?'#222630':'#252522');
    locoDial(c,96,92,load,100,'LOAD %',pp?'#ffca65':'#fff2c4',20);
    locoDial(c,288,92,bc,600,'BC kPa','#ff7859',100);
    for(const x of [10,192,374])for(const y of [11,213]){
      dot(c,x,y,5,'#82847f');rect(c,x-4,y-1,8,2,'#151b1c');
    }
  }
  function geSpeed(c,limit,n,alert,bc){
    rect(c,0,0,384,224,'#252522');
    const scale=S.express?expressScale(limit):null;
    locoDial(c,112,106,S.v*3.6,scale?.max??120,'km/h',alert?'#ff714d':'#fff3d2',scale?.major??20);
    rect(c,224,9,154,206,'#0a0c0c');
    const states=[['ATP',alert,'#ff6d48'],[L('關妥','DOOR','戸閉'),!S.doors,'#81e5ac'],
      ['BC',bc>0,'#ffcc47'],['P',n>0,'#8eccf6'],['EB',n<-8,'#ff6d48'],['N',n===0,'#ece8cf']];
    states.forEach(([name,on,color],i)=>{
      const x=230+73*(i%2),y=14+56*Math.floor(i/2);
      const lens=c.createLinearGradient(x,y,x,y+49);
      lens.addColorStop(0,color+(on?'d9':'66'));lens.addColorStop(.12,on?color:color+'40');
      lens.addColorStop(1,color+(on?'aa':'22'));
      rect(c,x,y,69,50,lens);rect(c,x+3,y+2,63,2,'#fff9dc47');
      rect(c,x+1,y+46,68,4,'#06060168');
      label(c,name,x+34,y+25,22,on?'#151916':'#b1ae9f',60);
    });
    label(c,'E200',302,197,23,'#e5e0c9',122);
  }
  // E1033, Hualien: black monitor, speed repeater, cream emergency unit,
  // blue radio and the red/yellow pushbuttons. Screen contents use game
  // states shared by the consist, not fictitious per-unit diagnostics.
  function ppMonitor(c,clock,next,ts,bc,alert){
    const text='#d6f4dc',amber='#ffd483',status=S.doors?amber:'#84e9b4';
    const count=ROUTE.cars-2;
    rect(c,0,0,384,224,'#111619');
    rect(c,5,5,374,214,'#102629');
    rect(c,9,9,366,39,'#254742');
    label(c,'E1000',18,29,27,text,100,'left');
    label(c,'TCMS',162,29,21,'#b7d9d0',64);
    label(c,clock,367,29,26,text,154,'right');
    for(const dir of [1,-1]){
      c.save();c.translate(dir===1?15:369,59);c.scale(dir,1);
      c.beginPath();c.moveTo(0,30);c.lineTo(9,4);c.lineTo(16,0);c.lineTo(44,0);
      c.lineTo(44,35);c.lineTo(0,35);c.closePath();c.fillStyle=text;c.fill();
      rect(c,14,6,14,10,'#16302d');rect(c,6,20,38,8,'#f79d50');c.restore();
    }
    for(let i=0;i<count;i++){
      const w=260/count,x=62+i*w;
      rect(c,x,59,w-3,35,text);rect(c,x+2,66,w-7,10,'#193431');
      rect(c,x,79,w-3,8,'#f79d50');rect(c,x,99,w-3,7,status);
    }
    label(c,next,16,136,36,text,190,'left');
    label(c,ts,368,136,30,amber,152,'right');
    rect(c,9,165,366,51,'#1b3736');
    label(c,S.doors?L('開門','OPEN','開扉'):L('關妥','CLOSED','戸閉'),18,191,27,status,99,'left');
    label(c,'ATP',175,191,26,alert?'#ff794d':text,54);
    label(c,'BC '+bc,367,191,27,text,130,'right');
  }
  function ppRadio(c,speed,alert,bc){
    rect(c,0,0,384,224,'#252831');
    c.save();c.translate(38,8);c.scale(.84,.9);securityBox(c,0,0);c.restore();
    rect(c,11,94,211,105,'#959da3');rect(c,17,99,199,95,'#477398');
    rect(c,36,117,77,44,'#1e3d40');rect(c,39,120,71,38,'#48635d');
    for(let j=0;j<4;j++)for(let k=0;k<4;k++){
      const x=130+k*23,y=111+j*23;
      dot(c,x,y+2,9,'#172936');dot(c,x,y,8,k===3?j===3?'#c45951':'#ca9252':'#ccd4d9');
      if(k<3)label(c,j<3?1+j*3+k:['*',0,'#'][k],x,y+1,11,'#1f3546',12);
    }
    for(let y=125;y<156;y+=5)rect(c,40,y,69,2,'#152e2338');
    for(let i=0;i<5;i++)dot(c,28+19*i,179,6,['#b5684c','#95c9b3','#d7d8d5','#deb768','#adb5b5'][i]);
    rect(c,231,6,147,102,'#121416');rect(c,237,12,135,64,'#273027');
    label(c,String(speed).padStart(3,'0'),304,45,53,alert?'#ff8965':'#dbef9c',122);
    label(c,'km/h',304,93,19,'#e5e5dc',88);
    for(const [x,text,on,color] of [[267,'ATP',alert,'#f23d21'],[345,'BC',bc>0,'#f7b833']]){
      cabLamp(c,x,152,color,on);rect(c,x-27,185,54,25,'#c7bc9b');
      label(c,text,x,198,17,'#272626',48);
    }
  }
  // TEMU1000: https://blair-train.blogspot.com/2010/02/temu1000.html (駕駛室)
  // TEMU2000: https://www.ey.gov.tw/File/D3299606CDAAF732?A=C#page=61
  // EMU3000: https://tip.railway.gov.tw/tra-tip-web/tip/file/a98d26ac-a185-4ff4-a63d-99a9c0eb813b#page=72
  // Modelled indications are game data. No radio channel or independent
  // main-reservoir pressure is inferred from photographs.
  function cabLamp(c,x,y,paint,on){
    dot(c,x,y,17,'#15171b');dot(c,x,y-1,15,'#babbb2');dot(c,x,y-1,13,'#202124');
    const glass=c.createRadialGradient(x-2,y-5,1,x,y,13);
    glass.addColorStop(0,on?'#fffbd0':paint+'7a');
    glass.addColorStop(.66,on?paint:paint+'3b');glass.addColorStop(1,'#08090a45');
    dot(c,x,y-1,11,glass);
    if(on){
      const pool=c.createRadialGradient(x,y,8,x,y,29);
      pool.addColorStop(0,paint+'65');pool.addColorStop(1,paint+'00');
      dot(c,x,y,29,pool);
    }
  }
  function securityBox(c,x,y){
    rect(c,x-4,y-4,212,95,'#1a1c1d');
    rect(c,x,y,204,87,'#dfc88c');
    rect(c,x+12,y+7,72,20,'#313332');
    rect(c,x+32,y+31,56,51,'#932e24');
    dot(c,x+60,y+55,21,'#e1b765');dot(c,x+60,y+55,11,'#9e372f');
    for(let j=0;j<5;j++)for(let k=0;k<6;k++)dot(c,x+109+k*7,y+22+j*7,2.2,'#4d4639');
    for(const u of [119,165]){
      dot(c,x+u,y+69,11,'#897755');dot(c,x+u,y+68,9,'#1c1a1a');
      rect(c,x+u-1,y+60,2,5,'#e6dfc8');
    }
    for(const u of [7,197])for(const v of [7,80])dot(c,x+u,y+v,2.6,'#695b45');
  }
  function radio(c,speed,alert){
    const old=profile.family==='taroko';
    rect(c,0,0,384,224,old?'#454143':'#46413e');
    if(old){
      c.save();c.translate(9,208);c.rotate(-Math.PI/2);c.scale(.81,.83);securityBox(c,0,0);c.restore();
      rect(c,97,7,218,88,'#212324');
      rect(c,110,14,191,43,'#121d1c');
      label(c,'TEMU1000',206,37,28,'#a6c874',177);
      for(let i=0;i<6;i++)dot(c,125+32*i,75,9,['#688f65','#638ca1','#c6c4b3','#bd9559','#c8c4b0','#99453f'][i]);
    }else securityBox(c,65,9);
    // Recessed, three-place seven-segment speed repeater, including leading zeroes.
    const a=old?97:56;
    rect(c,a,103,218,117,'#252427');rect(c,a+14,113,190,83,'#290f1b');
    const digits=String(speed).padStart(3,'0');
    if(digits.length>3)label(c,digits,a+109,155,53,'#ff9192',181);
    else for(let j=0;j<3;j++){
      const mask=[63,6,91,79,102,109,125,7,127,111][Number(digits[j])];
      const x=a+31+57*j;
      for(const [k,[u,v,w,h]] of [[5,0,30,6],[35,5,6,25],[35,36,6,25],[5,60,30,6],[0,36,6,25],[0,5,6,25],[5,30,30,6]].entries()){
        if(mask&(1<<k))rect(c,x+u-2,120+v,w+4,h+4,'#ff2c4f6e');
        rect(c,x+u,122+v,w,h,mask&(1<<k)?'#ff9da4':'#58202a');
      }
    }
    label(c,'km/h',a+109,208,18,'#c8908d',71);
    cabLamp(c,351,42,'#4ef093',!S.doors);
    cabLamp(c,351,112,'#ff4728',alert);
    cabLamp(c,351,182,'#ffc645',S.doors);
  }
  function limitedBrake(c,bc,alert){
    dial(c,bc,true,true);
    const modern=profile.family==='emu3000';
    for(const x of [0,309])rect(c,x,0,75,224,modern?'#20252b':'#423f3f');
    for(const [y,txt,col,on] of [[45,L('關妥','CLOSE','戸閉'),'#36f186',!S.doors],
        [119,'ATP','#fb4033',alert],[192,'BC','#ffbd39',bc>0]]){
      label(c,txt,38,y-25,17,'#ecede6',67);cabLamp(c,38,y+5,col,on);
    }
    for(const y of [15,208])dot(c,347,y,5,'#92968e');
    for(let i=0;i<14;i++)rect(c,330,46+10*i,34,5,'#141417');
  }
  function limitedStatus(c,clock,next,ts,bc,alert){
    const count=Math.max(1,ROUTE.cars||1),open=S.doors;
    const header=profile.family==='taroko'?'#285455':profile.family==='puyuma'?'#324679':'#2f424d';
    rect(c,0,0,384,224,'#0f1b27');rect(c,0,0,384,40,header);
    label(c,profile.model,13,20,24,'#f1f3ec',138,'left');
    label(c,'TCMS',189,20,17,'#c5d5e9',58);
    label(c,clock,371,20,26,'#f1f3ec',170,'right');
    for(let i=0;i<count;i++){
      const w=358/count,x=13+i*w;
      rect(c,x,54,w-3,34,'#acb7bd');rect(c,x+2,57,w-7,26,'#24394e');
      label(c,i+1,x+(w-3)/2,71,18,'#eef4f8',w-9);
      rect(c,x,92,w-3,7,open?'#ffc25e':'#74e4af');
    }
    label(c,next,10,132,37,'#ffffff',190,'left');
    label(c,ts,371,132,30,'#ffdd88',162,'right');
    rect(c,0,164,384,60,'#203447');
    label(c,open?L('開門','OPEN','開扉'):L('關妥','CLOSED','戸閉'),14,194,28,open?'#ffc25e':'#74e4af',98,'left');
    label(c,'ATP',179,194,26,alert?'#ff7a5a':'#cedde1',62);
    label(c,'BC '+bc,367,194,27,'#a9edff',125,'right');
  }

  // EMU800 desk references: Commons TRA_EMU800_Chauffeur_Room_20150101.jpg
  // and TTSB's Sankuaicuo report, figs. 1.9-2 and 1.9-9. The single BC dial,
  // station distance and indicators use only values modelled in the game.
  function emuATP(c,speed,n,limit,alert,position,distance){
    const fg='#fafbf5',amber='#ffdd75',warning='#ff6b4c';
    rect(c,0,0,384,224,'#161f2c');
    const u=108,v=86;
    const arc=(rad,a,b,w,color)=>{
      c.beginPath();c.arc(u,v,rad,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke();
    };
    // The arc reads to 180, independent of the HUD strip's route scale.
    // The outer caret is the authorised speed, the inner one follows motion.
    const angle=k=>dialAngle(k,180);
    const a=angle(S.v*3.6),b=angle(limit);
    arc(70,angle(0),angle(180),12,'#526072');
    arc(70,angle(0),b,12,'#c5d0d6');
    if(alert&&a>b)arc(70,b,a,12,warning);
    for(let i=0;i<=18;i++){
      const t=angle(i*10);
      arc(i%3?73:70,t-.012,t+.012,i%3?6:12,'#161f2c');
    }
    c.save();c.translate(u,v);c.rotate(b);
    rect(c,61,-4,21,8,amber);c.restore();
    c.save();c.translate(u,v);c.rotate(a);
    c.fillStyle=alert?warning:fg;
    c.beginPath();c.moveTo(80,0);c.lineTo(50,-10);c.lineTo(50,10);c.closePath();c.fill();
    c.restore();
    label(c,speed,u,81,66,alert?warning:fg,103);
    label(c,'km/h',u,126,20,'#cdd8de',64);
    rect(c,207,13,159,128,'#0d1420');
    label(c,'ATP',248,36,23,'#d2deef',70);
    label(c,nLabel(n),326,36,26,n<0?amber:'#9cf2c6',68);
    label(c,limit,286,96,61,alert?warning:amber,144);
    // A small linear repeater makes the delta legible at phone size.
    const target=17+speedPosition(limit,limit,gaugeMax);
    rect(c,17,154,350,9,'#435065');
    rect(c,17,154,position,9,alert?warning:'#64c9cb');
    rect(c,target-3,149,6,20,amber);
    drawSpeedPointer(c,17+position,148,18,fg);
    rect(c,0,175,384,49,'#263b55');
    const past=distance.startsWith('+');
    const targetName=ui.loco&&STATIONS[S.next]?stName(STATIONS[S.next]):L('距停車點','To stop','停止位置');
    label(c,past?L('超過停車點','Overshoot','行き過ぎ'):targetName,12,198,27,fg,174,'left');
    label(c,distance,369,198,30,past?warning:amber,167,'right');
  }
  function emuStation(c,next,station){
    // Keep the LED station name separate from the LCD train diagram.
    rect(c,0,0,384,224,'#1d2327');
    rect(c,8,9,368,93,'#050c0a');
    label(c,next,192,56,65,'#a2ff89',348);
    for(let i=15;i<100;i+=5)rect(c,9,i,366,1,'#091714ad');
    for(let i=15;i<375;i+=5)rect(c,i,10,1,91,'#07140c78');
    rect(c,8,110,368,106,'#101b26');
    const right=platformRight(station),open=S.doors;
    const state=open?L('開門','OPEN','開扉'):L('關妥','CLOSED','閉扉');
    const color=open?'#ffc646':'#87efab';
    label(c,'EMU800',17,133,24,'#e0e6ef',107,'left');
    label(c,station?platformName(station):'—',195,133,21,'#c4d3e0',125);
    label(c,state,367,133,22,color,96,'right');
    const count=Math.max(1,ROUTE.cars||1),w=354/count;
    for(let i=0;i<count;i++){
      const x=17+i*w;
      rect(c,x,159,w-4,37,'#536777');
      rect(c,x+2,161,w-8,33,'#213749');
      label(c,i+1,x+w*.5-2,178,24,'#edf5ed',w-9);
      rect(c,x,149,w-4,7,open&&!right?color:'#579778');
      rect(c,x,199,w-4,7,open&&right?color:'#579778');
    }
  }
  function emuBank(c,clock,arrival,bc,alert){
    const face=c.createLinearGradient(0,0,0,224);
    for(const [t,col] of [[0,'#60686d'],[.025,'#323b44'],[.55,'#222c30'],[1,'#11171c']])face.addColorStop(t,col);
    rect(c,0,0,384,224,face);
    for(const [y,title,time,color] of [[12,L('現在','TIME','現在'),clock,'#ffbe78'],
        [62,L('到站','ARR','到着'),arrival,'#e1e8e8']]){
      rect(c,15,y,354,45,'#0c1216');
      label(c,title,69,y+23,23,'#cdd6dc',87);
      label(c,time,348,y+23,39,color,218,'right');
    }
    // Moulded lenses. The door contact is independent of departure authority.
    const lamps=[
      [L('門關妥','DOOR','戸閉'),!S.doors,'#40ed91','#c3ffe2'],
      [L('煞車','BRAKE','ブレーキ'),bc>0,'#ffbb37','#fff3b2'],
      ['ATP',alert,'#ff4939','#ffd1bc']
    ];
    for(const [i,[name,lit,color,core]] of lamps.entries()){
      const x=lampCenters[i],y=177;
      label(c,name,x,130,22,'#e1e5e5',99);
      dot(c,x,y+2,32,'#0a0d0e');dot(c,x,y-1,30,'#647177');dot(c,x,y,28,'#0a1013');
      const glass=c.createRadialGradient(x-3,y-6,1,x,y,25);
      glass.addColorStop(0,lit?core:color+'6b');
      glass.addColorStop(.63,lit?color:color+'38');
      glass.addColorStop(1,lit?color+'70':'#15181c');
      dot(c,x,y,24,glass);
      c.strokeStyle='#ffffff77';c.lineWidth=3;c.beginPath();c.arc(x,y,20,3.72,5.08);c.stroke();
      if(lit){
        const halo=c.createRadialGradient(x,y,18,x,y,48);
        halo.addColorStop(0,color+'4a');halo.addColorStop(1,color+'00');
        dot(c,x,y,48,halo);
      }
    }
  }
  function updateFace(face,speed,bc,n,limit,alert,station,clock,notice){
    let kind=face.kind;
    if(window.HACK&&face===faces[1])kind='hack';
    if(!kind)return;
    const next=station?stName(station):'—',dist=station?Math.max(0,Math.round(station.pos-S.pos)):0;
    const ts=station?fmtClock(BASE_CLOCK+station.arr):'—';
    const note=kind==='atp'||(profile.key==='emu500' && kind==='snd')?notice:'';
    const hsr=profile.family==='t700';
    const emu=profile.family==='emu800';
    // Approaching the stop marker, do not show "0 m" nine metres early.
    const precise=(emu||ui.intercity||ui.loco)&&kind==='atp'&&!S.express;
    const remaining=precise&&station?station.pos-S.pos:null;
    const distance=remaining===null||remaining< -15?'—':remaining>=100?Math.round(remaining)+' m':
      (remaining<0?'+':'')+Math.abs(remaining).toFixed(1)+' m';
    const analog=kind==='dial'||kind==='ivory';
    const load=kind==='locoPair'?Math.round(200*clamp(S.curF/TRAIN.acc,0,1))/2:0;
    const position=analog||kind==='atp'||kind==='bar'||kind==='geSpeed'
      ?speedPosition(S.v*3.6,limit,kind==='bar'?350:gaugeMax):0;
    const km=hsr&&kind==='bar'?(S.pos/1000).toFixed(1):'';
    const toStop=hsr&&kind==='route'?thsrInstruments.distance(station):'';
    const key=kind+'|'+note+'|'+(emu&&kind==='snd'?[S.next,S.doors].join('/'):
      emu&&kind==='cars'?[clock,ts,S.doors,bc>0,alert].join('/'):
      ui.intercity&&kind==='pressure'?[bc,S.doors,alert].join('/'):
      kind==='tcms'||kind==='ppMonitor'?[S.next,clock,ts,S.doors,bc,alert].join('/'):
      emu&&kind==='pressure'?bc:
      precise?[speed,n,limit,alert,S.next,distance].join('/'):
      hsr&&kind==='pressure'?[bc,speed,limit,alert].join('/'):
      hsr&&kind==='bar'?[speed,n,limit,alert,km].join('/'):
      hsr&&kind==='route'?[clock,S.next,S.doors,toStop,S.phase].join('/'):
      hsr&&kind==='cars'?[S.doors,alert,bc,thsrInstruments.statusKey()].join('/'):
      kind==='pressure'?[bc,n,S.doors,alert].join('/'):analog?speed+'/'+(S.express?limit:0):
      kind==='bar'||kind==='atp'?[speed,n,limit,alert,Math.floor(dist/10)].join('/') :
      kind==='locoPair'?bc+'/'+load:
      kind==='geSpeed'?[speed,n,limit,alert,S.doors,bc>0].join('/'):
      kind==='ppRadio'?[speed,alert,bc>0].join('/'):
      kind==='radio'?[speed,S.doors,alert].join('/'):
      kind==='cars'||kind==='switches'?[S.doors,alert,n,bc].join('/') :
      kind==='paper'||kind==='timetable'?[S.next,ts].join('/'):[clock,S.next,n,limit,alert,S.doors,Math.floor(dist/10)].join('/'));
    if(key===face.key&&position===face.position)return;
    face.key=key;face.position=position;
    const c=face.ctx;
    c.save();
    const dark='#07141c',white='#f0f7f2',aqua='#77dfed',amber='#ffd174',green='#86edab';
    rect(c,0,0,384,224,dark);
    const alarm=alert?'#ff6d4b':green;
    if(kind==='hack')drawHackMon(c,384,224);
    else if(precise)emuATP(c,speed,n,limit,alert,position,distance);
    else if(emu&&kind==='snd')emuStation(c,next,station);
    else if(emu&&kind==='cars')emuBank(c,clock,ts,bc,alert);
    else if(emu&&kind==='pressure'){
      dial(c,bc,true,true);
      label(c,'BC',44,110,32,'#d5dadd',62);
      for(const x of [322,352]){
        for(let i=0;i<9;i++)rect(c,x-6,70+i*10,17,5,'#060a0e');
      }
    }
    else if(hsr&&kind==='pressure'){
      dial(c,bc,false,true);
      rect(c,239,7,138,210,'#121b20');
      for(const [y,title,value,color] of [[9,'ATC',limit,alarm],[113,'SPEED',speed,alert?alarm:amber]]){
        label(c,title,308,y+18,21,white);
        rect(c,246,y+34,124,61,'#050d10');
        label(c,value,308,y+66,Math.min(50,204/String(value).length),color,116);
      }
    }
    else if(hsr&&kind==='bar')thsrInstruments.speed(c,speed,limit,nLabel(n),alert,km,350,position);
    else if(hsr&&kind==='route')thsrInstruments.route(c,station,clock,toStop);
    else if(hsr&&kind==='cars')thsrInstruments.status(c,profile.model,bc,alert);
    else if(kind==='locoPair')locoPair(c,bc,load);
    else if(kind==='geSpeed')geSpeed(c,limit,n,alert,bc);
    else if(kind==='ppMonitor')ppMonitor(c,clock,next,ts,bc,alert);
    else if(kind==='ppRadio')ppRadio(c,speed,alert,bc);
    else if(kind==='radio')radio(c,speed,alert);
    else if(ui.intercity&&kind==='pressure')limitedBrake(c,bc,alert);
    else if(kind==='tcms')limitedStatus(c,clock,next,ts,bc,alert);
    else if(kind==='pressure'){
      dial(c,bc,true,true);
      // Keep the notch on traditional desks. On ATP-equipped desks it
      // already appears beside the speed, so identify the brake gauge here.
      if(faces.some(f=>f.kind==='atp'))label(c,'BC',44,108,39,white,64);
      else label(c,nLabel(n),44,108,33,amber,64);
      label(c,'DOOR',342,69,17,white,65);
      dot(c,342,100,12,S.doors?'#6dff84':'#1a4730');
      dot(c,342,141,12,alert?'#f45743':'#562b25');
    }
    else if(analog)dial(c,speed,kind==='ivory',false,limit);
    else if(kind==='bar'||kind==='atp'){
      const fast=kind==='bar';
      rect(c,0,0,384,55,fast?'#1c2c47':'#132c39');
      label(c,signal,52,27,signal.length>3?23:29,aqua,85);
      label(c,limit,172,27,44,alarm,155);
      label(c,nLabel(n),323,27,39,n<0?amber:green);
      if(fast){
        const scale=S.express?expressScale(limit):null;
        const top=scale?.max??350,ticks=scale?5*top/scale.major:35;
        rect(c,19,84,346,19,'#303c50');
        rect(c,19,84,346*position/350,19,white);
        for(let i=0;i<=ticks;i++)rect(c,19+i*346/ticks,69,2,i%5?6:13,'#c2d7df');
        rect(c,19+346*clamp(limit/top,0,1),66,4,45,amber);
        drawSpeedPointer(c,19+346*position/350,82,23,white);
      }else{
        // Velocity strip above the station row. The limit stays fixed
        // while the bright cursor moves with the train, even under power.
        const target=17+speedPosition(limit,limit,gaugeMax);
        rect(c,17,147,350,15,'#253b46');
        rect(c,17,147,position,15,alert?'#ff6d4b':'#28b1bf');
        for(let i=0;i<=12;i++)rect(c,17+350*i/12,147,2,i%3?4:8,'#c8dadf');
        rect(c,target-3,142,6,23,amber);
        drawSpeedPointer(c,17+position,144,20,white);
        // Retain a separate limit marker when the speed pointer meets it.
        c.fillStyle=amber;c.beginPath();c.moveTo(target,161);
        c.lineTo(target+9,172);c.lineTo(target-9,172);c.fill();
      }
      label(c,speed,147,fast?155:103,fast?87:92,white,229);
      label(c,'km/h',309,fast?170:120,30,'#afc4cf');
      if(!fast){
        rect(c,0,175,384,49,'#17404a');
        label(c,next,12,198,29,white,189,'left');label(c,10*Math.floor(dist/10)+' m',369,198,28,amber,159,'right');
      }
    }else if(kind==='paper'||kind==='timetable'){
      const paper=kind==='paper';
      rect(c,0,0,384,224,paper?'#efe8d5':'#1c2933');
      rect(c,0,0,384,48,paper?'#776f5e':'#425267');
      label(c,profile.model,15,23,29,white,194,'left');
      label(c,L('時刻表','Timetable','時刻表'),368,23,26,white,150,'right');
      const start=Math.max(0,Math.min(STATIONS.length-4,S.next-1));
      for(let i=0;i<4;i++){
        const j=start+i,st=STATIONS[j];if(!st)continue;
        const y=66+43*i;
        if(j===S.next)rect(c,0,y-19,384,40,paper?'#e7c38d':'#356478');
        const col=paper?'#2c3735':white;
        label(c,stName(st),14,y,26,col,200,'left');
        label(c,fmtClock(BASE_CLOCK+(j?st.arr:0)),368,y,25,col,150,'right');
      }
      if(profile.family==='chu'){
        // Ruled run sheet and a spring clip over the top margin.
        const paperLight=c.createLinearGradient(0,0,384,130);
        for(const [at,tint] of [[0,'#62482755'],[.46,'#fffde71b'],[.53,'#755d421f'],[1,'#27231222']])paperLight.addColorStop(at,tint);
        rect(c,0,0,384,224,paperLight);rect(c,216,48,2,176,'#69453566');
        for(let i=0;i<4;i++)rect(c,0,86+43*i,384,2,'#69453566');
        rect(c,0,47+43*(S.next-start),7,40,'#a3321e');
        const clip=c.createLinearGradient(0,0,0,29);
        for(const [at,col] of [[0,'#101514'],[.31,'#adb3ac'],[.58,'#464b48'],[.87,'#e3e6d8'],[1,'#5c5e5e']])clip.addColorStop(at,col);
        rect(c,140,0,107,36,'#291c1266');rect(c,139,0,105,29,clip);
        for(const x of [153,230])dot(c,x,12,5,'#343733');
      }
    }else if(kind==='cars'||kind==='switches'){
      const legacy=kind==='switches',count=Math.max(1,ROUTE.cars||1);
      rect(c,0,0,384,224,legacy?'#394448':dark);
      label(c,TRAIN.key==='e235'?'INTEROS':profile.model,16,25,29,white,220,'left');
      label(c,nLabel(n),367,26,36,n<0?amber:aqua,78,'right');
      if(!legacy)for(let i=0;i<count;i++){
        const w=351/count,u=17+w*i;
        rect(c,u,63,w-4,39,'#c5d1d1');rect(c,u+2,66,w-8,18,alert?'#d5574c':'#2a4e61');
        rect(c,u,108,w-4,8,S.doors?amber:green);
      }
      for(let i=0;i<3;i++){
        const u=71+119*i;
        rect(c,u-51,legacy?60:134,102,legacy?133:78,'#263338');
        label(c,['DOOR',signal,'BC'][i],u,legacy?87:154,23,'#b4c2c5');
        if(i===2)label(c,bc,u,legacy?145:190,32,aqua);
        else dot(c,u,legacy?146:190,legacy?22:12,i?alert?'#ff5643':'#562d29':S.doors?'#69ff84':'#2b5143');
      }
    }else{
      const snd=kind==='snd';
      rect(c,0,0,384,51,snd?'#122922':LINE_COLOR[ROUTE.key]||'#324d5c');
      label(c,profile.model,12,26,27,white,165,'left');
      label(c,clock,372,26,30,white,180,'right');
      label(c,next,192,104,55,snd?'#77ff86':white,355);
      if(snd)for(let i=55;i<143;i+=5)rect(c,0,i,384,1,'#060709b5');
      rect(c,0,158,384,66,'#172537');
      label(c,nLabel(n),52,191,38,amber,85);
      label(c,CAB_SIGNAL?signal+' '+limit:ts,361,191,36,alarm,235,'right');
    }
    if(note){
      rect(c,0,175,384,49,'#13343b');
      label(c,note,192,199,33,amber,365);
    }
    c.restore();
    face.texture.needsUpdate=true;
  }
  const ui={group,monKey:'',mcPivot:handles[0].pivot};
  ui.update=(dt,viewFactor=1)=>{
    if(profile?.key!==TRAIN.key)switchDesk();
    // Anchor the lower edge to the sill without changing the monitor aspect.
    // A low panel seen through a wide vertical FOV needs less tilt: otherwise
    // perspective alone stretches its dials, even with equal X/Y scales.
    // In a short landscape window leave the lower border clear for attribution.
    const lift=clamp((210-H)/80,0,1)*.028;
    group.position.y=.324-.4*(viewFactor-1)+lift;
    panel.rotation.x=-.225/(viewFactor*viewFactor);
    const inset=clamp((2.45-cam.aspect)/.45,0,1);
    for(const {base} of handles)base.position.z=profile.family==='t700'?-1.02-.084*inset:-.993-.15*inset;
    const n=S.phase==='run'?S.notch:-8,limit=currentLimit(),speed=Math.round(S.v*3.6);
    const bc=brakePressure(),alert=S.atpOver||S.atpSig||S.spad||(profile.family==='t700'?S.v*3.6:speed)>limit+1;
    const station=STATIONS[S.next],clock=fmtClock(BASE_CLOCK+(S.t||0));
    const notice=alert?'':traLimitNotice(limit);
    for(const face of faces)updateFace(face,speed,bc,n,limit,alert,station,clock,notice);
    for(const [i,{pivot}] of handles.entries()){
      const angle=profile.dual?i?-.38+Math.max(0,n)*.167:-.42+Math.max(0,-n)*.105:
        n>0?-.13*n:-.077*n;
      pivot.rotation.x+=(angle-pivot.rotation.x)*Math.min(1,dt*12);
    }
    ui.speed=speed;ui.bc=bc;
  };
  return lightCabDesk(T,ui);
}
