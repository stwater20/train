/* Schematic metro guideway. Reuse the cab renderer's track coordinates, lights and platform kit.
   The two tracks are at lateral offsets 0 and LOOP_LAT. Keep the full platform envelope clear. */
'use strict';
function buildMetroScene({T,scene,ribbon,inst,M,tex,board,S0,S1,BLOCK,FONT}){
  const light=['k','v'].includes(ROUTE.metro);
  const roadLevel=light?-0.24:-10;
  const boxes=[],towers=[],lamps=[],trees=[],trunks=[];
  const wall=new T.MeshBasicMaterial({color:0x303c48});
  const ceiling=new T.MeshBasicMaterial({color:0x1a242e});
  const lining=new T.MeshBasicMaterial({color:0xbec9ce});
  const stripe=new T.MeshBasicMaterial({color:ROUTE.color});
  const led=new T.MeshBasicMaterial({color:0xfff9dd,toneMapped:false});
  const skyline=[0xb9bcc6,0x869dac,0xefdfc3,0xddd5cf,0x8997a7,0xc8c7b9];
  const solid=new T.BoxGeometry(1,1,1);
  const add=(list,s,lat,h,sx,sy,sz,c=0xffffff)=>list.push({s,lat,h,sx,sy,sz,c});
  const tubes=R3x.tubes=[];
  const signMaterial=new T.MeshBasicMaterial({color:0x161e28});
  M.roof.color.setHex(0xb9c9d2);
  ribbon(S0,S1,4,[[-3.5,-1],[-3.5,0],[LOOP_LAT+3.5,0],[LOOP_LAT+3.5,-1]],M.concrete,{closed:true});
  // Running tunnels are narrower than the station caverns. A squared portal marks each transition.
  function tunnel(a,b){
    tubes.push([a,b]);
    ribbon(a,b,4,[[-3.7,-.1],[-3.7,4.7],[-2.4,6.1],[6.6,6.1],[7.9,4.7],[7.9,-.1]],wall);
    ribbon(a,b,4,[[-2.4,6.08],[6.6,6.08]],ceiling);
    for(const side of [-1,1]){
      const x=side===-1?-3.7:7.9;
      ribbon(a,b,4,[[x,1.4],[x-side*.44,1.4],[x-side*.44,.3]],M.gray);
      for(const y of [2.15,2.45,3.8]){
        ribbon(a,b,4,[[x,y],[x-side*.15,y],[x-side*.15,y+.09]],ceiling);
      }
      for(let s=a+4;s<b;s+=8){
        add(boxes,s,x-side*.1,2.35,.28,4.8,.24,0x192431);
        if(s+4<b) add(lamps,s+2,x-side*.18,4.18,.11,.16,3.6,0xe0f7ff);
        add(lamps,s,x-side*.38,1.33,.18,.15,.2,0xffc35a);
      }
    }
    for(let s=a+4;s<b;s+=8) add(boxes,s,2.1,5.97,9,.34,.28,0x0c161d);
    for(const s of [a,b]){
      for(const side of [-1,1]) add(boxes,s,2.1+side*8,3.4,4.4,7,.4,0x626e76);
      add(boxes,s,2.1,6.5,12,.8,.4,0x68727c);
    }
  }
  // Wider views along the river, near the airport and in the foothills.
  function outdoors(a,b,st){
    const river=['淡水','紅樹林','竹圍','淡水漁人碼頭','十四張','鶯歌車站','頭前庄','大湖公園'].includes(st.name);
    const outskirts=light||['lb','sb'].includes(ROUTE.metro)||['山鼻','坑口','大園','橫山','關渡','動物園','木柵'].includes(st.name);
    ribbon(a,b,10,[[-520,roadLevel],[520,roadLevel]],M.grass,{u:.07,v:.07});
    for(const side of [-1,1]){
      const edge=side===1?LOOP_LAT:0;
      if(river&&side===-1){
        ribbon(a,b,8,[[-270,roadLevel+.2],[-19,roadLevel+.2]],M.water);
      }else{
        ribbon(a,b,5,[[edge+side*5,roadLevel+.1],[edge+side*14,roadLevel+.1]],M.road,{u:1/9,v:1/13});
        for(let s=a+12;s<b;s+=22){
          const i=Math.round(s)+STATIONS.length;
          for(let row=0;row<3;row++){
            const k=i+row*103+side*17;
            if(rnd(k)<(outskirts?.62:.16)) continue;
            const h=9+rnd(k+3)*(outskirts?18:row?68:32);
            const x=edge+side*(28+row*37+rnd(k+4)*10);
            add(towers,s,x,roadLevel+h/2,12+rnd(k+1)*7,h,14+rnd(k+2)*6,skyline[Math.floor(rnd(k+5)*skyline.length)]);
            add(boxes,s,x,roadLevel+h+.9,6,1.8,7,0xb5b4ad);
          }
        }
      }
      for(let s=a+3;s<b;s+=7){
        const seed=Math.round(s)+side;
        if(rnd(seed)<.27) continue;
        const size=3+rnd(seed+92)*4,h=size*(light?.88:1.25),lat=edge+side*(17+rnd(seed+5)*3);
        add(trunks,s,lat,roadLevel+h/2,.44,h,.44);
        add(trees,s,lat,roadLevel+h,size,size*1.33,size,rnd(seed+4)>.5?0x659253:0x3a7053);
      }
    }
    if(!light) for(let s=a+6;s<b;s+=24) add(boxes,s,2.1,-5,3,10,2,0x8c9699);
  }
  function outsideTrack(a,b,st){
    outdoors(a,b,st);
    for(const x of [-3.25,LOOP_LAT+3.25]){
      ribbon(a,b,5,[[x,0],[x,1.1],[x+.15,1.1],[x+.15,0]],M.gray);
      ribbon(a,b,5,[[x,1.1],[x,1.17]],lining);
    }
  }
  function platform(a,b,st){
    const sign=tex(768,140,(ctx,w,h)=>{
      ctx.fillStyle='#12202b';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=ROUTE.color;ctx.fillRect(0,0,178,h);
      ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 58px Arial';ctx.fillText(st.code,89,72,160);
      ctx.font='bold 74px '+FONT;ctx.fillText(st.name,472,72,548);
    });
    if(st.underground){
      tubes.push([a,b]);
      ribbon(a,b,4,[[-9,0],[-9,6.9],[13.2,6.9],[13.2,0]],lining);
      ribbon(a,b,4,[[-9,6.85],[13.2,6.85]],wall);
      for(let s=a+2;s<b;s+=6) add(boxes,s,2.1,6.5,22,.52,.34,0x829098);
    }else outdoors(a,b,st);
    for(const side of [-1,1]){
      const edge=side===1?LOOP_LAT:0;
      const x=edge+side*8.85;
      const top=st.underground?5.4:3.1;
      ribbon(a,b,3,[[x,PT],[x,top]],M.white);
      ribbon(a,b,3,[[x-side*.04,top-.5],[x-side*.04,top]],stripe);
      ribbon(a,b,3,[[edge+side*1.78,PT+.02],[edge+side*1.78,PT-.18]],stripe);
      if(st.underground){
        const track=edge+side*1.7;
        ribbon(a,b,3,[[track,5.74],[track-side*.24,5.74]],led);
        ribbon(a,b,3,[[track,5.8],[track,6.16]],stripe);
      }
      for(let s=a+12;s<b-4;s+=25){
        const panel=board(5.6,1.02,.09,sign,signMaterial);
        panel.material[4]=new T.MeshBasicMaterial({map:sign});
        place(panel,s,edge+side*7.75,PT+1.87,-side*Math.PI/2);
        scene.add(panel);
        add(boxes,s,edge+side*7.75,PT+1.1,.18,2.2,.16,0x475360);
      }
    }
  }
  let prev=S0, last=STATIONS[0];
  for(const st of STATIONS){
    const a=st.pos-PL+21,b=st.pos+29,mid=(prev+a)/2;
    if(last.underground===st.underground){
      if(st.underground) tunnel(prev,a); else outsideTrack(prev,a,st);
    }else if(st.underground){
      outsideTrack(prev,mid,last); tunnel(mid,a);
    }else{
      tunnel(prev,mid); outsideTrack(mid,a,st);
    }
    platform(a,b,st);
    prev=b;last=st;
  }
  if(last.underground) tunnel(prev,S1); else outsideTrack(prev,S1,last);
  inst(solid,M.wall,towers);
  inst(solid,M.white,boxes);
  inst(solid,led,lamps);
  inst(solid,M.trunk,trunks);
  inst(BLOCK?solid:new T.IcosahedronGeometry(.64,0),M.crown,trees);
}

// A long line can have thousands of static meshes. Keep a short window around the train.
// Bounding boxes are computed once; moving stock, signals and the camera are outside this set.
function metroVisibility(T,objects){
  const ranges=[];
  for(const object of objects){
    if(!object.visible) continue;
    if(object.isInstancedMesh){
      const interval=object.userData.interval;
      if(interval) ranges.push({object,interval});
    }else{
      const box=new T.Box3().setFromObject(object);
      if(!box.isEmpty()) ranges.push({object,box});
    }
  }
  const point=new T.Vector3();
  let previous=-Infinity, covered=false;
  return (position,f,inside)=>{
    if(inside===covered&&Math.abs(position-previous)<10) return;
    previous=position;covered=inside;
    const radius=inside?315:835;
    point.set(f.x,f.y,f.z);
    for(const {object,box,interval} of ranges){
      object.visible=box?box.distanceToPoint(point)<=radius
        :interval[0]<position+radius&&interval[1]>position-radius;
    }
  };
}
