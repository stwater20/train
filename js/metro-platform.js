/* 以車站中心線為基準。月台面上所有尺寸以公尺計，s 隨行車方向增加。 */
'use strict';
const platformPalettes={
  // 牆磚、主色、鋼構、木材
  river:   [0xc8e2df,0x237d89,0x30505b,0xb17043],
  park:    [0xe1e3cd,0x547c58,0x344d46,0x975933],
  market:  [0xf1dbc1,0xb84c32,0x503c3a,0xb57242],
  heritage:[0xf0d7b8,0x964331,0x523936,0x884b2d],
  flight:  [0xc9daec,0x5558a0,0x2d405c,0xba8b60],
  rail:    [0xd4e0e4,0x267398,0x314151,0x98613c],
  city:    [0xd7d8d6,0x586e80,0x2b3d48,0xa56940]
};
// 英文路網的別名是中文，日文路網本身已使用原站名，別名反而是英文。
function metroSceneName(st){
  return LANG==='en'?(METRO.aliases?.[st.name]||st.name):st.name;
}
function metroArchitecture(st,i){
  const style=stationDesign(st,i), {theme,seed}=style;
  const light=['k','v'].includes(ROUTE.metro);
  // 主題呈現在建材和結構上，線色留給導視。
  const design={
    '七張':'timber','小碧潭':'wing','台北車站':'vault','板橋':'vault',
    '東門':'timber','龍山寺':'timber','中山':'gallery','淡水':'gable',
    '大安森林公園':'garden','動物園':'garden','劍南路':'wing','大湖公園':'wing',
    '新北投':'gable','松山機場':'vault','機場第一航廈':'vault','機場第二航廈':'gallery',
    '淡水漁人碼頭':'sail','陽光運動公園':'sail'
  }[metroSceneName(st)];
  const options=st.underground?['vault','timber','gallery','arcade']:light?['sail','garden','wing']:['gable','garden','wing','gallery'];
  const form=design||options[seed%options.length];
  const palette=platformPalettes[theme];
  return {...style,form,light,palette,bay:[11.4,12,12.8,13.4][(seed>>4)&3],
    height:(st.underground?3.85:light?3.05:3.55)+((seed>>7)%4)*.12};
}

function metroPlatforms({T,scene,ribbon,inst,M,tex,prints,FONT}){
  const metal=[],lit=[],leaves=[],round=[],shadows=[],pools=[],risers=[];
  const ink=0x243440, steel=0xaab8ba;
  const palette=new Map();
  function color(c){
    if(!palette.has(c)) palette.set(c,new T.Color(c).convertSRGBToLinear());
    return palette.get(c);
  }
  function boxTo(list,s,lat,h,sx,sy,sz,c,az=0,ry=0,ax=0){
    list.push({s,lat,h,sx,sy,sz,c:color(c),az,ry,ax});
  }
  const box=(...args)=>boxTo(metal,...args), led=(...args)=>boxTo(lit,...args);
  const material=map=>new T.MeshBasicMaterial({map,toneMapped:false});
  // 合併同材質的零件，烘進環境遮蔽。夜間不依賴日光照亮地下車站。
  const solid=new T.BoxGeometry(1,1,1);
  const vertex=[];
  for(let i=0;i<solid.attributes.position.count;i++){
    const n=solid.attributes.normal, y=solid.attributes.position.getY(i);
    const light=.77+n.getY(i)*.22+n.getZ(i)*.11+n.getX(i)*.05+y*.27;
    vertex.push(light,light,light);
  }
  solid.setAttribute('color',new T.Float32BufferAttribute(vertex,3));
  const shaded=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const bright=new T.MeshBasicMaterial({toneMapped:false});
  const shade=tex(64,64,x=>{
    const g=x.createRadialGradient(32,32,1,32,32,32);
    g.addColorStop(0,'#111f2a9c');g.addColorStop(.6,'#17202c4f');g.addColorStop(1,'#19202d00');
    x.fillStyle=g;x.fillRect(0,0,64,64);
  });
  function shadow(s,x,w,d){
    shadows.push({s,lat:x,h:PT+.018,sx:w,sy:1,sz:d});
  }
  // A single shared sprite handles diffuse spill and strip-light sheen
  // on the floor. No live lights or reflective render pass on phones.
  const spill=tex(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,1,64,64,64);
    for(const [t,c] of [[0,'#ffffff47'],[.4,'#ffffff2d'],[.73,'#ffffff0d'],[1,'#ffffff00']])g.addColorStop(t,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  });
  function wash(s,x,w,d,c){
    pools.push({s,lat:x,h:PT+.022,sx:w,sy:1,sz:d,c:color(c)});
  }
  const deck=material(tex(384,768,(ctx,w,h)=>{
    const tile=32;
    ctx.fillStyle='#92948e'; ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=tile) for(let x=0;x<w;x+=tile){
      const v=155+Math.floor(rnd(y*71+x)*16);
      ctx.fillStyle='rgb('+v+','+(v+2)+','+(v-2)+')';
      ctx.fillRect(x+.7,y+.7,tile-1.3,tile-1.3);
      ctx.fillStyle='#ffffff26';ctx.fillRect(x+1,y+1,tile-2,.86);
      for(let i=0;i<27;i++){
        const seed=x*127+y*97+i;
        ctx.fillStyle=i%2?'#f8f7e93c':'#43515d35';
        ctx.fillRect(x+rnd(seed)*tile,y+rnd(seed+19)*tile,1.3,.93);
      }
    }
    const g=ctx.createLinearGradient(0,0,w,0);
    for(const [u,c] of [[0,'#ffffff33'],[.21,'#fffadd38'],[.36,'#34465434'],[.73,'#43546325'],[1,'#132735a1']]) g.addColorStop(u,c);
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
    const l=ctx.createLinearGradient(0,0,0,h);
    for(let i=0;i<=8;i++) l.addColorStop(i/8,i%2?'#fff8df33':'#3c495513');
    ctx.fillStyle=l; ctx.fillRect(0,0,w,h);
  },"tile"));
  const tactile=material(tex(48,96,ctx=>{
    ctx.fillStyle='#f0bd49'; ctx.fillRect(0,0,48,96);
    for(let x=6;x<48;x+=12) for(let y=6;y<96;y+=12){
      for(const [dy,c] of [[1,'#a2742a'],[-1,'#ffdd73']]){
        ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y+dy,3.8,0,Math.PI*2);ctx.fill();
      }
    }
  },"tile"));
  const walls=new Map();
  function tileWall(theme){
    if(walls.has(theme)) return walls.get(theme);
    const [base,accent]=platformPalettes[theme];
    const css=n=>'#'+n.toString(16).padStart(6,'0');
    const tile=material(tex(384,768,(ctx,w,h)=>{
      ctx.fillStyle=css(base);ctx.fillRect(0,0,w,h);
      const step=theme==='heritage'?12:theme==='flight'?48:24;
      for(let x=0;x<w;x+=step) for(let y=-step;y<h;y+=step*2){
        const yy=y+((x/step)%2&&theme==='heritage'?step:0);
        ctx.fillStyle='rgba(13,44,59,'+rnd(x*217+y)*.09+')';ctx.fillRect(x,yy,step,step*2);
        ctx.strokeStyle='#30333b30';ctx.lineWidth=.9;ctx.strokeRect(x,yy,step,step*2);
      }
      ctx.fillStyle=css(accent);ctx.fillRect(0,0,34,h);ctx.fillRect(265,0,6,h);
      ctx.fillStyle='#263e48';ctx.fillRect(0,0,12,h);
      const vertical=ctx.createLinearGradient(0,0,w,0);
      for(const [u,c] of [[0,'#11263177'],[.45,'#2031400e'],[.74,'#35476442'],[1,'#16232ae6']]) vertical.addColorStop(u,c);
      ctx.fillStyle=vertical;ctx.fillRect(0,0,w,h);
      const g=ctx.createLinearGradient(0,0,0,h);
      for(let i=0;i<=4;i++) g.addColorStop(i*.25,i%2?'#fff0bb30':'#26344060');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      // Concealed coves cast light down from above the sign rail.
      const cove=ctx.createLinearGradient(181,0,272,0);
      cove.addColorStop(0,'#ffedc700');cove.addColorStop(.8,'#fff8da73');
      cove.addColorStop(1,'#fff5d3ba');
      ctx.fillStyle=cove;ctx.fillRect(181,0,91,h);
      ctx.fillStyle='#10202a58';ctx.fillRect(272,0,14,h);
    },"tile"));
    walls.set(theme,tile);
    return tile;
  }
  const exitSign=material(tex(432,96,(ctx,w,h)=>{
    ctx.fillStyle='#142231';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ffbf45';ctx.font='800 65px '+FONT;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('出口   EXIT',216,51,390);
  }));
  // Recessed aluminium panels on the approach side of lift and stair
  // cores. The same texture is used on both sides of each platform.
  const cladding=material(tex(192,256,(ctx,w,h)=>{
    const skin=ctx.createLinearGradient(0,0,w,0);
    for(const [t,c] of [[0,'#293744'],[.12,'#5f757f'],[.53,'#889ea5'],[1,'#465a61']])skin.addColorStop(t,c);
    ctx.fillStyle=skin;ctx.fillRect(0,0,w,h);
    for(let i=0;i<=w;i+=48){
      ctx.fillStyle='#112633';ctx.fillRect(i,0,2,h);
      ctx.fillStyle='#91a0a4';ctx.fillRect(i+2,0,1,h);
    }
    ctx.fillStyle='#263642';ctx.fillRect(0,0,w,57);ctx.fillRect(0,h-18,w,18);
    for(let i=0;i<7;i++){
      ctx.fillStyle='#637580';ctx.fillRect(9,6+6*i,w-18,3);
    }
    ctx.fillStyle=ROUTE.color;ctx.fillRect(0,63,w,8);
    const g=ctx.createLinearGradient(0,70,0,h);
    g.addColorStop(0,'#dae2db55');g.addColorStop(.25,'#dae2db00');g.addColorStop(1,'#04172188');
    ctx.fillStyle=g;ctx.fillRect(0,70,w,h-70);
  }));
  const panelGeo=new T.PlaneGeometry(1,1);
  function face(s,x,y,w,h,yaw,mat){
    const panel=new T.Mesh(panelGeo,mat);
    panel.scale.set(w,h,1);place(panel,s,x,y,yaw);scene.add(panel);
  }
  function stationName(st){
    const local=metroSceneName(st);
    return material(tex(640,160,(ctx,w,h)=>{
      ctx.fillStyle='#101e2a';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=ROUTE.color;ctx.fillRect(0,0,w,9);
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#eff3ee';ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(19,33,135,102,16);else ctx.rect(19,33,135,102);
      ctx.fill();
      ctx.fillStyle='#122535';ctx.font='800 51px Arial';ctx.fillText(st.code,86,86,122);
      ctx.fillStyle='#fff';ctx.font='800 72px '+FONT;ctx.fillText(st.name,400,62,430);
      ctx.fillStyle='#b9d2de';ctx.font='600 33px '+FONT;
      ctx.fillText(local!==st.name?local:ROUTE.name,400,121,431);
    }));
  }
  function wayfinding(st){
    const route=st.transfer||ROUTE.name;
    return material(tex(768,164,(ctx,w,h)=>{
      ctx.fillStyle='#11212e';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=ROUTE.color;ctx.fillRect(0,0,132,h);
      ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.fillStyle='white';ctx.font='800 49px Arial';ctx.fillText(ROUTE.badge,66,85,114);
      ctx.textAlign='left';ctx.font='bold 59px '+FONT;
      ctx.fillText(st===STATIONS.at(-1)?L('終點站　','Terminus · ','終点　')+st.name:L('往 ','For ','')+STATIONS.at(-1).name+L('','',' 行き'),158,53,584);
      ctx.font='600 38px '+FONT;ctx.fillStyle='#ffcb66';
      ctx.fillText(ROUTE.planned?L('規劃路段','Planned section','計画区間'):(st.transfer?L('轉乘　','Transfer · ','乗換　'):'')+route,159,122,579);
    }));
  }
  // 主視窗在停車點後方約 18.6 m。中間一跨留給站牌與燈箱，柱列分在兩旁。
  function platform(a,b,st,index){
    const {seed,theme,form,palette,bay,height:H,light}=metroArchitecture(st,index);
    const [tile,trim,frame,wood]=palette;
    const roof=PT+H, length=b-a, mid=(a+b)/2, anchor=st.pos-18.56;
    const underground=st.underground, line=ROUTE.color;
    const warm=['timber','gable','garden'].includes(form);
    const lightColor=warm?0xffe8b9:0xe5f9ff;
    const sign=stationName(st), info=wayfinding(st), ad=prints(st,index);
    const span=light?7.35:8.85;
    const dark=0x25333d;
    // 穹頂或格柵。地下月台的天花板橫跨兩股軌道。
    if(underground){
      const vault=form==='vault'||form==='arcade', center=LOOP_LAT/2;
      const arch=[];
      for(let k=-10;k<=10;k++){
        const t=k/10;
        arch.push([center+t*(span+center+.2),roof+.74+(vault?1.74*(1-t*t):0)]);
      }
      ribbon(a,b,10,arch,new T.MeshBasicMaterial({color:color(frame),toneMapped:false}));
      for(let k=1;k<arch.length;k++){
        const [x,h]=arch[k], [px,ph]=arch[k-1];
        const width=Math.hypot(x-px,h-ph), angle=Math.atan2(h-ph,x-px);
        box(mid,(x+px)/2,(h+ph)/2-.07,width-.052,.1,length,warm?wood:0x647481,angle);
        if(vault&&k%4===0) led(mid,x,h-.17,.07,.07,length,lightColor);
      }
      for(let s=anchor-Math.floor((anchor-a)/bay)*bay;s<b;s+=bay){
        if(vault){
          for(let k=1;k<arch.length;k+=2){
            const [x,h]=arch[k+1],[px,ph]=arch[k-1];
            box(s,(x+px)/2,(h+ph)/2-.24,Math.hypot(x-px,h-ph)+.04,.24,.33,tile,Math.atan2(h-ph,x-px));
          }
        }else box(s,center,roof+.36,span*2+LOOP_LAT,.38,.32,frame);
      }
    }
    for(const side of [-1,1]){
      const edge=side<0?0:LOOP_LAT, X=x=>edge+side*x;
      const strip=(x,h,w,d,c)=>box(mid,X(x),h,w,d,length,c);
      const bulb=(x,h,w,d,c)=>led(mid,X(x),h,w,d,length,c);
      // 浮築月台、緣石、導盲磚與月台側的連續燈帶。
      strip((span+1.76)/2,PT/2-.08,span-1.76,PT-.16,0x44515b);
      strip((span+1.72)/2,PT-.09,span-1.72,.17,0x909b9c);
      strip(1.75,PT-.105,.09,.18,0xd9dbd4);
      strip(1.77,PT-.36,.08,.23,dark);
      strip(1.78,PT-.68,.1,.085,steel);
      strip(1.727,PT-.27,.067,.045,0xb8bec1);
      for(let s=a+1.5;s<b-1.4;s+=5.7){
        box(s,X(1.713),PT-.44,.08,.21,.58,ink);
        led(s,X(1.669),PT-.44,.023,.11,.41,0xffe6a8);
      }
      ribbon(a,b,6,[[X(1.73),PT],[X(span),PT]],deck,{u:1/(span-1.73),v:1/14.4});
      ribbon(a,b,6,[[X(2.18),PT+.012],[X(2.48),PT+.012]],tactile,{u:1/.3,v:1/.6});
      strip(1.87,PT+.008,.17,.014,0xfff9e2);
      strip(2.8,PT+.006,.055,.014,line);
      if(underground){
        ribbon(a,b,8,[[X(span),PT],[X(span),roof+1]],tileWall(theme),{u:1/(H+1),v:1/bay});
        strip(span-.08,roof-.25,.18,.21,trim);
        strip(span-.14,roof-.46,.24,.13,dark);
        bulb(span-.26,roof-.52,.08,.05,lightColor);
        strip(span-.088,PT+.34,.156,.07,steel);
        strip(span-.122,PT+.22,.201,.16,frame);
        strip(span-.088,PT+.091,.17,.05,ink);
      }else{
        strip(span-.13,PT+.21,.25,.42,frame);
        for(const y of [.5,.76,1.02,1.28]) strip(span-.1,PT+y,.08,.06,steel);
        for(let s=a+.12;s<b;s+=2.8) box(s,X(span-.1),PT+.84,.085,.94,.085,frame);
      }
      const pitch=form==='wing'?.18:form==='gable'?-.27:form==='sail'?.29:0;
      const postX=light?4.42:4.82;
      // 上蓋有斜翼、雙坡、平頂和開放式花架。輕軌雨棚較短。
      const start=light?Math.max(a,anchor-1.6*bay):a,end=light?Math.min(b,anchor+1.6*bay):b;
      const z=(end+start)/2,len=end-start, inner=light?2.47:1.96;
      const Y=x=>roof+pitch*Math.abs(x-postX);
      function beam(x1,x2,thick,c,dy=0){
        const rise=Y(x2)-Y(x1);
        box(z,X((x1+x2)/2),(Y(x1)+Y(x2))/2+dy,Math.hypot(x2-x1,rise),thick,len,c,side*Math.atan2(rise,x2-x1));
      }
      if(!underground){
        beam(inner,postX,.22,frame);beam(postX,span,.22,frame);
        for(const x of [inner,span]){
          box(z,X(x),Y(x),.14,.38,len,tile);
          box(z,X(x),Y(x)-.16,.16,.09,len,trim);
        }
      }else beam(inner,span,.25,frame);
      const count=warm?22:10;
      for(let k=0;k<count;k++){
        const step=(span-inner)/count,x=inner+k*step;
        beam(x,x+step*.84,.08,warm?k%3?wood:0xc39462:k%2?tile:steel,-.145);
      }
      for(const x of [inner+.24,postX+.84,span-1.1]){
        box(z,X(x),Y(x)-.22,.26,.15,len,ink);
        led(z,X(x),Y(x)-.304,.155,.044,len,lightColor);
      }
      if(underground){
        for(let s=start+3;s<end-2;s+=6){
          wash(s,X(3.21),3.74,8.21,warm?0xd3aa77:0x9db4c0);
          wash(s,X(3.21),.27,6.67,warm?0xf2dbb3:0xd8e7e7);
          wash(s,X(6.12),1.78,7.41,warm?0xf1c392:0xaeccdf);
          const px=inner+.24;
          box(s,X(px),Y(px)-.335,.24,.038,.116,frame);
        }
      }
      function facingPoster(s,x,w,angle){
        const h=w/2.4, z=Math.cos(angle), dx=Math.sin(angle);
        box(s,x,PT+1.44,w+.16,h+.16,.16,ink,0,-side*angle);
        face(s-.09*z,x-side*.09*dx,PT+1.44,w,h,-side*angle,ad);
        for(const t of [-1,1]) box(s-side*t*dx,x+t*z,PT+.47,.11,.94,.11,steel);
        shadow(s,x,w*1.2,2.65);
      }
      // 月台出入口。錯開兩側的站務設施，保留站前觀景窗及停車牌淨空。
      function entrance(s){
        const x=X(span-1.48);
        const lift=theme==='flight'||(seed+side+1)%5<2;
        if(lift){
          box(s,x,PT+H/2,2.33,H,2.62,frame);
          box(s-.05,X(span-2.68),PT+1.19,.1,2.38,1.89,ink);
          for(const t of [-1,1]){
            box(s+t*.42-.05,X(span-2.75),PT+1.12,.06,2.24,.81,steel);
            box(s+t*.42-.05,X(span-2.8),PT+1.56,.05,.64,.35,0x405a68);
          }
          box(s,X(span-2.68),PT+2.62,.11,.38,2.42,trim);
          led(s,X(span-2.75),PT+2.41,.07,.044,1.96,lightColor);
          for(let k=0;k<3;k++) box(s-1.32,x,PT+.69+k*.93,2.18,.82,.04,0x6d9198);
        }else{
          const run=5.8,steps=18;
          for(let k=0;k<steps;k++){
            const h=H*(k+1)/steps;
            box(s-run/2+(k+.5)*run/steps,x,PT+h/2,2.18,h,run/steps+.01,0x859194);
          }
          for(const dx of [-1.13,1.13]){
            const slope=Math.atan2(H,run);
            boxTo(metal,s,x+dx,PT+H/2+.38,.12,.72,Math.hypot(H,run),steel,0,0,slope);
            boxTo(metal,s,x+dx,PT+H/2+.82,.14,.09,Math.hypot(H,run),ink,0,0,slope);
          }
        }
        risers.push({s:s+(lift?1.324:2.91),lat:x,h:PT+H*.5,sx:lift?2.32:2.16,sy:H,ry:Math.PI});
        shadow(s,x,3.4,6.6);
        for(const dx of [-.97,.97]){
          box(s-3.18,x+dx,PT+(2.98+H)/2,.055,H-2.98,.055,steel);
        }
        box(s-3.18,x,PT+2.79,2.5,.62,.14,ink);
        face(s-3.256,x,PT+2.79,2.37,.52,0,exitSign);
      }
      // 司機在起站即可看見當地海報，另一側保留列車資訊和遠景。
      if(side<0 && ad) facingPoster(st.pos+9.4,X(light?4.04:4.28),light?3.45:3.82,.43);
      for(let j=-Math.ceil((anchor-a)/bay);j*bay+anchor<b;j++){
        const s=anchor+j*bay;
        const post=s+bay/2;
        if(post>start&&post<end){
          const col=X(postX), width=form==='timber'?.52:.38;
          if(form==='vault'||form==='gallery'){
            boxTo(round,post,col,PT+H/2,.36,H,.36,tile);
            for(const y of [.14,1.76,H-.45]) boxTo(round,post,col,PT+y,.367,.13,.367,y===1.76?line:frame);
          }else{
            box(post,col,PT+H/2,width,H,.46,frame);
            box(post,col,PT+.19,width+.14,.38,.56,steel);
            box(post,X(postX-width/2),PT+H*.53,.025,H-.65,.31,warm?wood:tile);
            box(post,col,PT+1.86,width+.04,.19,.49,line);
            for(const slope of [-1,1]) box(post,X(postX+slope*.67),roof-.57,1.59,.16,.23,warm?wood:steel,side*slope*.55);
          }
          shadow(post,col,2.15,1.8);
          box(post,col,roof-.23,.87,.27,.8,trim);
          if(form==='wing'||form==='sail'){
            for(const target of [inner,span]){
              const rise=Y(target)-roof;
              box(post,X((postX+target)*.5),roof+rise/2-.31,Math.hypot(postX-target,rise),.19,.25,tile,side*Math.atan(rise/(target-postX)));
            }
          }
          if(underground) box(post,X(span-.19),PT+H/2,.36,H,.38,frame);
        }
        if(s<a+5.4||s>b-5.4) continue;
        if(!light && (j===(side<0?-1:-3)||j===-7)){
          entrance(s);
          continue;
        }
        const rear=X(span-(underground?.12:.58)), yaw=-side*Math.PI/2;
        function lightbox(at,y,w,h,graphic){
          box(at,rear,y,.18,h+.14,w+.14,ink);
          face(at,rear-side*.095,y,w,h,yaw,graphic);
          if(underground){
            box(at,rear,y-h*.5-.104,.23,.045,w+.21,frame);
            if(graphic===ad)wash(at,X(span-1),2.68,w+.6,0xd2b592);
          }
          box(at,rear,y+h/2+.09,.21,.045,w+.17,steel);
          if(!underground){
            for(const dz of [-w*.38,w*.38]) box(at+dz,rear,PT+.6,.115,1.2,.115,frame);
            shadow(at,rear,1,w*1.18);
          }
        }
        if(j%2===0){
          const orient=seed%3===1?-side:side;
          lightbox(s+orient*(light?2.85:3.35),PT+1.78,light?3.04:3.72,light?.76:.93,sign);
          if(ad && j%4===0) lightbox(s-orient*(light?1.37:1.64),PT+1.64,light?4.65:5.28,light?1.94:2.2,ad);
          else if(underground){
            // 不同車站的牆面飾帶，留出停車窗前的廣告區域。
            for(let k=0;k<16;k++){
              const height=.33+1.21*Math.pow(Math.sin(k*.31+seed*.1),2);
              box(s-orient*(k*.35-1.3),X(span-.055),PT+1.47,.06,height,.273,k%4?trim:wood);
            }
          }
          // 長凳靠站名牌，畫面中央保留視線。
          const seat=s+orient*3.26;
          for(const dz of [-1.08,1.08]){
            box(seat+dz,X(span-1.55),PT+.25,.56,.5,.09,frame);
            box(seat+dz,X(span-1.81),PT+.56,.072,.38,.083,steel);
          }
          for(let k=0;k<5;k++) box(seat,X(span-1.36-.104*k),PT+.47,.092,.065,2.72,wood);
          for(let k=0;k<3;k++) box(seat,X(span-1.3+k*.018),PT+.58+.117*k,.07,.1,2.72,wood);
          shadow(seat,X(span-1.55),1.86,3.85);
        }else{
          // 側面燈箱以外，進站時另有朝向駕駛的站名牌和旅行海報。
          const under=s>start+2&&s<end-2;
          const panelX=X(postX-.12);
          const angled=ad&&j===-3&&side===-1;
          if(under&&!angled&&!(j===3&&side===-1)){
            const h=PT+Math.min(H-.98,2.63);
            // 對向月台只掛站名，避免誤標本班車的終點。
            const direction=side===-1;
            box(s,panelX,h,3.75,1,.16,ink);
            face(s-.085,panelX,h,3.6,direction?.77:.9,0,direction?info:sign);
            face(s+.085,panelX,h,3.6,.9,Math.PI,sign);
            for(const dx of [-1.1,1.1]) box(s,panelX+dx,(roof+h+.45)*.5,.065,roof-h-.45,.065,steel);
          }
          if(angled){
            facingPoster(s+1.1,X(span-2.11),light?3.24:4.22,.53);
          }else if(!under&&j!==3) lightbox(s,PT+1.8,4.64,1.16,sign);
        }
        if((theme==='market'||theme==='heritage')&&j!==2){
          for(let k=-2;k<=2;k++){
            const t=s+k*1.95;
            if(t<start||t>end) continue;
            box(t,X(6.64),roof-.46,.024,.74,.024,frame);
            boxTo(round,t,X(6.64),roof-.81,.22,.48,.22,k%2?0xf38648:0xe35230);
            box(t,X(6.64),roof-1.08,.23,.08,.23,ink);
          }
        }else if(j!==2 && (theme==='park'||theme==='river'||form==='garden')){
          const plant=s+(j%2===0&&seed%3===1?4.96:-4.96), px=X(span-1.49);
          box(plant,px,PT+.28,.84,.56,1.16,tile);
          box(plant,px,PT+.55,.93,.12,1.26,frame);
          for(let k=0;k<7;k++){
            const n=seed+j*31+k;
            boxTo(leaves,plant+.8*(rnd(n)-.5),px+.53*(rnd(n+5)-.5),PT+.8,.48,.47+rnd(n+22)*.82,.6,[0x418361,0x88b268,0x2a6655][k%3],rnd(n+15)-.5);
          }
          shadow(plant,px,1.72,2.12);
        }
      }
    }
  }
  function finish(){
    inst(solid,shaded,metal);
    inst(panelGeo,cladding,risers);
    inst(new T.BoxGeometry(1,1,1),bright,lit);
    const column=new T.CylinderGeometry(1,1,1,16);
    const tones=[];
    for(let i=0;i<column.attributes.position.count;i++){
      const nx=column.attributes.normal.getX(i),nz=column.attributes.normal.getZ(i);
      const v=.46+.19*nz+.071*nx+.24*column.attributes.position.getY(i)+.26*Math.pow(Math.abs(nx*.72+nz*.69),8);
      tones.push(v,v,v);
    }
    column.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    inst(column,shaded,round);
    inst(new T.IcosahedronGeometry(.62,0),bright,leaves);
    const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    inst(flat,new T.MeshBasicMaterial({map:spill,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),pools);
    inst(flat,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,toneMapped:false}),shadows);
  }
  return {platform,finish};
}
