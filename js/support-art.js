// 卡面以 2172 × 724 為基準，和每張原畫共用車身遮罩、鏡頭及時鐘。
'use strict';
const supportFoil = (() => {
  if (typeof Path2D !== 'function' || !Path2D.prototype.addPath || typeof DOMMatrix !== 'function') return null;
  const {sin,cos,PI} = Math;
  const turn = PI*2;
  const diamond = new Path2D('M0 -1Q.06 -.08 .72 0Q.06 .08 0 1Q-.06 .08 -.72 0Q-.06 -.08 0 -1Z');
  const rails = new Path2D('M871 735L1370 587 M1140 738L1543 589L2045 451');
  const roof = new Path2D('M1250 273Q1254 216 1320 211Q1488 196 1563 224L2040 379');
  const dial = new Path2D();
  for (let i=0; i<120; i++) {
    const a = i*turn/120, length = i%10===0 ? 23 : i%5===0 ? 14 : 6;
    dial.moveTo(307*cos(a),307*sin(a));
    dial.lineTo((307-length)*cos(a),(307-length)*sin(a));
  }
  // Each speck has its own depth and phase. Pausing or repainting never re-rolls it.
  const dust = Array.from({length:105}, (_,i) => ({
    x:i*1577%2220, y:i*691%730, depth:(i*47%107)/107, phase:i*2.4
  }));
  function glow(c,x,y,w,h,color,alpha) {
    c.save();
    c.translate(x,y);
    c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(.32,color+'77');
    g.addColorStop(1,color+'00');
    c.globalAlpha=alpha;
    c.fillStyle=g;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function star(c,x,y,r,color) {
    glow(c,x,y,r*1.8,r*1.8,color,.56);
    c.save();
    c.translate(x,y);
    c.scale(r,r);
    c.fillStyle='#fff6d8';
    c.fill(diamond);
    c.restore();
  }
  // A gilded station clock sits behind the cab. Its markings catch the light in turn.
  function clock(c,t,cx) {
    c.save();
    c.translate(cx,367);
    const gold=c.createLinearGradient(-250,-160,165,230);
    gold.addColorStop(0,'#ffbc529c');
    gold.addColorStop(.34,'#fff6afee');
    gold.addColorStop(.74,'#58eeff77');
    gold.addColorStop(1,'#ffbb5500');
    c.strokeStyle=gold;
    c.rotate(t*.055);
    c.lineWidth=2.3;
    c.stroke(dial);
    for (const r of [276,311,322]) {
      c.beginPath();
      c.arc(0,0,r,0,turn);
      c.lineWidth=r===311 ? 3 : 1.4;
      c.stroke();
    }
    for (let i=0;i<12;i++) {
      c.rotate(turn/12);
      c.beginPath();
      c.moveTo(0,-339); c.lineTo(10,-316); c.lineTo(0,-292); c.lineTo(-10,-316); c.closePath();
      c.stroke();
      if (i%3===2) star(c,0,-316,20+5*sin(t+i),'#ffb136');
    }
    c.restore();
  }
  // Light runs through the filaments, with a soft halo and a fine luminous core.
  function stream(c,path,color,phase) {
    c.save();
    c.strokeStyle=color;
    for (const [width,opacity] of [[32,.055],[12,.19],[3,.68]]) {
      c.lineWidth=width;
      c.globalAlpha=opacity;
      c.stroke(path);
    }
    c.lineWidth=2;
    c.globalAlpha=.95;
    c.strokeStyle='#fff3aa';
    c.setLineDash([68,12,11,590]);
    c.lineDashOffset=-phase;
    c.stroke(path);
    c.restore();
  }
  function wind(c,t,cx,accent) {
    for (let i=0;i<3;i++) {
      const p=new Path2D(), wave=sin(t*.7+i*1.2);
      p.moveTo(-30,235+90*i+60*wave);
      p.bezierCurveTo(cx*.35,825+64*wave,cx*.69,338+75*sin(t*.53+i),cx+150,290+86*i);
      stream(c,p,i===1?'#ffc74a':accent,t*128+i*217);
    }
  }
  function sparkles(c,t,accent) {
    for (const {x,y,depth,phase} of dust) {
      const u=(x+t*(15+depth*46))%2220-24;
      const v=y+29*sin(t*.57+phase)+.00019*(u-1050)**2-92;
      if (v < -150 || v > 880) continue;
      const pulse=.5+.5*cos(phase+t*(1.1+depth));
      const color=phase%5<1 ? accent : '#ffc549';
      const r=1+depth*3.5;
      if (depth>.86) star(c,u,v,3+17*pulse**3,color);
      else {
        glow(c,u,v,r*4,r*4,color,.25+.5*pulse);
        c.globalAlpha=.28+.7*pulse;
        c.fillStyle='#fff7b5';
        c.beginPath();
        c.arc(u,v,r,0,turn);
        c.fill();
        c.globalAlpha=1;
      }
    }
  }
  return ({key,w,h,outsideTrain,body,glass,windshield,lamps}) => {
    const accent={
      pingxi:'#ec9bfe', alishan:'#ff9e8a', enoden:'#56ffca', chuo:'#ffaccb',
      yamanote:'#acfa50', keiyo:'#ff7f93', thsr:'#ffb663', tamsui:'#88aaff'
    }[key] || '#68ebff';
    // The high-speed rail paintings are taller. Centre the visible strip without
    // stretching the original cab or moving highlights off the headlamps.
    const unit=w/2172, top=(h-w/3)/2;
    const [left,y,width,height]=windshield;
    const cx=(left+width/2)/unit, cy=(y+height/2-top)/unit;
    const toCard=new DOMMatrix([1/unit,0,0,1/unit,0,-top/unit]);
    const fit=path=>{
      const p=new Path2D();
      p.addPath(path,toCard);
      return p;
    };
    const background=fit(outsideTrain), train=fit(body), windows=fit(glass);
    const lights=lamps.map(([x,y,r])=>[x/unit,(y-top)/unit,Math.min(1,r/(9*unit))]);

    return (c,t) => {
      c.translate(0,top);
      c.scale(unit,unit);
      const edge=c.createRadialGradient(cx-170,327,180,1170,345,1230);
      edge.addColorStop(0,'#1c226000');
      edge.addColorStop(.55,'#10246054');
      edge.addColorStop(1,'#10073fbd');
      c.fillStyle=edge;
      c.fillRect(-150,-300,2500,1340);
      c.globalCompositeOperation='lighter';
      c.save();
      c.clip(background,'evenodd');
      glow(c,cx-290,171,495,360,'#ff9b3c',.29+.1*sin(t*.8));
      glow(c,414,421,480,320,'#1673fb',.34);
      clock(c,t,cx);
      wind(c,t,cx,accent);
      sparkles(c,t,accent);
      c.restore();

      // Sweep pearl highlights over the bodywork and a cooler reflection over the glass.
      const x=cx-510+(t*205+300)%(2810-cx);
      c.globalCompositeOperation='screen';
      c.save();
      c.clip(train);
      const sheen=c.createLinearGradient(x,360,x+240,478);
      for (const [at,color] of [[0,'#00ddff00'],[.3,'#33deff3a'],[.48,'#fff7ad77'],
                                [.52,'#ffedb246'],[.6,'#df97fc40'],[1,'#9865ff00']]) sheen.addColorStop(at,color);
      c.fillStyle=sheen;
      c.fillRect(0,-200,2172,1124);
      c.clip(windows);
      glow(c,cx+width*.44*sin(t*.98)/unit,cy,97,82,'#54dcff',.4);
      c.restore();

      if (key==='hualien') {
        stream(c,roof,'#ffe798',t*76);
        stream(c,rails,'#ff9932',-t*125);
      }
      const pulse=.5+.5*sin(t*1.65);
      for (const [x,y,r] of lights) {
        glow(c,x,y,r*78,r*67,'#ff962a',.54+.22*pulse);
        glow(c,x,y,r*134,r*4,'#ffcc68',.52+.37*pulse);
        star(c,x,y,r*(19+12*pulse),'#ffcf60');
      }
      const arc=new Path2D();
      arc.moveTo(cx-750,790);
      arc.bezierCurveTo(cx-415,510+42*sin(t*.8),1730,732+74*cos(t*.6),2260,293+58*sin(t*.74));
      stream(c,arc,'#ffc452',-t*164);
    };
  };
})();
