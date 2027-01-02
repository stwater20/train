import {geometry,billOfMaterials,PARTS} from './model-gauge.mjs?v=2027010501';
import {fitOval} from './model-fit.mjs?v=2027010503';
import {planSheet} from './model-plan-sheet.mjs?v=2027010503';

export function downloadSheet(board,preview=false){
  const file=new Blob([planSheet(board)],{type:'image/svg+xml;charset=utf-8'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(file);link.download='n-gauge-'+(preview?'preview-':'')+Math.round(board.width)+'x'+Math.round(board.height)+'.svg';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}

// Keep a small preview separate from the workbench. The current table and
// its G1 save remain available until the player applies a complete plan.
function diagram(canvas,board,margin){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,3);
  if(!w||!h)return;
  canvas.width=w*d;canvas.height=h*d;
  const g=canvas.getContext('2d'),turn=board.height>board.width;
  const W=turn?board.height:board.width,H=turn?board.width:board.height;
  const scale=Math.min((w-12)/W,(h-12)/H);
  g.scale(d,d);g.translate(w/2,h/2);g.scale(scale,scale);
  if(turn)g.rotate(Math.PI/2);
  const {width,height}=board;
  g.translate(-width/2,-height/2);
  g.lineWidth=1/scale;g.strokeStyle='#789690';g.fillStyle='#193c3e';
  g.fillRect(0,0,width,height);g.strokeRect(0,0,width,height);
  g.setLineDash([3/scale,4/scale]);g.strokeStyle='#78ab9977';
  g.strokeRect(margin,margin,width-2*margin,height-2*margin);g.setLineDash([]);
  for(const p of board.pieces){
    const [path]=geometry(p).paths;
    g.beginPath();g.moveTo(path[0].x,path[0].y);
    for(const q of path.slice(1))g.lineTo(q.x,q.y);
    g.strokeStyle=PARTS[p.part].type==='curve'?'#f7ca7d':'#89e8c7';
    g.lineWidth=Math.max(24,3/scale);g.stroke();
    g.beginPath();g.arc(p.x,p.y,Math.max(14,2.2/scale),0,Math.PI*2);
    g.fillStyle='#08252a';g.fill();g.strokeStyle='#fff1c1';g.lineWidth=.8/scale;g.stroke();
  }
}

export function openPlanner(body,board,fit,apply){
  body.innerHTML=`
    <div id="mpSettings">
      <div id="mpSizes">
        <button data-w="900" data-h="600">90 × 60</button><button data-w="1200" data-h="600">120 × 60</button>
        <button data-w="1800" data-h="900">180 × 90</button>
      </div>
      <div id="mpMeasure">
        <label>桌寬 cm<input id="mpWidth" inputmode="decimal" type="number" step="0.1" min="40" max="400" required></label>
        <label>桌深 cm<input id="mpDepth" inputmode="decimal" type="number" step="0.1" min="40" max="400" required></label>
        <label>各邊留白 cm<input id="mpEdge" inputmode="decimal" type="number" step="0.1" min="0" max="20" value="3" required></label>
      </div>
      <label>彎軌半徑<select id="mpBend">
        <option value="0">自動選擇</option><option value="249">R249 mm</option>
        <option value="282">R282 mm</option><option value="315">R315 mm</option>
      </select></label>
      <label id="mpStockChoice" hidden>依零件單庫存配軌<input type="checkbox" id="mpStock" checked></label>
    </div>
    <div id="mpEstimate">
      <canvas id="mpPreview" aria-label="環線配置預覽，金色為彎軌，綠色為直軌"></canvas>
      <div id="mpResult" role="status"></div>
      <p id="mpNeed"></p>
      <p id="mpWarning"></p>
      <div id="mpDecide"><button id="mpSavePlan">下載試算圖</button><button id="mpApply" class="mpGold">套用環線</button></div>
    </div>
    <p id="mpExplain"></p>`;
  const $=id=>body.querySelector('#mp'+id);
  const current=Object.values(board.stock).some(n=>n!=null);
  $('StockChoice').hidden=!current;
  let result,margin;
  const paint=()=>{if(result?.ok&&body.isConnected&&$('Preview'))diagram($('Preview'),result.board,margin);};
  const observer=new ResizeObserver(paint);
  observer.observe($('Preview'));
  const modal=body.closest('dialog');
  modal.addEventListener('close',()=>observer.disconnect(),{once:true});
  const mm=id=>Math.round($(id).valueAsNumber*10);
  const size=(w,h)=>{ $('Width').value=w/10;$('Depth').value=h/10; };
  const buttons=body.querySelectorAll('[data-w]');
  function refresh(){
    const width=mm('Width'),height=mm('Depth');
    margin=mm('Edge');
    for(const b of buttons)b.setAttribute('aria-pressed',String(width===+b.dataset.w&&height===+b.dataset.h));
    const stock=$('Stock').checked?board.stock:{};
    if([...$('Measure').querySelectorAll('input')].some(el=>!el.validity.valid)){
      result={ok:false,reason:'桌寬與桌深可填 40～400 cm，留白可填 0～20 cm，精確到 0.1 cm。'};
    }else result=fitOval({width,height,margin,radius:Number($('Bend').value),stock});
    const {ok,reason}=result;
    $('Preview').hidden=$('Need').hidden=$('Explain').hidden=!ok;
    $('SavePlan').disabled=$('Apply').disabled=!ok;
    $('Result').textContent=ok?'R'+result.radius+' · '+Math.round(result.length).toLocaleString('en-US')+' mm / 圈 · '+result.capacity+' 輛':'暫時放不下';
    if(!ok){$('Warning').textContent=reason;return;}
    const {missing,footprint}=result;
    $('Explain').textContent=(height>width?'預覽圖已轉 90°。':'')+'軌距 9 mm，道床 24 mm。請預留車身過彎空間。';
    const pieces=billOfMaterials(result.board).filter(p=>p.count);
    $('Need').replaceChildren(...['含道床 '+footprint.width+' × '+footprint.height+' mm',...pieces.map(p=>p.part+' × '+p.count)].map(text=>{
      const span=document.createElement('span');span.textContent=text;return span;
    }));
    $('Warning').textContent=missing.length?'還缺 '+missing.map(t=>t.part+' × '+t.count).join('、')+'。可下載備料，或取消依庫存配軌。':
      current&&!$('Stock').checked?'套用後庫存改為不限，可按復原。':'套用會替換目前桌面，可按復原。';
    $('Apply').disabled=!!missing.length;
    paint();
  }
  for(const b of buttons)b.onclick=()=>{size(+b.dataset.w,+b.dataset.h);refresh();};
  $('Settings').oninput=refresh;
  $('Apply').onclick=()=>{
    if(result?.ok&&!result.missing.length)apply(result.board,{margin,radius:Number($('Bend').value)});
  };
  $('SavePlan').onclick=()=>{if(result?.ok)downloadSheet(result.board,true);};
  if(fit){
    $('Edge').value=fit.margin/10;
    $('Bend').value=String(fit.radius);
  }
  size(Math.round(board.width),Math.round(board.height));refresh();modal.scrollTop=0;
}
