// Bake the Taiwan relief for /live/ from elevation data, independent of map startup.
// node tools/live_relief.cjs <Terrarium zoom 9 folder with 426-218.png … 429-224.png>
// https://registry.opendata.aws/terrain-tiles/ • Mapzen, NASA SRTM, NOAA ETOPO1.
// Dependencies for this optional build step: pngjs and @napi-rs/canvas.
'use strict';
const fs=require('node:fs');
const {PNG}=require('pngjs');
const {createCanvas}=require('@napi-rs/canvas');
const net=require('../live/net.json');
const w=1024,h=1792;
const heights=new Float32Array(w*h);
for(let x=426;x<=429;x++)for(let y=218;y<=224;y++){
  const {data}=PNG.sync.read(fs.readFileSync(process.argv[2]+'/'+x+'-'+y+'.png'));
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const index=(j*256+i)*4;
    heights[((y-218)*256+j)*w+(x-426)*256+i]=data[index]*256+data[index+1]+data[index+2]/256-32768;
  }
}
const canvas=createCanvas(w,h), c=canvas.getContext('2d');
const layer=c.createImageData(w,h);
let seed=918;
function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x,z=heights[i];
  if(z<=0||x<92&&y<370)continue;
  const r=(heights[i+1]-heights[i-1])/280, s=(heights[i+w]-heights[i-w])/280;
  const shade=(.78*r+.59*s+.23)/Math.sqrt(1+r*r+s*s);
  const altitude=Math.pow(z/3900,.56);
  const k=shade*(.33+.79*altitude)+altitude*.35+(rand()-.5)*.06;
  const edge=heights[i-1]<=0||heights[i+1]<=0||heights[i-w]<=0||heights[i+w]<=0;
  const rgb=edge?[105,190,194,210]:[21+49*k,57+102*k,77+108*k,255];
  layer.data.set(rgb,i*4);
}
c.putImageData(layer,0,0);
c.globalCompositeOperation='source-atop';
// The points of light are illustration marks near railway stations, not measured population.
for(const [name,,,lon,lat] of Object.values(net.st.tra)){
  const x=((lon+180)/360*512-426)*256, y=((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*256-218)*256;
  const major=['臺北','板橋','基隆','桃園','中壢','新竹','臺中','彰化','嘉義','臺南','高雄','花蓮','屏東','臺東','宜蘭'].includes(name);
  const radius=major?58:9+rand()*17;
  const glow=c.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,major?'#ffb4658c':'#ffd08242');glow.addColorStop(1,'#fc923100');
  c.fillStyle=glow;c.fillRect(x-radius,y-radius,radius*2,radius*2);
  for(let i=0;i<(major?690:28);i++){
    const a=rand()*Math.PI*2,d=rand()**.7*radius;
    const px=Math.round(x+Math.cos(a)*d),py=Math.round(y+Math.sin(a)*d);
    if(heights[px+py*w]>250)continue;
    c.fillStyle=rand()>.42?'#ffcd83e5':'#ffefcaad';
    c.fillRect(px,py,1+rand()*1.95,1.2+rand()*1.34);
  }
}
fs.writeFileSync('live/relief.webp',canvas.toBuffer('image/webp',88));
