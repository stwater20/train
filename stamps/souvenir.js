// Render a printable ticket from the player's saved dates and the same dies
// used in the game. No screenshot, remote font or server-side export needed.
(() => {
  'use strict';
  const labels = {
    zh: ['環島紀念集章冊', '已收集', '全線集滿', '本冊收錄遊戲原創紀念章'],
    en: ['SOUVENIR STAMP BOOK', 'Collected', 'Complete', 'Original station stamps from the game'],
    ja: ['台湾一周記念スタンプ帳', '集めた数', '全駅制覇', 'ゲームオリジナルの駅スタンプ']
  };
  const navy = '#283936', red = '#bd3728', gold = '#c5814d', paper = '#faf8f1', faded = '#606e6a';

  function load(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Unable to load stamp book artwork'));
      img.src = src;
    });
  }

  async function printSeal(index) {
    // Some browsers rasterize SVG images at their intrinsic pixel dimensions.
    const svg = window.stationSeal(index).replace('width="240" height="240"', 'width="600" height="600"');
    const url = URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try {
      return await load(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function ticket(language, perforations=[]) {
    const canvas = document.createElement('canvas');
    canvas.width = 1500;
    canvas.height = 1950;
    const ctx = canvas.getContext('2d');
    const type = language === 'ja' ? 'Hiragino Sans, Yu Gothic' : 'PingFang TC, Microsoft JhengHei';
    function text(str,x,y,size,color=navy,align='center',width=1300,face=type) {
      ctx.font = `bold ${size}px ${face}, sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str,x,y,width);
    }
    function rule(x1,y1,x2,y2,color,width,dash=[]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1,y1);
      ctx.lineTo(x2,y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function disc(x,y,r,color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    }

    if (!perforations.length) return {ctx,text,rule,disc,type};

    // Double-ruled stock with clipped corners and flecks of darker fibre.
    ctx.fillStyle = paper;
    ctx.fillRect(0,0,1500,1950);
    ctx.fillStyle = 'rgba(112,71,0,.1)';
    let seed = 317;
    for (let i=0; i<85000; i++) {
      seed = (seed*16807)%2147483647;
      ctx.fillRect(seed%1500,Math.floor(seed/1500)%1950,i%10===0?3:1,1);
    }
    for (const [inset,width] of [[26,9],[42,3]]) {
      const right = 1500-inset, bottom = 1950-inset;
      ctx.beginPath();
      ctx.moveTo(80,inset);
      for (const [x,y] of [[1420,inset],[right,80],[right,1870],[1420,bottom],[80,bottom],[inset,1870],[inset,80]]) {
        ctx.lineTo(x,y);
      }
      ctx.closePath();
      ctx.strokeStyle = navy;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    for (const y of perforations) {
      rule(60,y,1440,y,navy,3,[11,10]);
      for(const x of [33,1467]) {
        disc(x,y,23,navy);
        disc(x,y,15,paper);
      }
    }

    return {ctx, text, rule, disc, type};
  }

  function drawBook(rows, engine, language, title) {
    const {ctx, text, rule} = ticket(language,[253,1765]);
    const [book, progress, complete, credit] = labels[language] || labels.zh;
    const count = rows.filter(row => row.seal).length;
    // Header and ticket stub with the collection tally.
    const left = engine ? 322 : 95;
    if (engine) ctx.drawImage(engine,86,70,213,154);
    text(book,left,103,30,red,'left',620);
    text(title,left,175,76,navy,'left',1105-left);
    rule(1140,50,1140,245,'#a49e7e',3,[7,8]);
    text(count===rows.length ? complete : progress,1295,100,30);
    text(String(count).padStart(2,'0'),1278,175,78,red,'right',115,'Courier New');
    text('/ '+rows.length,1294,182,44,navy,'left',110,'Courier New');
    rule(1177,225,1413,225,'#dfd6b8',8);
    if (count) rule(1177,225,1177+236*count/rows.length,225,gold,8);

    const dots = '#c9c3a5';
    for(const x of [420,750,1080]) rule(x,277,x,1741,dots,2,[7,9]);
    for(const y of [631,1009,1387]) rule(86,y,1414,y,dots,2,[7,9]);
    rows.forEach(({stop,date,seal,star},i) => {
      const x = 255+(i%4)*330, y = 425+Math.floor(i/4)*378;
      ctx.save();
      ctx.translate(x,y);
      if (seal) {
        ctx.rotate([-.066,.035,-.024,.057,-.045][i%5]);
        ctx.drawImage(seal,-140,-140,280,280);
      } else {
        ctx.beginPath();
        ctx.arc(0,0,141,0,Math.PI*2);
        ctx.strokeStyle = '#c1bfa2';
        ctx.lineWidth = 3;
        ctx.setLineDash([9,8]);
        ctx.stroke();
        text(stop.name,0,-17,39,faded);
        text(stop.en,0,32,26,faded,'center',210);
      }
      ctx.restore();
      if (star) {
        ctx.beginPath();
        for (let n=0;n<10;n++) {
          const angle=n*Math.PI/5-Math.PI/2, r=n%2===0?24:12;
          ctx.lineTo(x+126+r*Math.cos(angle),y-113+r*Math.sin(angle));
        }
        ctx.closePath();
        ctx.fillStyle='#bb6b0a';
        ctx.fill();
      }
      // Dates are already local calendar dates. Don't reparse them as UTC.
      text(seal ? date : '—',x,y+174,29,seal?navy:'#b0ac92','center',340,'Courier New');
      for (const sign of [-1,1]) rule(x+sign*120,y+173,x+sign*148,y+173,dots,3);
    });


    text(credit,95,1836,29,navy,'left',670);
    text('TAIWAN RAIL JOURNAL',1406,1836,29,red,'right',500,'Courier New');
    rule(904,1815,904,1857,gold,6);
    return ctx.canvas;
  }

  async function download(canvas,filename) {
    const png = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
    if (!png) throw new Error('Unable to export souvenir');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(png);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href),60000);
  }

  // Decorative illustrations can be omitted if unavailable when playing offline.
  const trainArt = () => load('/stamps/train.svg').catch(() => null);
  window.saveStampBook = async function(stops, collected, language, title, learned={}) {
    const art = trainArt();
    const rows = await Promise.all(stops.map(async (stop,i) => {
      const date = collected[stop.id];
      return {stop,date,star:date && learned[stop.id],seal:date ? await printSeal(i) : null};
    }));
    return download(drawBook(rows,await art,language,title),'taiwan-rail-stamps.png');
  };

  // Keep Latin words, numbers and CJK closing punctuation with their neighbours.
  function paragraph(ctx,story,type,centre) {
    const tokens = story.match(/[「『（“]?(?:[A-Za-z0-9.,’'-]+|.)[、。，！？）」』”]* */gu);
    let lines;
    for (let size=58; size>=38; size-=2) {
      ctx.font = `500 ${size}px ${type}, sans-serif`;
      lines = [''];
      for (const token of tokens) {
        const line = lines[lines.length-1] + token;
        if (ctx.measureText(line.trim()).width>1270) lines.push(token);
        else lines[lines.length-1] = line;
      }
      const shortLastLine = lines.length>3 && ctx.measureText(lines[lines.length-1]).width<355;
      if (lines.length*size*1.47<=Math.min(460,2*(1840-centre)-105) && !shortLastLine) break;
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = navy;
    const spacing = Math.min(91,(2*(1840-centre)-105)/lines.length);
    lines.forEach((line,i) => ctx.fillText(line.trim(),115,centre+(i-(lines.length-1)/2)*spacing,1270));
  }

  window.saveStationCard = async function(stop,index,date,language,title) {
    // The original photo stays in its own area, separate from the game stamp.
    const photo = window.railPhotos[stop.id];
    const [picture,seal] = await Promise.all([
      load('/stamps/photos/'+stop.id+'.webp'), printSeal(index),
      document.fonts.load('112px "Rail Journal"').catch(()=>{})
    ]);
    const locale = language==='ja' ? 2 : language==='en' ? 1 : 0;
    const {ctx,text,rule,type} = ticket(language,[]);
    ctx.fillStyle = paper;
    ctx.fillRect(0,0,1500,1950);

    const station=stop.name+(language==='ja'?'駅':'站');
    const hand='"Rail Journal","PingFang TC",sans-serif';
    ctx.font = locale===0?'134px '+hand:'bold 98px '+type;
    ctx.fillStyle=navy;
    ctx.textBaseline='middle';
    ctx.fillText(station,78,130,528);
    const romanX=116+Math.min(528,ctx.measureText(station).width);
    text(stop.en.toUpperCase(),romanX,141,45,red,'left',1100-romanX,'Arial');
    ctx.save();
    ctx.translate(1284,151);
    ctx.rotate(-.16);
    ctx.drawImage(seal,-128,-128,256,256);
    ctx.restore();

    // Fit the whole photograph. No retouching or distortion in exported cards.
    const scale = Math.min(1344/picture.naturalWidth,995/picture.naturalHeight);
    const width = Math.round(picture.naturalWidth*scale);
    const height = Math.round(picture.naturalHeight*scale);
    const bottom = 292+height;
    ctx.drawImage(picture,Math.round((1500-width)/2),292,width,height);
    const byline='© '+photo.author+'   ·   '+photo.license+'   ·   '+photo.licenseUrl.replace('https://','');
    ctx.font='27px Arial,'+type;
    ctx.fillStyle=faded;
    ctx.textAlign='left';
    ctx.fillText(byline,78,bottom+35,1344);
    ctx.fillText(decodeURI(photo.source).replace('https://','')+'   ·   WebP',78,bottom+71,1344);

    const y=bottom+155;
    text(stop.title[locale],76,y,60,navy,'left',940);
    text(date,1422,y,43,red,'right',390,'Courier New');
    paragraph(ctx,stop.story[locale],type,(y+1840)/2);
    rule(78,1838,1422,1838,'#b2b0a6',2);
    text(title,78,1882,33,navy,'left',770);
    text('TAIWAN RAIL JOURNAL',1422,1882,30,red,'right',580,'Courier New');
    return download(ctx.canvas,'taiwan-rail-'+stop.id+'.png');
  };
})();
