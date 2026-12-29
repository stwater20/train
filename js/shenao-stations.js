'use strict';
// 往八斗子方向，瑞芳第三月台在右，海科館、八斗子月台在左。沿用主場景的站名、停車標、導盲線及月台實體。
// 長度配合遊戲站距；候車亭與海岸欄杆的比例由現場照片估算。
function shenaoStations({T,tex,batch,ribbon,box,lamp}){
  const [r,h,b]=STATIONS.map(st=>st.pos);
  const white=0xebece6,steel=0x425263,ink=0x253139,concrete=0xacaea9,wood=0x88593e;
  const part=(s,x,y,w,a,d,c,az=0,ax=0)=>box(s,x,PT+y,w,a,d,c,az,ax);
  const post=(s,x,height,size,c)=>part(s,x,height/2,size,height,size,c);
  const beam=(s0,s1,x,y,w,a,c)=>{
    // Short spans stay on the track even on the curve approaching the coast.
    const count=Math.ceil((s1-s0)/3),len=(s1-s0)/count;
    for(let j=0;j<count;j++)part(s0+(j+.5)*len,x,y,w,a,len+.07,c);
  };
  function bench(s,x,back){
    for(const d of [-.85,.85]){
      part(s+d,x,.2,.45,.4,.116,steel);
      part(s+d,x,.026,.54,.052,.21,ink);
      if(back)part(s+d,x-.22,.6,.05,.53,.06,steel,.12);
    }
    for(let i=-2;i<=2;i++)part(s,x+i*.102,.432,.092,.065,2.24,i%2?wood:0x9f6d49);
    if(back)for(let i=0;i<3;i++)part(s,x-.195-i*.014,.601+.11*i,.06,.094,2.24,wood,.12);
  }
  function reader(s,x){
    part(s,x,.042,.44,.084,.46,ink);
    part(s,x,.72,.26,1.36,.32,steel);
    part(s,x,1.39,.28,.064,.34,0x008eb1);
    part(s,x+.127,1.21,.046,.22,.27,ink);
    lamp(s,x+.15,PT+1.22,.012,.068,.183,0xb2dfd3);
    part(s,x+.171,.99,.135,.183,.28,0xc6cdcf,-.21);
    part(s,x+.221,1.015,.055,.138,.183,0x385769,-.21);
  }

  // 瑞芳後站第三月台，圓柱、雨篷與出口補票處。
  // https://www.railway.gov.tw/tra-tip-web/tip/file/4b6c075c-e395-43f6-9a56-03beb3adf7ec#page=16
  const columns=[];
  for(let k=-76;k<=14;k+=9){
    const s=r+k;
    columns.push({s,lat:6.06,h:PT+1.63});
    part(s,6.06,.18,.56,.36,.56,concrete);
    part(s,5.55,3.35,6.55,.21,.22,steel);
    for(const side of [-1,1])part(s,6.06+side*.86,2.86,2,.13,.16,steel,-side*.47);
  }
  batch(new T.CylinderGeometry(.206,.206,3.32,12),new T.MeshLambertMaterial({color:0xd1d7d4}),columns,380,true);
  ribbon(r-79,r+17,2,[[8.95,PT+3.43],[2.16,PT+3.43],[2.16,PT+3.66],[8.95,PT+3.54]],
    new T.MeshLambertMaterial({color:0xd2d7d6}),{closed:true,caps:true,cast:true});
  beam(r-79,r+17,2.19,3.55,.146,.32,0x305770);
  beam(r-79,r+17,2.185,3.59,.162,.061,0x9bbcc1);
  for(let k=-72;k<=9;k+=9){
    part(r+k,3.7,3.37,.3,.142,3.38,steel);
    lamp(r+k,3.7,PT+3.29,.217,.043,3.27,0xf4f5df);
  }
  const booth=r-29;
  part(booth,7.51,1.4,2.45,2.8,5.74,0xbbbcb3);
  part(booth,7.51,2.82,2.64,.17,6.1,0x375362);
  part(booth,6.275,1.65,.071,1.23,5.41,0x365563);
  part(booth,6.27,1.01,.45,.075,5.48,steel);
  for(let n=-2;n<=2;n++)part(booth+n*1.3,6.22,1.65,.064,1.26,.062,white);
  for(const d of [-4,4])reader(booth+d,7.23);
  for(const k of [-71,-53,-17,1,10])bench(r+k,6.87,true);

  // 海科館，柱頂白梁、交錯木格柵、桅杆式燈柱與臨路寬梯。
  // https://commons.wikimedia.org/wiki/File:台鐵海科館車站的候車亭.jpg
  function shelter(s){
    for(const x of [-8.1,-5.24]){
      part(s,x,2.91,.164,.29,12.1,white);
      for(const d of [-4.6,0,4.6]){
        post(s+d,x,2.82,.154,white);
        part(s+d,x,.117,.27,.234,.27,concrete);
      }
    }
    for(let i=0;i<32;i++){
      const d=i*.31-4.8;
      part(s+d,-6.64,3.088,3.71,.135,.175,i%3?0x634738:wood);
    }
    for(const d of [-2.3,2.3]){
      bench(s+d,-7.58,false);
      lamp(s+d,-5.26,PT+2.753,.093,.042,1.42,0xf2e6cd);
    }
  }
  shelter(h-55);
  shelter(h-17);
  for(const k of [-84,-65,-45,-33,-8,8]){
    const s=h+k;
    post(s,-7.8,4.5,.135,ink);
    part(s,-7.8,.27,.28,.54,.28,steel);
    for(const side of [-1,1]){
      part(s+side*.29,-7.8,3.95,.041,.042,1.17,steel,0,-side*1.04);
      for(const y of [3.16,3.44])part(s+side*.34,-7.8,y,.084,.081,.71,concrete);
    }
    part(s,-7.35,3.93,1,.086,.116,ink);
    lamp(s,-7,PT+3.86,.34,.067,.17,0xffedce);
  }
  for(const [a,z] of [[-97,-31],[-23,11]]){
    for(let k=a;k<=z;k+=2)post(h+k,-8.81,1.08,.17,concrete);
    for(const y of [.38,.87])beam(h+a,h+z,-8.81,y,.067,.07,steel);
  }
  for(let i=0;i<10;i++){
    const high=PT*(1-i/10);
    box(h-27,-9.16-i*.32,high/2,.322,high,8,concrete);
    box(h-27,-9.16-i*.32,high+.009,.315,.02,8,white);
  }
  for(const d of [-3.92,0,3.92]){
    for(const i of [0,5,9])box(h-27+d,-9.16-i*.32,PT*(1-i/10)+.48,.054,.96,.054,white);
    for(const y of [.48,.96])part(h-27+d,-10.6,y-PT*.45,3.46,.055,.056,white,Math.atan(PT/3.2));
  }
  reader(h-30,-8.22);
  reader(h-24,-8.22);

  // 八斗子只有露天月台。用具鏤空的雙面圖紋表現黑鋁欄杆中的藍色波浪。
  // https://tip.railway.gov.tw/tra-tip-web/tip/file/2e7da046-87f7-4ca7-9324-be61099c70be#page=7
  const waves=tex(128,512,(ctx,w,len)=>{
    for(let n=0;n<32;n++){
      ctx.fillStyle='#354047';ctx.fillRect(0,n*16,w,2.8);
    }
    ['#1f5679','#268fb6','#62bfd3'].forEach((c,i)=>{
      ctx.strokeStyle=c;ctx.lineWidth=9;ctx.beginPath();
      for(let j=0;j<=len;j++)ctx.lineTo(48+i*15+22*Math.sin(j*Math.PI*2/len+i*.66),j);
      ctx.stroke();
    });
  },'repeat');
  const fence=new T.MeshLambertMaterial({map:waves,alphaTest:.5,side:T.DoubleSide});
  const boards=tex(512,512,(ctx,w,len)=>{
    const tones=['#ae9078','#af957d','#aa8871','#a98f7a','#b59c84'];
    ctx.fillStyle='#786a5e';ctx.fillRect(0,0,w,len);
    for(let i=0;i<16;i++)for(let j=-1;j<2;j++){
      const y=j*256+(i%3)*84;
      ctx.fillStyle=tones[(i*3+j+5)%5];ctx.fillRect(32*i,y,31,254);
      ctx.fillStyle='#ede0bf40';ctx.fillRect(32*i,y,1.6,254);
      ctx.fillStyle='#59432c25';ctx.fillRect(32*i+6+i%8,y+12,1,170);
    }
  },'repeat');
  ribbon(b-85,b+25,2,[[-8.99,PT+.017],[-2.47,PT+.017]],new T.MeshLambertMaterial({map:boards}),{u:.34,v:.34});
  for(const [a,z] of [[-84,-66],[-62,24]]){
    for(let k=a;k<=z;k+=2){
      post(b+k,-8.78,1.19,.091,ink);
      part(b+k,-8.78,.085,.153,.17,.153,steel);
    }
    for(const y of [.155,1.136])beam(b+a,b+z,-8.78,y,.086,.08,ink);
    ribbon(b+a,b+z,1,[[-8.78,PT+.155],[-8.78,PT+1.136]],fence,{u:1/.981,v:.25});
  }
  for(const k of [-72,-54,-34,-20,-6,8,19])bench(b+k,-7.41,false);
  for(const k of [-66,-62])reader(b+k,-7.92);
  // Turn the exit parallel to the railway so it fits on the verge above the road.
  box(b-64,-9.72,PT/2,1.46,PT,4,concrete);
  for(let i=0;i<10;i++){
    const high=PT*(1-i/10);
    box(b-61.84+i*.32,-9.72,high/2,1.46,high,.322,concrete);
    box(b-61.84+i*.32,-9.72,high+.01,1.46,.021,.304,white);
  }
  for(const x of [-9.08,-10.36]){
    for(const i of [0,5,9])box(b-61.84+i*.32,x,PT*(1-i/10)+.5,.052,1,.052,ink);
    for(const y of [.54,1])part(b-60.4,x,y-PT*.45,.063,.064,3.48,ink,0,-Math.atan(PT/3.2));
  }
  for(const k of [-66,-64,-62])post(b+k,-10.36,1,.063,ink);
  for(const y of [.54,1]){
    part(b-64,-10.36,y,.064,.064,4.1,ink);
    part(b-66,-9.59,y,1.56,.064,.064,ink);
  }
}
