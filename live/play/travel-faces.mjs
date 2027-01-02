import * as T from 'three';

// A tapered cheek and jaw with a raised bridge, tip of the nose and chin.
// The same vertex profile carries the painted eyes, lips and skin shading.
// Rows give height, half width, front/back extent and nose relief in metres.
const profile=[
  [.014,0,.054,.054,0],[.02,.029,.079,.016,0],
  [.034,.048,.088,-.036,0],[.05,.06,.09,-.053,0],[.056,.063,.093,-.065,0],
  [.066,.067,.094,-.075,0],[.078,.072,.093,-.083,.001],
  [.085,.075,.093,-.089,.009],[.092,.078,.094,-.093,.017],
  [.102,.081,.095,-.098,.013],[.115,.083,.094,-.102,.01],
  [.127,.084,.092,-.103,.008],[.14,.085,.094,-.104,.004],
  [.155,.086,.098,-.104,.001],[.18,.084,.097,-.103,0],
  [.207,.075,.087,-.092,0],[.229,.052,.066,-.074,0],
  [.241,.021,.037,-.039,0],[.244,0,.002,-.002,0]
];
const tau=2*Math.PI;

function faceShape(feminine){
  const xyz=[],uv=[],color=[],idx=[],n=32;
  for(let j=0;j<profile.length;j++){
    const [y,rx,front,back,nose]=profile[j];
    for(let i=0;i<n;i++){
      // More segments near the centre line model the tiny nose in profile.
      const a=(i-n/2)*tau/n,theta=a-Math.sin(a)*.52;
      const c=Math.cos(theta),s=Math.sin(theta);
      const x=-rx*s*(feminine?1:1+.087*Math.max(0,1-y/.14));
      const mid=(front+back)*.5,r=(front-back)*.5;
      const rise=c>0?nose*Math.exp(-Math.pow(x/(y<.1?.011:.014),2)):0;
      const z=-mid-r*c-rise;
      xyz.push(x,y,z);
      uv.push(c>0?.5-x/.202:x>0?0:1,1-(.235-y)/.223);
      const light=(.79+.21*c-.13*s)*(y<.056?.8+.2*y/.056:1);
      color.push(light+.08*Math.abs(s)**8,light,light+.018);
      const k=j*n+i,l=j*n+(i+1)%n;
      if(j+1<profile.length)idx.push(k,l,k+n,l,l+n,k+n);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  return g;
}

function portrait(head,style,skin,hat){
  const feminine=style===1||style===3,glasses=style===4;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
  const mesh=new T.Mesh(faceShape(feminine),material);
  head.add(mesh);
  const c=canvas.getContext('2d');
  c.scale(.5,.5);
  c.lineJoin=c.lineCap='round';
  const eye=feminine?'#351d1b':'#302323';
  const fill=color=>{c.fillStyle=color;c.fill();};
  const stroke=(color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.stroke();};
  const oval=(x,y,w,h,color)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);fill(color);
  };
  function glow(x,y,w,h,color){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    oval(0,0,1,1,g);c.restore();
  }
  const arc=(x,y,u,v,a,b,w,color)=>{
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);stroke(color,w);
  };
  let saved;
  return (mood,now,tint)=>{
    material.color.copy(tint);
    const happy=['dance','clap','wave','heart','jump'].includes(mood);
    const blink=mood==='idle'&&now>0&&(now+skin%3300+style*637)%(3600+style*413)<105;
    const state=blink?'blink':mood;
    if(saved===state)return;
    saved=state;
    c.fillStyle='#'+skin.toString(16).padStart(6,'0');c.fillRect(0,0,512,512);
    glow(224,243,215,298,'#fff0cb48');
    const shade=c.createLinearGradient(0,80,0,302);
    shade.addColorStop(0,'#30102ac0');shade.addColorStop(.5,hat?'#4b160e59':'#48182120');shade.addColorStop(1,'#4b181400');
    c.fillStyle=shade;c.fillRect(0,0,512,302);
    for(const s of [-1,1]){
      // Draw mirrored eyelids around the inner corner, keeping catchlights
      // on the same side of each iris.
      c.save();c.translate(256+s*88,252);c.scale(s*1.05,feminine?1.05:.89);
      glow(18,62,78,46,feminine?'#ee665164':'#d65c3854');
      glow(-8,6,61,43,'#7f341958');glow(0,-17,66,32,'#68241a52');
      arc(-37,-18,3,-47,44,-25,3,'#92452c8c');
      const frown=mood==='strain'||mood==='dazed';
      c.beginPath();c.moveTo(-42,frown?-28:-47);
      c.quadraticCurveTo(-4,-66,24,-62);c.lineTo(53,-48);
      c.quadraticCurveTo(15,-61,-35,frown?-14:-34);c.closePath();fill(eye);
      if(blink||mood==='sleep'||happy){
        arc(-33,7,0,happy?-18:23,40,2,8,eye);
      }else{
        c.beginPath();c.moveTo(-38,7);
        c.bezierCurveTo(-29,-19,8,-29,40,-7);
        c.bezierCurveTo(28,21,-10,27,-38,7);
        fill('#fff6df');
        c.save();c.clip();
        const iris=c.createLinearGradient(0,-16,0,24);
        iris.addColorStop(0,'#18141b');iris.addColorStop(.63,'#603525');iris.addColorStop(1,'#bc7c39');
        oval(-5,0,21,24,iris);stroke('#241a1a',4);
        oval(-5,-4,11,16,'#1c161c');
        oval(-5-s*9,-8,5.5,5.7,'#fffef7');oval(-5+s*8,9,2.7,2.7,'#ffdda9');
        c.restore();
        c.beginPath();c.moveTo(-40,10);c.bezierCurveTo(-31,-22,5,-32,41,-11);
        c.lineTo(52,-15);c.lineTo(40,-2);
        c.quadraticCurveTo(2,-31,-40,10);fill(eye);
        arc(-22,16,2,24,27,11,2.4,'#6e3027');
      }
      if(glasses){
        c.beginPath();c.ellipse(1,0,68,55,-.08,0,tau);stroke('#352e2b',6);
        arc(35,-39,56,-28,58,-12,3,'#fff3ceb0');
        arc(68,-9,93,-16,119,-19,7,'#362421');
      }
      c.restore();
    }
    if(glasses)arc(236,243,256,233,276,243,6,'#40312c');
    glow(243,310,13,46,'#ffedbc80');
    glow(269,317,22,33,'#a6422639');
    glow(254,341,25,11,'#8f322069');
    arc(240,336,243,333,248,337,3,'#883e2a');
    arc(264,337,269,333,272,336,3,'#883e2a');
    glow(251,326,12,7,'#fff1ccbd');
    glow(256,398,50,14,feminine?'#bd403d92':'#a246304d');
    glow(256,413,26,7,'#933f2872');
    if(mood==='startled'||mood==='throw')oval(256,393,14,11,'#73362a');
    else if(happy){
      c.beginPath();c.moveTo(214,383);c.quadraticCurveTo(256,404,298,383);
      c.quadraticCurveTo(256,433,214,383);fill('#873629');
      arc(227,390,256,402,285,390,5,'#fff3de');
    }else arc(211,387,255,mood==='strain'?380:405,301,384,5.4,'#753026');
    arc(242,402,256,405,266,401,3,'#ffd3ae');
    map.needsUpdate=true;
  };
}

export function sculpt({head,loft,part,style,skin,hair,hat,coat,trim}){
  const uniform=style===0,bob=style===1,bun=style===3;
  const short=!(bob||bun);
  // Hair tucks under the crown, even with a wide parting or a peaked cap.
  const strand=(rows,n=8,c=hair)=>loft(head,c,rows.map(([x,y,z,w,d,l])=>
    [.001*y,.001*w,.001*d,.001*x,.001*z,l]),n,.9,(hat||uniform)&&(c===hair||c===strandColor));
  const strandColor=new T.Color(hair).multiplyScalar(1.45).getHex();
  for(const s of [-1,1]){
    part(head,skin,s*.084,.104,-.006,.031,.056,.033,.96,-s*.22);
    part(head,0xc16b51,s*.092,.106,-.015,.012,.03,.015,.94,-s*.22);
    if(!short)part(head,0xffc374,s*.089,.079,-.016,.012,.015,.012);
  }
  // Nape, crown and tapered wisps around the ears.
  strand([[0,bob?7:57,66,83,48,.59],[0,bob?38:85,67,146,96,.78],[0,134,57,181,131,.99],
    [0,181,26,189,182,1.14],[0,218,2,161,182,1.32],[0,243,0,122,137,1.08],[0,255,0,61,88]],16);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const side=s*(87-i*15);
      strand([[side+s*4,bob?10+i*4:55+i*4,28+i*27,4,7,.7],
        [side+s*3,bob?31:77,27+i*24,27,42,.97],
        [side,bob?85:111,25+i*26,36,41,1.24],
        [side*.94,148,14+i*26,37,48,1.14],[side*.68,205,5+i*24,60,38,.97]],6);
    }
    strand([[s*(bob?98:81),bob?0:86,-25,3,6,.69],
      [s*86,bob?60:118,-38,bob?40:20,35,.96],
      [s*84,151,-38,37,60,1.32],[s*70,191,-41,53,72,1],[s*40,232,-40,33,53]],10);
    if(bob||bun)strand([[s*80,bob?42:54,-57,3,4,.78],[s*75,107,-62,9,14,1.3],
      [s*82,146,-60,16,21],[s*65,186,-57,30,34]],6,strandColor);
  }
  // Asymmetric fringe. Vary parting, length and the locks silhouetted
  // against the sky, even at distances where the eyes are only a pixel.
  const parting=bun?7:bob?26:style===2?-19:16;
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const centre=parting+s*(16+i*16),reach=s*(33+i*15)+(3-i)*parting*.39;
      const y=(short?[146,156,149,128]:[158,143,126,98])[i]+s*5;
      const z=-105+i*i*5;
      strand([[reach,y,z,2,4,.74],[reach-s*15,y+(196-y)*.47,z-3,18,16,1.13],
        [centre-s*5,196+i*2,z+5,32,45,1.38],[centre*.79,227+i*2,z+24,43,51,1.16],
        [centre*.64,246,z+47,38,48]],8,i===1?strandColor:hair);
    }
    if(!hat&&!uniform)strand([[s*107,172,-21,2,2],[s*94,188,-36,14,17,1.27],
      [s*71,215,-45,42,31,1.38],[s*42,246,-26,25,38]],6);
  }
  if(style===2&&!hat){
    // Ruffled crown and an off-centre sweep across the parting.
    strand([[5,197,-46,135,108],[4,232,-43,158,134,1.27],
      [9,253,-31,119,97,1.16],[10,264,-12,75,62],[5,270,-15,29,34]],12);
    for(const s of [-1,1]){
      strand([[s*32,205,-47,49,82],[s*53,235,-41,55,87,1.28],
        [s*45,251,-37,43,58,1.17],[s*23,265,-28,29,35],[s*11,269,-20,9,11]],8);
      strand([[s*45,166,0,38,58],[s*63,204,-35,70,89,1.24],
        [s*65,219,-32,62,68,1.22],[s*53,241,-24,45,53],[s*31,256,5,6,12]],8,strandColor);
    }
  }
  if(bun){
    const high=!hat;
    part(head,hair,0,high?.236:.102,high?.079:.133,.125,.117,.124,.92,0,0,16);
    part(head,trim,0,high?.212:.095,high?.065:.112,.11,.022,.089,.88,0,high?.5:1.37);
  }
  if(uniform||hat===1){
    const cap=uniform?0x18344c:coat;
    strand([[0,175,1,211,233,.62],[0,187,1,214,234],[0,224,4,207,224,1.08],
      [0,248,6,uniform?218:161,uniform?227:178],[0,264,3,uniform?201:94,uniform?222:127],
      [0,268,5,45,81]],18,cap);
    strand([[0,179,-100,165,145,.49],[0,186,-101,167,146],[0,191,-99,149,132]],18,uniform?0x182332:trim);
    if(uniform)strand([[0,192,2,219,240],[0,200,2,219,240]],18,0xe8b75b);
    part(head,uniform?0xf6bf59:0xfff0c4,0,.22,-.111,.027,.029,.009,.53,.65);
    if(uniform)for(const s of [-1,1])part(head,0xe8b75b,.021*s,.22,-.112,.024,.007,.005,.66,.19*s);
    if(!uniform)part(head,trim,0,.268,0,.024,.014,.024);
  }else if(hat===2){
    strand([[0,178,0,210,224],[0,218,0,223,247],[0,257,11,185,211],[0,288,24,55,80]],18,coat);
    strand([[0,168,0,217,245],[0,173,0,226,251],[0,201,0,223,250],[0,208,0,215,244]],18,trim);
    part(head,0xffe4bd,0,.301,.037,.059,.064,.063,.96);
  }else if(hat===3){
    strand([[0,186,0,229,247,.7],[0,238,0,199,221,1.02],[0,266,0,162,181],
      [0,274,0,124,144]],20,0xe8b466);
    strand([[0,186,0,231,250],[0,213,0,221,237]],20,0x993e29);
    strand([[0,211,0,224,240],[0,215,0,223,239]],20,0xf4c270);
    strand([[0,167,0,362,367,.54],[0,173,0,373,378,.97],[0,178,0,371,379,1.17],
      [0,187,0,225,252,1.29]],26,0xeab366);
  }
  return portrait(head,style,skin,hat||uniform);
}
