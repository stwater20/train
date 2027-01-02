'use strict';
// Scenic station fittings. Longitudinal positions are relative to the
// common side platforms. Keep the platform edge and door zone clear.
function traPlatform({T,tex,box,lamp,batch},st,i){
  const trip=ROUTE.journey;
  const a=platformEntry(st),b=platformEnd(st),length=b-a;
  const kind=trip.zones.find(([lo,hi])=>lo<=st.pos&&st.pos<=hi)?.[2];
  const below=kind==='underground',raised=kind==='viaduct';
  const city=below||raised||kind==='city'||kind==='industrial';
  const coast=trip.line==='coast'||trip.line==='south-link'||kind==='port';
  const timber=trip.line==='jiji'||trip.line==='neiwan';
  const tone=({
    '臺北':0x305676,'萬華':0x904b40,'松山':0x3e796d,'板橋':0x336a83,'南港':0x435e82,
    '新左營':0x975735,'臺南':0x963f33,'高雄':0x307d80,'鳳山':0x894336,
    '臺中':0x9c493f,'彰化':0x765042,'嘉義':0x365f4c,'屏東':0x286e80
  })[st.name]||(coast?0x146a7e:timber?0x815335:trip.line==='hualien-taitung'?0x446b40:
    trip.line==='pingtung'?0x34655e:trip.line==='south'?0x8d5432:0x2b546e);
  const dark=0x344452,iron=0x76828a,ivory=0xe1e1d7,frame=timber?0x5e4132:dark;
  const far=(ROUTE.double||loopLat(st.pos)>3)&&!st.overtake;
  const faces=[];
  const sides=far?[-1,1]:[-1];
  // One bilingual sign texture per station. The graphic changes with the
  // region, not the stage index, so a shared station keeps its identity.
  const image=tex(512,128,(c,w,h)=>{
    const accent='#'+tone.toString(16).padStart(6,'0');
    c.fillStyle='#faf8ef';c.fillRect(0,0,w,h);
    c.fillStyle=accent;c.fillRect(0,0,110,h);c.fillRect(110,h-8,w-110,8);
    c.fillStyle='#ffda86';c.beginPath();c.arc(73,34,13,0,2*Math.PI);c.fill();
    c.strokeStyle='#dcebe7';c.lineJoin='round';c.lineWidth=3;
    if(coast){
      for(let y=69;y<112;y+=13){
        c.beginPath();c.moveTo(10,y);
        for(let x=10;x<92;x+=30)c.bezierCurveTo(x+9,y-13,x+18,y+12,x+30,y);
        c.stroke();
      }
    }else if(city){
      for(const [x,y,width] of [[12,78,15],[35,43,16],[58,66,13],[79,55,17]]){
        c.strokeRect(x,y,width,105-y);
        for(let k=y+8;k<98;k+=11)c.fillRect(x+5,k,5,4);
      }
    }else{
      for(let y=68;y<113;y+=17){
        c.beginPath();c.moveTo(7,y+7);c.lineTo(39,y-19);
        c.lineTo(64,y+1);c.lineTo(83,y-9);c.lineTo(103,y+7);c.stroke();
      }
    }
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#152c3b';
    c.font='700 56px "PingFang TC","Noto Sans TC",sans-serif';
    c.fillText(st.name,311,40,378);
    c.font='600 27px system-ui,sans-serif';c.fillStyle=accent;
    c.fillText(st.en,311,93,377);
  });
  // A continuous back wall is reserved for underground platforms. At
  // elevated stops the low parapet leaves the city visible from a seat.
  for(const d of sides){
    const x=metres=>(d>0?LOOP_LAT:0)+d*metres;
    const mid=(a+b)/2;
    const rail=(lat,y,w,h,c)=>box(mid,x(lat),PT+y,w,h,length-.5,c);
    if(below){
      rail(8.79,2.91,.30,5.84,0xcacdc8);
      rail(8.61,.21,.09,.4,0x69757c);
      rail(8.61,1.77,.08,.39,tone);
      rail(8.61,2.06,.08,.065,ivory);
      rail(8.60,4.58,.15,.27,0x7b8583);
      rail(5.5,4.13,6.9,.2,0xc4c7c3);
      rail(2.23,4.03,.34,.37,dark);
      for(let s=a+6;s<b-5.6;s+=12){
        box(s,x(8.47),PT+2,.35,4,.38,ivory);
        box(s,x(8.445),PT+.28,.41,.55,.42,iron);
        box(s,x(8.44),PT+1.71,.42,.29,.41,tone);
        box(s,x(5.47),PT+3.94,6.31,.21,.18,iron);
        for(const lat of [3.03,7.34])lamp(s,x(lat),PT+3.82,.21,.075,10.8,0xfff7dd);
      }
    }else if(raised){
      rail(8.73,.48,.32,.94,0xb9bab1);
      rail(8.72,1.38,.12,.095,iron);
      rail(8.56,.81,.04,.12,tone);
      for(let s=a+1;s<b;s+=4)box(s,x(8.72),PT+1.12,.095,.48,.095,iron);
    }
    if(below){
      // Twin stainless lift doors recessed into a tiled bay, halfway
      // between name boards. Leave a clear opening in front of each bay.
      for(const s of [st.pos-71.5,st.pos-200.5]){
        if(s<a+8)continue;
        box(s,x(8.04),PT+1.79,.91,3.58,4.28,dark);
        box(s,x(7.53),PT+1.76,.21,3.52,4.07,ivory);
        box(s,x(7.4),PT+1.24,.11,2.48,2.01,dark);
        for(const dz of [-.44,.44]){
          box(s+dz,x(7.32),PT+1.18,.09,2.36,.856,0x899ca0);
          box(s+dz,x(7.26),PT+1.54,.039,.79,.29,0x304356);
          box(s+dz,x(7.23),PT+1.54,.025,.73,.24,0x587084);
        }
        box(s,x(7.3),PT+2.81,.25,.45,3.95,tone);
        box(s,x(7.15),PT+2.82,.12,.3,.71,dark);
        lamp(s,x(7.08),PT+2.82,.04,.074,.24,0xffc051);
        box(s+1.34,x(7.39),PT+1.12,.13,.47,.18,iron);
        lamp(s+1.34,x(7.31),PT+1.14,.04,.071,.07,0xffc051);
      }
    }else{
      // Painted soffit under the common sloping canopy. Opaque trim
      // catches daylight, avoiding an unlit black silhouette from below.
      const start=st.pos-PL+45,end=st.pos-10,span=end-start;
      const lintel=(lat,h,w,depth,col,angle=0)=>
        box((start+end)/2,x(lat),PT+h,w,depth,span,col,angle);
      lintel(5.5,3.39,6.35,.054,timber?0xad825b:0xb9c5c5,-d*.031);
      lintel(2.32,3.48,.15,.27,tone);
      lintel(8.61,3.28,.16,.3,iron);
      for(let s=start+4;s<end-2;s+=12){
        box(s,x(5.57),PT+3.15,6.2,.15,.16,iron,-d*.031);
        box(s,x(5.60),PT+.23,.39,.46,.39,iron);
        box(s,x(5.60),PT+1.67,.26,.32,.26,tone);
      }
    }
    // A second face of the same station marker is visible from the cab.
    // The nearest edge is 2.76 m from track centre, above the clear aisle.
    if(city&&length>130)for(const s of [a+57,st.pos-49]){
      if(s>st.pos-10)continue;
      box(s,x(3.96),PT+2.72,2.39,.67,.15,dark);
      faces.push({s:s-.095,lat:x(3.96),h:PT+2.72,sx:2.30,sy:.575});
      const top=below?4.04:3.41;
      for(const dx of [-.88,.88])box(s,x(3.96+dx),PT+(top+3)/2,.052,top-3,.052,iron);
    }
    // Markers repeat at the edge of the passenger sight line, including
    // the front car. Rear supports stop short of the shared roof columns.
    const count=Math.max(2,Math.round(length/(city?43:68)));
    for(let n=0;n<count;n++){
      const s=st.pos-7-(length-52)*n/(count-1);
      const lat=below?7.9:raised?8.25:7.96;
      box(s,x(lat),PT+1.77,.16,1.08,4.18,frame);
      faces.push({s,lat:x(lat-.095),h:PT+1.77,ry:-d*Math.PI/2,sx:4,sy:1});
      for(const dz of [-1.61,1.61]){
        box(s+dz,x(lat),PT+.63,.11,1.26,.1,iron);
        box(s+dz,x(lat),PT+.075,.27,.15,.29,dark);
      }
      if(below){
        box(s,x(lat),PT+2.39,.47,.16,4.29,iron);
        lamp(s,x(lat-.18),PT+2.312,.11,.037,3.98,0xfff7dc);
      }
    }
    // Add a sheltered waiting bay near the leading car, facing the track.
    // Reuse the existing box batches for chair shells, legs and armrests.
    for(const s of (city?[st.pos-27,mid+3]:[st.pos-23])){
      const lat=6.89;
      if(d<0&&[.25,.43,.61].some(t=>Math.abs(s-(st.pos-PL*t))<3))continue;
      for(const dz of [-.94,.94]){
        box(s+dz,x(lat),PT+.21,.125,.42,.11,iron);
        box(s+dz,x(lat),PT+.045,.55,.09,.18,frame);
      }
      box(s,x(lat),PT+.39,.17,.13,2.62,frame);
      for(let j=0;j<4;j++){
        const z=s+(j-1.5)*.66,seat=timber?0xb47d46:j===3?0xa05c35:tone;
        box(z,x(lat),PT+.47,.55,.1,.62,seat);
        box(z,x(lat+.27),PT+.72,.095,.49,.62,seat,-d*.11);
        box(z,x(lat+.29),PT+.98,.108,.045,.60,ivory);
      }
      for(const dz of [-1.32,0,1.32]){
        box(s+dz,x(lat-.15),PT+.53,.055,.3,.05,iron);
        box(s+dz,x(lat),PT+.69,.45,.052,.05,iron);
      }
      if(!city){
        box(s+2.28,x(lat),PT+.26,.7,.52,1.16,timber?0x76523e:0xac674c);
        box(s+2.28,x(lat),PT+.52,.77,.09,1.22,0xd3b18d);
        for(let j=0;j<4;j++)box(s+1.88+j*.26,x(lat),PT+.69,.55,.27+.16*(j%2),.34,j%2?0x517347:0x748d50);
      }
    }
  }
  batch(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({
    map:image,emissiveMap:image,emissive:below?0x979793:0x676765
  }),faces,290);
}
