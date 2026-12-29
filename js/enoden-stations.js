// EN10 → EN06. The direction is Fujisawa throughout, even at the last
// playable stop. All trackside furniture shares the scenery instance batches.
export function buildPlatforms({T,M,tex,scene,localChunks,box,lamp,ribbon}){
  const font='"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif';
  const cream=0xeee6cd,wood=0x7e5338,green=0x154f46;
  const kana=['いなむらがさき','しちりがはま','かまくらこうこうまえ','こしごえ','えのしま'];
  const cache=new Map();
  function sign(key,s,x,y,w,h,rotation,draw){
    if(!cache.has(key)){
      const map=tex(768,256,draw);
      const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x54504b});
      cache.set(key,mat);
    }
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),cache.get(key));
    obj.name='enoden-'+key;
    place(obj,s,x,y,rotation);scene.add(obj);localChunks.push([obj,s,s]);
  }
  function board(st,i,s,x,y,rot){
    sign(st.no,s,x,y,2.36,.79,rot,(c,w,h)=>{
      c.fillStyle='#f6f5ea';c.fillRect(0,0,w,h);
      c.fillStyle='#175746';c.fillRect(0,184,w,72);
      c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=8;c.strokeStyle='#1c654d';c.beginPath();c.arc(80,95,61,0,2*Math.PI);c.stroke();
      c.font='700 32px sans-serif';c.fillText('EN',80,72);
      c.font='800 56px sans-serif';c.fillText(st.no.slice(2),80,116);
      c.fillStyle='#172829';c.font='bold 72px '+font;c.fillText(st.ja,434,78,522);
      c.font='500 36px '+font;c.fillText(kana[i]+'   '+st.en,436,146,569);
      c.fillStyle='#fbf5da';c.font='bold 36px '+font;
      c.fillText(STATIONS[i-1]?.ja||'極楽寺',180,220);
      c.fillText(STATIONS[i+1]?.ja||'湘南海岸公園',583,220);
    });
  }
  function bench(s,x,d,colour){
    for(let j=-2;j<=2;j++){
      const p=s+j*.49;
      box(p,x,PT+.44,.49,.082,.469,colour);
      box(p,x+d*.24,PT+.69,.083,.48,.461,colour,-.16*d);
    }
    for(const j of [-.88,.88])box(s+j,x,PT+.21,.15,.43,.11,0x4b504e);
    box(s,x,PT+.365,.29,.13,2.45,0x4b504e);
  }
  function roof(a,b,x,w,colour,beams,flat){
    const y=PT+3.05;
    const edge=w/2,peak=flat?.12:.58;
    ribbon(a,b,1.5,[[x-edge,y],[x,y+peak],[x+edge,y],[x+edge,y+.135],
      [x,y+peak+.135],[x-edge,y+.135]],M.roof,{closed:true,caps:true,cast:true});
    for(const side of [-1,1]){
      const r=x+side*edge;
      ribbon(a,b,1.5,[[r,y-.18],[r,y+.141],[r+side*.081,y+.141],[r+side*.081,y-.18]],
        new T.MeshLambertMaterial({color:colour}),{closed:true,caps:true});
    }
    for(let s=a+.67;s<b;s+=5.2){
      box(s,x,PT+1.48,.18,3.02,.2,beams);
      box(s,x,PT+.2,.26,.4,.28,0x55554e);
      box(s,x,PT+2.92,w-.06,.19,.16,beams);
      for(const side of [-1,1]){
        box(s,x+side*.46,PT+2.5,1.27,.101,.148,beams,.65*side);
        box(s,x+side*edge*.5,y+peak*.5-.086,Math.hypot(edge,peak),.14,.16,beams,-side*Math.atan2(peak,edge));
        if(s+4.2<b){
          box(s+2.58,x+side*.93,PT+2.83,.16,.101,3.31,0x657572);
          lamp(s+2.58,x+side*.93,PT+2.764,.12,.054,3.17,0xffebc7);
        }
      }
    }
  }
  function rail(a,b,x,col){
    for(let s=a;s<b;s+=1.8)box(s,x,PT+.52,.065,1.08,.066,col);
    for(const y of [.24,.69,1.04])ribbon(a,b,1.5,[[x,PT+y],[x,PT+y+.063]],new T.MeshLambertMaterial({color:col}));
  }
  function steps(s,x,dir){
    for(let j=0;j<8;j++){
      const h=PT*(1-j/8),p=s+dir*(j+.5)*.345;
      box(p,x,h*.5,2.08,h,.346,0xa09e94);
      box(p+.124*dir,x,h+.012,2.06,.022,.06,0xe4b94e);
      if(j%3===0)for(const side of [-1,1])box(p,x+side*1.02,h+.41,.047,.915,.043,green);
    }
    for(const side of [-1,1])box(s+dir*1.38,x+side*1.02,PT*.5+.94,.068,.068,3.23,green,0,-dir*.546);
  }
  function platform(st,i,d,base,w,secondary=false){
    const a=platformEntry(st),b=platformEnd(st),inner=base+1.53*d,outer=inner+w*d;
    const island=i===0,mid=(inner+outer)/2;
    const mat=[0xba7641,0xbbbeb9,0xbdb9aa,0x55483b,0x6c4232][i];
    const beam=[0xb37444,0x4c5051,0x584937,0x4b443a,0x673c29][i];
    const fascia=new T.MeshLambertMaterial({color:i===0?0xc0b4a1:0x8e8679});
    // Platform on piers. Leave the underside dark and the rail face clear.
    ribbon(a,b,1,[[inner,PT-.24],[inner,PT],[outer,PT],[outer,PT-.24]],fascia,{closed:true,caps:true});
    ribbon(a,b,1,[[inner+.44*d,0],[inner+.44*d,PT-.22],[outer-.26*d,PT-.22],[outer-.26*d,0]],M.concrete,{closed:true,caps:true});
    const edge=(x,k)=>{
      ribbon(a,b,1,[[x,PT+.006],[x+.13*k,PT+.006]],M.white);
      ribbon(a,b,1,[[x+.43*k,PT+.008],[x+.71*k,PT+.008]],M.tact,{u:3.58,v:3.58});
      for(let s=a+.66;s<b;s+=2.53)box(s,x+.19*k,(PT-.23)/2,.27,PT-.23,.22,0x645f58);
    };
    edge(inner,d);
    if(island)edge(outer,-d);
    const near=a+(i===2?1.6:4),far=b-(i===0?1.8:i===4?4:7);
    roof(near,far,mid,w-.3,mat,beam,i===1||i===3);
    if(!island){
      const screen=i===1||i===3;
      if(screen){
        const x=outer-.15*d;
        ribbon(near,far,2,[[x,PT],[x,PT+2.94],[x+.15*d,PT+2.94],[x+.15*d,PT]],M.white,{closed:true,caps:true});
        for(let s=near+3;s<far-2;s+=4.7){
          box(s,x-.06*d,PT+1.94,.082,1.04,2.65,0x3d534e);
          for(let k=-1;k<=1;k++)box(s+k*.86,x-.115*d,PT+1.94,.04,.926,.788,0x799393);
        }
      }
      rail(a,b,outer-.07*d,i===4?0x462e27:green);
      bench(near+10,outer-.67*d,d,i===2?0xb58f52:0x3e6c68);
      if(i!==3)bench(far-9,outer-.67*d,d,wood);
    }
    for(const p of [near+4,far-4]){
      const x=island?mid:outer-.43*d;
      box(p,x,PT+1.89,.112,.91,2.51,green);
      board(st,i,p,x-.061*d,PT+1.89,-d*Math.PI/2);
      if(island)board(st,i,p,x+.061*d,PT+1.89,d*Math.PI/2);
      for(const side of [-1,1])box(p+side*.93,x,PT+.766,.089,1.53,.078,beam);
    }
    const sx=inner+d*1.68;
    box(near+.43,sx,PT+2.37,2.49,.89,.119,green);
    board(st,i,near+.36,sx,PT+2.37,0);
    // Vertical name strips face the tracks on the sea-view platform.
    for(let p=near+5.87;p<far-4;p+=10.4){
      sign('post-'+st.no,p,mid-.101*d,PT+1.63,.24,1.45,-d*Math.PI/2,(c,w,h)=>{
        c.fillStyle='#154338';c.fillRect(0,0,w,h);c.fillStyle='#f3ecd3';
        c.textAlign='center';c.font='bold 22px '+font;
        c.save();c.scale(5.6,1);c.fillText(st.no,69,24,122);
        [...kana[i]].forEach((ch,k)=>c.fillText(ch,69,51+k*22));c.restore();
      });
    }
    if(!secondary){
      steps(i===2?a:b,mid,i===2?-1:1);
      if(i===0){
        for(let s=a+3;s<b-5;s+=2.2){
          box(s,mid,PT+.79,.18,1.62,.112,beam);
          for(let k=0;k<8;k++)box(s+1.09,mid,PT+.41+k*.154,.12,.119,2.16,0xb7824b);
        }
      }
      if(i===4){
        const x=-9.7;
        box(st.pos-6,x,3.1,6.7,6.2,13,cream);
        for(const j of [-1,1]){
          box(st.pos-6,x+j*1.8,7.66,4.91,.265,14,0x3b3836,-j*.72);
          box(st.pos-12.54,x+j*2.14,3.07,.27,6.22,.16,wood);
        }
        for(let k=0;k<9;k++)box(st.pos-6,x,6.22+.32*k,6.65-k*.78,.34,13,cream);
        box(st.pos-12.53,x,6.67,6.27,.17,.14,wood);
        box(st.pos-12.57,x,7.33,.22,3.49,.118,wood);
        sign('entrance',st.pos-12.67,x,5.42,3.9,1.26,0,(c,w,h)=>{
          c.fillStyle='#166650';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.textAlign='center';
          c.font='bold 100px '+font;c.fillText('江 ノ 島 駅',384,131);
          c.font='bold 48px sans-serif';c.fillText('ENOSHIMA STA.',384,207);
        });
      }
    }
  }
  return (st,i)=>{
    platform(st,i,platformRight(st)?1:-1,0,[4.74,3.75,3.61,3.68,4.61][i]);
    if(i===4)platform(st,i,1,LOOP_LAT,4.54,true);
  };
}
