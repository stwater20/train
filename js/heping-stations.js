'use strict';
// TRA, North-Link anniversary book, pp. 9 and 26–28. In particular
// the open landings, mosaic entrance and the Heping colonnade.
// https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=9
// https://blair-kate.blogspot.com/2011/09/blog-post_06.html (October 2023)
// The two 2019 passing roads at Wuta make both platforms islands now.
// Dimensions, setbacks and furnishings are fitted to the playable track.
function hepingStation(api,{lot,mid,a,b,pools,panel,lamp,benches,floor,st}){
  const {ribbon,M,tree,shrub}=api;
  const f=lot(mid,0),sides=[-1,1],pi=Math.PI,light=0xffeecc;
  const stone=0xaaa697,white=0xe5e2d6,sill=0xcac6b6,ink=0x203539,glass=0x405960,iron=0x546466;
  function wuta(){
    // Three flights meet over the four tracks. The middle landing on
    // each flight breaks the silhouette of the pale green stair stringer.
    const mint=0xbccca0,trim=0x859f83,shade=0x718b72,deck=8.63;
    const x0=-7.12,x1=23.12,cx=(x0+x1)*.5;
    const landings=[-5.6,9.8,21.6];
    const opening=(x,d)=>landings.some(u=>(u>20?1:-1)===d&&Math.abs(x-u)<1.19);
    f(0,cx,deck-.32,3.54,x1-x0,.64,trim);
    f(0,cx,deck+2.85,3.94,x1-x0+.54,.19,mint);
    for(const d of sides){
      f(0,cx+d*6.5,deck+2.7,2.05,.19,.095,light,'arch');
      f(d*1.83,cx,deck+2.72,.165,x1-x0+.49,.18,shade);
      // Framed fascias with open stair heads, not solid end walls.
      f(d*1.65,cx,deck-.38,.19,x1-x0,.168,shade);
      for(let k=0;k<=20;k++){
        const x=x0+k*(x1-x0)/20;
        if(!opening(x,d))f(d*1.68,x,deck+1.39,.115,.11,2.8,mint);
        if(k<20&&!opening(x+.756,d)){
          f(d*1.69,x+.756,deck+1.19,.094,1.53,.107,white);
          f(d*1.66,x+.756,deck+.5,.15,1.53,1,mint);
          f(d*1.65,x+.756,deck+1.88,.055,1.53,1.46,0x546e66);
        }
      }
    }
    for(const x of landings){
      const exit=x>20,base=exit?.13:PT;
      const run=exit?9.35:7.55,num=exit?25:20,rise=(deck-base)/2;
      const dir=exit?1:-1;
      for(const d of sides)for(const k of sides)
        f(d*1.44,x+k*1.13,(base+deck-.6)/2,.37,.35,deck-base-.6,trim);
      for(const d of sides){
        f.bar([d*1.44,x-1.13,base+.6],[d*1.44,x+1.13,deck-.8],.121,shade);
        f.bar([d*1.44,x+1.13,base+.6],[d*1.44,x-1.13,deck-.8],.121,shade);
        f(0,x+d*1.16,deck+1.26,3.37,.082,.093,white);
      }
      f(0,x,deck+2.68,2.05,.22,.108,light,'arch');
      for(let j=0;j<2;j++){
        const z=deck-rise*j,from=1.73+j*(run+1.83),to=from+run;
        const span=Math.hypot(run,rise),m=dir*(from+to)/2,pitch=-dir*Math.atan2(rise,run);
        f(m,x,z-rise/2-.18,span,2.66,.35,shade,'box',0,pitch);
        f(m,x,z-rise/2+2.9,span+.18,3.13,.16,mint,'box',0,pitch);
        for(let i=0;i<=6;i++)f(m+run*(i/6-.5),x,z-rise*(.5+dir*(i/6-.5))+2.99,.043,3.14,.044,0x92a983);
        f(m,x,z-rise/2+2.71,1.77,.181,.092,light,'arch',0,pitch);
        for(let i=0;i<num;i++){
          const q=dir*(from+(i+.5)*run/num),h=z-rise*(i+.5)/num;
          f(q,x,h,run/num+.012,2.52,.195,stone);
          if(i===0||i===num-1)f(q,x,h+.109,.11,2.39,.022,0xd7a736);
          if(i%5===0)for(const k of sides)
            f(q,x+k*1.29,h+1.37,.106,.14,2.9,white);
        }
        for(const k of sides){
          const u=x+k*1.29;
          f(m,u-k*.15,z-rise/2+.97,span+.03,.076,.076,shade,'box',0,pitch);
          f(m,u,z-rise/2+.31,span+.14,.16,1.13,mint,'box',0,pitch);
          for(const h of [1.16,2.72])f(m,u,z-rise/2+h,span+.1,.128,.108,white,'box',0,pitch);
          f(m,u,z-rise/2+1.89,span,.076,1.52,0x60786b,'box',0,pitch);
        }
        if(j===0){
          const q=dir*(to+.915),h=z-rise;
          f(q,x,h-.19,1.94,2.86,.41,trim);
          f(q,x,h+2.9,2.11,3.13,.162,mint);
          for(const k of sides){
            const u=x+k*1.29;
            f(q,u,(base+h)/2,.314,.35,h-base,trim);
            f(q,u,h+.358,1.95,.16,1.02,mint);
            f(q,u,h+1.83,1.87,.074,1.57,0x60786b);
            f(q,u,h+1.18,1.93,.124,.11,white);
          }
        }
      }
      pools.push([mid+dir*17,x,10,8,base+.1,0xffe0b2]);
      if(exit)continue;
      // Lanterns along the open stretches, a short covered bench and
      // electronic validator by the landing.
      for(let s=a+19;s<b-12;s+=19){
        if(s>mid-22&&s<mid+9)continue;
        const g=lot(s,x,PT);
        g(0,0,2,.121,.121,4,white,'round');
        g(0,0,.36,.32,.32,.72,sill,'taper');
        g(0,0,3.96,.36,.36,.178,0x963c33,'round');
        g(0,0,4.27,.4,.4,.47,light,'arch');
        g(0,0,4.55,.68,.68,.13,0x843830,'taper');
        pools.push([s,x,13,8,PT+.05,0xffddae]);
      }
      benches(mid+8,x);benches(mid+12.7,x);
      for(const d of sides){
        f(10+d*4.24,x,PT+1.55,.16,.16,3.11,trim);
        f(10,x+d*.99,PT+3.16,9.8,2.09,.112,mint,'box',-d*.15);
      }
      f(-20,x,PT+.56,.3,.33,1.13,iron);
      f(-20,x,PT+1.22,.39,.47,.34,0x367995);
      f(-20,x,PT+1.41,.27,.34,.051,ink);
    }
    f(12,24,.06,62,11,.15,stone);
    for(let k=0;k<10;k++){
      const s=mid+k*6-15;
      if(k>6)continue;
      tree(s,29,.13,5.5+rnd(k)*3,mid+k);
      shrub(s+1,29,.11,2.1,1.41,mid-k);
    }
    lamp(mid+24,27,.14,true);
    f(18,23.07,2.42,2.48,.164,1.04,white);
    for(const d of sides){
      panel(mid+18,23.07+.091*d,2.44,2.38,.91,d,(c,w,h)=>{
        c.fillStyle='#f6f1dd';c.fillRect(0,0,w,h);
        c.textAlign='center';c.font='bold 170px sans-serif';c.fillStyle='#27427d';
        c.fillText('武 塔  Wuta',w/2,h*.72,w*.92);
      });
    }
  }
  const exits=[];
  function exitPanels(){
    if(!exits.length)return;
    const {T,batch,tex}=api;
    const map=tex(512,128,(c,w,h)=>{
      c.fillStyle='#202d30';c.fillRect(0,0,w,h);
      c.fillStyle='#f4bd3b';c.fillRect(0,0,w,10);
      c.font='bold 90px sans-serif';c.fillText('出口',76,100,203);
      c.fillStyle='#fff5df';c.font='bold 67px sans-serif';c.fillText('Exit',300,94,182);
    });
    const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x494949});
    batch(new T.PlaneGeometry(2.04,.509),mat,exits,235);
  }
  function roofDetails(x,n){
    // A gutter and longitudinal purlins under the butterfly canopy.
    // Keep every support inside the concrete platform envelope.
    const z=PT+3.65,len=2*n*8.55;
    f(0,x,z-.521,len,.247,.226,iron);
    for(const d of sides){
      f(0,x+d*3.64,z-.027,len,.113,.156,iron);
      f(0,x+d*2.88,z-.202,len,.116,.146,0x808374);
      f(0,x+d*1.12,z-.48,len,.106,.161,0x808374);
      for(let i=0;i<=n*4;i++){
        f(i*4.275-len/2,x+d*1.88,z-.04,.097,3.793,.067,0x90998b,'box',d*.137);
      }
      for(const k of [-1,1]){
        const q=(n-1)*8.42*k;
        f(q,x+d*.28,PT+1.43,.118,.127,2.88,iron,'round');
        f(q,x+d*.27,PT+.3,.17,.17,.61,0x988173,'round');
      }
      const sx=x+2.27*d;
      // Underpass wayfinding is local to each island.
      f(-1.76,sx,PT+2.59,.154,2.21,.559,ink);
      for(const k of sides)f(-1.76,sx+k*.84,PT+2.97,.081,.084,.47,iron);
      for(const k of sides)exits.push({s:mid-1.76-k*.091,lat:sx,h:PT+2.59,ry:k<0?pi:0});
    }
  }
  function court(start,end,len){
    const road=end-5;
    ribbon(mid-len,mid+len,3,[[start,.064],[end,.064]],floor,{u:.25,v:.25});
    ribbon(mid-len,mid+len,3,[[road-4.1,.104],[road+4.1,.104]],M.asphalt);
    for(let i=-len+5;i<len;i+=8)f(i,road,.143,4,.14,.047,0xd9a949);
    for(const d of sides){
      for(let i=0;i<6;i++)f(16*d,road+(i-2.5)*1.36,.157,3,.46,.04,white);
      lamp(mid+21*d,road-5.85,.12,true);
      lamp(mid+d*(len-6),road-5.85,.12,true);
      for(let i=0;i<4;i++){
        const x=start+4+i*3.65,z=(len-6)*d;
        tree(mid+z,x,.13,5.5+rnd(i+mid)*4,i+mid);
        shrub(mid+z-2*d,x,.15,1.86,1.33,i+mid);
      }
    }
  }
  function hanben(){
    court(28,66,46);
    roofDetails(5.6,5);
    // A deep rectangular concrete porch stands clear of a two-storey
    // blue-green mosaic block. White louvres and compressors punctuate it.
    const tile=0x227679;
    f(0,35.1,3.88,36,12,7.92,tile);
    f(0,35.1,7.95,36.46,12.53,.27,0x417775);
    f(0,35.1,8.16,35.95,12,.21,iron);
    for(const d of sides){
      const wall=35.1+d*6.073;
      panel(mid,wall,4.05,35.92,7.57,d,(c,w,h)=>{
        c.fillStyle='#267373';c.fillRect(0,0,w,h);
        const tints=['#286e72','#2d787b','#2e8181','#24676e','#2c7178','#368283','#24646c'];
        for(let j=0;j<64;j++)for(let i=0;i<256;i++){
          c.fillStyle=tints[Math.floor(rnd(j*256+i)*7)];
          c.fillRect(i*4,j*4,3.8,3.8);
        }
        const dark=c.createLinearGradient(0,0,0,h);
        dark.addColorStop(0,'#fff9ec15');dark.addColorStop(.8,'#08191a24');dark.addColorStop(1,'#080d1240');
        c.fillStyle=dark;c.fillRect(0,0,w,h);
      });
      for(let i=-3;i<=3;i++){
        const q=i*5.91;
        f(q,wall+d*.1,4.13,.37,.42,8.28,0x317778);
        if(i===3)continue;
        for(const j of [1.51,4.34]){
          const z=q+j,u=wall+d*.16;
          f(z,u,2.41,1.9,.14,1.91,white);
          f(z,u+d*.08,2.41,1.67,.11,1.69,glass);
          for(let k=-3;k<=3;k++)f(z,u+d*.129,2.41+k*.224,1.69,.094,.045,sill);
          f(z,u,5.71,1.31,.17,1.34,white);
          f(z,u+d*.1,5.71,1.16,.104,1.16,glass);
          if(i%2&&j>2){
            f(z,u+d*.42,5.49,.91,.71,.62,sill);
            for(let k=-2;k<=2;k++)f(z,u+d*.779,5.49+k*.098,.77,.037,.051,iron);
          }
        }
      }
    }
    for(const d of sides){
      f(d*18.09,35.1,4.02,.28,.45,8.23,0x20696b);
      for(const q of [-4,3.87])for(const y of [2.4,5.76]){
        f(d*18.1,35.1+q,y,.215,2.27,1.71,sill);
        f(d*18.23,35.1+q,y,.14,2,1.53,glass);
        f(d*18.31,35.1+q,y,.089,.123,1.55,sill);
      }
    }
    f(0,41.75,2.09,7.6,.32,3.54,ink);
    for(let i=-2;i<=2;i++)f(i*1.72,41.98,2.04,.095,.123,3.45,white);
    f(-1.3,43.52,4.37,23,4.91,1.46,stone);
    f(-1.3,45.93,4.98,23.12,.25,.24,sill);
    f(-7.76,45.58,.91,10.15,.86,1.73,stone);
    for(let i=0;i<4;i++)f(-12.36+i*3.11,45.58,1.94,.89,.86,3.85,stone);
    f(7.51,45.58,1.94,5.37,.86,3.85,stone);
    f(7.57,46.03,2.92,4.61,.137,1.11,ink);
    panel(mid+7.57,46.11,2.92,4.53,1.06,1,(c,w,h)=>{
      c.font='bold 184px serif';c.fillStyle='#f0c670';c.textAlign='center';
      c.fillText('漢 本 車 站',w/2,h*.76,w-30);
    });
    for(let i=0;i<4;i++)f(1,45.1+i*.36,.61-i*.139,7.42,.4,.15,stone);
    f(1,43.16,.36,7.41,3.54,.63,stone);
    for(const x of [43,44.81])f(1,x,3.6,4,.18,.094,light,'arch');
    pools.push([mid+1,45.88,15,7,.742,0xffe2ab]);
    for(const z of [-14.82,-10.7,-6.67,-3.58,5.73,8.89,13.34,16.5]){
      f(z,46.81,.36,.91,.91,.56,0x84604a,'taper',pi);
      shrub(mid+z,46.81,.62,1.31,1.39,mid+z);
    }
    f(9,35.5,10.49,.16,.167,4.87,iron,'round');
    for(let i=0;i<4;i++)f(9,35.5,12.48+i*.33,1.23-i*.14,.11,.068,iron);
  }
  function heping(){
    court(51,97,71);
    roofDetails(-5.6,10);roofDetails(9.8,10);
    // Paired brick uprights, concrete beams and a recessed shaded hall.
    const peach=0xdba78d,brick=0xad5e48,ivory=0xf4ebda;
    f(0,60,4.56,59,14.8,9.21,peach);
    f(0,60,9.15,59.38,15.12,.5,ivory);
    f(0,60,10.37,21.4,15.47,4.05,peach);
    f(0,60,12.46,21.63,15.85,.34,ivory);
    for(const d of sides){
      const u=60+d*7.46;
      f(0,u,2.66,58.85,.26,5.45,sill);
      f(0,u+d*.24,2.26,12.24,.27,4.05,glass);
      f(0,u+d*.44,2.47,5.96,.25,3.69,ink);
      f(0,u+d*.34,8.37,17.8,.24,1.53,glass);
      for(let i=-6;i<=6;i++){
        const z=i*4.58;
        if(Math.abs(i)>1)f(z,u+d*.19,2.59,2.57,.22,2.91,glass);
        f(z,u+d*.318,2.57,.13,.16,3.11,white);
        if(Math.abs(i)<3)f(z,u+d*.46,8.3,.28,.19,1.66,ivory);
        else{
          f(z,u+d*.14,7.13,3.16,.19,1.65,glass);
          f(z,u+d*.16,6.26,3.46,.43,.19,white);
        }
      }
      f(0,u+d*.48,9.37,20.94,.23,.35,white);
      f(0,u+d*.5,10.89,1.47,1.47,.289,0xb08950,'round',d*pi/2);
      panel(mid,u+d*.683,10.87,14.56,2.15,d,(c,w,h)=>{
        c.textAlign='center';c.font='bold 202px serif';c.fillStyle='#976e36';
        c.fillText('和  平      車  站',w/2,202,w-32);
      });
    }
    f(0,72.4,.37,58.11,10.41,.63,stone);
    for(let i=0;i<4;i++)f(0,77.81+i*.38,.61-i*.144,58.1,.39,.154,sill);
    f(0,71.03,5.31,59.36,8.11,.6,ivory);
    for(let i=-6;i<=6;i++){
      const z=i*4.67;
      f(z,74.89,3.56,.76,.94,5.88,brick);
      f(z,75.34,3.56,.26,.14,5.94,white);
      f(z,75.53,5.86,.38,.39,.68,iron);
      f(z,75.73,5.86,.29,.112,.511,light,'arch');
      f(z,71.19,6.18,.69,7.41,.77,ivory);
      f(z,68.56,2.36,.59,.59,5.26,sill,'round');
      if(i%2){
        f(z,76.65,1.06,1.29,1.29,.67,stone,'taper',pi);
        shrub(mid+z,76.65,1.36,1.49,1.22,mid+z);
        pools.push([mid+z,74.71,8,9,.71,0xffe1ac]);
      }
    }
    // A slender white memorial in its own garden by the forecourt.
    f(42,72,.22,19,17,.27,0x6b9244);
    const g=lot(mid+42,72);
    for(let i=0;i<3;i++)g(0,0,.48+i*.24,6-i,6-i,.25,white);
    g(0,0,2.52,2.74,2.74,2.89,ivory);
    g(0,0,7.53,2.62,2.62,7.21,white,'taper');
    g(0,0,11.42,1.61,1.61,.74,ivory,'taper');
    g(0,1.38,2.65,2.33,.09,.94,ink);
    panel(mid+42,73.46,2.64,2.26,.77,1,(c,w,h)=>{
      c.font='bold 211px serif';c.textAlign='center';c.fillStyle='#eed197';
      c.fillText('功 垂 北 迴',w/2,210,w-33);
    });
  }
  if(st.name==='武塔')wuta();
  else if(st.name==='漢本')hanben();
  else heping();
  exitPanels();
}
