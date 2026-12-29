/* Landmark frames for the three JR East corridors. Keep a bridge rigid as the
   route bends away from it. +x is to the driver's right and -z is forward. */
export function eastTokyo({T,anchored,tex,uniforms}){
  const FONT='"Noto Sans JP","Hiragino Sans","Noto Sans TC",sans-serif';
  const cube=new T.BoxGeometry(1,1,1),stone=new T.MeshLambertMaterial();
  const motion=[],panels=[],glows=[];
  const steel=new T.MeshLambertMaterial({emissive:0x237461});
  const warm=new T.MeshLambertMaterial({color:0xfff4dc,emissive:0xffdeb1});
  const cool=new T.MeshLambertMaterial({color:0xaac6ce,emissive:0xaccde6});
  const beacon=new T.MeshLambertMaterial({color:0xff4d28,emissive:0xff3918});
  const washMap=tex(128,128,(ctx,w,h)=>{
    const paint=ctx.createRadialGradient(64,64,0,64,64,64);
    paint.addColorStop(0,'#ffffffff');paint.addColorStop(.27,'#ffffff80');
    paint.addColorStop(.64,'#ffffff28');paint.addColorStop(1,'#ffffff00');
    ctx.fillStyle=paint;ctx.fillRect(0,0,w,h);
  });
  const wash=(color,blend)=>{
    const mat=new T.MeshBasicMaterial({map:washMap,color,transparent:true,depthWrite:false,
      blending:blend?T.AdditiveBlending:T.NormalBlending,opacity:blend?0:.78});
    if(blend)glows.push(mat);
    return mat;
  };
  const amber=wash(0xffb965,true),blue=wash(0x80cffc,true),shadow=wash(0x1e242c,false);
  const unit=new T.Vector3(0,1,0);
  function frame(parent){
    const layers=new Map(),mark=new T.Object3D();
    function add(mat,c){
      if(!layers.has(mat))layers.set(mat,[]);
      mark.updateMatrix();
      layers.get(mat).push([mark.matrix.clone(),c]);
    }
    function box(x,y,z,w,h,d,c,mat=stone){
      mark.position.set(x,y,z);mark.rotation.set(0,0,0);mark.scale.set(w,h,d);
      add(mat,c);
    }
    function bar(a,b,w,c,d=w,mat=stone){
      const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
      mark.position.copy(start.lerp(end,.5));
      mark.scale.set(w,delta.length(),d);
      mark.quaternion.setFromUnitVectors(unit,delta.normalize());
      add(mat,c);
    }
    function pool(x,y,z,w,d,mat){
      const p=new T.Mesh(new T.PlaneGeometry(w,d),mat);
      p.position.set(x,y,z);p.rotation.x=-Math.PI/2;parent.add(p);
    }
    function sign(x,y,z,w,h,top,sub,stripe,angle=0){
      const map=tex(512,128,(ctx,w,h)=>{
        ctx.fillStyle='#eeeae0';ctx.fillRect(0,0,w,h);
        ctx.textAlign='center';ctx.fillStyle='#132e36';ctx.font='bold 54px '+FONT;
        ctx.fillText(top,w/2,61,465);ctx.fillStyle=stripe;ctx.fillRect(0,71,w,14);
        ctx.fillStyle='#29424a';ctx.font='bold 30px '+FONT;ctx.fillText(sub,w/2,118,470);
      });
      const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffefd1});
      panels.push(mat);
      const p=new T.Mesh(new T.PlaneGeometry(w,h),mat);
      p.position.set(x,y,z);p.rotation.y=angle;parent.add(p);
    }
    function finish(){
      for(const [mat,list] of layers){
        const mesh=new T.InstancedMesh(cube,mat,list.length);
        list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
        mesh.frustumCulled=false;mesh.receiveShadow=true;parent.add(mesh);
      }
    }
    return {box,bar,sign,pool,finish};
  }
  function site(name,s,x,range,draw){
    const g=new T.Group();g.name=name;
    const f=frame(g);
    draw(f,g);f.finish();anchored(g,s,x,0,range);
  }
  // The crossing services are scenery. Their clocks depend on elapsed game
  // time, not on frame count or the choice of movie camera.
  function local(g,{name,y,z,metro=false}){
    const car=new T.Group();car.name=name;g.add(car);
    const {box,finish}=frame(car),len=metro?18:20,n=metro?6:10;
    const body=metro?0xb41e28:0xadb4b5,line=metro?0xffe8c9:0xedb421;
    for(let i=0;i<n;i++){
      const x=i*len,side=1.383;
      box(x,1.98,0,len-.37,2.89,2.75,body);
      box(x,3.49,0,len-.48,.16,2.59,metro?0xafb2b0:0x858f96);
      box(x,3.69,0,5,.33,1.78,0x808d8d);
      box(x,.41,0,len-1.57,.38,2.34,0x31414b);
      for(const d of [-1,1]){
        box(x+d*(len/2-2.4),.25,0,2.9,.55,2.6,0x222d32);
        box(x,1.41,d*side,len-.35,metro?.16:.36,.057,line);
        for(let j=0;j<8;j++){
          const a=x+(j-3.5)*(len-.47)/8;
          if(j%2===0)box(a,1.97,d*side,1.46,2.68,.033,metro?0x9e1827:0x939fa3);
          box(a,2.33,d*(side+.025),j%2?1.84:1.14,1.06,.035,0x2b4452,cool);
          box(a,2.33,d*(side+.047),.075,1.11,.04,body);
        }
      }
    }
    for(const end of [-1,1]){
      const x=end<0?-len/2+.15:(n-.5)*len-.15;
      box(x,2.48,0,.11,1.49,2.49,0x18303f);
      box(x+end*.07,1.46,0,.12,.36,2.63,line);
      for(const d of [-1,1])box(x+end*.13,1.09,d*1.02,.09,.18,.32,0xffffff,end<0?warm:beacon);
    }
    finish();car.position.set(0,y,z);
    // Cull the unmodelled ends through the tunnel or station throat. Keep the
    // vertices of each car rigid even while it enters the clipping plane.
    const centre={value:0},span={value:metro?23:46};
    for(const mesh of car.children){
      const original=mesh.material,mat=original.clone();
      mesh.material=mat;
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{centre,span});
        shader.vertexShader='varying float distanceAlong; uniform float centre;\n'+
          shader.vertexShader.replace('#include <project_vertex>',`
            distanceAlong=(instanceMatrix*vec4(transformed,1.)).x+centre;
            #include <project_vertex>
          `);
        shader.fragmentShader='varying float distanceAlong; uniform float span;\n'+
          shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
            #include <clipping_planes_fragment>
            if(abs(distanceAlong)>span)discard;
          `);
      };
      if(original!==stone)motion.push(()=>mat.emissiveIntensity=original.emissiveIntensity);
    }
    motion.push((t)=>{
      if(!g.visible)return;
      const cycle=metro?35:61;
      car.position.x=(metro?74:82)-(t%cycle)*(metro?6.25:6.06);
      centre.value=car.position.x;
      car.visible=car.position.x<68&&car.position.x+n*len>-69;
    });
  }
  if(ROUTE.key==='yamanote'){
    // JB19's two side platforms occupy a different floor from the JY/JK tracks.
    site('akihabara-sobu',1930,0,730,({box,bar,sign,pool},g)=>{
      for(const d of [-1,1]){
        const z=d*7.33;
        box(0,10.37,z,95,.55,4.83,0xaaa99d);
        box(0,10.66,d*5.29,94,.076,.39,0xdfad3a);
        box(0,12.35,d*9.68,94,3.77,.14,0xe0dfd5);
        box(0,12.49,d*9.79,94,1.89,.12,0x405769,cool);
        box(0,11.28,d*9.8,94,.29,.14,0xe8b644);
        box(0,14.87,z,97,.34,6.71,0x535d62);
        box(0,14.59,d*10.47,96,.47,.28,0xd7d6c9);
        box(0,10,d*9.71,94,.78,.35,0x2b554d);
        for(const l of [-1,1])box(0,10.19,d*2.3+l*.53,109,.16,.11,0x404b56);
        for(let x=-46;x<48;x+=3.6){
          box(x,12.59,d*9.88,.145,4.29,.15,0xe5ddd1);
          box(x,10.06,d*9.88,.165,.83,.18,0x507475);
          box(x,14.74,z,.19,.31,6.5,0x6b6962);
          box(x,14.02,d*9.98,2.6,.1,.14,0xfdecce,warm);
          if(x>-13&&x<16)bar([x,9.62,d*5],[x,10.18,d*9.7],.23,0x3d6960);
        }
      }
      // The old roof girders obscure some bays and leave the yellow band visible.
      for(let x=-45;x<49;x+=7.4){
        box(x,9.1,0,.29,.39,19.54,0x304e51);
        box(x+1.6,8.97,4,2.91,.08,.23,0xf6e9c8,warm);
        for(const z of [-2.3,2.3])box(x,10.11,z,.23,.13,3.27,0x3f4444);
      }
      for(const x of [-25,-2,21])sign(x,12.23,10.03,6.32,1.89,'秋葉原','Akihabara   JB 19','#e5b500');
      pool(0,.32,0,12,26,shadow);pool(3,1.51,3,6,16,amber);
      local(g,{name:'sobu-eastbound',y:10.26,z:2.3});
    });
    // Timber sunshades wrap around the upper floor at the Ueno Park gate.
    site('ueno-park',3623,-24,510,({box,bar,pool,sign})=>{
      box(0,3.95,0,11.7,10.2,94.6,0x483f38);
      box(0,6.72,0,12.04,4.28,95.13,0x304351,cool);
      box(0,2.18,0,12.04,4.32,94.6,0x324043);
      box(0,4.43,0,15.1,.49,96.21,0xb0a08c);
      box(0,9.16,0,13.72,.28,95.33,0x565656);
      for(let z=-47;z<=47;z+=1.64){
        for(const d of [-1,1]){
          bar([7.21*d,4.38,z],[8.39*d,9.44,z],.29,0x986a4c,.22);
          bar([8.39*d,9.44,z],[7.65*d,10.09,z],.26,0xb39275);
          bar([7.65*d,10.09,z],[0,10.09,z],.27,0xb39275);
        }
      }
      for(let z=-46;z<=47;z+=6.5){
        box(6.54,2.26,z,.58,4.32,.57,0x443d36);
        box(6.66,4.17,z,.25,.11,5.63,0xfdd9a1,warm);
        box(6.22,8.32,z,.27,.14,5.85,0xfdd9a1,warm);
        pool(8,-.01,z,5,11,amber);
      }
      sign(7.84,4.81,0,9.3,2.32,'上野駅','Ueno   JY 05','#729036',Math.PI/2);
    });
    site('nippori-shimogoinden',5838,0,760,({box,bar,pool})=>{
      // Rust-red lozenge fence and stone lantern piers of the train-view bridge.
      for(const d of [-1,1]){
        box(3,9.18,d*4.8,96,1.32,.68,0x57332b);
        box(3,10.93,d*5.16,96,.13,.17,0x6d4333);
        for(let x=-44;x<50;x+=2){
          for(const k of [-1,1])bar([x,10.3+k*.6,d*5.16],[x+1.97,10.3-k*.6,d*5.16],.09,0x764033);
          box(x,10.29,d*5.16,.1,1.24,.14,0x622b23);
        }
        for(const x of [-39,-15,16,44]){
          box(x,10.12,d*5.16,1.38,2.33,1.28,0x7b7973);
          box(x,11.64,d*5.16,.31,.95,.35,0x59352b);
          box(x,12.3,d*5.16,.68,.67,.68,0xf6e7cc,warm);
          box(x,12.69,d*5.16,.96,.16,.96,0x482924);
          pool(x,9.94,d*4,6,8,amber);
        }
      }
      box(3,9.26,0,96,1.21,9.8,0x77716a);
      for(const x of [-38,-14,16,43])box(x,.35,0,1.97,17.5,7.9,0xa29d91);
    });
  }
  if(ROUTE.key==='chuo'){
    // East of Hijiribashi. The low subway deck and the green steel arch are
    // different structures. The upper pair heads towards Akihabara.
    site('kanda-metro',2262,28,510,({box,bar,pool},g)=>{
      box(0,-5.24,0,49,.85,8.36,0x7f7970);
      for(const d of [-1,1]){
        box(0,-4.96,d*4.1,47,.78,.35,0xbbbbb0);
        box(0,-4.24,d*4.1,47,.066,.092,0x405663);
        for(let x=-23;x<24;x+=2){
          box(x,-4.42,d*4.1,.08,.75,.092,0x444b4b);
          box(x,-4.68,d*1.92,.31,.16,2.45,0x5a4942);
        }
        for(const u of [-.72,.72])box(0,-4.57,d*1.92+u,53,.12,.09,0x434b53);
        const x=d*24;
        // The west portal tucks under the JR deck. Its slab must stay
        // below both track beds rather than covering the running rails.
        box(x,d<0?-.79:-.24,0,11,d<0?.55:1.52,11,0x9d9f94);
        box(x+d*.55,-3.11,0,.26,4.4,9.73,0x17212c);
        for(const z of [-4.84,0,4.84]){
          box(x,-3.22,z,11,5.66,.79,0x6e726e);
          box(x-d*5.57,-1,z,.2,.14,.84,0xf1d19d,warm);
        }
        box(x,-6.37,0,9.9,2.09,10.9,0x737570);
        pool(d*15,-6.4,0,8,12,amber);
      }
      local(g,{name:'marunouchi',y:-4.5,z:1.9,metro:true});
    });
    site('kanda-steel',2144,40,620,({box,bar,pool},g)=>{
      g.rotation.y+=.89;
      const dark=0x266254,green=0x53947a;
      box(0,1.82,0,80,.87,8.51,dark);
      for(let x=-38;x<=38;x+=10){
        box(x,9.73,0,.17,.22,11,0x54716a);
        for(const d of [-1,1]){
          box(x,5.98,d*4.89,.22,7.58,.22,0x4c6661);
          box(x,8.8,d*2.23,.1,1.82,.1,0x506258);
        }
      }
      for(const d of [-1,1]){
        const z=d*4.19;
        const arch=x=>[x,2.5+11.22*(1-(x/31)**2),z];
        for(let x=-30;x<30;x+=2){
          bar(arch(x),arch(x+2),.82,green,.65,steel);
          bar([x,2.31,z],arch(x),.19,dark,.18,steel);
          if(x%4===0){
            bar(arch(x),[x,arch(x)[1],0],.21,green);
            box(x,1.97,z,.22,1.63,.65,0x86ac88);
          }
        }
        for(const u of [-.53,.53])box(0,2.41,d*2.23+u,70,.14,.13,0x40443e);
        box(d*29,-3.12,0,3.8,10.22,10.68,0x746d61);
        box(d*29,.85,0,4.75,.94,11.39,0xb4af9f);
        box(0,1.52,z,63,.16,.53,0x426557);
        for(let x=-25;x<26;x+=10){
          box(x,2.69,z,.48,.14,.15,0xfff2b3,warm);
          pool(x,-6.43,z,9,22,amber);
        }
      }
    });
    // Setbacks and a separate lantern give the Yoyogi clock tower its profile.
    site('yoyogi-tower',9675,102,1580,({box,bar})=>{
      const cladding=0xb2a49a;
      box(0,58,0,39.8,135,41,cladding);
      for(const side of [-1,1]){
        for(let x=-18;x<19;x+=3){
          box(x,59,side*20.61,1.78,131,.29,0x6f7173);
          box(side*20.03,59,x,.52,131,1.89,0x716f69);
          for(let y=12;y<=115;y+=4){
            if(rnd(y+x*27)>.76)box(x,y,20.89,1.58,1.49,.17,0xcfbf91,warm);
          }
        }
        for(const x of [-17,-12,12,17]){
          box(x,60,side*20.8,1.33,141,1.59,0xbeafa2);
          box(side*20.51,60,x,1.53,141,1.68,0xc7b5a4);
        }
      }
      for(const [y,w,h] of [[138,31,30],[161,21,17],[177,13,16],[190,7,10]]){
        box(0,y,0,w,h,w,cladding);
        for(const d of [-1,1]){
          box(d*(w/2-.5),y,0,1.72,h+.9,w+1,0x8d837a);
          for(const k of [-1,1]){
            box(d*(w*.5-2),y,k*w/2,.78,h,.52,0xc3b5aa,cool);
          }
        }
      }
      box(0,206,0,1.46,25,1.46,0xab7362);
      for(const y of [201,212,218])box(0,y,0,1.83,.91,1.83,0xd44939,beacon);
      // The clock faces Shinjuku, on the north side.
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        bar([7*Math.sin(a),141+7*Math.cos(a),-16],[8*Math.sin(a),141+8*Math.cos(a),-16],.68,0xd8d4c4,.42,warm);
      }
      bar([0,141,-16],[-5.23,144,-16],.54,0x433c35);
      bar([0,141,-16],[4.03,137,-16],.54,0x433c35);
    });
  }
  if(KY){
    // The through arch occupies only the navigation opening. Keep the
    // intermediate cross ties above the wire portals and repeat the
    // triangular web below deck on each side of that opening.
    site('arakawa-langer',960,LOOP_LAT*.5,1100,({box,bar})=>{
      const pale=0xbacdd6,shade=0x576f7f;
      for(const d of [-1,1]){
        const x=d*5.37;
        const arch=z=>[x,23.6*(1-(z/64)**2)-.35,z];
        box(x,-.74,0,1.07,2.83,128.6,pale);
        box(x,-1.97,0,1.28,.31,128.8,shade);
        for(let z=-64;z<64;z+=4){
          bar(arch(z),arch(z+4),1.31,pale,1.28,cool);
          if(z%8===0&&Math.abs(z)<64){
            bar([x,.13,z],arch(z),.41,shade,.35);
            if(Math.abs(z)<=48){
              box(0,arch(z)[1],z,10.85,.39,.48,shade);
              if(z<48)bar(arch(z),[-x,arch(z+8)[1],z+8],.19,0x7c92a2);
            }
          }
        }
        for(const dir of [-1,1]){
          for(let z=64;z<212;z+=8){
            const level=-(4.5+2.45*Math.cos((z-64)*Math.PI/32));
            box(x,level,dir*(z+4),.63,.58,8.26,shade);
            for(const k of [0,8])bar([x,-1.53,dir*(z+k)],[x,level,dir*(z+4)],.38,pale);
          }
        }
      }
    });
    // Maihama's pedestrian terrace meets a glazed barrel vault on green and
    // cream ribs. A separate straddle-beam guideway spans the south forecourt.
    site('maihama-gateway',2875,0,740,({box,bar,pool,sign},g)=>{
      const green=0x277578,cream=0xebe1bf;
      box(52,-4.76,0,72,1.53,162,0xac9784);
      for(const x of [22,76])for(let z=-70;z<80;z+=15)box(x,-8,z,1.25,8,1.26,0x857966);
      for(const z of [-42,42]){
        box(80,1.53,z,29,11.23,58,cream);
        box(66,2.26,z,.56,5.1,57,0x344957,cool);
        box(65.71,5.89,z,1.52,.63,58,0xf7edd2);
        for(let u=-27;u<28;u+=4.5)box(65.5,1.2,z+u,.87,9.2,.48,0xbba588);
      }
      for(let z=-42;z<=42;z+=12){
        for(const d of [-1,1]){
          const x=23+d*6.9;
          box(x,-1.53,z,.47,4.91,.47,green);
          box(x,.11,z,1.23,.46,1.23,cream);
          box(x,.77,z,.43,.29,12.01,0xb99d67);
          box(x,.34,z,.31,.19,10.42,0xfbcb7e,warm);
          pool(x,-3.96,z,9,14,amber);
        }
        const pt=a=>[23+7*Math.cos(a),0.72+2.39*Math.sin(a),z];
        for(let i=0;i<16;i++){
          const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
          if(z<42){
            bar([...pt(a).slice(0,2),z+6],[...pt(b).slice(0,2),z+6],.22,i>=5&&i<11?0x89bbb5:0x498e86,12.03);
            const [x,y]=pt(a);
            box(x,y+.12,z+6,.065,.065,12,0x307773);
            for(const offset of [3,6,9])bar([...pt(a).slice(0,2),z+offset],[...pt(b).slice(0,2),z+offset],.28,green,.09);
          }
          bar(pt(a),pt(b),.36,cream,.43);
        }
      }
      for(const d of [-1,1]){
        box(48,3.19,d*142,10.41,12,42,0xb19f83);
        box(48,-7.12,d*142,10,10.16,42,0x998677);
        box(48,7.77,d*142,10.85,.66,42.21,green);
        for(let y=-5;y<=6;y+=4){
          box(42.72,y,d*142,.16,2.35,40,0x385665,cool);
          for(let i=-18;i<=18;i+=3)box(42.45,y,d*142+i,.48,2.35,.18,cream);
        }
        box(48,8.83,d*142,11.52,1.14,43,0xf9f1d0);
        box(48,4.14,d*120.9,5.9,6.71,.41,0x23303f);
      }
      for(const z of [-65,-36,-29,30,37,63]){
        const x=37+3*Math.sin(z),h=6+Math.sin(x);
        box(x,-3.59,z,3.57,.83,3.57,cream);
        box(x,h/2-4,z,.5,h,.47,0x725542);
        for(let i=0;i<11;i++){
          const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a);
          const peak=[x+1.65*dx,h-3.3+i%3*.33,z+1.65*dz];
          bar([x,h-4,z],peak,.43,0x598443,.72);
          bar(peak,[x+3.15*dx,h-4.52+i%3*.68,z+3.15*dz],.47,0x296344,.87);
        }
        pool(x,-3.96,z,8.4,10,shadow);
      }
      for(const z of [-70,70])for(const x of [35,45,55]){
        box(x,-.56,z,.22,6.8,.22,green);
        for(const d of [-1,1]){
          box(x+d*.64,2.73,z,.87,.89,.87,0xfff4d6,warm);
          box(x+d*.34,2.32,z,.9,.12,.12,green);
        }
        pool(x,-3.96,z,12,13,amber);
      }
      sign(65.51,2.32,0,17,3.91,'舞浜','MAIHAMA','#24877e',-Math.PI*.5);
      box(67,1.3,0,2.9,10.41,27.19,cream);
      box(48,3.19,0,1.43,1.34,325,0xa3a296);
      box(47.24,3.12,0,.29,.84,324,0x518381);
      for(let z=-157.5;z<162;z+=15){
        const h=Math.abs(z)>81?-12:-4;
        box(48,h*.5,z,2.36,-h+5.21,2.14,green);
        box(48,2.03,z,2.86,.62,3.31,cream);
        for(const k of [-1,1])bar([48,1,z],[48,2.61,z+5*k],.39,green,.57);
        pool(48,h+.1,z,12,9,shadow);
      }
      // Unbranded six-car beam train with the turquoise belt and oval windows.
      const shuttle=new T.Group();shuttle.name='gateway-monorail';g.add(shuttle);
      const car=frame(shuttle),ports=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,24),cool,60);
      const mark=new T.Object3D();
      let count=0;
      for(let i=0;i<6;i++){
        const z=i*13.9-34.75,band=0x2b9eab;
        car.box(0,.44,z,2.85,1.6,13.57,0xcecdbc);
        car.box(0,1.25,z,3.1,.42,13.63,band);
        car.box(0,2.42,z,2.99,1.98,13.57,0xece7d4);
        car.box(0,3.45,z,2.47,.34,13.48,0xdbddcf);
        for(const d of [-1,1]){
          car.box(d*1.57,1.51,z,.033,.064,13.55,0x356c86);
          car.box(d*1.51,.28,z,.044,.058,13.46,0x7e9292);
          for(const end of [-1,1]){
            for(const edge of [-1,0,1])car.box(d*1.52,1.98,z+end*4.93+edge*.81,.03,2.53,.028,0x9c9e95);
          }
          for(let j=-2;j<=2;j++){
            mark.position.set(d*1.527,2.36,z+j*2.44);
            mark.rotation.z=Math.PI/2;
            mark.scale.set(.64,.074,.59);
            mark.updateMatrix();ports.setMatrixAt(count,mark.matrix);
            ports.setColorAt(count++,new T.Color(0x203947));
          }
        }
      }
      for(const d of [-1,1]){
        car.box(0,2.31,d*41.63,2.83,1.66,.82,0x233d4b);
        car.box(0,1.54,d*42.27,2.85,.7,1.28,0x3fabae);
        car.box(0,.92,d*42.34,2.69,.65,1.57,0xdce5d7);
        for(const k of [-1,1])car.box(k*.9,1.11,d*43.13,.39,.15,.08,0xffedc7,d>0?warm:beacon);
      }
      ports.frustumCulled=false;shuttle.add(ports);
      car.finish();
      motion.push(t=>{
        if(!g.visible)return;
        // Depart once per circuit. Reset only after clearing the end portal.
        const progress=((t+18)%76)/76;
        shuttle.position.set(48,3.85,177*(progress*2-1));
        shuttle.visible=Math.abs(shuttle.position.z)<165;
      });
    });
  }
  return (s,t)=>{
    const v=Math.max(uniforms.dark.value,uniforms.evening.value*.68);
    steel.emissiveIntensity=v*.52;
    warm.emissiveIntensity=v*.74;
    cool.emissiveIntensity=v*.25;
    beacon.emissiveIntensity=.62+v*.37;
    for(const mat of panels)mat.emissiveIntensity=v*.72;
    for(const mat of glows)mat.opacity=v*.75;
    for(const animate of motion)animate(t);
  };
}
