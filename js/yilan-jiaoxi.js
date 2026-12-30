'use strict';

// West entrance and bridge after the station's 2019 refit. The facades and
// square are drawn here. Nearby hotels are an impression of Wenquan Road.
// https://tip.railway.gov.tw/tra-tip-web/tip/file/e6d1837a-7efc-4f6a-8e9b-2fdf3c890fc6#page=12
// https://commons.wikimedia.org/wiki/File:Jiaoxi_(Chiaohsi)_station_20240112.jpg
// https://commons.wikimedia.org/wiki/File:At_the_platform_of_Jiaoxi_Station_02.jpg
function yilanJiaoxi(api){
  const {T,scene,tex,tree,shrub,ribbon,M}=api;
  const {lot,flush}=touristLots(api);
  const ochre=0xdeb586,stone=0xbdae99,sash=0x39494e,cream=0xe1dbcc,glass=0x31454c;
  const bronze=0x914f34,iron=0x404843,brass=0xca9c48;
  const pools=[];
  // Rooms, shops and station lettering use one atlas, with a separate layer
  // for warm windows. Each facade is a single quad per row of rooms.
  const slots={};
  function paint(c,night){
    const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
    const label=(x,y,txt,size,font,w,color)=>{
      c.font='800 '+size+'px '+font;c.fillStyle=color;
      c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,y,w);
    };
    function tile(key,x,y,w,h,bg,draw){
      slots[key]=[x,y,w,h];
      c.save();c.translate(x,y);
      c.beginPath();c.rect(0,0,w,h);c.clip();
      rect(0,0,w,h,night?'#000':bg);
      draw();c.restore();
    }
    const kai='"DFKai-SB","BiauKai","Kaiti TC","Noto Serif TC",serif';
    tile('station',0,0,768,176,'#e0b68f',()=>{
      if(night){
        const up=c.createLinearGradient(0,0,0,176);
        up.addColorStop(0,'#d59671');up.addColorStop(.67,'#eeb173');up.addColorStop(1,'#ffdfa7');
        rect(0,0,768,176,up);
      }else{
        for(let i=0;i<1900;i++)rect(rnd(i)*768,rnd(i+38)*176,2,1,'#3822090d');
        for(let i=0;i<=768;i+=96)rect(i,0,1,176,'#82512c23');
      }
      c.strokeStyle='#181f24';c.lineWidth=9;c.beginPath();c.arc(56,88,34,0,Math.PI*2);c.stroke();
      for(const [x,y,w,h] of [[27,73,58,6],[22,86,68,7],[52,90,8,23],[37,110,38,6]])rect(x,y,w,h,'#181f24');
      c.shadowColor='#724d38';c.shadowOffsetX=4;c.shadowOffsetY=5;c.shadowBlur=4;
      label(326,90,'礁 溪 車 站',94,kai,432,'#1c1917');
      label(650,64,'Jiaoxi',45,'system-ui',185,'#1c1917');
      label(650,114,'Station',43,'system-ui',187,'#1c1917');
    });
    tile('lamella',768,925,256,99,'#734a32',()=>{
      if(!night)return;
      for(let j=0;j<6;j++){
        const light=c.createRadialGradient(19+43*j,97,3,19+43*j,97,65);
        light.addColorStop(0,'#ffb35a');light.addColorStop(1,'#75321b00');
        rect(j*43,0,43,99,light);
      }
    });
    tile('tower',768,0,128,256,'#645e4b',()=>{
      if(!night)for(let j=3;j<256;j+=10)rect(0,j,128,4,'#a29c83');
      for(const [i,v] of ['礁','溪'].entries()){
        if(!night)label(68,76+i*113,v,100,kai,111,'#241809');
        label(64,72+i*113,v,100,kai,111,night?'#ffca54':'#f6c756');
      }
    });
    for(let i=0;i<4;i++){
      tile('rooms'+i,0,192+128*i,768,128,['#cebca8','#eddfc3','#96a39f','#e4ddd1'][i],()=>{
        for(let j=0;j<8;j++){
          const k=i*21+j,a=96*j,lit=rnd(k+151)>.57;
          const w=[76,54,90,74][i],x=a+(96-w)*.5;
          if(!night){
            rect(a,0,96,9,'#37332690');rect(a,10,96,12,'#362c251c');
            rect(x-3,18,w+6,85,'#eee9d888');rect(x-2,20,w+4,81,'#2d4043');
            const g=c.createLinearGradient(x,20,x+36,93);
            g.addColorStop(0,['#759091','#899eaa','#658690','#91a0a1'][i]);
            g.addColorStop(.56,'#445d63');g.addColorStop(1,'#293e40');
            rect(x,24,w,74,g);
            rect(x+2,24,5+rnd(k+15)*14,74,'#fffbea66');
            rect(x+w-13,24,11,74,'#fffbea40');
            rect(x,24,w,8+rnd(k+23)*26,'#fcf2db24');
            rect(a,112,96,9,'#42332734');rect(a,121,96,7,'#f8f4e0bb');
          }else if(lit){
            rect(x,25,w,70,rnd(k+11)>.78?'#ffedc7':'#ffb662');
            rect(x+8,29,16,62,'#47271e60');
          }
          const trim=night?'#000':i===2?'#213643':'#d5dac8';
          rect(x+w*.48,22,3,76,trim);
          if(i===0||i===3){
            rect(x,72,w,3,trim);rect(x,74,w,26,night?'#0009':'#111b2549');
            for(let n=0;n<=w;n+=8)rect(x+n,75,1.5,29,trim);
          }
        }
      });
    }
    for(const [i,name] of ['溫  泉  旅  店','金 棗 茶 鋪','浴  場','礁 溪 餅 舖'].entries()){
      tile('shop'+i,(i%2)*384,720+98*(i>>1),384,96,['#214843','#86372a','#29374b','#f4e9ce'][i],()=>{
        if(!night){rect(9,8,366,2,'#cc9c64');rect(9,85,366,2,'#cc9c64')}
        label(192,50,name,56,kai,331,i===3?'#683421':'#fff1c0');
      });
    }
    tile('bath',896,0,128,480,'#453d32',()=>{
      for(const [i,char] of ['♨','溫','泉','湯','屋'].entries())
        label(64,57+i*92,char,83,kai,104,i?'#fff2cd':'#ffa353');
    });
    tile('lobby',0,916,720,108,'#203537',()=>{
      for(let i=0;i<8;i++){
        const x=90*i;
        rect(x+3,2,84,103,night?'#d3944888':'#29373a');
        rect(x+9,3,26,89,night?'#c9f1ff55':'#a7c5ce1a');
        rect(x+4,17,82,3,'#0b191f');
        rect(x+4,62,82,4,night?'#fff4cf':'#dab06a');
        rect(x+1,100,89,7,'#142733');
        rect(x+14,10,59,4,night?'#fff':'#bad0c8');
      }
      rect(0,3,60,103,'#24272b');
      rect(665,3,55,103,'#24272b');
      for(let i=0;i<9;i++)rect(9,16+i*8,38,3,night?'#fc8f4e':'#de9837');
      label(694,44,'出',24,'system-ui',28,'#fff5dc');label(694,71,'口',24,'system-ui',28,'#fff5dc');
    });
    for(let j=0;j<3;j++)tile('shopfront'+j,768,490+j*144,256,144,'#38474d',()=>{
      const curtain=['#93563a','#5e7363','#674440'][j];
      rect(0,0,256,144,night?'#000':'#21343a');
      for(let x=0;x<256;x+=32){
        rect(x+2,11,28,120,night?(j?'#e0b575':'#82573b'):'#61747a');
        rect(x+4,11,21,107,night?'#996949':'#354f52');
        rect(x+2,36,28,4,night?'#000':'#28353b');
      }
      if(j===0||j===2){
        rect(0,8,256,41,night?'#39251c':curtain);
        for(let x=19;x<254;x+=28){
          rect(x,34,2,15,'#211f1d');
          rect(x+6,125,12,3,'#383831');
        }
      }
      if(j===1)for(let x=2;x<256;x+=64){
        rect(x,97,54,33,night?'#261811':'#755f45');
        rect(x,87,54,14,night?'#432915':'#809146');
      }
    });
    tile('poster',768,256,128,184,'#c8e3dc',()=>{
      if(night)return;
      rect(0,0,128,27,'#17605c');rect(10,37,42,52,'#c7b369');
      for(let i=0;i<14;i++)rect(9+rnd(i+40)*50,36+i*10,22+50*rnd(i),4,'#537169');
      label(64,15,'站 區 導 覽',15,'sans-serif',114,'#ffffef');
    });
  }
  const atlas=tex(1024,1024,c=>paint(c,false)),lights=tex(1024,1024,c=>paint(c,true));
  const panels=new Map();
  // Face the track by default. The main entrance looks west, away from
  // the train. End elevations are drawn along the short edge of each lot.
  function wall(b,key,a,d,h,w,z,side=-1){
    const p=b.point(a,d,h),section=Math.floor(-p.z/500);
    if(!panels.has(section))panels.set(section,{positions:[],uv:[],indices:[]});
    const {positions,uv,indices}=panels.get(section),i=positions.length/3;
    const [x,y,W,H]=slots[key],l=(x+2)/1024,r=(x+W-2)/1024,t=1-(y+2)/1024,v=1-(y+H-2)/1024;
    const dx=Math.abs(side)===1?side*w/2:0,dy=Math.abs(side)===2?side*w/4:0;
    for(const [j,k] of [[-1,0],[1,0],[1,1],[-1,1]])
      positions.push(...b.point(a+dx*j,d+dy*j,h+z*k).toArray());
    uv.push(l,v,r,v,r,t,l,t);indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function finish(){
    const mat=new T.MeshLambertMaterial({map:atlas,emissiveMap:lights,side:T.DoubleSide});
    for(const {positions,uv,indices} of panels.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
      const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.name='jiaoxi-window-rows';
      mesh.onBeforeRender=()=>mat.emissive.setHex(ENV.key==='night'?0xad885c:ENV.key==='dusk'?0x977653:0);
      scene.add(mesh);R3x.yilanTiles.push([mesh,5680,6930]);
    }
    flush();
    yilanPools(api,pools);
  }

  function station(){
    const b=lot(6200,20);
    b(0,0,2.01,55,10.4,4.8,stone);
    b(0,0,4.51,56,11.3,.31,cream);
    b(0,0,4.25,56.1,11.45,.22,iron);
    b(0,0,4.68,55.7,11.22,.09,0x685f53);
    b(0,-5.55,3.48,57,1.71,.29,0x89322a);
    b(0,-5.52,3.34,56,1.51,.12,cream);
    for(let a=-26;a<27;a+=2){
      b(a,-5.235,2.15,1.76,.09,1.82,glass);
      b(a,-5.302,2.73,1.78,.06,.096,cream);
      b(a,-5.302,2.15,.064,.06,1.81,stone);
    }
    // A bank of window transoms beside the entrance.
    for(const side of [-1,1])for(let n=0;n<9;n++){
      const a=side*(7.15+n*2.37);
      b(a,5.23,2,1.92,.13,2.65,glass);
      b(a,5.34,1.73,1.95,.09,.15,brass);
      b(a,5.32,3.89,1.92,.13,.64,sash);
      b(a,5.35,2,.087,.11,2.66,cream);
    }
    b(16.9,5.86,3.5,21.7,1.79,.22,0x926948);
    b(16.9,5.8,5.42,21.8,1.57,1.53,cream);
    b(16.9,5.75,6.25,21.9,1.72,.17,iron);
    wall(b,'lamella',-16.98,5.67,.09,21.49,5.43,1);
    for(let j=0;j<=54;j++){
      const a=-27.54+j*.39,h=6.08+1.95*Math.pow(Math.cos(j*.091+.42),2)+.4*Math.cos(j*.37);
      b(a,5.94,h/2+.1,.126,.31,h,[0x92563f,0xa56648,0xb5704d][j%3]);
    }
    b(0,5.1,2.05,13,2.2,4.03,ochre);
    b(1.5,6.23,1.78,7.5,.13,3.23,0x15252c);
    wall(b,'lobby',1.5,6.32,.21,7.46,3.13,1);
    for(let j=0;j<5;j++)b(8.84+j*1.02,6.45,.68,.88,.52,.15,0x908679);
    for(const a of [8.75,10.83,12.94])b(a,6.45,.396,.095,.47,.53,iron);
    for(const a of [-16.1,-13.85,-11.6]){
      b(a,6.27,1.47,2.18,.18,2.34,sash);
      wall(b,'poster',a,6.38,.44,1.94,2.09,1);
    }
    b(-8.47,6.38,1.76,3.64,.31,2.1,0x786355);
    for(let i=0;i<12;i++)b(-10.1+i*.296,6.57,1.76,.178,.106,1.72,i%3?0xb78d54:0xcdbda7);
    for(const d of [-1,1]){
      const a=d*28.54;
      b(a,0,2.21,2.11,10,4.64,stone);
      b(a,0,4.62,2.56,10.91,.17,0x887e72);
      b(a,4.23,5.41,.12,.12,2.5,iron,'round');
      b(a,4.23,6.65,1.44,.79,.23,cream);
    }
    // A shallow canopy return and the reveal beneath the name panel.
    b(0,8.58,3.81,13.21,.2,.089,0xb29377);
    for(const a of [-6.42,6.42])b(a,8.38,5.33,.08,.12,3.32,0xc4a584);
    b(0,6.52,5.32,13,3.72,3.6,ochre);
    b(0,7.12,3.58,13.69,6.18,.31,ochre);
    b(0,7.14,3.41,13.61,6.14,.1,0xd2bea6);
    b(0,8.43,5.26,12.62,.11,2.94,ochre);
    wall(b,'station',0,8.51,4.16,12.41,2.78,1);
    wall(b,'poster',-4.14,6.234,.98,1.21,1.65,1);
    for(let j=-5;j<=5;j+=2)b(j,8.53,3.34,.71,.15,.08,0xffe7b3,'arch');
    pools.push([6200,28,15,10,.32,0xffdeb1],[6186,28,14,6,.31,0xffcc8a],[6212,28,16,5,.34,0xffdda7]);
    for(const a of [-17,17]){
      pools.push([6200+a,34,13,7,.19,0xffc472]);
      b(a,11.38,2.36,.11,.11,4.31,iron,'round');
      b(a,11.38,4.56,.31,.31,.38,0xffe5a6,'light');
      b(a,11.38,4.85,.51,.51,.19,iron,'taper');
    }
    // Louvered tower and enclosed footbridge. Keep the catenary clear.
    b(-21,0,5.53,7.12,8.9,11.18,0x9e9687);
    for(let i=0;i<24;i++)b(-21,4.56,6.18+.206*i,7.22,.37,.093,cream);
    b(-21,0,11.31,7.63,9.4,.48,cream);
    b(-21,0,12.01,4,4.4,1.31,0xb8ab93);
    b(-21,0,12.76,4.32,4.81,.17,cream);
    wall(b,'tower',-21,4.83,6.53,2.17,4.4,1);
    b(-21,0,13.95,.052,.052,2.68,sash,'round');
    for(let j=0;j<19;j++)b(-21,-4.55,6.33+j*.24,7.16,.19,.095,cream);
    wall(b,'tower',-21,-4.69,6.53,2.17,4.4);
    for(let j=0;j<13;j++)b(-24.63,3.65-j*.62,8.15,.22,.14,5.74,cream);
    const x0=-4.54,x1=LOOP_LAT+4.54;
    for(const x of [x0,x1]){
      b(-21,x-20,8.45,3.04,3.08,7.78,stone);
      b(-21,x-20,12.43,3.23,3.23,.22,cream);
      for(const sign of [-1,1]){
        b(-21+sign*1.55,x-20,8.12,.17,2.47,5.35,glass);
        for(const y of [6.25,8.59,10.92])b(-21+sign*1.66,x-20,y,.11,2.65,.11,cream);
      }
    }
    const span=16-x0,center=16-span/2-20;
    b(-21,center,7.62,3.35,span,.46,0x837f73);
    b(-21,center,8.28,3.31,span,.95,0xc4bfab);
    b(-21,center,10.67,3.61,span,.29,cream);
    b(-21,center,10.43,.26,span,.14,0xffdf9e,'arch');
    for(const d of [-1,1])for(let x=x0;x<16;x+=.58)b(-21+d*1.64,x-20,9.17,.16,.087,2.93,cream);
  }

  function square(){
    const b=lot(6200,39);
    b(0,0,.02,65,49,.26,0x646566);
    b(0,-11,.155,57,6.5,.19,0xc4bdac);
    for(let j=0;j<6;j++)b(1.15+j*.81,-4.2,.161,.39,6.85,.013,0xded8c4);
    for(let j=0;j<27;j++)b(-26+j*2,-10.05,.264,.026,4.54,.012,0x756f62);
    b(0,-10.2,.271,54,.39,.017,0xc79536);
    for(const a of [-27.6,27.6,-7.9,8.16]){
      b(a,-9.65,.558,.93,.91,.59,0x726858,'taper');
      shrub(6200+a,29.35,.83,.8,.69,953+a);
    }
    for(const d of [-1,1]){
      for(let j=0;j<12;j++)b(d*(3.37+j*1.28),-2.49,.459,.021,4.25,.028,0x6d695e);
      b(d*9.86,-3.35,.395,17.34,.15,.04,0xe7d6bd);
    }
    b(0,-.49,.27,36,6.8,.27,0xbbb6aa);
    for(const a of [-18,18])b(a,-.49,.253,6.69,6.69,.293,0xbbb6aa,'round');
    b(0,-.49,.41,34,6.21,.07,0x908176);
    // The spa sits on a traffic island under slim green canopy ribs.
    // https://travel.yilan.gov.tw/zh-tw/attraction/88/
    for(const sign of [-1,1]){
      const a=sign*9.7;
      b(a,-.52,.62,11.71,3.98,.39,0x65594d);
      b(a,-.52,.81,11.26,3.49,.08,0x97bbae);
      for(let i=0;i<28;i++){
        const x=a+(rnd(i+33)-.5)*10.49,y=-.52+(rnd(i)-.5)*3.28;
        b(x,y,.857,.3+.52*rnd(i+71),.03,.01,0xbee0c5);
      }
      for(const d of [-1,1]){
        for(let i=0;i<3;i++)b(a,-.52+d*(1.84+i*.159),.89,12.88,.141,.12,0xa7734f);
        for(let j=0;j<5;j++)b(a-5.64+2.82*j,-.52+d*2.14,.622,.32,.58,.445,0x675648);
      }
      for(let i=0;i<5;i++){
        const n=a-5.88+2.94*i;
        b(n,-.46,1.89,.18,.18,2.93,0x33594a,'round');
        for(const d of [-1,1]){
          b.bar([n,-.46,2.31],[n,-.46+d*1.64,3.24],.144,0x337464,'round');
          b.bar([n,-.46,3.52],[n,-.46+d*2.67,3.04],.118,0x477d62,'round');
        }
      }
      for(const d of [-1,1]){
        b(a,-.46+d*1.33,3.36,13.03,2.79,.106,0x728f73,'box',-.18*d);
        for(let i=0;i<14;i++)b(a-6.32+i*.978,-.46+d*1.33,3.41,.045,2.79,.035,0x2d5949,'box',-.18*d);
        b(a,-.46+d*2.65,3.052,13.17,.13,.13,0x295345);
        b(a,-.46+d*1.07,3.083,10.36,.068,.08,0xffca8e,'arch');
      }
      b(a,-.46,3.63,13.2,.167,.124,0x385349);
      pools.push([6200+a,38.53,13,4.12,.99,0xffdeb7]);
      tree(6200+sign*18.7,38.4,.25,5.92,1131+sign);
      shrub(6200+sign*18.7,38.4,.25,2.07,1.43,1002+sign);
    }
    // A slow translucent plume sits just above each basin. Both planes
    // share the scenery clock and are culled with the plaza's sector.
    const weather=R3x.valleyArt?.islandRidge?.uniforms;
    if(weather){
      const steam=new T.ShaderMaterial({
        uniforms:weather,side:T.DoubleSide,depthWrite:false,transparent:true,toneMapped:false,
        vertexShader:`varying vec2 v;
          void main(){
            v=uv;
            gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
          }`,
        fragmentShader:`varying vec2 v;
          uniform float time,night;
          void main(){
            float h=v.y, x=v.x*30.+h*sin(6.*h-time*.9);
            float plume=.46+.21*cos(x+h*2.-time*.51)+.16*sin(x*1.9+time*.81-5.*h);
            float soft=smoothstep(0.,.13,h)*(1.-smoothstep(.12,1.,h));
            soft*=smoothstep(0.,.09,min(v.x,1.-v.x));
            gl_FragColor=vec4(mix(vec3(.91,.96,.95),vec3(1.,.88,.74),night),soft*plume*.32);
          }`
      });
      api.batch(new T.PlaneGeometry(11,1.53),steam,[-1,1].map(sign=>({
        s:6200+sign*9.7,lat:38.62,h:1.616,ry:Math.PI/2
      })),360);
    }
    // Roadside taxis. A folded roof and recessed side glazing are visible
    // from the station canopy as well as the tracks.
    for(const a of [-21,-14,15,22]){
      b(a,-6.01,.79,4.66,1.92,.76,0xe5a620);
      b(a,-6.01,1.26,2.61,1.79,.53,0x30424c);
      b(a,-6.01,1.57,2.59,1.84,.12,0xfaba28);
      b(a,-6.01,1.72,.31,.7,.21,0xfbe9b3,'arch');
      for(const d of [-1,1]){
        b(a+d*1.48,-6.01,1.26,.82,1.78,.094,0x43555c,'box',0,-d*.705);
        b(a,-6.01+d*.91,1.25,.09,.056,.51,iron);
        for(const x of [-6.92,-5.1]){
          b(a+d*1.41,x,.48,.68,.68,.203,0x293237,'round',Math.PI/2);
          b(a+d*1.41,x,.48,.39,.39,.23,0xb4b9b8,'round',Math.PI/2);
        }
        b(a+2.34,-6.01+d*.66,.86,.056,.32,.16,0xffedbe,'arch');
      }
    }
    for(const a of [-25,25]){
      b(a,0,.181,4.6,8,.25,0xaba495);
      tree(6200+a,39,.28,7.32,6167+a);
      for(let j=-2;j<=2;j++)shrub(6200+a,39+j*1.08,.33,1.11,1.03,6167+a+j);
    }
  }

  // Varied rooflines, deep balconies, rooftop water tanks, vents and rows
  // of rooms behind the tracks. Only the nearest buildings have shop fronts.
  function building(s,x,w,d,n,i,shop){
    const b=lot(s,x),h=3.18*n+.75;
    const wallTone=[0xbda589,0xe1d1b9,0x61737a,0xd3cdbb][i];
    const edge=-d/2,hood=i===2?0x445668:i===0?0x886553:0xa39e92;
    b(0,0,h/2-.24,w,d,h+.48,wallTone);
    b(0,0,h+.11,w+.57,d+.65,.26,hood);
    b(0,0,h+.32,w-.18,d-.25,.22,0x7e7b74);
    b(w*.21,.21,h+1.14,w*.26,d*.47,1.65,wallTone);
    b(w*.21,.21,h+2,w*.26+.35,d*.47+.4,.16,cream);
    b(-w*.23,.53,h+1.22,1.52,1.52,1.84,0xa6b4b8,'round');
    b(-w*.23,.53,h+2.13,1.56,1.56,.19,0xc4cccb,'taper');
    if(n>=5){
      // Distinguish tall resort blocks from the low shop houses and
      // break the silhouette with setback rooms and horizontal sunshades.
      const step=i===1?4.27:1.84;
      b(-w*.34,0,h+step*.47,w*.24,d-.55,step,hood);
      b(-w*.34,0,h+step,w*.25,d-.24,.27,wallTone);
      for(let a=0;a<3;a++)b(-w*.43+a*w*.09,edge-.42,h*.52,.24,1.13,h*.97,hood);
      if(i===2||i===0){
        b(w*.31,edge-.39,h*.55,w*.2,1.16,h*.88,0x364b4e);
        for(let k=-2;k<=2;k++)b(w*.31+k*.98,edge-.99,h*.55,.091,.3,h*.89,hood);
      }
      if(x>20&&x<65&&n>5&&!shop&&i!==1){
        b(w*.35,edge-1.34,h*.67,1.74,.28,6.46,iron);
        wall(b,'bath',w*.35,edge-1.5,h*.67-3.1,1.58,6.21);
      }
    }
    if(!shop){
      wall(b,'shopfront'+i%3,0,edge-.04,.31,w-.68,3.41);
      wall(b,'shopfront'+(i+2)%3,-w*.5-.028,0,.31,d-.44,3.41,2);
      wall(b,'shopfront'+(i+1)%3,w*.5+.028,0,.31,d-.44,3.41,-2);
      if(x>0&&x<30){
        b(0,edge-.76,3.43,w+.46,2.03,.16,hood);
        b(0,edge-1.21,.02,w+.21,2.51,.36,0xb7aea0);
        for(const a of [-.48,.48])b(a*w,edge-1.5,1.86,.24,.24,3.14,wallTone);
        if(i!==1){
          b(.24*w,edge-1.73,3.71,5.56,.26,1.13,iron);
          wall(b,'shop'+i,.24*w,edge-1.91,3.21,5.3,1.01);
        }
      }
    }
    for(let j=1;j<n;j++){
      const y=.56+j*3.18;
      wall(b,'rooms'+i,0,edge-.028,y,w-.26,3.19);
      wall(b,'rooms'+i,-w/2-.029,0,y,d-.26,3.19,2);
      wall(b,'rooms'+i,w/2+.029,0,y,d-.26,3.19,-2);
      if(i===2||i===0||shop)b(0,edge-.24,y+.31,w+.22,.65,.14,hood);
    }
    for(const a of [-w*.49,w*.49])b(a,edge-.115,h*.52,.34,.46,h*.95,hood);
    if(shop){
      b(0,edge-.086,1.63,w-.77,.22,2.87,glass);
      for(let j=-3;j<=3;j++)b(j*w/8,edge-.241,1.62,.084,.11,2.89,cream);
      b(0,edge-1.01,3.16,w+.16,2.42,.18,hood);
      b(0,edge-2.11,3.53,w-.34,.13,1.14,sash);
      wall(b,'shop'+i,0,edge-2.21,3.071,Math.min(5.5,w-.37),1.01);
      for(let j=0;j<4;j++)b((j-1.5)*w/4,edge-1,2.98,1.46,.17,.14,0xffdfa1,'arch');
      if(n>=5){
        b(-w*.36,edge-1.04,7,1.7,.35,5.82,bronze);
        wall(b,'bath',-w*.36,edge-1.241,4.17,1.56,5.64);
      }
      pools.push([s,x+edge-1.75,w,5,.302,0xffdc99]);
    }
  }
  function streets(){
    // More open to the east, where the town backs directly onto the plain.
    const road=(a,z,l,r)=>{
      ribbon(a,z,4,[[l,.061],[r,.061]],M.asphalt);
      for(const x of [l+.35,r-.35])ribbon(a,z,4,[[x,.082],[x+.111,.082]],M.white);
      if(r-l>6.4)ribbon(a,z,4,[[(l+r)*.5-.074,.082],[(l+r)*.5+.074,.082]],M.yellow);
    };
    for(const [a,z] of [[5681,6518],[6526,6929]]){
      ribbon(a,z,6,[[-27,-.04],[-17.35,-.04]],M.grass,{u:.19,v:.19});
      ribbon(a,z,6,[[13.02,-.035],[15.36,-.035]],M.grass,{u:.19,v:.19});
      for(let s=a+4;s<z-2;s+=5.6){
        if(s<6099||s>6327){
          if(rnd(s)>.44)shrub(s,12.46,0,1.19,.72+1.57*rnd(s+4),s+87);
        }
        if(rnd(s+63)>.35)shrub(s,-9.3,.01,1.19,.55+.92*rnd(s),s);
        if(rnd(s+17)>.62)shrub(s,-18.72,.01,1.27,1.07+.8*rnd(s),s+39);
      }
      road(a,z,-17.4,-12.2);
      if(a<6166)road(a,6166,29,36);
      road(Math.max(a,6234),z,29,36);
      ribbon(a,z,5,[[-11.9,.132],[-11.57,.132],[-11.57,.016],[-10.5,.016],[-10.5,.132],[-10.19,.132]],M.gray);
    }
    for(const [a,z] of [[5681,6096],[6320,6511],[6535,6929]]){
      ribbon(a,z,4,[[12.86,-.14],[12.86,.59],[13.11,.59],[13.11,-.14]],M.gray,{closed:true,caps:true});
      for(let s=a+1;s<z;s+=7.67){
        const b=lot(s,13.03);
        b(0,0,.47,.32,.32,1.18,0x939690);
        if(s+7.66<z)b(3.84,0,.91,7.82,.066,.081,0x4d6459);
      }
    }
    // Meet the crossing surface at the ends of its stop lines.
    for(const [left,right] of [[-92,-22],[22,154]]){
      ribbon(6518,6526,2,[[left,.06],[right,.06]],M.asphalt);
      ribbon(6521.88,6522.12,.24,[[left,.072],[right,.072]],M.yellow);
    }
    for(const [a,z] of [[5680,6166],[6234,6510],[6534,6930]]){
      for(let s=a+13;s<z-14;s+=25){
        const k=s+31;
        if(rnd(k)>.28)building(s,21.25,14+7*rnd(s),11.74,2+Math.floor(3*rnd(k+7)),k%4,false);
        else tree(s,19.2,0,6+4*rnd(k+91),k);
        if(rnd(k+57)<.54)tree(s+9.3,14.06,0,4+4*rnd(k+30),k);
      }
    }
    for(let s=5698;s<=6902;s+=34){
      if(Math.abs(s-6522)<31)continue;
      if(Math.abs(s-6200)>41){
        building(s,48,23+6*rnd(s),16,2+Math.floor(6*rnd(s+42)),(s/2)%4,false);
        tree(s,37.2,0,6+rnd(s+5)*4,s);
      }
      if(rnd(s+7)>.82)building(s,-24.21,16,9.85,2+s%3,s%3,false);
      else if(rnd(s+10)>.32)tree(s,-19.44,0,5.2+rnd(s+1)*3,s+16);
      if(rnd(s+33)<.88)shrub(s,-10.1,0,1.16,.63+.66*rnd(s+76),s);
    }
    for(let s=5704;s<6904;s+=44){
      if(Math.abs(s-6522)<36||Math.abs(s-6200)<37)continue;
      const inner=s>5900&&s<6370;
      const n=inner?5+Math.floor(8*rnd(s+31)):3+Math.floor(4*rnd(s+117));
      building(s,83,28+10*rnd(s+23),22,n,Math.floor(rnd(s+12)*4),false);
      if(inner&&rnd(s+1)>.22)building(s+7,118,29,23,6+Math.floor(9*rnd(s+72)),Math.floor(rnd(s+79)*4),false);
    }
    for(const [s,n,i] of [[6177,5,0],[6189,3,1],[6211,4,3],[6223,7,2]])building(s,57,11.4,13,n,i,true);
    for(const [a,z] of [[5680,6510],[6534,6930]])for(let s=a+11;s<z-4;s+=23){
      if(s>6181&&s<6219)continue;
      const x=s>=6160&&s<=6236?43:28,b=lot(s,x);
      b(0,0,2.75,.124,.124,5.5,iron,'round');
      b.bar([0,0,5.17],[0,1.69,5.88],.088,sash,'round');
      b(0,1.74,5.81,.42,.92,.121,0xffdfa3,'arch');
      pools.push([s,x+1.62,9.9,6.54,.24,0xffcca6]);
    }
  }
  station();
  square();
  streets();
  finish();
}
