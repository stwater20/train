/* A fixed orthographic camera over the night shift.
   Paint distant land, buildings and cast shadows once. The projection of
   the moving vehicles uses the same ground plane as the track geometry. */
(() => {
  'use strict';
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const tau=2*Math.PI;
  function rect(g,c,x,y,w,h){
    g.fillStyle=c;g.fillRect(x,y,w,h);
  }
  function oval(g,c,x,y,w,h){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
  }
  function polygon(g,c,...coords){
    g.fillStyle=c;g.beginPath();g.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
    g.closePath();g.fill();
  }
  function line(g,c,w,...coords){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
    g.stroke();
  }
  function lamp(g,x,y,r,c,fade){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,c);light.addColorStop(.36,fade);light.addColorStop(1,fade.slice(0,7)+'00');
    rect(g,light,x-r,y-r,2*r,2*r);
  }
  function glow(g,x,y,r,daylight=false){
    lamp(g,x,y,r,daylight?'#c5fbffb0':'#ffebaea8',daylight?'#68c8ff36':'#ff9c3d48');
  }
  function diorama({back:ground,width:W,height:H,paths,nodes,theme,colors,letters}){
    const snow=theme==='snow',city=theme==='city',harbour=theme==='harbour';
    const S=clamp(Math.min(W/1060,H/433),.57,1.47);
    const quality=window.railFX?.level??1;
    const detail=quality===2&&W>=650;
    const U=W/S,V=H/S;
    const randomStream=initial=>{
      let seed=initial;
      return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    };
    const random=randomStream(497+theme.charCodeAt(0));
    const g=ground;
    const fires=[],smoke=[],glints=[],lights=[],ripples=[];
    const shore=harbour?.196:city?.097:snow?.091:.074;
    const river=y=>U*(.451+.091*Math.sin(y/V*5.9+1.4))+(harbour?-.089*U:0);
    const span=y=>clamp(U*shore*(1+.27*Math.cos(y/V*4.3)),55,257);
    const farBank=(y,side)=>river(y)+side*span(y)*.5;
    const deep=snow?'#223b6d':city?'#0f2541':harbour?'#123b51':'#183e4b';
    const land=snow?'#7587a8':city?'#203449':harbour?'#24404a':'#2a4939';
    const rW=W<650?11:17;
    // Size the trees independently of buildings. Reuse the same pixels for
    // successive clusters without re-drawing each moonlit branch.
    function tree(i){
      const c=document.createElement('canvas');
      c.width=104;c.height=148;
      const t=c.getContext('2d'),rand=randomStream(i*940+88);
      const leaves=snow?['#172740','#1a3051','#284671','#5d79aa','#abc5e5','#d3eeff']:
        city?['#0f2133','#173142','#265160','#3c746f','#609385','#809b87']:
        harbour?['#0e2130','#173042','#205055','#3d7060','#6c8761','#8ba27a']:
        ['#10232b','#173332','#245242','#427154','#7c9355','#adab62'];
      oval(t,'#020a1890',50,131,37,12);
      rect(t,'#160e19',48,79,7,54);
      rect(t,'#745342',48,79,2,52);
      if(i<5){
        for(let j=8;j>=0;j--){
          const w=10+j*3.95;
          const base=10+j*10.1;
          for(const s of [-1,1]){
            for(let k=0;k<=w;k++){
              const x=51+s*k, f=k/w,y=base+f*(10+j*.83)+Math.cos(k*.38)*1.8+rand()*4;
              const d=(1-f)*13+2;
              rect(t,leaves[0],x,y,2,Math.ceil(d+rand()*5));
              rect(t,leaves[1],x,y,2,d*.9);
              rect(t,leaves[2],x,y,2,d*.5);
              if(snow||s>0||rand()<.24)rect(t,leaves[3],x,y-1,2,d*.37);
              if(snow||rand()<.12)rect(t,leaves[s>0?5:4],x,y-2,2,snow?d*.25:1.25);
            }
          }
        }
      }else{
        oval(t,leaves[0],53,80,42,42);
        // Clusters are shaded down the crown and lit at the upper right.
        for(let n=0;n<250;n++){
          const a=rand()*tau,r=Math.sqrt(rand());
          const x=52+r*Math.cos(a)*42,y=74+r*Math.sin(a)*43;
          const l=Math.floor(clamp((x-y)*.029+2.2+rand()*1.5,1,4));
          oval(t,leaves[l-1],x,y,7,6);
          rect(t,leaves[l],x,y-5,5,4);
          if(rand()<.31)rect(t,leaves[l+1],x+1,y-5,3,2);
        }
      }
      return c;
    }
    const forest=Array.from({length:8},(_,i)=>tree(i));

    function cottage(x,y){
      const w=25+random()*17,h=19+random()*9,tile=snow?'#52658f':random()<.42?'#875054':'#4a536c';
      const timber='#38212a';
      // Footing and two walls under a tiled gable, facing the tracks.
      oval(g,'#02081989',x-4,y-2,w*.91,10);
      polygon(g,'#0c1729a8',x-w*.57,y,x+w*.54,y-8,x,y-30,x-w*1.2,y-22);
      lamp(g,x,y,36,'#ffb2526e','#dd742138');
      g.save();g.translate(x-w*.58,y);
      polygon(g,'#3b2935',0,0,-10,-9,-10,-h-9,0,-h);
      rect(g,'#745044',0,-h,w,h);
      rect(g,'#332638',-1,-3,w+2,4);
      for(const n of [0,.31,.68,.95])rect(g,timber,n*w,-h,2,h-2);
      polygon(g,'#a0704d',0,-h,w*.5,-h-13,w,-h);
      polygon(g,tile,-3,-h,-14,-h-9,w*.5-10,-h-24,w*.5+1,-h-15);
      polygon(g,snow?'#9aa9d0':'#34364f',w*.5+1,-h-15,w*.5-10,-h-24,w-7,-h-9,w+3,-h);
      for(let i=1;i<=4;i++){
        const dx=w*.5*i/5;
        line(g,'#100f223f',1,dx-2,-h-i*3,dx-12,-h-9-i*3);
      }
      line(g,'#302135',5,-3,-h+1,w*.5,-h-15,w+4,-h+1);
      line(g,snow?'#e6f8ff':'#e79862',1.5,-4,-h,w*.5,-h-16,w+4,-h);
      line(g,snow?'#d6eaff':'#a16252',2,-14,-h-9,w*.5-10,-h-24,w*.5,-h-15);
      rect(g,'#553e45',-3,-h-21,5,10);
      rect(g,'#302033',-4,-h-23,7,3);
      for(const n of [.17,.5,.83]){
        const ww=w*.2,m=n*w,Y=n===.5?-17:-h+5;
        rect(g,timber,m-ww/2-1,Y-1,ww+2,n===.5?17:10);
        rect(g,'#ee8b41',m-ww/2,Y,ww,8);
        rect(g,'#ffe288',m-ww/2,Y,ww,6);
        rect(g,'#733a27',m-.5,Y,1,8);
        rect(g,'#98511e',m-ww/2,Y+3,ww,1);
        glow(g,m,Y+4,11);
      }
      rect(g,'#ffdc79',w*.5-2,-h-8,5,5);
      rect(g,timber,w*.5,-h-8,1,5);
      glow(g,w*.5,-h-6,9);
      g.restore();
      if(smoke.length<10&&random()<.62)smoke.push([x-w*.58,y-h-23]);
    }

    function highrise(x,y){
      const h=32+random()*59,w=23+random()*18,d=12+random()*9;
      const cool=random()>.36;
      g.save();g.translate(x-w*.5,y);
      polygon(g,'#0209129c',-d,-d,w,0,w-32,-h*.42,-d-32,-d-h*.42);
      rect(g,cool?'#243650':'#433345',0,-h,w,h);
      polygon(g,'#121d31',0,0,-d,-d*.65,-d,-h-d*.65,0,-h);
      polygon(g,cool?'#455372':'#645065',0,-h,w,-h,w-d,-h-d*.65,-d,-h-d*.65);
      line(g,'#8095b1',.85,-d,-h-d*.65,0,-h,w,-h);
      for(let k=4;k<h-6;k+=7){
        rect(g,'#0d1b30',1,-k-3,w-2,4);
        for(let j=2;j<w-3;j+=5)if(random()>.34){
          rect(g,cool?random()<.26?'#9ae7ff':'#5191ae':random()<.29?'#fff0b2':'#ea9962',j,-k-3,3,3);
        }
        for(let j=4;j<d;j+=5)if(random()<.5)rect(g,'#78a8bb',-j,-k-3-j*.65,2,3);
      }
      if(quality){
        // Three pooled office lighting patterns, from the lobby upwards.
        const tint=cool?'#89ddff':'#ffc369',occupied=h>56;
        rect(g,'#0e1927',0,-5,w,5);
        for(let j=2;j<w-4;j+=4)rect(g,tint,j,-4,3,3);
        rect(g,'#eac9a0',w*.27-1,-6,w*.46,1);
        if(occupied){
          rect(g,'#0b1e31',w-6,-h,6,h-4);
          for(let j=8;j<h-3;j+=7)rect(g,tint,w-5,-j,3,1);
          rect(g,tint+'87',w-1,-h+3,1,h-8);
        }
        // Air handling units set back from the parapet.
        for(let j=0;j<(w>31?2:1);j++){
          const sx=w-16-9*j;
          rect(g,'#172537',sx,-h-9,7,5);
          polygon(g,'#78909f',sx,-h-8,sx-3,-h-11,sx+4,-h-11,sx+7,-h-8);
          oval(g,'#273d51',sx+2,-h-9.4,1.6,.83);
        }
      }
      rect(g,'#737f97',2,-h-8,10,3);rect(g,'#1a2135',2,-h-5,10,4);
      if(h>64){
        line(g,'#a0a5bc',1,w*.4,-h-3,w*.4,-h-19);
        rect(g,'#ff937e',w*.4-1,-h-20,2,2);
        lamp(g,w*.4,-h-19,8,'#ff424281','#ff6c3e45');
      }
      line(g,cool?'#63bbd9':'#f28d52',1.7,1,-h+2,w-1,-h+2);
      glow(g,5,-1,16,cool);
      g.restore();
    }

    function lantern(x,y){
      rect(g,'#101c2a',x,y-18,2,18);
      oval(g,'#0e1a29',x+1,y,3,1.4);
      rect(g,'#ffcc70',x-1,y-21,4,5);rect(g,'#573a38',x-2,y-22,6,1);
      lamp(g,x,y,20,'#ffca6e5a','#ffb25128');
      glow(g,x+1,y-18,18);
      fires.push([x+1,y-18]);
    }

    function beacon(x,y){
      g.save();g.translate(x,y);
      oval(g,'#0d1928a8',-12,1,29,8);
      oval(g,'#748393',0,0,16,6);
      polygon(g,'#ece1c8',-10,0,10,0,6,-40,-6,-40);
      for(let i=0;i<2;i++)rect(g,'#d04f48',-9+i,-12-i*16,18-2*i,7);
      polygon(g,'#1b294374',-10,0,-3,0,-2,-40,-6,-40);
      rect(g,'#25344b',-2,-7,4,7);
      rect(g,'#93a0b1',-11,-40,22,3);
      rect(g,'#30415c',-8,-52,16,12);
      rect(g,'#ffeeae',-6,-50,12,8);
      polygon(g,'#b84344',-10,-52,10,-52,0,-61);
      glow(g,0,-46,26);lights.push([x,y-46]);g.restore();
    }

    // Distances in the (unforeshortened) track plane. They allow the rear
    // bogie to follow the bend even after the front has taken a new branch.
    const squash=.72, steps=96;
    const routes=paths.map(path=>{
      let length=0,last;
      const marks=[];
      for(let k=0;k<=steps;k++){
        const p=path.point(k/steps);
        if(last)length+=Math.hypot(p[0]-last[0],(p[1]-last[1])/squash);
        marks.push(length);last=p;
      }
      function sample(d){
        if(d<0||d>length){
          const end=d<0?0:1;
          const p=path.point(end),u=path.point(end?1-.01:.01);
          const a=Math.atan2((p[1]-u[1])/squash,p[0]-u[0]);
          const s=d<0?-d:d-length;
          return [p[0]+s*Math.cos(a),p[1]+s*Math.sin(a)*squash];
        }
        let a=0,b=steps;
        while(b-a>1){
          const i=(a+b)>>1;
          if(marks[i]<d)a=i;else b=i;
        }
        return path.point((a+(d-marks[a])/(marks[b]-marks[a]))/steps);
      }
      return {path,length,sample};
    });
    function crane(x,y,side){
      g.save();g.translate(x,y);g.scale(side,1);
      polygon(g,'#113048',-35,1,-14,8,22,3,13,-8);
      rect(g,'#5b6263',-21,-8,39,10);
      rect(g,'#ba904e',-21,-8,39,2);
      for(const d of [-1,1]){
        line(g,'#301e31',7,16*d,-1,8*d,-34);
        line(g,'#c88244',4,16*d,-1,8*d,-34);
      }
      line(g,'#c9b799',1,-19,-34,0,-57,42,-39);
      rect(g,'#934429',-21,-38,65,6);
      rect(g,'#ffc467',-21,-39,65,1.6);
      for(let i=-21;i<44;i+=5)line(g,'#eda553',1,i,-33,i+4,-38);
      rect(g,'#704331',-11,-47,21,9);
      rect(g,'#ffe4aa',-8,-46,16,4);
      rect(g,'#9e7746',0,-57,2,12);
      line(g,'#c5b39d',1,39,-38,39,-17,36,-14,34,-17);
      glow(g,4,-43,14);glow(g,43,-38,9);
      g.restore();
    }
    const fireside=[];
    function glade(x,y){
      const bright='#ed9b43';
      g.save();g.translate(x,y);
      oval(g,'#4b4931',0,1,19,9);
      lamp(g,0,0,57,'#ffc36aa0','#ff741b39');
      polygon(g,'#724132',-29,3,-15,-19,-1,3);
      polygon(g,bright,-16,-19,-1,3,13,-5,-1,-21);
      polygon(g,'#382638',-22,3,-15,-11,-9,3);
      line(g,'#ffe6ae',1,-30,4,-15,-19,-1,3);
      for(let i=0;i<9;i++)oval(g,i%2?'#6b5554':'#917059',8+9*Math.sin(i*.7),4+4.3*Math.cos(i*.7),2.3,1.5);
      line(g,'#72382b',2,1,7,14,1);line(g,'#6f3b2a',2,12,6,3,1);
      polygon(g,'#ff7835',3,4,4,-6,7,-3,8,-15,12,-4,15,-6,14,4);
      polygon(g,'#ffef91',5,4,7,-2,9,1,10,-6,13,4);
      glow(g,8,0,24);g.restore();fireside.push([x+8,y]);
    }
    function yard(x,y){
      g.save();g.translate(x,y);
      polygon(g,'#081a32a6',-25,0,19,0,1,-25,-35,-23);
      const tint=['#b95239','#3d7194','#b99343','#416e7b'];
      for(let i=0;i<3;i++){
        const x=-21+i*15;
        const color=tint[Math.floor(random()*tint.length)];
        polygon(g,color,x,0,x+12,0,x+2,-14,x-10,-14);
        polygon(g,'#132034',x,0,x-10,-14,x-10,-22,x,-8);
        polygon(g,color,x,-8,x+12,-8,x+2,-22,x-10,-22);
        line(g,'#cfbf9e',1,x,-8,x+12,-8);
        for(let k=1;k<12;k+=3){
          line(g,'#0f233b70',1,x+k,0,x+k,-7);
          line(g,'#ffdaae47',1,x+k,-9,x+k-10,-22);
        }
      }
      g.restore();
    }
    // Blocks avoid the rail clearance on construction, so a house or a
    // crane never appears to be growing through one of the viaduct spans.
    const clearance=[];
    for(const {path,length} of routes){
      const count=Math.ceil(length/(12*S));
      for(let i=0;i<=count;i++){
        const [x,y]=path.point(i/count);clearance.push([x/S,y/S]);
      }
    }
    const clear=(x,y,r)=>clearance.every(([u,v])=>Math.abs(x-u)>r||Math.abs(y-v)>r);
    // Generate shore lighting once in the bank's local coordinates. The
    // reflected lanterns taper downstream and break up on the channel.
    function water(){
      const rippleRand=randomStream(603);
      for(let y=0;y<V;y+=2){
        const left=farBank(y,-1)+5,width=span(y)-10;
        const water=g.createLinearGradient(left,0,left+width,0);
        water.addColorStop(0,'#020d20d9');water.addColorStop(.13,'#1c8ba234');
        water.addColorStop(.46,snow?'#91c9ff42':'#12367431');water.addColorStop(.83,'#3389a33c');
        water.addColorStop(1,'#020e23cc');
        rect(g,water,left,y,width,2.1);
      }
      for(let y=12;y<V+8;y+=58)for(const side of [-1,1]){
        const x=farBank(y,side)-side*13;
        lamp(g,x,y+3,25,'#ffd78568','#ff9d2919');
        const count=detail?35:19;
        for(let i=0;i<count;i++){
          const t=i/count,v=y-6+t*40;
          const w=1+rippleRand()*7;
          const u=farBank(v,side)-side*(12+11*t+(rippleRand()-.5)*(7+t*13));
          const c=i%3?'#ffbb57':'#ffeda3';
          g.globalAlpha=(1-t)*(.24+.65*rippleRand());
          rect(g,c,u-w*.5,v,w,.7+rippleRand()*.75);
          if(i%6===0&&clear(u,v,18))ripples.push([u,v,w]);
        }
        g.globalAlpha=1;
      }
      // Oblique cast shadows from the elevated deck, clipped to the channel.
      g.save();g.translate(-10,25);
      g.scale(1/S,1/S);
      g.lineCap='round';
      for(const [w,c] of [[2.3,'#05162a4a'],[1.35,'#020d1d80']]){
        g.strokeStyle=c;g.lineWidth=rW*w;
        for(const p of paths)g.stroke(p.line);
      }
      g.restore();
    }
    function terrain(){
      rect(g,land,0,0,U,V);
      // Fine, dappled ground detail instead of a repeated street grid.
      for(let i=0;i<Math.floor(U*V/42);i++){
        const x=random()*U,y=random()*V;
        rect(g,i%3===1?'#b6d5b112':'#05071617',x,y,random()*6+1,random()*3+1);
      }
      for(let i=0;i<43;i++){
        const x=U*random(),y=V*random();
        lamp(g,x,y,55+random()*89,i%2?'#0a172f55':'#65c0e72a','#18274416');
      }
      // The river doubles as a reflective surface under the viaduct.
      const bank=new Path2D();
      for(let y=-10;y<=V+9;y+=3)bank.lineTo(farBank(y,-1),y);
      for(let y=V+10;y>=-10;y-=3)bank.lineTo(farBank(y,1),y);
      bank.closePath();g.fillStyle=deep;g.fill(bank);
      if(quality){
        g.save();g.clip(bank);water();g.restore();
      }
      for(const [w,c] of [[18,'#09132c88'],[10,snow?'#a8c2d4':'#607275'],[7,'#182f3f'],[3,'#689191']]){
        g.strokeStyle=c;g.lineWidth=w;g.stroke(bank);
      }
      for(let i=0;i<Math.floor(U*V*shore/37);i++){
        const y=random()*V,x=river(y)+(random()-.5)*(span(y)-12);
        rect(g,i%3?'#3fbed329':'#a6e1f340',x,y,random()*8+.8,.9);
        if(i%13===0&&clear(x,y,17))glints.push([x,y]);
      }
      const props=[];
      const N=city?49:53;
      if(city){
        g.save();g.lineWidth=3;
        for(let x=0;x<U;x+=N*3)for(let y=0;y<V;y+=N){
          if(Math.abs(x-river(y))<span(y)/2+20)continue;
          rect(g,'#111d30',x-5,y,11,N);rect(g,'#51627d',x-5,y,1,N);
          for(let j=0;j<4;j++)rect(g,'#ac9b72',x,y+11*j,1,6);
          glow(g,x+6,y+5,16,true);
        }
        g.restore();
      }
      for(let row=0;row<=V+50;row+=N*.72){
        for(let col=-12;col<=U+44;col+=N){
          const x=col+(random()-.5)*19,y=row+(random()-.5)*20;
          if(Math.abs(x-river(y))<span(y)/2+15)continue;
          if(clear(x,y-18,34)){
            const chance=random();
            if(city&&chance<.91&&clear(x,y-48,47)){
              props.push({x,y,draw:highrise});continue;
            }
            if(harbour&&chance<.23){props.push({x,y,draw:yard});continue}
            if(!city&&!snow&&!harbour&&chance<.07){props.push({x,y,draw:glade});continue}
            if(chance<(harbour?.49:snow?.255:.18)){
              props.push({x,y,draw:cottage});continue;
            }
          }
          const count=city?1:harbour?2:3;
          for(let k=0;k<count;k++){
            const dx=(random()-.5)*36,dy=(random()-.5)*26,h=clear(x,y-18,34)?28+random()*55:14+random()*21;
            const tree=forest[Math.floor(random()*(snow?5:8))];
            props.push({x:x+dx,y:y+dy,draw:(x,y)=>g.drawImage(tree,x-h*.35,y-h*.88,h*.7,h)});
          }
        }
      }
      for(let y=12;y<V+8;y+=58){
        for(const side of [-1,1]){
          const x=farBank(y,side);
          props.push({x:x+side*9,y,draw:lantern});
          for(let i=0;i<9;i++)rect(g,quality?'#ffc98628':'#ffb14c6a',x-side*(9+random()*8),y+random()*17,2+random()*6,1);
        }
      }
      if(harbour){
        for(const side of [-1,1]){
          for(let y=side===1?V*.67:V*.32;y<V;y+=15){
            const x=farBank(y,side)+side*22;
            if(!clear(x,y-19,39))continue;
            props.push({x,y,draw:(x,y)=>crane(x,y,-side)});break;
          }
        }
      }
      props.sort((a,b)=>a.y-b.y);
      for(const p of props)p.draw(p.x,p.y);
      if(harbour){
        const y=Math.max(76,V*.21);
        beacon(farBank(y,1)+7,y);
        // Timber jetties and moored fishing boats.
        for(let i=0;i<4;i++){
          const y=V*(.13+.25*i),side=i%2?1:-1,x=farBank(y,side);
          g.save();g.translate(x,y);g.scale(-side,1);
          for(let k=0;k<7;k++)rect(g,k%2?'#79564b':'#886753',k*5,-4,4.5,11);
          for(const v of [-4,5]){
            rect(g,'#362832',0,v,35,2);
            for(let k=0;k<4;k++)rect(g,'#b8966c',k*10,v-3,3,5);
          }
          polygon(g,'#051b2b',36,-21,46,-12,46,16,35,16,32,-11);
          polygon(g,'#f6c190',37,-24,44,-12,44,12,33,12,33,-12);
          rect(g,'#943832',34,-13,9,22);rect(g,'#e1e5d7',34,-6,9,10);
          rect(g,'#25455c',35,-6,7,3);glow(g,38,-12,12);
          g.restore();
        }
      }
      // Warm practical lights against cool pool shadows at the edges.
      const shadow=g.createRadialGradient(U*.51,V*.46,0,U*.51,V*.46,Math.max(U*.64,V*.86));
      shadow.addColorStop(0,'#06102b1e');shadow.addColorStop(.64,'#08162f3b');shadow.addColorStop(1,'#030a1b96');
      rect(g,shadow,0,0,U,V);
    }

    function rails(){
      const overWater=(x,y)=>Math.abs(x/S-river(y/S))<span(y/S)*.5;
      // Masonry piers and pale bearing pads under the elevated guideway.
      for(const {length,sample} of routes){
        const n=Math.max(1,Math.floor(length/(61*S)));
        for(let i=0;i<n;i++){
          const [x,y]=sample(length*(i+.44)/n),r=rW*.58;
          if(quality){
            const wet=overWater(x,y+r*2.8);
            if(wet){
              for(let j=0;j<6;j++){
                const v=y+r*(2.9+j*.28),u=x+r*Math.cos(j*1.47+i)*.21;
                rect(g,'#08132677',u-r*.68,v,r*1.3,r*.23);
                rect(g,'#a4e2ff38',u-r*.79,v,r*.3,r*.12);
              }
              for(let j=0;j<2;j++){
                g.beginPath();g.ellipse(x,y+r*2.8,r*(1.18+j*.4),r*(.47+j*.25),0,.11,3.05);
                g.strokeStyle='#8adbf76c';g.lineWidth=.7;g.stroke();
              }
            }
            rect(g,'#101727',x-r*.78,y+r*2.37,r*1.56,r*.51);
            rect(g,wet?'#44778d':'#766f71',x-r*.78,y+r*2.37,r*1.56,r*.13);
          }
          oval(g,'#07111f98',x-r*.7,y+r*2.7,r*1.65,r*.43);
          rect(g,'#132236',x-r*.59,y+r*.5,r*1.18,r*2.3);
          rect(g,'#686775',x-r*.44,y+r*.5,r*.62,r*2.3);
          rect(g,'#222938',x-r*.85,y+r*1.28,r*1.7,r*.52);
          rect(g,'#726868',x-r*.85,y+r*1.28,r*1.2,r*.26);
          if(quality){
            polygon(g,'#526373',x-r*.92,y+.98*r,x+r*.92,y+.98*r,
              x+r*.44,y+2*r,x-r*.44,y+2*r);
            polygon(g,'#23394e',x+r*.92,y+r,x+r*.44,y+2*r,x+r*.12,y+2*r,x+r*.27,y+r);
            line(g,'#b5c7d5',.72,x-r*.83,y+r*1.25,x-r*.44,y+2*r,x-r*.44,y+r*2.56);
            rect(g,'#f6ad56',x-r*.88,y+r*1.26,r*.42,1.5);
          }
        }
      }
      // Steel plate girder spans. The vertical stiffeners sit behind the
      // sleepers. Their spacing is measured along each curved span.
      if(quality)for(const {sample,length} of routes){
        const count=Math.ceil(length/(rW*.72));
        let a=sample(0);
        for(let k=1;k<=count;k++){
          const b=sample(k*length/count);
          if(overWater(...a)){
            const r=rW;
            polygon(g,'#153443',a[0],a[1],b[0],b[1],b[0],b[1]+1.36*r,a[0],a[1]+1.36*r);
            line(g,'#788b8a',1.3,a[0],a[1]+1.35*r,b[0],b[1]+1.35*r);
            line(g,'#ca8354',1.6,a[0],a[1]+.78*r,a[0],a[1]+1.38*r);
          }
          a=b;
        }
      }
      // Lower fascia, stone deck, wood sleepers, then paired steel rails.
      g.save();g.lineCap='round';
      for(const [dy,w,c] of [[rW*.72,1.6,'#0408149d'],[rW*.36,1.33,'#102030'],[rW*.2,1.26,'#4d4c56'],[0,1.22,'#a3abb2'],[0,1.08,'#34343f']]){
        g.save();g.translate(0,dy);g.lineWidth=rW*w;g.strokeStyle=c;
        for(const p of paths)g.stroke(p.line);
        g.restore();
      }
      for(const {path:p} of routes){
        g.save();g.lineCap='butt';
        g.strokeStyle='#b69370';g.lineWidth=rW*.92;g.setLineDash([2,4*S]);g.stroke(p.line);
        g.restore();
        g.lineWidth=rW*.63;g.strokeStyle='#a5b1b9';g.stroke(p.line);
        g.lineWidth=rW*.48;g.strokeStyle='#33303d';g.stroke(p.line);
        g.lineWidth=rW*.36;g.strokeStyle='#67584b';g.stroke(p.line);
      }
      g.restore();
      if(quality){
        // Isolated pools of track light. Place fixtures behind the track,
        // away from the junction controls and overlapping branches.
        const pads=[];
        for(const {sample,length} of routes){
          for(let d=53;d<length-40;d+=detail?77:100){
            const [x,y]=sample(d);
            const h=rW*.68;
            if(pads.some(([u,v])=>Math.abs(u-x)<50&&Math.abs(v-y)<54))continue;
            if(nodes.some(([u,v])=>Math.abs(u-x)<38&&Math.abs(v-y)<49))continue;
            if(!clear(x/S,(y-h*2.2)/S,10))continue;
            pads.push([x,y]);
            line(g,'#142335',2.8,x,y-h*.68,x,y-h*2.06,x+5,y-h*2.06);
            line(g,'#89a2b6',.89,x-.5,y-h*.68,x-.5,y-h*2.06,x+5,y-h*2.06);
            rect(g,'#fff6d1',x+2,y-h*2.06,4,1.8);
            glow(g,x+4,y-h*2,11,city);
            lamp(g,x+4,y,24,city?'#bee9ff6f':'#ffd67a64','#f5c26d17');
          }
        }
      }
      // Platforms run behind the terminal nameplates.
      for(const [n,[x,y]] of nodes.slice(4).entries()){
        g.save();g.translate(x,y);g.scale(S,S);
        rect(g,'#142333',-17,-18,96,38);
        for(let j=0;j<11;j++){
          rect(g,'#727989',-15+j*8,-17,7.5,7);
          rect(g,'#998578',-15+j*8,10,7.5,7);
        }
        rect(g,'#e2b858',-15,-11,87,1);
        rect(g,'#e2b858',-15,10,87,1);
        for(const i of [1,36,72]){
          rect(g,'#352539',i,-23,2,12);
          rect(g,'#ffeaa5',i-1,-24,4,3);glow(g,i+1,-22,17);
        }
        if(quality){
          const color=colors[n],purlin=snow?'#c4dbee':'#627991';
          polygon(g,'#102337',-12,-24,68,-24,62,-34,-19,-34);
          polygon(g,purlin,-12,-25,68,-25,62,-35,-19,-35);
          for(let i=-10;i<68;i+=5)line(g,'#21394e',.9,i,-25,i-6,-35);
          rect(g,'#eff8fc',-19,-35,81,.9);
          rect(g,color,-12,-25,80,1.6);
          for(let i=-10;i<66;i+=18){
            rect(g,'#ffedb7',i,-23,10,1);
            rect(g,'#32272b',i,-16,8,2);
          }
          // People waiting behind the safety strip under the canopy.
          for(const i of [11,18,26,43,54]){
            rect(g,'#162539',i,-17,2.5,5);
            rect(g,i%3?color:'#ffe9b5',i-.5,-18,3.5,3.4);
            oval(g,'#d6a47c',i+1.2,-19,1.38,1.45);
            rect(g,'#352636',i-.1,-20.6,2.8,1);
          }
          rect(g,'#293748',-15,17,87,2);
        }
        g.restore();
      }
      const [x,y]=nodes[0];
      g.save();g.translate(x,y);g.scale(S,S);
      rect(g,'#192034',-48,-17,46,31);
      rect(g,'#be9459',-11,-13,12,20);
      rect(g,'#071625',-9,-11,11,16);
      rect(g,'#ffe387',-5,-13,9,2);
      glow(g,-1,-12,11);
      polygon(g,'#253147',-44,-12,-9,-12,-1,-25,-38,-25);
      polygon(g,'#48667c',-1,-25,-38,-25,-49,-34,-10,-34);
      for(let i=-44;i<-10;i+=5)line(g,'#8097a6',1,i,-12,i+9,-25,i+1,-34);
      for(let i=-43;i<-12;i+=7)rect(g,'#f4ca83',i,-7,5,6);
      line(g,'#9cceee',1,-44,-12,-9,-12,-1,-25);
      g.restore();
    }
    g.save();g.scale(S,S);terrain();g.restore();rails();

    function ambience(ctx,t,still){
      ctx.save();ctx.scale(S,S);
      for(const [x,y] of lights){
        ctx.save();ctx.translate(x,y);
        ctx.rotate(-.12+Math.sin(t*.23)*.49);
        const len=Math.min(225,U*.29);
        const beam=ctx.createLinearGradient(0,0,-len,0);
        beam.addColorStop(0,'#fffbd8ad');beam.addColorStop(1,'#fff9c300');
        polygon(ctx,beam,0,1,-len,-32,-len,34);
        glow(ctx,0,0,21);ctx.restore();
      }
      if(!still){
        const active=window.railFX?.level??quality;
        if(active)for(const [x,y,w] of ripples){
          const wave=Math.sin(t*1.52+y*.31+x*.09);
          rect(ctx,'#ffd28c8b',x+wave*1.8,y+.62*wave,w*(.68+.29*wave),.85);
        }
        for(const [x,y] of fireside){
          lamp(ctx,x,y,24+Math.sin(6.2*t+x)*4,'#ffd483ca','#ff871054');
          for(let k=0;k<4;k++){
            const h=(t*.37+k*.25)%1;
            rect(ctx,'#ffe28c',x+Math.sin(h*9+k)*5,y-h*22,1.5,1.5);
          }
        }
        for(const [x,y] of glints){
          const a=t*1.31+y*.12;
          rect(ctx,'#a2ebff61',x+Math.sin(a)*3,y,4+Math.cos(a)*3.8,1);
        }
        for(const [x,y] of fires){
          const r=14+Math.sin(t*.66+x)*3;
          lamp(ctx,x,y,r,'#ffd47b93','#ff9c4b3a');
        }
        for(const [x,y] of smoke){
          for(let i=0;i<4;i++){
            // Chimneys can sit beyond the left edge. A signed remainder
            // there would give ellipse() a negative radius and stop the map.
            const phase=t*.114+i*.25+x,u=phase-Math.floor(phase);
            ctx.globalAlpha=(1-u)*.22;
            oval(ctx,'#d4d8ee',x+u*14+2*Math.sin(u*5+x),y-u*25,2.5+u*4,2.5+u*5);
          }
        }
        ctx.globalAlpha=1;
      }
      if(snow){
        for(let i=0;i<Math.min(240,U*V/1590);i++){
          const r=.75+i%7*.14;
          const x=(U+i*96.317+t*r*7)%U,y=(i*129.37+t*r*15)%V;
          rect(ctx,i%3?'#f6faffad':'#e2f2ff66',x+3*Math.sin(t*.74+y*.06),y,r,r);
        }
      }else if(!city){
        for(let i=0;i<Math.min(44,U*V/6940);i++){
          const p=t*.53+7*i;
          const x=i*201.743%U+Math.cos(p)*7,y=i*109.324%V+Math.sin(p)*4;
          if(Math.abs(x-river(y))<span(y)*.5)continue;
          ctx.globalAlpha=.42+.37*Math.cos(1.5*p);
          rect(ctx,'#fff7bf',x,y,2,2);
          lamp(ctx,x,y,7,'#ffe982ac','#ffaa4152');
        }
        ctx.globalAlpha=1;
      }
      ctx.restore();
    }
    function pathLights(ctx,chosen,preview,destination,glowLevel,t){
      ctx.save();ctx.lineCap='round';
      for(let i=0;i<routes.length;i++){
        const {path:p}=routes[i],selected=chosen.includes(i);
        const col=i<3?preview?colors[destination]:'#65eade':colors[i-3];
        if(selected){
          ctx.strokeStyle=col+'42';ctx.lineWidth=rW*1.2;ctx.stroke(p.line);
          ctx.lineWidth=rW*.38;ctx.strokeStyle=col;ctx.stroke(p.line);
          ctx.lineWidth=rW*.16;ctx.strokeStyle='#13354390';ctx.stroke(p.line);
          // Direction lights on the sleepers follow the beats.
          const n=W<650?3:6;
          for(let j=0;j<n;j++){
            const [x,y]=p.point((t*.055+j/n)%1);
            oval(ctx,'#edfff7',x,y,1.55+glowLevel,1.4);
          }
        }else{
          ctx.lineWidth=1.7;ctx.strokeStyle=col+'7a';ctx.stroke(p.line);
        }
      }
      for(let i=0;i<4;i++){
        const [x,y]=nodes[4+i],col=colors[i];
        const r=W<650?7:9;
        lamp(ctx,x,y,19+glowLevel*7,col+'90',col+'4d');
        oval(ctx,'#071523',x,y,r+2,r+2);
        oval(ctx,col,x,y,r,r);oval(ctx,'#102133',x,y,r*.52,r*.52);
        oval(ctx,col,x,y,r*.28,r*.28);
      }
      ctx.restore();
    }
    function train(ctx,dest,fork,to,progress){
      const seg=[routes[0],routes[1+fork],routes[3+to]];
      const leg=clamp(Math.floor(progress),0,2),col=colors[dest];
      let head=seg[leg].length*(progress-leg);
      for(let i=0;i<leg;i++)head+=seg[i].length;
      const sample=d=>{
        if(d<=seg[0].length)return seg[0].sample(d);
        d-=seg[0].length;
        if(d<=seg[1].length)return seg[1].sample(d);
        return seg[2].sample(d-seg[1].length);
      };
      const n=W<650?3:4;
      const size=clamp(Math.min(W/935,H/278),.74,1.42);
      const active=window.railFX?.level??quality;
      const spacing=25*size;
      const [x,y]=sample(head);
      ctx.save();
      // Locomotives and carriages have distinct sidings, glazings and roofs.
      // Project each car independently between its own two bogies.
      for(let i=n-1;i>=0;i--){
        const d=head-spacing*i;
        if(d<0)continue;
        const front=sample(d),rear=sample(d-spacing*.94);
        const angle=Math.atan2((front[1]-rear[1])/squash,front[0]-rear[0]);
        const a=Math.cos(angle),b=Math.sin(angle);
        const X=(front[0]+rear[0])*.5,Y=(front[1]+rear[1])*.5;
        ctx.save();ctx.translate(X,Y);ctx.scale(size,size);
        // A full affine ground transform, with height always vertical on screen.
        const projected=(u,v,h)=>[u*a-v*b,(u*b+v*a)*squash-h];
        const wall=(c,u,v,du,dv,bottom,top)=>{
          polygon(ctx,c,...projected(u,v,bottom),...projected(u+du,v+dv,bottom),
            ...projected(u+du,v+dv,top),...projected(u,v,top));
        };
        ctx.save();ctx.translate(-1.5,4);
        ctx.transform(a,b*squash,-b,a*squash,0,0);
        ctx.fillStyle='#040b1ad6';ctx.beginPath();ctx.roundRect(-12.7,-7.4,26,14.8,2);ctx.fill();
        ctx.restore();
        if(i===0){
          // Two dipped lamps fixed to the front plane. The projected
          // spill widens and falls onto the line, even through a curve.
          const ray=ctx.createLinearGradient(...projected(10,0,5),...projected(58,0,0));
          ray.addColorStop(0,'#ffefd6ab');ray.addColorStop(.36,'#ffde8b54');ray.addColorStop(1,'#ffcc6500');
          for(const j of [-1,1]){
            polygon(ctx,ray,...projected(10,3.5*j-1,5),...projected(58,5*j-11,0),
              ...projected(58,5*j+11,0),...projected(10,3.5*j+1,5));
          }
          if(active)lamp(ctx,...projected(28,0,0),15,'#fde9b14a','#ffd97e19');
        }
        const end=b>0?1:-1;
        // The wheelsets sit below the shell. The shadow and the passing
        // highlights stay horizontal as the body swings across a switch.
        for(const k of [-8,-5,5,8]){
          const [u,v]=projected(k,4,.4);
          oval(ctx,'#111522',u,v,1.9,1.9);oval(ctx,'#788893',u,v,.9,.9);
        }
        wall('#172539',-11,5,22,0,1,4);
        wall('#203849',-11.5,5,23,0,2,10);
        wall(col,-11.5,5,23,0,2.5,4.6);
        wall('#d8e3ed',-11.5,5,23,0,8,10);
        wall('#698a9d',-11.5,5,23,0,8.15,8.8);
        wall('#0b263a',-10.8,5,1,0,2.6,9.3);
        wall('#0b263a',9.4,5,1,0,2.6,9.3);
        if(active){
          // Door frames and kick plates. Leave the destination stripe
          // uninterrupted between the vestibules for easy identification.
          for(const j of [-10,7.3]){
            wall('#768c9c',j,5,2.7,0,2.42,8.2);
            wall('#1a354c',j+.25,5,2.2,0,4.9,7.8);
            wall('#b1d6d6',j+.56,5,1.61,0,5.35,7.4);
            wall('#ead597',j-.1,5,3,0,2.16,2.76);
          }
          wall('#e0faed',-7.3,5,14.6,0,4.27,4.72);
        }
        for(let k=0;k<5;k++){
          const u=active?-6.64+2.81*k:-9+4*k;
          wall(i===0&&k===4?'#9edbff':k%3===i%3?'#ffd387':'#fff4b3',u,5,active?2.13:2.7,0,5.3,7.8);
          if(active>1&&k%3===i%3)wall('#89603a',u+.58,5,1,0,5.3,6.43);
        }
        wall(i===0&&end===1?'#d0dce7':col,11.5*end,-5,0,10,2,10);
        wall('#142a42',11.5*end,-4,0,8,5.8,9);
        if(active){
          wall('#132935',11.5*end,-4,0,8,1.1,2.7);
          wall('#436879',11.5*end,-3.7,0,3.15,6.6,8.68);
          wall('#436879',11.5*end,.48,0,3.15,6.6,8.68);
          wall('#ffe579',11.5*end,-1.8,0,3.6,8.76,9.6);
        }
        ctx.save();ctx.translate(0,-10);ctx.transform(a,b*squash,-b,a*squash,0,0);
        const roof=ctx.createLinearGradient(0,-5,0,5);
        roof.addColorStop(0,'#96acba');roof.addColorStop(.34,i===0?'#fffdf2':'#dbe5ee');
        roof.addColorStop(.74,'#adbfcd');roof.addColorStop(1,'#688798');
        ctx.fillStyle=roof;ctx.beginPath();
        ctx.roundRect(-11.7,-5.2,23.4,10.4,i===0?[1,4,4,1]:1);ctx.fill();
        rect(ctx,col,-11.4,-4.8,20.7,1.45);
        rect(ctx,'#607989',-8,-2.5,11,5);rect(ctx,'#dfe6e6',-7,-2.5,9,3);
        for(let k=-6;k<2;k+=2)rect(ctx,'#8496a4',k,-2.5,1,3);
        if(i===0){
          rect(ctx,'#183a50',6,-4,3.1,8);rect(ctx,col,9,-3,1.3,6);
          rect(ctx,'#95bdd6',6,-3,1,3);rect(ctx,'#608599',6,1,1,3);
        }else if(i===1){
          // Insulators. Draw the bow in 3D once the roof plane is restored.
          for(const pos of [-2,2])rect(ctx,'#505661',-7,pos-.6,9,1.2);
        }else if(active){
          rect(ctx,'#617486',4,-2.6,5.2,5);
          rect(ctx,'#f1f6ee',4.5,-2.5,4.3,4.3);
          oval(ctx,'#697c8d',6.65,-.3,1.61,1.61);
        }
        ctx.restore();
        if(i===1){
          for(const side of [-1,1]){
            const arm=[...projected(-6,side*1.8,10.4),...projected(.62,side*1.8,12.8),...projected(-4,side*1.8,16.7)];
            line(ctx,'#1d3042',1.6,...arm);
            line(ctx,'#de8d56',.6,...arm);
          }
          line(ctx,'#192d3e',1.33,...projected(-4,-4.5,16.69),...projected(-4,4.5,16.69));
          line(ctx,'#e8c995',.84,...projected(-4,-4.51,17),...projected(-4,4.51,17));
        }
        if(i===0||i===n-1){
          for(const k of [-3.6,3.6]){
            const [u,v]=projected(i===0?11.8:-11.8,k,5);
            if(i===0)glow(ctx,u,v,7);
            else lamp(ctx,u,v,5,'#ff5935be','#ff28074f');
            oval(ctx,i===0?'#ffffd1':'#ff5534',u,v,1.25,1.25);
          }
        }
        ctx.restore();
      }
      const v=Math.max(14,y-(H<250?23:W<650?27:36));
      ctx.fillStyle='#0f202c';ctx.beginPath();ctx.arc(x,v,14,0,tau);ctx.fill();
      oval(ctx,col,x,v,11.8,11.8);
      ctx.fillStyle='#071523';ctx.font='bold 16px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(letters[dest],x,v+.5);ctx.restore();
    }
    return {ambience,pathLights,train};
  }
  window.dispatchDiorama=diorama;
})();
