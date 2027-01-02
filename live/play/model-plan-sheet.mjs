// All coordinates inside the plan group are millimetres on the model table.
// The surrounding A4 sheet uses its own coordinates so type stays legible.
import {BED_MM,GAUGE_MM,PARTS,geometry,inspectGauge} from './model-gauge.mjs?v=2027010501';

const ink='#173942',teal='#006c67',ochre='#a64a1d',slate='#48636b',rule='#bdd0ce';
const swatch={straight:teal,curve:'#99561d',turnout:'#2b5b8e'};
const beds={straight:'#b3ded3',curve:'#f5d199',turnout:'#c0d7ed'};
const round=n=>+n.toFixed(3);
const mm=n=>+n.toFixed(1);
const xy=p=>round(p.x)+' '+round(p.y);
const line=(d,color=rule,width=1)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>';
const rect=(x,y,w,h,color)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>';
const dot=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
// Labels come only from this module, the fixed catalogue and validated numbers.
const text=(x,y,label,size=20,weight=500,color=ink,anchor='start')=>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+label+'</text>';
const end=(x,y,label,size,weight,color)=>text(x,y,label,size,weight,color,'end');
const middle=(x,y,label,size,weight,color)=>text(x,y,label,size,weight,color,'middle');

function offset(p,d){
  const a=p.angle*Math.PI/180;
  return {x:p.x-d*Math.sin(a),y:p.y+d*Math.cos(a)};
}
function midpoint(points){
  if(points.length>2)return points[Math.floor(points.length/2)];
  const [a,b]=points;
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:a.angle};
}
function gridStep(scale){
  const min=44/scale,unit=10**Math.floor(Math.log10(min));
  return [1,2,5,10].find(n=>n*unit>=min)*unit;
}
function dimension(length,label){
  return line('M0 -8V-36M'+length+' -8V-36M0 -27H'+length,slate,1.3)+
    '<path d="M0 -27l11 -4v8zM'+length+' -27l-11 -4v8z" fill="'+slate+'"/>'+
    middle(length/2,-39,label+' mm',20,700);
}
function ruler(step,scale){
  const count=Math.max(1,Math.floor(268/(step*scale))),unit=step*scale;
  let s='';
  for(let i=0;i<count;i++)s+=rect(round(i*unit),0,round(unit),10,i%2?'#b6d4d0':ink);
  return '<g transform="translate(54 989)">'+text(0,-12,'比例尺',17,700,slate)+s+
    text(round(count*unit)+12,11,mm(count*step)+' mm',17,700)+'</g>';
}

function drawTracks(items,open,scale,{width,height}){
  let bed='',sleepers='',rails='',joints='';
  const spans=[],tags=[];
  for(const {spec,paths,ports} of items){
    for(const path of paths){
      const d='M'+path.map(xy).join('L');
      bed+=line(d,beds[spec.type],BED_MM);
      sleepers+=line(d,'#76908b',BED_MM-6);
      for(const side of [-1,1])
        rails+=line('M'+path.map(p=>xy(offset(p,side*GAUGE_MM/2))).join('L'),ink,Math.max(1.5,Math.min(3,1/scale)));
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],pad=BED_MM/2+3/scale;
        // A single large bounding box for a diagonal straight would hide
        // labels along most of that segment, including nearby passing tracks.
        const dx=b.x-a.x,dy=b.y-a.y,n=Math.max(1,Math.ceil(Math.min(Math.abs(dx),Math.abs(dy))*scale/5));
        for(let j=0;j<n;j++){
          const x=a.x+dx*j/n,y=a.y+dy*j/n;
          spans.push({left:Math.min(x,x+dx/n)-pad,right:Math.max(x,x+dx/n)+pad,
            top:Math.min(y,y+dy/n)-pad,bottom:Math.max(y,y+dy/n)+pad});
        }
      }
    }
    for(const p of ports)
      joints+=line('M'+xy(offset(p,-BED_MM/2))+'L'+xy(offset(p,BED_MM/2)),swatch[spec.type],Math.max(1.4,1/scale));
  }
  // Only annotate segments with room for a legible code. Never cover the rails.
  for(const {spec,paths} of items){
    const p=midpoint(paths[0]),w=(spec.id.length*10+12)/scale,h=24/scale;
    const angle=p.angle*Math.PI/180,sin=Math.abs(Math.sin(angle)),cos=Math.abs(Math.cos(angle));
    if(spec.length*scale<20)continue;
    for(const side of [-1,1]){
      const {x,y}=offset(p,side*((BED_MM+w*sin+h*cos)/2+9/scale));
      if(x-w/2<0||x+w/2>width||y-h/2<0||y+h/2>height)continue;
      if(spans.some(b=>x+w/2>b.left&&x-w/2<b.right&&y+h/2>b.top&&y-h/2<b.bottom))continue;
      tags.push({x,y,spec});
      spans.push({left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2});
      break;
    }
  }
  const marker=Math.min(8,3.8/scale);
  const ends=open.map(p=>dot(round(p.x),round(p.y),round(marker+1/scale),'white')+
    dot(round(p.x),round(p.y),round(marker),ochre)).join('');
  const a=items[0]?.ports[0];
  const start=a?'<circle cx="'+round(a.x)+'" cy="'+round(a.y)+'" r="'+round(8/scale)+'" fill="none" stroke="'+teal+'" stroke-width="'+round(2.5/scale)+'"/>':'';
  return {ink:bed+'<g stroke-dasharray="3 9">'+sleepers+'</g>'+rails+joints+ends+start,tags};
}

function plan(board,items,open){
  const {width,height}=board;
  const scale=Math.min(922/width,602/height),w=round(width*scale),h=round(height*scale);
  const left=round(606-w/2),top=round(592-h/2),step=gridStep(scale);
  const {ink:drawing,tags}=drawTracks(items,open,scale,board);
  let s=text(52,183,'平面配置',27,700)+text(190,182,'每格 '+mm(step)+' mm　道床寬 '+BED_MM+' mm',18,500,slate);
  s+=dot(704,176,6,ochre)+text(720,182,'未接軌端',18,600);
  for(const [i,k] of ['straight','curve','turnout'].entries()){
    const x=832+i*92;
    s+=rect(x,168,18,14,beds[k])+line('M'+x+' 175h18',swatch[k],2)+text(x+26,182,['直軌','彎軌','道岔'][i],18,600);
  }
  s+='<g transform="translate('+left+' '+top+')">'+rect(0,0,w,h,'#f6faf8')+dimension(w,mm(width))+
    '<g transform="translate(0 '+h+') rotate(-90)">'+dimension(h,mm(height))+'</g>';
  for(let i=1;i*step<width;i++){
    const x=round(i*step*scale);
    s+=line('M'+x+' 0V'+h,i%2?'#d8e6e2':rule);
    if(i%2===0)s+=middle(x,h+24,mm(i*step),15,500,slate);
  }
  for(let i=1;i*step<height;i++){
    const y=round(i*step*scale);
    s+=line('M0 '+y+'H'+w,i%2?'#d8e6e2':rule);
    if(i%2===0)s+=text(w+10,y+5,mm(i*step),15,500,slate);
  }
  s+='<g id="tracks" transform="scale('+scale+')">'+drawing+'</g>'+
    '<g stroke="#f6faf8" stroke-width="4" paint-order="stroke">';
  for(const {x,y,spec} of tags){
    s+=middle(round(x*scale),round(y*scale+5.5),spec.id,16,700,swatch[spec.type]);
  }
  s+='</g>'+line('M0 0H'+w+'V'+h+'H0Z',ink,2.4)+'</g>';
  s+=line('M52 942H1100')+ruler(step,scale);
  const p=board.pieces[0];
  if(p)s+='<circle cx="487" cy="981" r="8" fill="none" stroke="'+teal+'" stroke-width="3"/>'+
    text(509,975,'首段起點　從桌板左上角往右、往下量',17,600,slate)+
    text(509,1004,'X  '+mm(p.x)+' mm　　Y  '+mm(p.y)+' mm　　自正右順時針 '+mm(p.angle)+'°',20,700);
  return s;
}

// Include the outside edge of the roadbed at the same axis extrema and
// square-ended connectors that the editor checks for table clearance.
function clearance({width,height},items,compact){
  if(!items.length)return '';
  let x1=width,x2=0,y1=height,y2=0;
  for(const {paths} of items)for(const path of paths)for(const p of path)for(const side of [-1,1]){
    const {x,y}=offset(p,side*BED_MM/2);
    x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
  }
  const area=mm(x2-x1)+' × '+mm(y2-y1)+' mm';
  const [l,r,t,b]=[x1,width-x2,y1,height-y2].map(mm);
  if(compact)return text(1162,977,'含道床占地　'+area,18,700)+
    text(1162,1007,'留白　左 '+l+'　右 '+r+'　上 '+t+'　下 '+b+' mm',17,500,slate);
  const scale=Math.min(208/width,122/height);
  const w=round(width*scale),h=round(height*scale),cx=1395,cy=871;
  return line('M1162 698H1628')+text(1162,740,'桌邊留白',24,700)+end(1628,740,'含道床占地 '+area,18,600,teal)+
    '<g transform="translate('+(cx-w/2)+' '+(cy-h/2)+')">'+rect(0,0,w,h,'#eff6f2')+
    rect(round(x1*scale),round(y1*scale),round((x2-x1)*scale),round((y2-y1)*scale),'#73b1a7')+
    line('M0 0H'+w+'V'+h+'H0Z',ink,1.8)+'</g>'+
    middle(cx,cy-h/2-13,'上 '+t+' mm',18,600)+middle(cx,cy+h/2+27,'下 '+b+' mm',18,600)+
    text(cx+w/2+14,cy+6,'右 '+r+' mm',18,600)+end(cx-w/2-14,cy+6,'左 '+l+' mm',18,600)+
    text(1162,1007,'留白從道床外緣量起，還要預留車身過彎空間。',17,500,slate);
}

function bill(board,rows,total){
  const rowH=Math.min(60,Math.floor(589/Math.max(1,rows.length)));
  let s=text(1162,183,'零件清單',27,700)+end(1628,182,rows.length+' 款　長度單位 mm',18,500,slate)+
    rect(1162,207,466,45,ink);
  const headers=[[1176,'代碼'],[1281,'規格'],[1468,'單件'],[1532,'數量'],[1615,'小計']];
  for(const [i,[x,label]] of headers.entries())s+=(i<2?text:end)(x,236,label,17,700,'white');
  let y=252;
  for(const {part,count} of rows){
    const {type,degrees,length}=PARTS[part],base=y+rowH/2+6;
    const label=type==='curve'?(degrees<0?'左彎 ':'右彎 ')+Math.abs(degrees)+'°':type==='turnout'?(degrees<0?'左道岔':'右道岔'):'直軌';
    s+=rect(1162,y+4,5,rowH-8,swatch[type])+text(1176,base,part,18,700,swatch[type])+
      text(1281,base,label,18)+end(1468,base,mm(length),18)+end(1532,base,count,19,700)+
      end(1615,base,mm(length*count),18)+line('M1162 '+(y+rowH)+'h466');
    y+=rowH;
  }
  s+=rect(1162,y,466,48,'#e3efeb')+text(1176,y+31,'合計',19,700)+end(1532,y+31,board.pieces.length,20,700)+end(1615,y+31,mm(total),18,700);
  y+=81;
  s+=text(1162,y,'彎軌代碼含半徑，長度按中心線弧長計算。',17,500,slate)+
    text(1162,y+27,'道岔只計直線長度，總長加總後再四捨五入。',17,500,slate);
  return s;
}

export function planSheet(board){
  if(!board||!Array.isArray(board.pieces)||board.pieces.length>512)
    throw new RangeError('無效的配軌圖');
  const {bom,minRadius,open,issues}=inspectGauge(board);
  if(issues.length)throw new RangeError('無效的配軌圖');
  const rows=bom.filter(r=>r.count);
  const total=rows.reduce((sum,r)=>sum+PARTS[r.part].length*r.count,0);
  const items=board.pieces.map(p=>({spec:PARTS[p.part],...geometry(p)}));
  const stats=[
    [576,'桌板尺寸',mm(board.width)+' × '+mm(board.height)+' mm'],
    [910,'軌道總長',mm(total)+' mm'],
    [1205,'最小半徑',Number.isFinite(minRadius)?mm(minRadius)+' mm':'無彎道'],
    [1476,'未接軌端',open.length+' 處']
  ];
  return '<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 1680 1188" lang="zh-Hant">'+
    '<title>N 規鐵道・量桌配軌圖</title><desc>9 mm 軌距的模型桌配置、尺寸及零件清單。列印非 1:1。</desc>'+
    '<g font-family="Arial, PingFang TC, Microsoft JhengHei, Noto Sans CJK TC, sans-serif">'+
    rect(0,0,1680,1188,'white')+rect(52,38,75,75,teal)+
    line('M71 95V56L108 95V56M80 95V83M99 68V56','white',5)+
    text(150,60,'N  G A U G E     /     '+GAUGE_MM+' mm',18,700,teal)+text(148,108,'量桌配軌圖',40,700)+
    stats.map(([x,label,value])=>text(x,60,label,19,600,slate)+text(x,105,value,31,700)).join('')+
    line('M52 139H1628',ink,2.8)+line('M1131 163V1013')+
    plan(board,items,open)+bill(board,rows,total)+clearance(board,items,rows.length>5)+
    line('M52 1041H1628',ink,2)+
    text(52,1088,'列印非 1:1，請依標註尺寸放樣。',21,700,ochre)+
    text(52,1127,'採購前請確認實物的軌距、接頭、道床寬度、道岔線形與車輛最小過彎半徑相容。',19,500,slate)+
    end(1628,1088,'N 規鐵道　／　精密鋪軌',20,700,teal)+
    end(1628,1127,'train.sectools.tw/n-gauge/',21,600)+'</g></svg>';
}
