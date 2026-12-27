/* Taiwan HSR 700T, N700ST and Tokaido N700S. Metres from the nose and rail.
 * 700T: https://commons.wikimedia.org/wiki/File:THSR_700T_frontnose_20130807.jpg
 * N700S: https://commons.wikimedia.org/wiki/File:N700S_J1_leaving_Shinagawa_(20230801164904).jpg
 * Shape and paint reference: https://www.thsrc.com.tw/event/thsr20/n700st/index.html
 * The sections below are fitted by eye, not manufacturer drawings. */
export function highSpeedTrain({T,tex,scene,cam,rail},model){
  const classic=model==='t700',japan=model==='n700s';
  const satin=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.43,...props});
  const ink=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const mesh=(parent,geometry,material,x=0,y=0,z=0)=>{
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);parent.add(m);return m;
  };
  const block=new T.BoxGeometry();
  function box(parent,mat,x,y,z,w,h,d){
    const m=mesh(parent,block,mat,x,y,z);m.scale.set(w,h,d);return m;
  }
  function rod(parent,mat,a,b,r){
    const start=new T.Vector3(...a),end=new T.Vector3(...b);
    const m=mesh(parent,new T.CylinderGeometry(r,r,start.distanceTo(end),12),mat);
    m.position.lerpVectors(start,end,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
    return m;
  }
  const graphite=satin(0x242e36),silver=satin(0xbac5cc,{metalness:.22});
  const shell=satin(0xf5f6f5);
  const paint=(map,light=false)=>light?new T.MeshBasicMaterial({map,toneMapped:false}):satin(0xffffff,{map});
  const gradient=(x,y,h,stops)=>{
    const g=x.createLinearGradient(0,y,0,y+h);
    stops.forEach(([s,c])=>g.addColorStop(s,c));return g;
  };
  function rect(x,c,l,t,w,h,r=0){
    x.fillStyle=c;x.beginPath();x.roundRect(l,t,w,h,r);x.fill();
  }

  // UVs on the shell use the actual height so the belt lines meet through
  // the taper. On the windscreen and lamps UVs follow their own outlines.
  function patch(parent,mat,nu,nv,d,point){
    const pos=[],uv=[],idx=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,[x,y,z,s=u,t=v]=point(u,v);
      pos.push(d*x,y,z);uv.push(s,t);
      if(i===nu||j===nv)continue;
      const a=j*(nu+1)+i,b=a+nu+1;
      if(d>0)idx.push(a,b,a+1,b,b+1,a+1);
      else idx.push(a,a+1,b,b,a+1,b+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    return mesh(parent,g,mat);
  }
  // Distance, half breadth, spine, shoulder, corner radius and skirt height.
  // The shorter 700T has a raised cab above a much lower pair of shoulders.
  const ribs=classic?[
    [0,0,1.05,1.05,0,.23],[.032,.46,1.11,1.09,.084,.22],
    [.14,.87,1.28,1.18,.16,.21],[.43,1.21,1.57,1.39,.26,.2],
    [1,1.38,1.94,1.66,.36,.2],[1.7,1.46,2.33,1.79,.44,.2],
    [2.45,1.515,2.72,1.93,.49,.2],[3.4,1.56,3.12,2.09,.54,.2],
    [4.4,1.605,3.39,2.34,.58,.2],[5.3,1.638,3.53,2.72,.6,.2],
    [6.4,1.666,3.59,3.15,.6,.2],[7.8,1.685,3.6,3.49,.61,.21],
    [10,1.69,3.6,3.55,.61,.21],[27,1.69,3.6,3.55,.61,.21]
  ]:[
    [0,0,1.04,1.04,0,.21],[.045,.38,1.24,1.23,.19,.21],
    [.20,.77,1.37,1.35,.29,.21],[.53,1.08,1.45,1.44,.35,.21],
    [1.15,1.32,1.56,1.65,.32,.21],[2.4,1.49,1.86,1.99,.37,.21],
    [3.5,1.57,2.18,2.24,.42,.21],[4.2,1.6,2.49,2.34,.43,.21],
    [5.2,1.625,2.98,2.46,.44,.21],[6.2,1.64,3.34,2.62,.46,.21],
    [7.4,1.662,3.51,2.99,.51,.21],[8.75,1.675,3.56,3.28,.53,.21],
    [10.4,1.684,3.58,3.43,.57,.21],[14.2,1.69,3.6,3.51,.61,.21],
    [16,1.69,3.6,3.55,.61,.21],[27,1.69,3.6,3.55,.61,.21]
  ];
  function section(s){
    let i=0;
    while(i<ribs.length-2&&ribs[i+1][0]<s)i++;
    const a=ribs[i],b=ribs[i+1],span=b[0]-a[0],t=(s-a[0])/span;
    const l=ribs[i-1]||a,r=ribs[i+2]||b;
    // Cubic Hermite interpolation, keeping the long straight body flat.
    return a.map((n,k)=>{
      const da=n===l[k]||b[k]===n?0:(b[k]-l[k])/(b[0]-l[0]);
      const db=b[k]===r[k]||b[k]===n?0:(r[k]-n)/(r[0]-a[0]);
      return n+(b[k]-n)*t*t*(3-2*t)+span*t*(1-t)*(da*(1-t)-db*t);
    });
  }
  function top(r,u){
    const [,,spine,shoulder,roll]=r;
    const edge=clamp((Math.abs(u)-.72)/.28,0,1);
    const shoulderMix=classic?smooth(.27,.98,Math.abs(u)):smooth(.08,.88,Math.abs(u));
    return spine+(shoulder-spine)*shoulderMix-roll*(1-Math.sqrt(1-edge*edge));
  }
  function flank(end,length,rows,pitch=1.04){
    const map=tex(2048,320,(x,w,h)=>{
      x.scale(w/length,h/3.8);
      rect(x,gradient(x,0,3.8,[[0,'#e2e8ec'],[.24,'#fff'],[.52,'#f7f9fa'],[.72,'#e2e6e9'],[1,'#a2abb0']]),0,0,length,3.8);
      rect(x,gradient(x,2.76,1.04,[[0,'#8f999f'],[.34,'#aab3bb'],[.81,'#63717c'],[1,'#222e3c']]),0,2.76,length,1.04);
      for(let i=end?6:0;i<length;i+=1.65){
        rect(x,'#495564',i,2.78,.013,.79);
        rect(x,'#d2d7da',i+.015,2.8,.012,.72);
        for(const dx of [.07,1.54])rect(x,'#374653',i+dx,2.9,.035,.025);
        if(i%5<1.6)for(let j=0;j<8;j++)rect(x,'#4a5660',i+.32,3.04+j*.051,1,.023);
      }
      if(classic){
        x.fillStyle='#ee6716';x.beginPath();
        x.moveTo(0,end?2.714:2.02);
        if(end)x.bezierCurveTo(.83,2.13,1.43,2.02,5.3,2.02);
        x.lineTo(length,2.02);x.lineTo(length,2.32);
        if(end){
          x.lineTo(9.25,2.32);x.bezierCurveTo(8.8,2.32,8.48,2.75,8.24,2.75);
          x.lineTo(0,2.77);
        }else x.lineTo(0,2.32);
        x.fill();
        x.fillStyle='#30343a';x.beginPath();
        if(end){x.moveTo(9.85,2.02);x.quadraticCurveTo(10.08,1.9,10.56,1.9);}
        else x.moveTo(0,1.9);
        x.lineTo(length,1.9);x.lineTo(length,2.02);x.lineTo(0,2.02);x.fill();
        if(end){
          x.beginPath();x.moveTo(8.16,2.76);x.bezierCurveTo(8.55,2.56,8.67,2.32,9.22,2.32);
          x.lineTo(11.06,2.32);x.bezierCurveTo(10.62,2.32,10.29,2.76,10.1,2.76);x.fill();
          rect(x,'#858784',1.04,2.12,.012,1.42);
        }
      }else if(japan){
        // Broad blue ribbon above the pinstripe, forking at the cab door.
        const start=end?9.76:0;
        rect(x,'#123773',start,1.92,length-start,.205);
        rect(x,'#123773',start,2.20,length-start,.072);
        if(end){
          x.fillStyle='#123773';x.beginPath();
          x.moveTo(start,1.92);x.bezierCurveTo(8.24,1.92,7.42,2.04,4.14,2.42);
          x.lineTo(8.02,2.125);x.lineTo(start,2.125);x.fill();
          x.beginPath();x.moveTo(7.62,2.15);x.lineTo(8.54,2.095);
          x.quadraticCurveTo(8.91,2.20,start,2.20);x.lineTo(start,2.27);
          x.quadraticCurveTo(8.65,2.27,7.62,2.15);x.fill();
        }
      }else if(end){
        x.fillStyle='#ff7412';x.beginPath();
        x.moveTo(5.55,2.76);x.bezierCurveTo(6.61,2.37,7.18,2.02,8.32,2.02);
        x.lineTo(length,2.02);x.lineTo(length,2.26);x.lineTo(11.08,2.26);
        x.bezierCurveTo(10.58,2.26,10.31,2.76,9.95,2.76);x.fill();
        x.fillStyle='#252b31';x.beginPath();
        x.moveTo(9.91,2.76);x.bezierCurveTo(10.34,2.76,10.59,2.26,11,2.26);
        x.lineTo(12.64,2.26);x.lineTo(11.98,2.76);x.fill();
        x.beginPath();x.moveTo(10.45,2.02);x.quadraticCurveTo(10.91,1.88,11.43,1.88);
        x.lineTo(length,1.88);x.lineTo(length,2.02);x.fill();
        // Panel joints around the coupler hatch.
        rect(x,'#818b93',1.35,1.62,.012,1.78);
        rect(x,'#a2acb2',5.57,2.49,.012,.27);
      }else{
        rect(x,'#252b31',0,1.88,length,.14);
        rect(x,'#ff7412',0,2.02,length,.24);
      }
      function windowAt(cx,y,ww,hh){
        const x0=cx-ww/2,r=Math.min(ww*.42,.14);
        rect(x,'#87959b',x0-.013,y-.013,ww+.026,hh+.026,r);
        rect(x,'#111e27',x0,y,ww,hh,r);
        rect(x,gradient(x,y,hh,[[0,'#142834'],[.18,'#25505b'],[.6,'#548493'],[1,'#1d3844']]),x0+.028,y+.028,ww-.056,hh-.056,r*.86);
        rect(x,'#97ccda',x0+.089,y+.061,ww-.178,.016);
      }
      function door(cx,driver){
        const w=driver?.71:classic?.82:.96;
        rect(x,'#55616b',cx-w/2,.67,w,.031);
        for(const d of [-1,1])rect(x,'#56616b',cx+d*w/2,.67,.019,2.01);
        rect(x,'#41494f',cx-w/2,2.67,w,.039);
        windowAt(cx,classic?1.04:.91,driver?.225:classic?.4:.32,classic?.61:.73);
        rect(x,'#4d5459',cx+w*.3,1.82,.054,.14,.018);
        rect(x,'#aab2b3',cx+w*.3,1.82,.023,.127);
        rect(x,'#424c51',cx-.41,2.77,.84,.048);
      }
      if(end&&classic)door(7.65,false);
      else if(end){door(8.64,true);door(9.62,false);}
      else door(1.45,false);
      door(length-1.43,false);
      const first=end?(classic?9.31:11.02):2.56;
      for(let i=0;i<rows;i++)windowAt(first+i*pitch,classic?1.01:1.04,classic?.70:.53,classic?.59:.62);
      const display=first-.44;
      rect(x,'#131d24',display,.54,1.11,.31,.041);
      for(let i=0;i<9;i++)rect(x,i<3?'#7ccccc':'#eeb766',display+.062+.115*i,.633,.071,.119);
      rect(x,'#434d57',display-.31,.55,.24,.27,.033);
      rect(x,'#eee',display-.19,.604,.048,.145);
      for(const s of [.024,length-.072])if(!end||s>1){
        rect(x,'#7d868a',s,0,.042,3.64);rect(x,'#485054',s+.015,0,.015,3.64);
      }
    });
    return paint(map);
  }
  function body(parent,end,length,mat){
    // Dense sections at the round tip, few vertices over the saloon.
    const steps=end?[0,.025,.045,.085,.135,.2,.29,.4,.53,.72,.92,1.15,
        ...Array.from({length:84},(_,i)=>1.33+.18*i),length-.015]:[.015,length-.015];
    const sections=steps.map(s=>section(end?s:17));
    for(const side of [-1,1]){
      const curve=end?32:12;
      const m=patch(parent,mat,curve+5,steps.length-1,side,(u,v)=>{
        const j=Math.round(v*(steps.length-1)),i=Math.round(u*(curve+5));
        const r=sections[j],s=steps[j];
        let w=r[1],y=r[3]-r[4],inset=0;
        if(i<=curve){
          const q=Math.sin(i/curve*Math.PI/2);
          w*=q;y=top(r,q);
        }else{
          const t=i-curve;
          y+=[0,.32,.68,.9,1,1][t]*(r[5]-y);
          w*=[1,.999,.979,.936,.877,0][t];
          // Recess the skirt under the nose, leaving a rounded chin.
          if(end)inset=[0,.018,.104,.234,.41,.41][t]*(1-smooth(0,3.75,s));
        }
        return [w,y,s+inset-length/2,(s+inset)/length,y/3.8];
      });
      // The mirrored surfaces meet along the centreline. Keep their normals
      // continuous even in low angled sunlight at the platform.
      const normals=m.geometry.attributes.normal;
      const n=new T.Vector3();
      for(let i=0;i<normals.count;i++){
        if(i%(curve+6)!==0&&i%(curve+6)!==curve+5&&(!end||i>curve+5))continue;
        n.fromBufferAttribute(normals,i);n.x=0;n.normalize();
        normals.setXYZ(i,n.x,n.y,n.z);
      }
      m.castShadow=true;m.receiveShadow=true;
    }
  }

  // Rounded single canopy, split side glazing, reflected sky and wiper arms.
  function canopy(parent,length){
    const front=classic?1.34:3.87,rear=classic?4.39:6.84;
    const map=tex(768,768,(x,w,h)=>{
      rect(x,gradient(x,0,h,[[0,'#0f1e2e'],[.18,'#314961'],[.31,'#547489'],[.35,'#426578'],[.7,'#253c52'],[1,'#101b25']]),0,0,w,h);
      x.fillStyle='#d0eaff33';x.beginPath();x.moveTo(140,0);x.lineTo(282,0);x.lineTo(116,h);x.lineTo(44,h);x.fill();
      for(const d of [-1,1]){
        x.save();x.translate(w/2,0);x.scale(d,1);
        x.beginPath();x.moveTo(207,0);
        x.bezierCurveTo(247,137,246,393,358,classic?522:694);
        x.lineTo(384,h);x.lineTo(384,0);x.closePath();
        x.fillStyle='#112431';x.fill();x.strokeStyle='#101820';x.lineWidth=16;x.stroke();
        x.strokeStyle='#899ba7';x.lineWidth=3;x.stroke();
        x.beginPath();x.moveTo(246,50);x.quadraticCurveTo(386,77,339,classic?420:534);
        x.quadraticCurveTo(268,352,246,50);x.fillStyle='#213a50';x.fill();
        x.fillStyle='#07141f';x.fillRect(360,0,24,h);
        x.strokeStyle='#101921';x.lineCap='round';x.lineWidth=11;
        x.beginPath();x.moveTo(classic?210:28,classic?530:733);x.lineTo(124,classic?433:542);x.lineTo(130,321);x.stroke();
        x.beginPath();x.moveTo(140,classic?462:626);x.lineTo(114,103);x.stroke();
        x.strokeStyle='#92a0a8';x.lineWidth=2;x.stroke();
        x.restore();
      }
      for(const y of [0,h-27])rect(x,'#12202d',0,y,w,27);
      if(classic)rect(x,'#15202d',0,h*.68,w,h*.32);
    });
    const mat=paint(map);
    mat.roughness=.32;
    patch(parent,mat,48,50,1,(u,v)=>{
      const f=2*u-1,e=Math.abs(f)**3;
      const s=classic?front+.57*f*f+(rear-front-.57*f*f-.55*e)*v:front+.46*e+(rear-front-1.01*e)*v;
      const r=section(s),w=f*(classic?.96+.27*Math.sin(v*2.94):.825+.39*Math.sin(v*2.9));
      return [w,top(r,w/r[1])+.014,s-length/2];
    });
  }

  // Two projector lenses behind each tapered cover. The UV patch follows the
  // same shoulder as the shell so there is no floating lamp or glow sprite.
  function lens(tail){
    return paint(tex(384,256,(x,w,h)=>{
      rect(x,gradient(x,0,h,[[0,'#324653'],[.43,'#a9bbc9'],[1,'#5c7785']]),0,0,w,h);
      const optics=classic?[[106,129,87],[275,129,79]]:[[109,88,65],[271,100,65]];
      for(const [u,v,r] of optics){
        const g=x.createRadialGradient(u,v,0,u,v,r);
        const stops=tail?['#ffede7','#ff1e05','#9b0a08']:['#ffffff','#fffef3','#ffe5a2'];
        [...stops,'#7993a1','#e2e8ee','#2a3644','#f6f8fe','#455465'].forEach((c,i)=>g.addColorStop([0,.42,.57,.595,.68,.81,.92,1][i],c));
        x.fillStyle=g;x.beginPath();x.arc(u,v,r,0,7);x.fill();
      }
      x.strokeStyle='#eff8ff';x.lineWidth=5;x.strokeRect(1,1,w-2,h-2);
    }),true);
  }
  function headlights(parent,length,mat){
    if(classic){
      // Two pairs of lights in the black apron directly under the windshield.
      for(const d of [-1,1])patch(parent,mat,22,12,d,(u,v)=>{
        const s=1.43+.49*v+.32*u*u+.055*u,r=section(s);
        const x=.18+.576*u+.03*v;
        return [x,top(r,x/r[1])+.031,s-length/2];
      });
      return;
    }
    for(const d of [-1,1])patch(parent,mat,24,16,d,(u,v)=>{
      const t=2*v-1,w=(u-.5)*Math.sqrt(1-t*t*.98);
      const s=1.18+v*1.04+.055*w;
      const r=section(s),x=1.048+.49*w+.084*t;
      const lensRise=.055*Math.sin(v*Math.PI)*Math.sin(u*Math.PI);
      return [x,top(r,x/r[1])+.013+lensRise,s-length/2];
    });
  }
  function pantograph(parent){
    for(const d of [-1,1]){
      box(parent,shell,d*1.09,3.83,0,.101,.66,3.85);
      for(const a of [-1,1])box(parent,shell,d*1.09,3.67,a*2.31,.102,.68,1.01).rotation.x=a*.48;
    }
    box(parent,silver,0,3.66,0,1.55,.17,3.56);
    rod(parent,graphite,[0,3.72,-.51],[0,4.56,1.06],.072);
    rod(parent,graphite,[0,4.56,1.06],[0,5.36,-.59],.052);
    box(parent,graphite,0,5.394,-.59,1.75,.088,.28);
  }
  let templates;
  function cars(){
    // 27 + 10 × 25 + 27 m within the simulator's existing 304 m stopping envelope.
    const frontSkin=flank(true,endLength,classic?13:14);
    const rearSkin=classic?flank(true,endLength,14):frontSkin;
    const middle=flank(false,25,20);
    const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(64,32,(x,w,h)=>{
      const g=x.createLinearGradient(0,0,w,0);
      for(const [a,c] of [[0,'#14172600'],[.25,'#1517267c'],[.5,'#121727ae'],[.75,'#1517267c'],[1,'#14172600']])g.addColorStop(a,c);
      rect(x,g,0,0,w,h);
    })});
    const wheel=new T.CylinderGeometry(.42,.42,2.06,16);
    const trucks=new T.Group();
    box(trucks,graphite,0,.44,0,2.44,.38,3.62);
    for(const a of [-1,1])mesh(trucks,wheel,graphite,0,.42,a*1.21).rotation.z=Math.PI/2;
    function make(end,tail=false,skin=middle){
      const g=new T.Group(),len=end?endLength:25;
      body(g,end,len,end?(tail?rearSkin:frontSkin):skin);
      mesh(g,new T.PlaneGeometry(3.6,end?25:25.02),shade,0,-.117,end?1:0).rotation.x=-Math.PI/2;
      for(const z of [end?-6.1:-8.71,len/2-3.79]){
        const b=trucks.clone();b.position.z=z;g.add(b);
      }
      if(end){
        canopy(g,len);headlights(g,len,lens(tail));
        box(g,shell,0,3.674,1.24,.118,.167,.43);
        box(g,silver,0,3.604,1.24,.25,.065,.6);
      }
      // Flexible, nearly flush inter-car shrouds, extending into both cars.
      if(!tail)box(g,silver,0,1.91,len/2,3.16,3.14,.25);
      if(tail)g.rotation.y=Math.PI;
      return g;
    }
    const mid=make(false),collector=mid.clone();pantograph(collector);
    const first=make(true),last=make(true,true);
    if(japan)return [first,mid,mid,mid,collector,mid,mid,mid,mid,mid,mid,collector,mid,mid,mid,last];
    if(classic){
      // 700T power cars with collectors are 4 and 9. The business car has wider row spacing.
      const spaced=make(false,false,flank(false,25,18));
      const nine=spaced.clone();pantograph(nine);
      const business=make(false,false,flank(false,25,17,1.16));
      return [first,mid,spaced,collector,spaced,business,spaced,mid,nine,mid,spaced,last];
    }
    return [first,mid,collector,mid,mid,mid,mid,mid,mid,collector,mid,last];
  }
  const endLength=japan?27.35:27;
  function consist(){
    templates??=cars();
    let distance=0;
    return templates.map((template,i)=>{
      const g=new T.Group(),car=template.clone(),len=i===0||i===templates.length-1?endLength:25;
      g.name=(japan?'N700S':classic?'700T':'N700ST')+'-'+(i+1);
      car.position.y=rail;
      g.add(car);g.userData.center=distance+len/2;
      distance+=len;
      g.visible=false;scene.add(g);return g;
    });
  }

  // The ST's exact desk has not been published in full. Reference the N700S
  // speed display (JR Central via trafficnews.jp/photo/87362) and the driving
  // simulator at tlife.thsrc.com.tw/tw/article/1274. Controls use game states.
  function buildDesk(){
    const desk=new T.Group();
    desk.name='N700ST-cab';cam.add(desk);
    const plate=(parent,mat,x,y,z,w,h)=>mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
    const panel=new T.Group();
    desk.add(panel);panel.position.set(0,-.307,-1.46);panel.rotation.x=-.24;
    // Curved visor, powder-coated grey worktop and recessed fascia.
    const dark=ink(0x0e151a),rubber=ink(0x202a31);
    const hood=paint(tex(64,128,(x,w,h)=>{
      rect(x,gradient(x,0,h,[[0,'#636e74'],[.09,'#35434c'],[.29,'#26333b'],[.38,'#151e24'],[1,'#080b0e']]),0,0,w,h);
    }),true);
    const fascia=paint(tex(1024,256,(x,w,h)=>{
      rect(x,gradient(x,0,h,[[0,'#0e151b'],[.26,'#303b43'],[.7,'#404d54'],[1,'#292f35']]),0,0,w,h);
      for(let i=0;i<11500;i++)rect(x,i%2?'#ffffff0b':'#0000000b',rnd(i)*w,rnd(i+92)*h,1,1);
    }),true);
    const worktop=paint(tex(1024,128,(x,w,h)=>{
      rect(x,gradient(x,0,h,[[0,'#151e26'],[.08,'#465058'],[.31,'#7d8588'],[.72,'#59656a'],[1,'#33454f']]),0,0,w,h);
      for(let i=0;i<30000;i++)rect(x,i%2?'#ffffff17':'#00000010',rnd(i)*w,rnd(i+203)*h,1,1);
    }),true);
    box(panel,fascia,0,0,-.048,3.6,.312,.08);
    // End the lip at the screen glass so it cannot hide the top scale when
    // looking down at the desk on a portrait phone.
    box(panel,hood,0,.16,-.03,3.64,.043,.114);
    box(panel,rubber,0,-.149,.01,3.58,.017,.054);
    const table=plate(desk,worktop,0,-.46,-1.066,3.5,.77);
    table.rotation.x=-1.47;
    box(desk,graphite,0,-.49,-1.015,3.5,.032,.68);
    function frame(cx,width,height=.253){
      box(panel,dark,cx,.002,0,width+.043,height+.03,.032);
      box(panel,fascia,cx,.002,.007,width+.033,height+.023,.03);
      box(panel,rubber,cx,.002,.019,width+.013,height+.011,.014);
      for(const side of [-1,1])for(const row of [-1,1]){
        mesh(panel,new T.CircleGeometry(.0032,10),silver,cx+side*(width/2+.0118),.002+row*(height/2+.006),.024);
      }
    }
    function screen(cx,width,height=.23){
      frame(cx,width,height);
      const map=tex(640,384,()=>{});
      // Keep circular scales round even in the narrow route and brake bezels.
      plate(panel,paint(map,true),cx,.002,.027,width,Math.min(height,width*384/640));
      return {x:map.image.getContext('2d'),map};
    }
    const main=screen(0,.408,.248),status=screen(.557,.366),route=screen(.963,.322),brakes=screen(-.613,.356);
    const led=tex(192,384,()=>{});
    frame(-.315,.124,.23);
    plate(panel,paint(led,true),-.315,.002,.027,.124,.23);
    const ledX=led.image.getContext('2d');
    const screws=paint(tex(512,256,(x,w,h)=>{
      rect(x,'#222d32',0,0,w,h);
      for(let i=0;i<12;i++){
        const l=19+80*(i%6),t=22+115*Math.floor(i/6);
        rect(x,'#101820',l,t,68,64,6);
        rect(x,i===8?'#ca8054':i===3?'#46836f':'#59666b',l+5,t+5,58,54,4);
        rect(x,'#b3bcc1',l+7,t+6,54,3);
        rect(x,'#b6c0c7',l+5,t+75,54,6);
      }
    }),true);
    for(const d of [-1,1]){
      plate(panel,screws,d<0?-1.148:1.412,0,.01,.432,.224);
      for(let j=0;j<4;j++){
        const a=d<0?-.849:1.168,y=-.089+j*.062;
        mesh(panel,new T.CircleGeometry(.022,24),dark,a,y,.006);
        const k=mesh(panel,new T.CylinderGeometry(.013,.016,.021,16),silver,a,y,.018);
        k.rotation.x=Math.PI/2;
        box(panel,dark,a,y,.031,.005,.021,.006).rotation.z=j*.32-.5;
      }
    }
    const lamps=[];
    for(let i=0;i<4;i++){
      const y=.092-i*.061;
      mesh(panel,new T.CircleGeometry(.024,28),dark,.292,y,.008);
      lamps.push(mesh(panel,new T.CircleGeometry(.016,28),ink(0x38474a),.292,y,.009));
    }
    const plaque=tex(128,384,(x,w,h)=>{
      rect(x,'#19262e',0,0,w,h);
      x.fillStyle='#e3e6e8';x.textAlign='center';x.font='bold 33px Arial';
      ['ATC','DOOR','PWR','BRK'].forEach((v,i)=>x.fillText(v,64,62+94*i));
    });
    plate(panel,paint(plaque,true),.34,.002,.012,.057,.247);
    // Independent handles: left brake, right power. Their shafts rotate about
    // the pivot beneath each slotted quadrant, not around the grip.
    const handles=[];
    const grip=paint(tex(64,128,(x,w,h)=>{
      rect(x,gradient(x,0,h,[[0,'#10161c'],[.3,'#131e26'],[.49,'#66727a'],[.57,'#24313c'],[1,'#070b10']]),0,0,w,h);
    }),true);
    for(const d of [-1,1]){
      const x=d*.411;
      const quadrant=tex(256,400,(c,w,h)=>{
        rect(c,'#1c2429',0,0,w,h);
        rect(c,'#69767e',6,6,w-12,h-12,9);
        rect(c,'#242d33',13,12,w-26,h-24,6);
        rect(c,'#070b0f',98,28,60,340,17);
        const n=d<0?9:5;
        for(let i=0;i<=n;i++){
          const y=38+i*319/n;
          rect(c,i===0&&d<0?'#ec4431':'#d5dbdd',56,y,28,5);
          rect(c,'#bac7cd',171,y,29,5);
        }
      });
      const base=plate(desk,paint(quadrant,true),x,-.418,-1.219,.173,.294);
      base.rotation.x=-1.47;
      box(desk,graphite,x,-.446,-1.219,.177,.047,.303).rotation.x=.1;
      const pivot=new T.Group();desk.add(pivot);pivot.position.set(x,-.42,-1.2);
      handles.push(pivot);
      rod(pivot,silver,[0,0,0],[0,.101,0],.014);
      rod(pivot,graphite,[0,0,0],[0,.055,0],.022);
      rod(pivot,grip,[-.089,.105,0],[.089,.105,0],.023);
      for(const p of [-1,1]){
        rod(pivot,rubber,[p*.08,.105,0],[p*.093,.105,0],.025);
        rod(pivot,silver,[p*.066,.105,0],[p*.072,.105,0],.0234);
      }
    }
    // The recessed row beneath the speedometer stays below the sight line.
    for(let i=0;i<9;i++){
      const x=(i-4)*.066;
      box(desk,dark,x,-.417,-1.279,.057,.016,.061);
      box(desk,ink([0x965340,0x63767e,0x63767e,0x63767e,0x63767e,0x4e8882,0xb0864c,0x40586c,0x864944][i]),x,-.406,-1.279,.043,.012,.043);
    }
    const white='#ecf0ef',green='#99f5a1',amber='#ffd27d',red='#ff755f',blue='#88c7f8';
    function label(x,text,u,v,size,color=white,align='left',maxWidth=610){
      x.font='500 '+size+'px '+SHARE_FONT;
      x.textAlign=align;x.textBaseline='middle';x.fillStyle=color;x.fillText(text,u,v,maxWidth);
    }
    const fill=(x,c='#050b14')=>rect(x,c,0,0,640,384);
    function title(x,l,r){
      fill(x);rect(x,'#24394f',6,6,628,58);
      label(x,l,21,35,34);label(x,r,615,35,31,white,'right');
    }
    function field(x,s,u,v,w,h,c,fs=34){
      x.strokeStyle=c;x.lineWidth=3;x.strokeRect(u,v,w,h);
      label(x,s,u+w/2,v+h/2,fs,c,'center',w-8);
    }
    let prevSpeed,prevSystem,prevRoute;
    function update(dt){
      const notch=S.phase==='run'?S.notch:-8,speed=Math.round(S.v*3.6),bc=brakePressure();
      const limit=currentLimit(),over=S.atpOver||S.v*3.6>limit+1;
      const kph=over?red:amber,km=(S.pos/1000).toFixed(1);
      const next=STATIONS[S.next]||STATIONS.at(-1),remain=Math.max(0,next.pos-S.pos);
      const mode=notch===-9?'EB':notch===0?'N':notch>0?'P'+notch:'B'+(-notch);
      const response=1-Math.exp(-dt*15);
      handles[0].rotation.x+=(-.42+Math.max(-notch,0)*.105-handles[0].rotation.x)*response;
      handles[1].rotation.x+=(-.38+Math.max(notch,0)*.167-handles[1].rotation.x)*response;
      const sk=[speed,limit,over,km,mode].join();
      if(sk!==prevSpeed){
        prevSpeed=sk;
        const x=main.x;fill(x);
        field(x,'ATC',18,14,96,48,over?red:green);
        field(x,mode,129,14,90,48,notch===-9?red:white);
        const scale=S.express?expressScale(limit):null;
        const top=scale?.max??400,step=scale?.major??50;
        const px=28+584*clamp(limit/top,0,1);
        const cx=clamp(px,65,575);
        x.strokeStyle=green;x.lineWidth=4;x.beginPath();x.arc(cx,124,55,0,7);x.stroke();
        label(x,limit,cx,123,limit>=10000?32:limit>=1000?40:56,green,'center',98);
        x.fillStyle=green;x.beginPath();x.moveTo(px-14,185);x.lineTo(px+14,185);x.lineTo(px,210);x.fill();
        for(let i=0;i<80;i++)rect(x,i*top/80<speed?kph:'#435d73',28+i*7.3,218,6.6,21);
        for(let i=0;i<=top;i+=step)label(x,i,28+584*i/top,260,scale?19:25,white,'center',52);
        field(x,km+' km',19,318,178,46,'#c4d3e1',31);
        x.strokeStyle='#b2cce8';x.lineWidth=4;x.strokeRect(331,288,277,81);
        label(x,speed,514,328,speed>=10000?54:speed>=1000?68:78,kph,'right',172);
        label(x,'km/h',591,343,23,white,'right');
        main.map.needsUpdate=true;
        fill(ledX);
        label(ledX,'ATC',96,47,32,green,'center');
        label(ledX,limit,96,128,limit>=10000?56:limit>=1000?72:84,green,'center',178);
        label(ledX,speed,96,258,speed>=10000?56:speed>=1000?72:84,kph,'center',178);
        label(ledX,'km/h',96,339,31,white,'center');
        led.needsUpdate=true;
      }
      const sys=[mode,bc,S.doors,over].join();
      if(sys!==prevSystem){
        prevSystem=sys;
        [over?0xff3512:0x58ee89,S.doors?0xffad35:0x6acc96,notch>0?0x67d2fa:0x273339,notch<0?0xffb153:0x273339]
          .forEach((c,i)=>lamps[i].material.color.setHex(c));
        const x=brakes.x;
        title(x,L('制動壓力','Brake pressure','ブレーキ圧力'),'BC   kPa');
        for(let i=0;i<=5;i++){
          const a=Math.PI*(.79+i*.283);
          const px=Math.cos(a),py=Math.sin(a);
          x.strokeStyle=white;x.lineWidth=4;x.beginPath();x.moveTo(207+px*125,239+py*125);x.lineTo(207+px*109,239+py*109);x.stroke();
          label(x,i*100,207+px*81,239+py*81,27,white,'center');
        }
        x.lineWidth=7;x.strokeStyle=blue;x.beginPath();x.arc(207,239,132,.79*Math.PI,2.205*Math.PI);x.stroke();
        const a=Math.PI*(.79+bc*.00283);
        x.strokeStyle=amber;x.beginPath();x.moveTo(207,239);x.lineTo(207+122*Math.cos(a),239+122*Math.sin(a));x.stroke();
        label(x,bc,207,322,48,white,'center');
        field(x,mode,402,105,187,101,notch===-9?red:amber,70);
        brakes.map.needsUpdate=true;
        const c=status.x;
        title(c,'N700ST',L('車輛監控','Train monitor','車両情報'));
        const doors=S.doors?amber:green;
        for(let i=0;i<12;i++){
          const x=19+i*50;
          rect(c,'#9aafc3',x,132,47,51,[i===0?20:4,i===11?20:4,3,3]);
          rect(c,doors,x+5,151,9,30);rect(c,doors,x+32,151,9,30);
          label(c,i+1,x+23,105,25,white,'center');
        }
        label(c,S.doors?L('車門開啟','Doors open','開扉'):L('車門關妥','Doors closed','閉扉'),24,235,37,doors);
        field(c,'ATC',428,206,176,57,over?red:green);
        rect(c,'#354d61',20,281,596,3);
        label(c,'BC   '+bc+' kPa',27,331,37,white);
        label(c,mode,603,330,51,amber,'right');
        status.map.needsUpdate=true;
      }
      const dist=remain>1000?(remain/1000).toFixed(1)+' km':Math.round(remain)+' m';
      const clock=fmtClock(BASE_CLOCK+S.t),rk=[clock,S.next,S.doors,dist].join();
      if(rk!==prevRoute){
        prevRoute=rk;
        const x=route.x;title(x,L('行車資訊','Service','運行情報'),clock);
        label(x,S.doors?L('停靠','At','停車中'):L('下一站','Next','次は'),22,110,33,blue);
        label(x,stName(next),22,189,68,white,'left',593);
        label(x,dist,610,277,58,amber,'right');
        label(x,stName(STATIONS.at(-1)),25,346,36,white);
        route.map.needsUpdate=true;
      }
    }
    return {desk,panel,update};
  }
  let consoleST;
  function cab(visible,dt,factor){
    if(!visible&&!consoleST)return;
    consoleST??=buildDesk();
    const {desk,panel,update}=consoleST;
    desk.visible=visible;
    if(!visible)return;
    // The brake and route screens span x = -.791 … 1.124. Centre their
    // combined footprint on a narrow windscreen, leaving space for the seal.
    const compact=clamp((2.6-cam.aspect)/.6,0,1);
    const scale=1-.045*compact;
    desk.scale.set(scale,scale,1);
    desk.position.x=-.1665*scale*compact;
    desk.position.y=-.44*(factor-scale);
    panel.rotation.x=-.24/(factor*factor);
    update(dt);
  }
  return {consist,cab};
}
