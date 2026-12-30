// Pixel plants and riverbanks for a 55 m stretch of line. Each stretch is
// one indexed mesh. Clones share the atlas, material and vertex buffers.
export function makeGrove(T, scene){
  const snow=scene==='snow', bay=scene==='bay';
  let seed=397;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  function dot(x,y,c,w=1,h=1){
    g.fillStyle=c;
    g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
  }
  function stroke(x,y,u,v,c,r=1){
    const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1;
    for(let i=0;i<=n;i++)dot(x+(u-x)*i/n,y+(v-y)*i/n,c,r,r);
  }
  function tuft(x,y,r,h,c){
    for(let i=-h;i<=h;i++){
      const a=r*Math.sqrt(1-(i/h)**2);
      dot(x-a,y+i,c,2*a+1);
    }
  }
  const foliage=snow?['#0d2041','#18305a','#294678','#42669e','#749adb','#a0c5f5','#d4ebff']:
    bay?['#101331','#141638','#272444','#4e3652','#916070','#f39c7c','#ffc69d']:
    ['#133c31','#19533c','#347744','#68a43e','#a6c445','#dbe765','#fff6b6'];

  function fir(){
    // Boughs have an unlit underside, broken snow cap and moonlit tips.
    const center=62+rand()*4, spread=36+rand()*14;
    stroke(center-2,127,center,6,'#16213c',4);
    stroke(center+2,127,center+1,7,'#6a6378');
    for(let row=10;row>=0;row--){
      const base=row*9+5, radius=(.13+row*.087)*spread;
      for(const side of [-1,1]){
        const width=radius*(.83+rand()*.29);
        for(let j=0;j<width;j++){
          const f=j/width,x=center+side*j;
          const y=base+f*(13+radius*.14)+Math.sin(j*.46)*1.6+rand()*2;
          const depth=(1-f)*11+3;
          dot(x,y,foliage[0],2,depth+rand()*4);
          dot(x,y,foliage[1+(rand()>.63?1:0)],2,depth);
          dot(x,y-1,foliage[3],2,depth*.59);
          dot(x,y-1,foliage[side>0?5:4],2,depth*.32+rand()*2);
          if(rand()>(side>0?.32:.76))dot(x,y-2,foliage[6],2,1+rand());
        }
      }
      for(let i=0;i<10;i++){
        const x=center+(rand()-.5)*radius,y=base+4+rand()*10;
        dot(x,y,foliage[2],3,6);
        dot(x,y,foliage[4],3,3);
        dot(x+1,y,foliage[5],2,1);
      }
    }
  }

  function palm(){
    const bend=rand()*20-10;
    for(let y=41;y<128;y++){
      const x=64+bend*((y-41)/86)**2;
      dot(x-2,y,y%6?'#594739':'#302c26',5);
      dot(x+1,y,y%6?'#c8a055':'#7f6433',2);
    }
    for(let j=0;j<19;j++){
      const len=18+rand()*41, arch=32+rand()*79, fall=rand()*45;
      const side=j%2===0?-1:1;
      for(let dx=0;dx<len;dx++){
        const f=dx/len,x=64+dx*side,y=42-arch*f*(1-f)+f*fall;
        const d=1+Math.sin(f*Math.PI)*(3+rand()*8);
        stroke(x,y,x+side*d*.27,y+d,foliage[j%3],2);
        stroke(x,y,x+side*d*.36,y+d*.8,foliage[2+j%3]);
        if(rand()<.6)dot(x,y,foliage[5]);
      }
    }
  }

  function shrub(){
    stroke(63,127,65,35,'#3e4126',6);
    for(let j=0;j<28;j++){
      const dx=(rand()-.5)*78,x=64+dx,y=19+rand()*57+dx*dx*.013;
      stroke(64,104,x,y,'#514024',3);
      tuft(x,y,17,14,foliage[0]);
    }
    for(let i=0;i<440;i++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand());
      const x=64+Math.cos(a)*r*53,y=57+Math.sin(a)*r*45;
      const k=Math.max(1,Math.min(4,Math.floor(2.3+rand()*2+(x-y-32)*.023)));
      tuft(x,y,4+rand()*4,5,foliage[k-1]);
      dot(x,y-5,foliage[k],4,4);
      if(rand()<.4)dot(x+1,y-6,foliage[k+1],3,2);
    }
  }

  function grass(tile){
    for(let i=0;i<155;i++){
      const root=rand()*100+14, sign=rand()-.35;
      const len=(12+rand()*75)*Math.sin(root/128*Math.PI);
      const y=127-len, x=root+sign*len*.43;
      const k=1+Math.floor(rand()*3);
      stroke(root,127,x,y,foliage[0],3);
      stroke(root+1,127,x+1,y,foliage[k],2);
      stroke(x,y,x+sign*14,y+3,foliage[k+1]);
      if(i%5===0){
        if(snow||tile%2){
          stroke(x,y,x+sign*19,y-18,foliage[3],3);
          for(let j=0;j<18;j++)dot(x+sign*j+rand()*4,y-j,foliage[4+(j%3)],2,3);
        }else{
          tuft(x,y,3,3,rand()<.35?'#f29742':'#fff9d4');
          dot(x,y,'#ffbe36',2,2);
        }
      }
    }
  }

  const stone=snow?['#142540','#28395c','#3a568a','#5378ac','#90b3ed','#cee9ff']:
    bay?['#090f26','#121931','#20213b','#323050','#714457','#d7786a']:
    ['#213c25','#3d602c','#658a35','#a4b937','#becd4e','#ffdf79'];
  function cliff(){
    // Broken vertical strata, with a ragged line of snow or grass at the rim.
    dot(0,0,stone[0],128,128);
    for(let i=0;i<58;i++){
      const x=rand()*128,y=rand()*104;
      dot(x,y,stone[1+Math.floor(rand()*2)],rand()*35,12+rand()*26);
      dot(x,y,stone[0],2,35);
    }
    for(let x=0;x<128;x++){
      const edge=9+Math.sin(x*.15)*4+rand()*4;
      dot(x,0,stone[3],1,edge+rand()*5);
      dot(x,0,stone[4],1,edge);
      dot(x,0,stone[5],1,edge*.53);
    }
  }
  // Separate tiles prevent unrelated plants bleeding into the mip chain.
  for(let i=0;i<16;i++){
    if(bay&&i<4)continue;
    g.save();g.translate(i%4*128,(i>>2)*128);
    g.beginPath();g.rect(1,1,126,126);g.clip();
    if(i>=12)cliff();
    else if(i>=4)grass(i);
    else if(snow)fir();
    else if(i%2)palm();
    else shrub();
    g.restore();
  }
  const atlas=new T.CanvasTexture(canvas);
  atlas.encoding=T.sRGBEncoding;
  atlas.magFilter=T.NearestFilter;
  atlas.minFilter=T.NearestMipmapLinearFilter;

  const points=[],uv=[],indices=[],colors=[];
  function quad(tile,a,b,c,d,shade=1,top=false){
    const n=points.length/3, x=(tile%4)*128, y=(tile>>2)*128;
    const bottom=1-(y+(top?4:125))/512, upper=1-(y+2)/512;
    points.push(...a,...b,...c,...d);
    uv.push((x+3)/512,bottom,(x+125)/512,bottom,(x+125)/512,upper,(x+3)/512,upper);
    indices.push(n,n+1,n+2,n,n+2,n+3);
    for(let i=0;i<4;i++)colors.push(shade,shade,shade);
  }
  function plant(tile,x,y,z,w,h){
    const angle=(rand()-.5)*.45;
    for(const turn of [angle,angle+1.14]){
      const dx=Math.cos(turn)*w*.5,dz=Math.sin(turn)*w*.5;
      quad(tile,[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],turn===angle?1:.78);
    }
  }
  function outcrop(x,z,w,y){
    const top=[],base=[],tile=12+Math.floor(rand()*4);
    const r=bay?.55:1.18;
    for(let j=0;j<8;j++){
      const a=j*Math.PI*.25,dx=Math.cos(a)*w*.5,dz=Math.sin(a)*r;
      top.push([x+dx*(.6+rand()*.24),y-rand()*.28,z+dz*.88]);
      base.push([x+dx*1.14,-6.8,z+dz]);
    }
    for(let j=0;j<8;j++){
      const k=(j+1)%8;
      quad(tile,base[j],base[k],top[k],top[j],.5+rand()*.43);
    }
    for(let j=1;j<7;j+=2)quad(tile,top[0],top[j],top[j+1],top[j+2],.74+rand()*.23,true);
  }
  function cluster(x,z,w,y,tree,tall){
    // Smaller ledges break up the outline at the waterline.
    for(const sign of [-1,1]){
      outcrop(x+sign*w*.39,z+.1,w*.62,y-.58-rand()*.64);
      outcrop(x+sign*w*.56,z-.1,w*.49,y-1.2-rand()*.55);
    }
    outcrop(x,z,w,y);
    const count=bay?2:snow?4:10;
    for(let j=0;j<count;j++){
      const dx=(rand()-.5)*w*.7;
      plant(4+Math.floor(rand()*8),x+dx,y-.25,z+rand()-.5,
        1.1+rand()*1.4,(bay?.76:snow?.74:1.15)+rand()*.61);
    }
    if(tree!==null)plant(tree,x,y-.2,z,tall*(snow?.71:.96),tall);
  }
  if(bay){
    cluster(-16,7.5,4,-1.7,null);
    outcrop(-13.9,7.6,1.65,-2.1);
    cluster(18,7.5,2.5,-2.2,null);
  }else{
    cluster(-21,6.4,7,-1.9,0,3.15);
    cluster(-17,6.9,4,-2.3,null);
    cluster(-3.5,7.3,5,-1.6,null);
    cluster(12,6.1,6,-2,2,2.6);
    cluster(18,6.8,8,-1.9,null);
    cluster(-20,-6.5,8,-1.9,1,5.9);
    cluster(-14,-7.1,6,-2.2,2,4.6);
    cluster(4,-6.8,8,-1.9,0,4.1);
    cluster(9,-7.1,6,-2.1,3,6.85);
    cluster(20,-6.3,5,-2.1,null);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const material=new T.MeshBasicMaterial({map:atlas,alphaTest:.4,side:T.DoubleSide,vertexColors:true});
  const root=new T.Group();
  root.add(new T.Mesh(geometry,material));
  return root;
}
