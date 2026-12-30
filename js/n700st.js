/* Taiwan HSR 700T, N700ST and Tokaido N700S. Metres from the nose and rail.
 * Additional three-quarter views of TR17 and J2: art/rolling-stock/700t.webp
 * and n700s.webp. See art/rolling-stock/CREDITS.md for the photo sources.
 * 700T: https://commons.wikimedia.org/wiki/File:THSR_700T_frontnose_20130807.jpg
 * N700S: https://commons.wikimedia.org/wiki/File:N700S_J1_leaving_Shinagawa_(20230801164904).jpg
 * JR Central's nose, shoulder and belt design: https://jr-central.co.jp/news/release/_pdf/000034313.pdf
 * Shape and paint reference: https://www.thsrc.com.tw/event/thsr20/n700st/index.html
 * The sections below are fitted by eye, not manufacturer drawings. */
export function highSpeedTrain({T,tex,scene,cam,rail,windows,firstOnly=false},model){
  const classic=model==='t700',japan=model==='n700s';
  const city=windows?.cityFinish&&windows;
  const clamp=T.MathUtils.clamp,smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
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
    [0,0,1.015,1.015,0,.565],[.032,.392,1.092,1.075,.057,.55],
    [.14,.815,1.213,1.161,.114,.52],[.43,1.177,1.426,1.306,.171,.457],
    [1,1.395,1.799,1.47,.243,.353],[1.7,1.498,2.238,1.595,.285,.273],
    [2.45,1.556,2.68,1.73,.32,.21],[3.4,1.585,3.126,1.934,.388,.2],
    [4.4,1.62,3.415,2.28,.5,.2],[5.3,1.645,3.54,2.73,.55,.2],
    [6.4,1.667,3.59,3.18,.58,.2],[7.8,1.685,3.6,3.49,.61,.21],
    [10,1.69,3.6,3.55,.61,.21],[27,1.69,3.6,3.55,.61,.21]
  ]:[
    [0,0,1.03,1.03,0,.405],[.045,.36,1.21,1.185,.165,.39],
    [.20,.75,1.36,1.315,.244,.37],[.53,1.04,1.50,1.49,.271,.335],
    [1.15,1.29,1.68,1.72,.281,.297],[2.4,1.49,1.98,2.055,.32,.25],
    [3.5,1.57,2.24,2.24,.37,.21],[4.2,1.6,2.46,2.32,.39,.21],
    [5.2,1.625,2.94,2.42,.405,.21],[6.2,1.64,3.32,2.58,.432,.21],
    [7.4,1.662,3.51,2.95,.485,.21],[8.75,1.675,3.56,3.32,.53,.21],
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
    const [s,,spine,shoulder,roll]=r,q=Math.abs(u);
    const edge=clamp((q-.72)/.28,0,1);
    const shoulderMix=classic?.82*smooth(.33,.985,q)+.18*q*q:smooth(.22,.835,q);
    // Two raised wing edges run back from the lamps, with a shallow channel
    // between each edge and the central fairing. Die out before the doors.
    const wing=classic?0:smooth(1.63,2.82,s)*(1-smooth(4,7.85,s));
    const crest=.071*smooth(.60,.815,q)*(1-smooth(.815,.93,q))-.038*smooth(.06,.38,q)*(1-smooth(.38,.63,q));
    const crown=(classic?.058:.036)*smooth(.5,2,s)*(1-smooth(6,11,s))*q*q;
    return spine+(shoulder-spine)*shoulderMix+wing*crest-crown*(1-edge)-roll*(1-Math.sqrt(1-edge*edge));
  }
  function flank(end,length,rows,pitch=1.04){
    const panes=[];
    const map=tex(end?1920:1280,end?288:192,(x,w,h)=>{
      x.scale(w/length,h/3.8);
      rect(x,gradient(x,0,3.8,[[0,'#d6dce1'],[.13,'#f6f8fb'],[.21,'#fefefe'],[.39,'#edf2f9'],[.51,'#f3f6f9'],[.67,'#d8dfe5'],[.72,'#c5cdd6'],[1,'#a2abb0']]),0,0,length,3.8);
      // Weathered spine, gutter and flush fasteners use the same texture as
      // the flanks. No separate meshes for the panels along the consist.
      const roof=end?(classic?6.3:8):0;
      rect(x,gradient(x,0,.35,[[0,'#dacfc3'],[.5,'#e2dad4'],[1,'#f2f4f7']]),roof,0,length-roof,.35);
      for(const y of [.064,.26,.33]){
        rect(x,'#939ca6',roof,y,length-roof,.015);
        rect(x,'#f6f8fa',roof,y+.015,length-roof,.015);
      }
      for(let i=length-.65;i>roof;i-=2.15){
        rect(x,'#a7a7a8',i,0,.014,.33);
        rect(x,'#f7f9fc',i+.016,0,.018,.33);
        for(const y of [.103,.221])rect(x,'#86888b',i-.08,y,.03,.017);
      }
      rect(x,gradient(x,2.76,1.04,[[0,'#4e5965'],[.034,'#a3abb3'],[.18,'#8b96a1'],[.47,'#626d78'],[.73,'#45505e'],[.83,'#212a37'],[1,'#131d26']]),0,2.76,length,1.04);
      for(let i=end?5.43:.03;i<length;i+=1.61){
        rect(x,'#414d58',i,2.78,.016,.8);
        rect(x,'#c6cdd3',i+.017,2.8,.012,.65);
        for(const dx of [.08,1.52]){
          rect(x,'#394550',i+dx,2.86,.031,.031);
          rect(x,'#283039',i+dx,3.34,.052,.033);
          rect(x,'#909ba4',i+dx,3.37,.05,.016);
        }
        if(i%5<1.6){
          rect(x,'#56616b',i+.19,2.95,1.19,.43,.035);
          for(let j=0;j<8;j++){
            rect(x,'#212d37',i+.22,2.98+j*.049,1.13,.028);
            rect(x,'#b0bbc5',i+.22,3.01+j*.049,1.13,.012);
          }
        }
      }
      // Recessed fairings over the two trucks and a continuous lower lip.
      for(const center of [end?length/2-6.1:3.79,length-3.79]){
        const a=center-2.02;
        rect(x,'#34414c',a,2.76,4.04,.86,.07);
        rect(x,gradient(x,2.76,.86,[[0,'#c3cbd2'],[.05,'#8c969e'],[.53,'#53606a'],[.9,'#35404b'],[1,'#202731']]),a+.021,2.79,3.998,.8,.05);
        for(const z of [.12,1,1.83,2.21,3.04,3.92]){
          rect(x,'#3e4952',a+z,2.87,.044,.027);
          rect(x,'#c0c8ce',a+z,2.9,.044,.015);
        }
        for(const z of [.8,3.24]){
          rect(x,'#313d48',a+z-.26,3.18,.52,.28,.06);
          rect(x,'#657079',a+z-.236,3.2,.47,.23,.05);
          rect(x,'#364551',a+z-.075,3.23,.15,.031,.01);
        }
      }
      if(end){
        const joint=classic?.97:.83;
        rect(x,'#838f9d',joint,1.83,.012,1.78);
        rect(x,'#ffffffab',joint+.012,1.86,.014,1.5);
        rect(x,'#4f5b65',3.48,2.73,.54,.082,.04);
        rect(x,'#9ba6b0',3.51,2.72,.47,.07,.032);
      }
      if(classic){
        x.fillStyle='#ee6716';x.beginPath();
        x.moveTo(0,end?2.713:2.02);
        if(end)x.bezierCurveTo(.94,2.135,2.86,2.02,5.3,2.02);
        x.lineTo(length,2.02);x.lineTo(length,2.32);
        if(end){
          x.lineTo(9.25,2.32);x.bezierCurveTo(8.8,2.32,8.48,2.75,8.24,2.75);
          x.lineTo(3.3,2.77);x.bezierCurveTo(2,2.78,.9,2.881,0,2.886);
        }else x.lineTo(0,2.32);
        x.fill();
        x.fillStyle='#30343a';x.beginPath();
        if(end){x.moveTo(9.85,2.02);x.quadraticCurveTo(10.08,1.9,10.56,1.9);}
        else x.moveTo(0,1.9);
        x.lineTo(length,1.9);x.lineTo(length,2.02);x.lineTo(0,2.02);x.fill();
        if(end){
          x.beginPath();x.moveTo(8.16,2.76);x.bezierCurveTo(8.55,2.56,8.67,2.32,9.22,2.32);
          x.lineTo(11.06,2.32);x.bezierCurveTo(10.62,2.32,10.29,2.76,10.1,2.76);x.fill();
          rect(x,'#8739167a',.97,2.28,.012,.47);
        }
      }else if(japan){
        // Broad blue ribbon above the pinstripe, forking at the cab door.
        const start=end?9.84:0;
        rect(x,'#103577',start,1.92,length-start,.205);
        rect(x,'#103577',start,2.20,length-start,.072);
        if(end){
          x.fillStyle='#103577';x.beginPath();
          x.moveTo(4.82,2.26);x.lineTo(7.63,1.92);x.lineTo(9.08,1.92);
          x.lineTo(8.03,2.079);x.lineTo(8.63,2.14);x.lineTo(7.61,2.105);x.fill();
          x.beginPath();x.moveTo(8.28,2.083);x.lineTo(9.38,1.92);x.lineTo(start,1.92);
          x.lineTo(start,2.125);x.lineTo(9.27,2.125);x.fill();
          x.beginPath();x.moveTo(8.54,2.111);x.lineTo(start,2.20);x.lineTo(start,2.272);x.fill();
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
        rect(x,'#a2acb2',5.57,2.49,.012,.27);
      }else{
        rect(x,'#252b31',0,1.88,length,.14);
        rect(x,'#ff7412',0,2.02,length,.24);
      }
      function windowAt(cx,y,ww,hh,row=-1){
        const x0=cx-ww/2,r=Math.min(ww*.45,.145);
        if(row>=0)panes.push([x0,y,ww,hh,r,true]);
        rect(x,'#9aa5ae',x0-.015,y-.015,ww+.03,hh+.03,r);
        rect(x,'#182331',x0,y,ww,hh,r);
        rect(x,gradient(x,y,hh,[[0,'#101e2a'],[.22,'#233c4c'],[.59,'#405967'],[.66,'#344b55'],[1,'#1a2835']]),x0+.028,y+.028,ww-.056,hh-.056,r*.86);
        if(row>=0){
          // Seat backs, occasional partly lowered shades and sky reflection.
          rect(x,'#162736ad',x0+.056,y+.57*hh,ww*.44,.29*hh,.044);
          rect(x,'#bbb6a841',x0+.07,y+.57*hh,ww*.399,.077*hh,.027);
          if(row%7===4||row%11===7)rect(x,'#97a8abcc',x0+.038,y+.037,ww-.076,hh*(row%2?.23:.39),[r*.72,r*.72,0,0]);
        }
        rect(x,'#bbdae060',x0+.062,y+hh*.326,ww-.124,.027);
        rect(x,'#c9d9e467',x0+.082,y+.057,ww-.164,.017);
      }
      function door(cx,driver){
        const w=driver?.706:classic?.79:.873;
        x.beginPath();x.roundRect(cx-w/2,.68,w,1.86,[.163,.163,.041,.041]);
        x.strokeStyle='#626d79';x.lineWidth=.021;x.stroke();
        for(const d of [-1,1])rect(x,'#ffffff80',cx+d*(w/2-.029),.866,.013,1.61);
        rect(x,'#313c4b',cx-w/2+.05,2.537,w-.10,.044,.011);
        rect(x,'#b3b8bc',cx-w/2+.05,2.563,w-.10,.014);
        windowAt(cx,classic?.991:.79,driver?.247:classic?.344:.373,classic?.552:.668);
        if(driver||classic){
          rect(x,'#424d59',cx+w*.211,1.639,.102,.16,.018);
          rect(x,'#bdc6cb',cx+w*.211+.01,1.65,.08,.111);
          rect(x,'#3d4753',cx+w*.211+.026,1.675,.05,.048);
        }
      }
      if(end&&classic)door(7.65,true);
      else if(end){door(8.62,true);door(9.63,false);}
      else door(1.45,false);
      if(!end||classic||japan)door(length-(japan&&end&&rows===15?1.18:1.43),false);
      const first=end?(classic?9.31:rows===15?10.62:10.8):2.56;
      for(let i=0;i<rows;i++)windowAt(first+i*pitch,classic?1.014:.999,classic?.67:.499,classic?.61:.692,i);
      for(const display of [end?(classic?8.92:10.56):2.34,length-3.238]){
        rect(x,'#8a96a1',display-.02,.593,1.114,.294,.036);
        rect(x,'#122031',display,.611,1.075,.257,.034);
        rect(x,'#50918a',display+.05,.65,.205,.16,.012);
        for(let i=0;i<8;i++){
          rect(x,'#ebbc6e',display+.311+.085*i,.67,.053,.064);
          rect(x,'#a87640',display+.311+.085*i,.767,.044,.02);
        }
        rect(x,'#394655',display-.353,.606,.242,.26,.026);
        rect(x,'#bbc6ce',display-.309,.653,.147,.151,.056);
        rect(x,'#5c6a71',display-.285,.727,.104,.023);
      }
      for(const s of [.024,length-.072])if(!end||s>1){
        rect(x,'#7d868a',s,0,.042,3.64);rect(x,'#485054',s+.015,0,.015,3.64);
      }
    });
    const material=paint(map);
    material.vertexColors=true;
    if(japan){material.roughness=.335;material.metalness=.045;}
    windows?.add(material,panes,false,length,3.8);
    return city?city.cityFinish(material):material;
  }
  function body(parent,end,length,mat){
    // Dense sections at the round tip, few vertices over the saloon.
    const steps=end?[0,.009,.025,.045,.085,.135,.2,.29,.4,.53,.72,.92,1.15,
        ...Array.from({length:52},(_,i)=>1.3+.15*i),9.32,9.7,10.1,10.7,11.4,12.5,14.2,16,length-.015]:[.015,length-.015];
    const sections=steps.map(s=>section(end?s:17));
    for(const side of [-1,1]){
      const curve=end?(firstOnly?56:40):12;
      const tint=[];
      const m=patch(parent,mat,curve+5,steps.length-1,side,(u,v)=>{
        const j=Math.round(v*(steps.length-1)),i=Math.round(u*(curve+5));
        const r=sections[j],s=steps[j];
        let w=r[1],y=r[3]-r[4],inset=0;
        if(i<=curve){
          const q=Math.sin(i/curve*Math.PI/2);
          w*=q;y=top(r,q);
        }else{
          const t=i-curve;
          const chin=end?1-smooth(.4,4.7,s):0;
          y+=[0,.32,.68,.9,1,1][t]*(r[5]-y);
          w*=[1,.999,.979,.936,.877,0][t]-chin*[0,.013,.073,.127,.212,0][t];
          // Recess the skirt under the nose, leaving a rounded chin.
          inset=[0,.034,.186,.417,.73,.73][t]*chin;
        }
        // A subtle cool reflection under the wing and at the car ends
        // prevents loss of the white-on-white folds under a bright sky.
        const tip=end?1-smooth(4.2,8.3,s):0,q=r[1]?w/r[1]:0;
        const wing=tip*smooth(.41,.66,q)*(1-smooth(.66,.87,q));
        const occlusion=.042*tip+.089*wing+.085*(1-smooth(.18,.34,y));
        tint.push(.945-occlusion,.964-.78*occlusion,.991-.54*occlusion);
        // Use the top strip of the same atlas for roof panels and channels.
        const height=y>3.33?3.33+(.45-.4*w/1.69)*smooth(3.33,3.56,y):y;
        return [w,y,s+inset-length/2,(s+inset)/length,height/3.8];
      });
      m.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3));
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
      if(firstOnly&&side===1){
        // Seen from the uncoupled end, the rubber shroud by itself would
        // leave a gap. Close the skin using its actual final cross-section.
        const p=m.geometry.attributes.position,half=[];
        for(let i=p.count-curve-6;i<p.count;i++)half.push(new T.Vector2(p.getX(i),p.getY(i)));
        const back=half.slice(1,-1).reverse().map(v=>new T.Vector2(-v.x,v.y));
        const outline=new T.Shape(half.concat(back));
        mesh(parent,new T.ShapeGeometry(outline),shell,0,0,p.getZ(p.count-1));
      }
    }
  }

  // Keep the 700T apron nearly level across the raised cab. The N700S
  // family has a longer, lower side window sweeping back over each wing.
  function glazing(f,v,length,lift=.014){
    const edge=Math.abs(f),corner=1-Math.sqrt(1-edge**4);
    const front=classic?1.325+.151*edge**2+.387*edge**4+.383*corner:3.56+.48*edge*edge+.55*corner;
    const back=classic?4.418+.05*edge*edge-.755*corner:6.54+.58*edge*edge-.904*corner;
    const s=front+(back-front)*v,r=section(s);
    const w=f*(classic?.902+.171*Math.sin(v**1.24*2.97):.899+.325*Math.sin(v*2.36));
    return [w,top(r,w/r[1])+lift,s-length/2];
  }
  function canopy(parent,length,mat){
    patch(parent,mat,48,28,1,(u,v)=>{
      const f=Math.sin((u-.5)*Math.PI);
      return [...glazing(f,v,length),(f+1)/2,v];
    });
    // The gasket, wiper linkages and blades follow the same compound
    // curve as the glass. Bake them into one mesh for both driving ends.
    const trim=new T.Group(),rubber=ink(0x111923),alloy=ink(0x49545d);
    const at=(f,v,h)=>new T.Vector3(...glazing(f,v,length,h));
    function strip(points,r,material){
      mesh(trim,new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length-1,r,6),material);
    }
    for(const d of [-1,1]){
      const edge=[];
      for(let i=0;i<=22;i++)edge.push(at(d*Math.sin(i*Math.PI/44),0,.013));
      for(let i=1;i<=18;i++)edge.push(at(d,i/18,.013));
      for(let i=21;i>=0;i--)edge.push(at(d*Math.sin(i*Math.PI/44),1,.013));
      strip(edge,.016,rubber);
      const x=classic?.471:.05,y=classic?.237:.048;
      const arm=[at(d*x,y,.042),at(d*(classic?.404:.105),y+.062,.058),
        at(d*.287,y+.129,.062),at(d*.353,classic?.54:.47,.057)];
      strip(arm,.015,rubber);
      const blade=[];
      for(let i=0;i<=14;i++){
        const t=i/14;
        blade.push(at(d*(.388-.074*t),classic?.334+.547*t:.127+.74*t,.032));
      }
      strip(blade,.014,rubber);
      strip(blade.slice(3,12).map(p=>p.clone().setY(p.y+.014)),.008,alloy);
      for(const [r,h,c] of [[.044,.031,rubber],[.022,.058,alloy]]){
        const p=at(d*x,y,h);
        mesh(trim,new T.CylinderGeometry(r,r,.031,12),c,p.x,p.y,p.z).rotation.x=.43;
      }
    }
    const fittings=join(trim);fittings.name='windscreen-trim';parent.add(fittings);
  }
  function glass(){
    const map=tex(768,768,(x,w,h)=>{
      const bottom=classic?571:728;
      rect(x,'#0e151d',0,0,w,h);
      rect(x,gradient(x,0,bottom,[[0,'#0e141e'],[.23,'#162331'],[.56,'#233c4b'],[.77,'#142935'],[1,'#0a141d']]),15,27,w-30,bottom-27,42);
      for(const d of [-1,1]){
        x.save();x.translate(w/2,0);x.scale(d,1);
        // Dashboard under the glazing and dim reflections of the sky.
        rect(x,'#0b131e96',29,bottom-208,128,172,27);
        rect(x,'#0a121b',0,bottom-74,209,68,16);
        rect(x,'#39525d',0,bottom-72,209,5,3);
        rect(x,'#141c26',29,bottom-103,104,38,8);
        for(let i=0;i<7;i++)rect(x,'#32404b',42+i*12,bottom-94,7,3);
        x.beginPath();x.moveTo(0,145);x.quadraticCurveTo(236,151,382,303);
        x.lineTo(382,434);x.quadraticCurveTo(193,301,0,302);x.fillStyle='#c7ecff1a';x.fill();
        x.beginPath();x.moveTo(0,152);x.quadraticCurveTo(215,202,360,304);
        x.lineTo(360,315);x.quadraticCurveTo(195,198,0,158);x.fillStyle='#daeafa36';x.fill();
        x.beginPath();x.moveTo(210,0);x.bezierCurveTo(239,137,247,421,362,bottom);
        x.lineTo(384,h);x.lineTo(384,0);x.closePath();
        x.fillStyle='#11202d';x.fill();x.strokeStyle='#0b131f';x.lineWidth=17;x.stroke();
        x.strokeStyle='#566573';x.lineWidth=2;x.stroke();
        x.beginPath();x.moveTo(240,48);x.quadraticCurveTo(390,48,352,bottom-82);
        x.quadraticCurveTo(275,bottom-108,240,48);
        x.fillStyle=gradient(x,0,bottom,[[0,'#385067'],[.42,'#1d324c'],[1,'#10212a']]);x.fill();
        x.strokeStyle='#09141b';x.stroke();
        x.restore();
      }
      if(classic)rect(x,gradient(x,bottom,h-bottom,[[0,'#0a1016'],[.2,'#192331'],[1,'#0b1019']]),0,bottom,w,h-bottom);
      rect(x,'#111d2b',0,0,w,20);
      rect(x,'#111d2b',0,h-16,w,16);
    });
    const mat=paint(map);mat.roughness=.21;mat.metalness=.23;
    mat.userData.glazing=true;
    return city?city.cityFinish(mat):mat;
  }

  // The 700T lights sit inside the apron, while the newer LED projectors
  // sit at the wide end of a long silver reflector in each wing.
  function lens(tail){
    const pair=classic?[[110,129,78],[272,129,76]]:[[104,94,68],[261,101,68]];
    const map=tex(384,256,(x,w,h)=>{
      rect(x,'#111b24',0,0,w,h);
      rect(x,gradient(x,0,h,classic?[[0,'#14202d'],[.4,'#495561'],[.6,'#263543'],[1,'#101921']]:
        [[0,'#263746'],[.28,'#475665'],[.52,'#8d9ca4'],[.8,'#586b76'],[1,'#cedae0']]),8,6,w-16,h-12,29);
      for(const [u,v,r] of pair){
        const g=x.createRadialGradient(u,v,0,u,v,r);
        const stops=tail?['#962827','#71211a','#461116']:['#5c6974','#192530','#304252'];
        [...stops,'#8997a3','#424f59','#17202a','#83909d','#1f2833'].forEach((c,i)=>g.addColorStop([0,.42,.57,.595,.68,.81,.92,1][i],c));
        x.fillStyle=g;x.beginPath();x.arc(u,v,r,0,7);x.fill();
      }
      rect(x,'#e2f6ff38',14,76,w-28,7,4);
      rect(x,'#f6ffff45',22,224,w-44,3);
    });
    if(!city)return paint(map,true);
    // Only the two projectors in each wing emit light. The long silver
    // reflector around them picks up ambient light just like the fairing.
    const emissiveMap=tex(192,128,(x,w,h)=>{
      rect(x,'#000',0,0,w,h);x.scale(.5,.5);
      x.globalCompositeOperation='lighter';
      for(const [u,v,r] of pair){
        const spot=x.createRadialGradient(u,v,0,u,v,r*1.37);
        spot.addColorStop(0,tail?'#ff3427':'#fff');
        spot.addColorStop(.27,tail?'#fa1809':'#fff9eb');
        spot.addColorStop(.52,tail?'#711609':'#938471');
        spot.addColorStop(1,'#000');
        rect(x,spot,0,0,384,256);
      }
    });
    return satin(0xffffff,{map,emissiveMap,emissive:0xffffff,emissiveIntensity:1.92});
  }
  function headlights(parent,length,mat,tail){
    // The apron and the swept wing each have a different lens position.
    // Both UVs run upward along the nose, matching the flipped canvas map.
    const pair=classic?[[110,129,69,tail],[272,129,68,tail]]:[[104,94,56,tail],[261,101,56,tail]];
    function fit(nx,ny,d,at){
      const wing=patch(parent,mat,nx,ny,d,at);
      windows?.flares?.(T,wing,pair,384,256,undefined,-1,classic?.68:.51);
    }
    if(classic){
      for(const d of [-1,1])fit(14,10,d,(u,v)=>{
        const inset=.078*(1-Math.sqrt(1-(2*v-1)**4));
        return glazing(.153+inset+(.546-2*inset)*u,.026+.172*v,length,.025);
      });
      return;
    }
    for(const d of [-1,1])fit(18,14,d,(u,v)=>{
      const shoulder=.012+.369*(4*v*(1-v))**.81;
      const s=.86+1.226*v+.078*(u-.5)*Math.sin(v*Math.PI),r=section(s);
      const x=.831+.386*v+(u-.5)*shoulder;
      const lensRise=.025*Math.sin(v*Math.PI)*Math.sin(u*Math.PI);
      return [x,top(r,x/r[1])+.011+lensRise,s-length/2];
    });
  }
  // Bake small opaque metal parts once, retaining the source face normals.
  // Each bogie or collector remains one draw call on mobile.
  const hardware=satin(0xffffff,{vertexColors:true,roughness:.52,metalness:.12});
  windows?.underbody?.(hardware);
  function join(group){
    const positions=[],normals=[],colors=[],indices=[],p=new T.Vector3();
    for(const m of group.children){
      m.updateMatrix();
      const normal=new T.Matrix3().getNormalMatrix(m.matrix);
      const offset=positions.length/3,{position:pos,normal:n}=m.geometry.attributes,c=m.material.color;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(m.matrix);
        positions.push(p.x,p.y,p.z);
        p.fromBufferAttribute(n,i).applyNormalMatrix(normal);
        normals.push(p.x,p.y,p.z);
        colors.push(c.r,c.g,c.b);
      }
      const idx=m.geometry.index;
      for(let i=0;i<(idx?idx.count:pos.count);i++)indices.push(offset+(idx?idx.getX(i):i));
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    return new T.Mesh(g,hardware);
  }
  function bogie(){
    const b=new T.Group(),wheel=new T.CylinderGeometry(.43,.43,.14,13);
    const axle=new T.CylinderGeometry(.088,.088,1.686,8,true);
    const steel=satin(0x515960);
    box(b,graphite,0,.44,0,2.23,.38,3.62);
    for(const a of [-1,1]){
      mesh(b,axle,steel,0,.43,a*1.25).rotation.z=Math.PI/2;
      for(const d of [-1,1])mesh(b,wheel,steel,.718*d,.43,a*1.25).rotation.z=Math.PI/2;
    }
    return join(b);
  }
  function collector(){
    const p=new T.Group(),steel=satin(0x50575b),insulator=satin(0xada499);
    // Taper the acoustic screens at both ends, right down to the roof.
    const screen=new T.Shape(),half=classic?1.22:1.73;
    screen.moveTo(-half-1,0);screen.lineTo(-half-.34,.53);
    screen.quadraticCurveTo(-half-.22,.66,-half,.66);screen.lineTo(half,.66);
    screen.quadraticCurveTo(half+.22,.66,half+.34,.53);screen.lineTo(half+1,0);
    const wall=new T.ExtrudeGeometry(screen,{depth:.07,bevelEnabled:false,curveSegments:4});
    wall.rotateY(Math.PI/2);
    const ring=new T.CylinderGeometry(.116,.132,.025,8);
    box(p,steel,0,3.625,0,1.59,.091,3.07);
    box(p,silver,0,3.683,0,1.51,.064,2.99);
    for(const d of [-1,1]){
      mesh(p,wall,shell,d*1.05-.035,3.51,0);
      box(p,silver,d*1.05,3.556,0,.123,.055,2*half+2.04);
      for(const a of [-1,1]){
        const x=.414*d,z=a*.67;
        box(p,steel,x,3.813,z,.152,.211,.152);
        for(let k=0;k<3;k++)mesh(p,ring,insulator,x,3.753+.061*k,z);
      }
      box(p,steel,d*.414,3.942,0,.097,.098,1.648);
      box(p,graphite,0,5.425,-.59+d*.086,1.36,.047,.073);
      rod(p,steel,[d*.67,5.382,-.59],[d*.898,5.24,-.59],.026);
    }
    box(p,steel,0,3.958,-.55,.982,.135,.203);
    rod(p,steel,[0,3.964,-.55],[0,4.635,1.038],.072);
    rod(p,graphite,[0,4.635,1.038],[0,5.311,-.59],.047);
    rod(p,silver,[.077,4.591,1.008],[.077,5.239,-.59],.016);
    rod(p,graphite,[-.092,4.635,1.038],[.092,4.635,1.038],.082);
    box(p,steel,0,5.345,-.59,1.359,.115,.238);
    return join(p);
  }
  let templates;
  function cars(){
    const windscreen=glass();
    // 27 + 10 × 25 + 27 m within the simulator's existing 304 m stopping envelope.
    const frontSkin=flank(true,endLength,13);
    const rearSkin=!firstOnly&&(classic||japan)?flank(true,endLength,classic?14:15):frontSkin;
    const middle=!firstOnly&&flank(false,25,20);
    function shadow(end){
      if(city)return city.bogieShade(T,3.28,end?endLength:25,end?endLength/2-6.1:3.79,3.79);
      const map=tex(32,128,(x,w,h)=>{
        const g=x.createLinearGradient(0,0,w,0);
        for(const [a,c] of [[0,'#14172600'],[.25,'#1517267c'],[.5,'#121727ae'],[.75,'#1517267c'],[1,'#14172600']])g.addColorStop(a,c);
        rect(x,g,0,0,w,h);
        if(end){
          x.globalCompositeOperation='destination-in';
          rect(x,gradient(x,0,16,[[0,'#0000'],[.58,'#000b'],[1,'#000']]),0,0,w,h);
        }
      });
      return new T.MeshBasicMaterial({transparent:true,depthWrite:false,map});
    }
    const endShadow=!firstOnly&&shadow(true),middleShadow=!firstOnly&&shadow(false);
    const trucks=bogie(),panto=!firstOnly&&collector();
    // Recess the gangway ends slightly so they stay inside the rounded
    // corners of both adjacent cars, even as the consist enters a bend.
    const outline=new T.Shape();
    outline.moveTo(-1.38,.25);outline.lineTo(1.38,.25);
    outline.quadraticCurveTo(1.624,.45,1.624,1.24);outline.lineTo(1.624,2.89);
    outline.quadraticCurveTo(1.624,3.49,1.06,3.49);outline.lineTo(-1.06,3.49);
    outline.quadraticCurveTo(-1.624,3.49,-1.624,2.89);outline.lineTo(-1.624,1.24);
    outline.quadraticCurveTo(-1.624,.45,-1.38,.25);
    const gangway=new T.ExtrudeGeometry(outline,{depth:.25,curveSegments:4,bevelEnabled:false});
    function make(end,tail=false,skin=middle){
      const g=new T.Group(),len=end?endLength:25;
      body(g,end,len,end?(tail?rearSkin:frontSkin):skin);
      if(city&&!firstOnly)g.add((end?endShadow:middleShadow).clone());
      else if(!firstOnly)mesh(g,new T.PlaneGeometry(3.6,len),end?endShadow:middleShadow,0,-.117,0).rotation.x=-Math.PI/2;
      for(const z of [end?-6.1:-8.71,len/2-3.79]){
        const b=trucks.clone();b.position.z=z;g.add(b);
      }
      if(end){
        canopy(g,len,windscreen);headlights(g,len,lens(tail),tail);
        box(g,shell,0,3.674,1.24,.118,.167,.43);
        box(g,silver,0,3.604,1.24,.25,.065,.6);
      }
      // Flexible, nearly flush inter-car shrouds, extending into both cars.
      if(!tail)mesh(g,gangway,graphite,0,0,len/2-.125);
      if(tail)g.rotation.y=Math.PI;
      return g;
    }
    function raised(car,dir){
      const g=car.clone(),p=panto.clone();
      if(dir<0)p.rotation.y=Math.PI;
      g.add(p);return g;
    }
    const first=make(true);
    if(firstOnly)return [first];
    const mid=make(false),last=make(true,true);
    if(japan){
      // Typical fittings. Leave more room for the lavatories in odd cars
      // and use a longer seat pitch through the three Green Cars.
      const odd=make(false,false,flank(false,25,18));
      const green=make(false,false,flank(false,25,17,1.16));
      return [first,mid,odd,mid,raised(odd,1),mid,odd,green,green,green,odd,raised(mid,-1),odd,mid,odd,last];
    }
    if(classic){
      // 700T power cars with collectors are 4 and 9. The business car has wider row spacing.
      const spaced=make(false,false,flank(false,25,18));
      const business=make(false,false,flank(false,25,17,1.16));
      return [first,mid,spaced,raised(mid,1),spaced,business,spaced,mid,raised(spaced,-1),mid,spaced,last];
    }
    return [first,mid,raised(mid,1),mid,mid,mid,mid,mid,mid,raised(mid,-1),mid,last];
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
      g.visible=false;scene?.add(g);return g;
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
    const ui={desk,panel,group:desk,update};
    return typeof lightCabDesk==='function'?lightCabDesk(T,ui):ui;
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
