/* Standalone display vehicles. Keep simulator state out of the visitor's page. */
'use strict';
(() => {
  // Same seeded skyline as the game, without starting its simulation clock.
  function skyline(i){
    let x=Math.imul((i|0)^0x9e3779b9,0x85ebca6b);
    x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16;
    return (x>>>0)/4294967296;
  }

  // This is the normally hidden, coupled end. Keep it recessed inside the
  // bellows. A separate cab is already present on the double-ended E200.
  function gangway(T,tex,vehicle,key,bullet){
    const power=key==='ppush';
    const door=bullet?{y:1.99,z:vehicle.userData.center+.125,width:1.46,height:2.34}:
      power?{y:2.33,z:vehicle.userData.center-.26,width:1.19,height:2.27}:
      vehicle.userData.gangway;
    if(!door)return;
    const map=tex(144,240,x=>{
      function panel(color,a,b,w,h,r=0){
        x.fillStyle=color;x.beginPath();x.roundRect(a,b,w,h,r);x.fill();
      }
      const metal=x.createLinearGradient(0,0,144,0);
      ['#505d62','#b4bec1','#737f83','#a5acaa','#434e54'].forEach((c,i)=>metal.addColorStop(i/4,c));
      panel('#161f24',0,0,144,240);
      panel(metal,9,4,126,232,9);
      panel('#10191e',13,9,118,222,7);
      panel('#475359',19,13,106,213,5);
      panel(metal,25,18,94,207,4);
      panel('#273239',36,36,72,86,8);
      panel('#151f25',39,39,66,80,6);
      panel('#2a414c',42,41,60,46,3);
      panel('#6f8488',42,92,60,2);
      panel('#192126',95,128,16,25,3);
      panel('#d0d6d6',100,132,6,18,2);
      for(const a of [10,130])for(let b=24;b<220;b+=26)panel('#242c31',a,b,4,4,2);
      for(const a of [20,123])panel('#5b666a',a,13,1,210);
      for(let b=229;b<240;b+=3)panel('#929d9e',18,b,108,1);
    });
    const plate=new T.Mesh(new T.PlaneGeometry(door.width,door.height),
      new T.MeshStandardMaterial({map,metalness:.23,roughness:.51}));
    plate.name='gangway';
    plate.position.set(0,door.y,door.z+.005);
    vehicle.add(plate);
  }

  window.buildModelCar=async function(row){
    const T=window.THREE;
    const {key,line:route,cars,length,gauge,dest,accent}=row;
    const bullet=key==='t700'||key==='n700st'||key==='n700s';
    function tex(w,h,paint){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      paint(canvas.getContext('2d'),w,h);
      const texture=new T.CanvasTexture(canvas);
      texture.encoding=T.sRGBEncoding;
      texture.anisotropy=4;
      return texture;
    }
    const windows=trainWindowLighting(tex),emuLights=[];
    const options={T,tex,rail:0,windows,emuLights,firstOnly:true};
    let vehicle;
    if(bullet){
      const {highSpeedTrain}=await import('./n700st.js?v=2026123006');
      [vehicle]=highSpeedTrain(options,key).consist();
    }else{
      const line={
        key:route,cars,trainLen:length,gauge,color:accent,dest:{name:dest},
        tokyoJR:route==='yamanote'||route==='chuo',
        electric:key!=='dr1000'&&route!=='alishan',
        thirdRail:key.startsWith('c3')||route==='airport',
        metro:key==='c371'?'o':key==='c381'?'r':undefined,
      };
      const stock={key,cars,length};
      const dimensions=pictureTrainDimensions(line,stock);
      [vehicle]=buildPictureTrain({...options,line,random:skyline,service:key==='kk2100'?'快特':undefined},
        stock,dimensions,dest);
    }
    gangway(T,tex,vehicle,key,bullet);
    const car=new T.Group(),lamps=new Set(),projectors=new Set();
    car.name=key;
    vehicle.visible=true;
    vehicle.traverse(mesh=>{
      if(!mesh.isMesh||mesh.name==='lens-scatter')return;
      mesh.castShadow=mesh.receiveShadow=true;
      const m=mesh.material;
      if(m.emissiveMap&&m.emissiveMap.image.height!==120)lamps.add(m);
      if(bullet&&m.isMeshBasicMaterial&&m.map?.image.width===384)projectors.add(m);
    });
    // The EMU800 swaps two light maps. The viewer disposes active maps on
    // vehicle change, so release the inactive map along with the material.
    if(emuLights.length){
      const face=vehicle.getObjectByName('EMU800-front').material;
      const day=face.emissiveMap;
      emuLights[0](true);
      const night=face.emissiveMap;
      face.addEventListener('dispose',()=>(face.emissiveMap===day?night:day).dispose());
    }
    function lights(n){
      n=T.MathUtils.clamp(n,0,1);
      windows.update(1.16*n,route.startsWith('metro-')||route==='keikyu'||route==='chuo'||route==='yamanote'||route==='keiyo');
      for(const toggle of emuLights)toggle(n>=.5);
      for(const mat of lamps)mat.emissiveIntensity=.86+.53*n;
      for(const mat of projectors)mat.color.setScalar(.84+.44*n);
    }
    lights(0);
    // Include articulated bogies and projecting couplers in the turntable
    // envelope. The outer group's origin is the rotation pivot at rail level.
    const box=new T.Box3().setFromObject(vehicle,true);
    vehicle.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);
    car.add(vehicle);
    car.updateMatrixWorld(true);
    return {car,lights};
  };
})();
