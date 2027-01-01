// Original wrap artwork shared by the cold cabinet, delivery tray and seat.
// Label centres lie at u=.25 and .75, with the seam facing away from the reader.
export function paintDrink(c,w,h,id){
  const [name,label,base,mid,paper,accent]=[
    ['清泉','SPRING WATER','#143a71','#0e8db6','#eefcf9','#79dfdc'],
    ['山霧','OOLONG TEA','#0d403e','#337466','#fff4cc','#c3d682'],
    ['日和','YUZU SODA','#bf3f19','#f7922e','#fff8df','#ffd96b']
  ][id];
  c.save();
  c.scale(w/512,h/352);
  const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  const line=(txt,x,y,size,col,font='sans-serif')=>{
    c.fillStyle=col;c.font='bold '+size+'px '+font;c.textAlign='center';c.fillText(txt,x,y,186);
  };
  const grad=c.createLinearGradient(0,0,0,352);
  grad.addColorStop(0,mid);grad.addColorStop(.64,base);grad.addColorStop(1,mid);
  fill(grad,0,0,512,352);
  for(const x of [128,384]){
    // Tiny landscape silhouettes along the foot of each label.
    disc(x+42,210,35,accent);
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(x-128,352);
      for(let j=-128;j<=128;j+=2){
        const t=j*Math.PI/128,p=t+i*2.12;
        c.lineTo(x+j,225+i*25+16*Math.cos(2*p)+9*Math.sin(3*p)+4*Math.cos(7*p));
      }
      c.lineTo(x+128,352);c.closePath();
      c.fillStyle=[mid,accent,paper][i];c.fill();
    }
    fill(accent,x-128,7,256,3);fill(base,x-128,342,256,3);
    if(id===2){
      disc(x,55,24,paper);disc(x,55,20,accent);
      for(let j=0;j<8;j++){
        c.save();c.translate(x,55);c.rotate(Math.PI*j/4);fill(mid,-1,0,2,20);c.restore();
      }
    }else if(id===1){
      for(const d of [-1,1]){
        c.beginPath();c.ellipse(x+d*13,50-4*d,20,8,-d*.8,0,Math.PI*2);c.fillStyle=d>0?accent:paper;c.fill();
      }
    }else{
      for(let j=-1;j<=1;j++){
        c.beginPath();c.moveTo(x-27,43+j*10);c.bezierCurveTo(x+4,25+j*10,x-3,62+j*10,x+27,43+j*10);
        c.lineWidth=4;c.strokeStyle=paper;c.stroke();
      }
    }
    line(name,x,148,79,paper,'"Songti TC","Noto Serif TC",serif');
    line(label,x,178,18,paper);
    line('330 mL',x,323,18,base);
  }
  const l=c.createLinearGradient(0,0,512,0);
  for(let i=0;i<2;i++)for(const [t,s] of [[0,'#0010228a'],[.27,'#05182266'],[.4,'#00000a00'],[.58,'#ffffe90a'],[.662,'#fffde849'],[.7,'#feffff16'],[.83,'#00081b4a']])l.addColorStop((i+t)/2,s);
  l.addColorStop(1,'#0010228a');fill(l,0,0,512,352);
  c.restore();
}
