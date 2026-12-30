'use strict';
// Existing East Rift Valley line. The second track still being built
// across Mugua Creek is not an operating running road. Lengths of the
// station throats are fitted to the stop marks and the playable crossings.
// https://www.rb.gov.tw/zh-TW/main_28/main_28/20250505_152320/20251104_133945/20250505_152601/
// © OpenStreetMap contributors, individual station track layouts
// https://www.openstreetmap.org/#map=16/23.99265/121.60131
// https://www.openstreetmap.org/#map=17/23.96823/121.58266
// https://www.openstreetmap.org/#map=17/23.90769/121.52950
// https://www.openstreetmap.org/#map=17/23.88279/121.52045
// https://www.openstreetmap.org/#map=17/23.86901/121.51064
// https://www.openstreetmap.org/#map=17/23.84842/121.49618

// Each successive road branches from the preceding one. Keep the axes
// for the trains, ballast, bridge deck and landscape clearances identical.
const valleyRoads=(()=>{
  const main=()=>0,paths=[];
  function road(a,b,x,rise,fall,base=main,wired=true,axis=null){
    const line=axis||(s=>base(s)+x*smooth(a,a+rise,s)*(1-smooth(b-fall,b,s)));
    paths.push({a,b,rise,fall,base,wired,line});
    return line;
  }
  function ladder(base,n,side,a,b,step,wired=0){
    for(let i=0;i<n;i++)base=road(a+i*step,b-i*step,side*4.48,step,step,base,i<wired);
    return base;
  }
  // Hualien shares the islands, ladders and west fan of the North-Link
  // arrival, 21.7 km upstream in the other course. Keep the same centres
  // across the station hall, then merge to single track beyond the yard.
  const hualien=road(-720,962,0,0,66,main,true,s=>4.2*(1-smooth(896,962,s)));
  const east=road(-698,448,-11.2,132,166);
  const through=road(-1201,895,4.48,53,64,hualien);
  const twoA=road(-1144,829,4.48,55,56,through);
  const twoB=road(-1085,770,11.2,126,132,twoA);
  const threeA=road(-955,636,4.48,52,56,twoB);
  const threeB=road(-898,578,11.2,130,130,threeA);
  const west=ladder(threeB,8,1,-762,446,48,1);

  // Ji'an. Island between the two roads on the town side. The freight
  // ladder is east of it and the passing road lies on the mountain side.
  const jian=road(2952,3860,6.2,116,120);
  const island=road(2928,3912,-11.2,157,144);
  const freight=ladder(island,3,-1,3088,3764,54);

  // Zhixue. The short outer island is offset south on the west side.
  // https://jp-shitman.blogspot.com/2013/07/blog-post_16.html
  const zhixue=road(11953,12802,10.8,154,142);
  const outer=road(12114,12654,6.8,103,106,zhixue);
  const siding=road(12052,12707,-4.48,78,80,main,false);

  // The second running line starts on the north approach to Shoufeng.
  // South of the viaduct the two alignments diverge briefly, then close
  // up at the opposed side platforms of Fengtian.
  const north=road(16630,20900,0,85,0,main,true,s=>4.2*smooth(16630,16715,s)+
    6.1*smooth(17775,18865,s)*(1-smooth(18865,19530,s)));
  const sea=road(16654,17416,-11.2,145,155);
  const hill=road(16716,17432,11.2,152,151,north);
  return {paths,hualien,east,west,jian,freight,zhixue,outer,siding,north,sea,hill};
})();
function valleySecond(s){
  if(s<962)return valleyRoads.hualien(s);
  if(s>2952&&s<3860)return valleyRoads.jian(s);
  if(s>11953&&s<12802)return valleyRoads.zhixue(s);
  return s>16630?valleyRoads.north(s):0;
}
function valleyLeftRail(s){
  if(s<448)return valleyRoads.east(s);
  if(s>2928&&s<3912)return valleyRoads.freight(s);
  if(s>12052&&s<12707)return valleyRoads.siding(s);
  return s>16654&&s<17416?valleyRoads.sea(s):0;
}
function valleyRightRail(s){
  if(s<962)return valleyRoads.west(s);
  if(s>11953&&s<12802)return valleyRoads.outer(s);
  return s>16630?valleyRoads.hill(s):valleySecond(s);
}
function valleyTrack(api,loop){
  // Grade the inter-track surface with the individual switches. Texture
  // coordinates follow metres along/across the line, not the moving edge.
  const ballast=api.M.ballast.clone();
  ballast.color=api.M.ballast.color;
  ballast.userData.trackUV=true;
  for(const [a,b] of [[PMIN+36,974],[2893,3960],[11912,12846]]){
    yilanStrip(api,a,b,5,s=>{
      const x=valleyLeftRail(s),y=valleyRightRail(s);
      return [[x-3.6,-.12],[x-2.5,.08],[x,.12],[y+1.74,.12],[y+2.5,.08],[y+3.6,-.12]];
    },ballast);
  }

  for(const p of valleyRoads.paths){
    const a=Math.max(PMIN+36,p.a),b=Math.min(PMAX-36,p.b);
    if(b>a)loop(a,b,0,a===p.a?p.rise:0,b===p.b?p.fall:0,p.base,p.wired,p.line);
  }
}
// Siding references: the open aggregate cars at Ji'an and a yellow
// maintenance railcar with folding crane at Zhixue. Illustrative stabling.
// https://jp-shitman.blogspot.com/2013/07/blog-post_17.html
// https://jp-shitman.blogspot.com/2013/07/blog-post_16.html
function valleyYards({lot,rake,serviceWalk,ribbon,shade}){
  serviceWalk(-430,40,51.24);
  rake(-344,53.48,12,true);
  rake(-200,66.92,10,false,true);
  serviceWalk(3254,3568,-22.4);
  rake(3188,-15.68,11,false,true);
  rake(3396,-20.16,12,false,true);
  const s=12217,x=-4.48;
  ribbon(s-6.7,s+6.7,3,[[x-1.94,RT+.01],[x+1.94,RT+.01]],
    shade,{u:1/3.88,v:0,receive:false});
  zhixueMotorcar(lot(s,x));
  zhixueDepot(lot(s,-15));
}
function valleyMast(s){
  // Leave room for the signal posts, the station countdown and crossing gates.
  for(const m of [3910,17760,19145])if(Math.abs(m-s)<5)return m+6;
  if(s>19765&&s<19812)return s<19790?19760:19816;
  const c=CROSSINGS.find(m=>Math.abs(s-m)<10);
  return c===undefined?s:c+(s<c?-10:10);
}
function valleySupport({s,f,wires,roads,arm,portal,suspend}){
  // The concourse and the elevated station canopy take the contact
  // suspension directly. Avoid driving lattice girders through the roofs.
  if(s>-243&&s<-193||s>17025&&s<17145){
    for(const x of wires){
      suspend(f,x);
      f(0,x,7.96,.094,.094,1.35,0x52636a);
    }
    return;
  }
  // Fengtian uses gantries across both side platforms, with the
  // western columns clear of the hall and the open waiting room.
  // https://jp-shitman.blogspot.com/2013/07/blog-post_7.html
  if(s>19620&&s<19960){
    portal(f,wires,roads,s,[-7.5,11.7]);
  }else if(s>3095&&s<3440){
    // Ji'an shares a post between the through road and the west road.
    // This keeps the supports outside the new roof of platform one.
    portal(f,wires.filter(x=>x<=0),roads,s,[null,3.1]);
    arm(f,6.2,-1,0,3.1,false);
  }else if(roads.length>2||roads.length===2&&roads[1]<3.9){
    portal(f,wires,roads,s);
  }else if(roads.length===2){
    arm(f,0,-1);
    arm(f,roads[1],1);
  }else{
    // The single side platform at Pinghe is on the west.
    arm(f,0,s>15175&&s<15365?-1:1);
  }
}

// Works car on the eastern siding. The crane folds over the drop-side
// bed and the cab sits between a short bonnet and a longer engine cover.
// https://blair-train.blogspot.com/2023/06/rc23.html
function zhixueMotorcar(f){
  const black=0x242828,dark=0x42484a,yellow=0xe4a825,gold=0xc38619;
  const red=0xb82920,cream=0xeae1be,steel=0x868e88,glass=0x263b45;
  f(0,0,1.33,13.26,2.44,.39,black);
  f(0,0,1.55,13.35,2.63,.14,dark);
  f(-3.15,0,2.81,2.84,2.51,2.4,yellow);
  f(-3.15,0,4.06,3.04,2.71,.14,yellow);
  f(-3.29,0,4.15,1.26,1.17,.082,cream);
  for(const d of [-1,1]){
    const bogie=d*4.63;
    f(bogie,0,1.17,2.63,1.31,.46,dark);
    f(0,d*.91,1.06,3.07,.48,.63,dark);
    for(const side of [-1,1]){
      for(const t of [-1,1]){
        const z=bogie+t*.84;
        f(z,side*.536,RT+.374,.806,.806,.134,black,'round',Math.PI/2);
        f(z,side*.79,RT+.374,.293,.293,.39,dark,'round',Math.PI/2);
      }
      f(bogie,side*.91,1.09,2.1,.146,.19,black);
      f(bogie,side*.87,1.05,.54,.18,.34,dark);
    }
    // Twin beams and warning chevrons on each buffer plank.
    f(d*6.82,0,1.29,.57,.32,.25,black);
    f(d*6.68,0,1.27,.105,2.61,.78,yellow);
    for(const k of [-1,1]){
      f(d*6.76,.84*k,1.28,.073,.56,.24,cream);
      f(d*6.827,.94*k,1.28,.106,.15,.067,red,'round',0,Math.PI/2);
      f(d*6.827,.74*k,1.28,.12,.14,.066,steel,'round',0,Math.PI/2);
      for(let i=0;i<3;i++)f(d*6.743,k*(.23+.398*i),1.27,.031,.155,.855,black,'box',k*.52);
    }
    // Cab door step, sliding side windows, rubber surrounds and handles.
    f(-3.69,d*1.257,2.83,.89,.067,2.17,gold);
    f(-3.69,d*1.292,2.83,.811,.026,2.1,yellow);
    f(-3.69,d*1.298,3.36,.55,.038,.87,black);
    f(-3.69,d*1.323,3.36,.474,.036,.777,glass);
    f(-3.69,d*1.354,1.93,.86,.246,.11,dark);
    f(-2.45,d*1.271,3.39,1.12,.075,.91,black);
    f(-2.45,d*1.312,3.39,1.008,.04,.823,glass);
    f(-2.46,d*1.289,2.79,.96,.064,.091,cream);
    for(const z of [-4.18,-3.19])f(z,d*1.36,2.66,.037,.044,.88,steel);
    for(const z of [-4.584,-1.713]){
      const e=Math.sign(z+3);
      f(z,d*.593,3.4,.057,1.043,.843,dark);
      f(z+e*.037,d*.593,3.4,.04,.938,.742,glass);
      f.bar([z+e*.062,d*.76,3.04],[z+e*.071,d*.44,3.47],.033,black);
      f(z,d*.31,3.97,.267,.295,.293,gold,'round',0,Math.PI/2);
      f(z+e*.14,d*.31,3.97,.19,.19,.048,cream,'round',0,Math.PI/2);
    }
    f(-4.17,d*.71,4.25,.34,.35,.25,gold);
    f(-4.17,d*.71,4.29,.39,.29,.13,red);
    // Slatted engine covers and narrow runners with three-bar railings.
    for(const [z,len] of [[-5.29,1.46],[.05,3.58]]){
      f(z,d*.832,2.19,len-.22,.086,.89,gold);
      for(let i=0;i<8;i++)f(z,d*.892,1.92+i*.082,len-.25,.066,.048,yellow);
      for(let i=-1;i<=1;i++)f(z+.28*i*len,d*.916,2.19,.065,.09,.86,yellow);
      for(let i=0;i<=3;i++)f(z+len*(i/3-.5),d*1.234,2.15,.048,.048,1.09,yellow);
      for(let i=0;i<3;i++)f(z,d*1.234,2.02+i*.331,len,.042,.042,yellow);
    }
    f(3.67,d*1.26,2.03,3.57,.082,.74,gold);
    for(let i=0;i<=6;i++)f(1.91+i*.589,d*1.302,2.03,.072,.068,.764,yellow);
    for(let i=-1;i<=1;i++)f(3.67,d*1.329,2.03+.345*i,3.59,.064,.075,yellow);
    f(6.09,d*1.24,1.64,.287,.157,1.43,red);
    f(6.09,d*1.24,.91,.32,.244,.104,dark);
  }
  for(const [z,len] of [[-5.29,1.46],[.05,3.58]]){
    f(z,0,2.245,len,1.68,1.26,yellow);
    f(z,0,2.876,len+.072,1.79,.089,yellow);
  }
  f(-6.023,0,2.2,.061,1.33,.878,dark);
  for(let k=0;k<9;k++)f(-6.076,0,1.84+k*.09,.052,1.356,.041,steel);
  f(-6.54,0,2.12,.06,2.45,.067,yellow);
  for(const x of [-1.2,-.28,.28,1.2])f(-6.54,x,1.98,.055,.055,.77,yellow);
  // Stowed red hydraulic jib, cylinder, hoist rope and support cradle.
  f(5.96,0,1.99,.88,2.13,.74,red);
  f(5.96,0,2.68,.63,.66,.77,red,'round');
  f.bar([5.96,0,2.71],[5.86,0,3.74],.38,red);
  f.bar([5.86,0,3.74],[5.33,0,4.21],.39,red);
  f.bar([5.34,0,4.21],[1.52,0,4.04],.363,red);
  f.bar([5.74,.26,2.93],[4.78,.26,4.07],.15,dark);
  f.bar([5.74,.26,2.93],[5.18,.26,3.59],.185,red);
  f.bar([1.52,0,4.02],[1.41,0,3.66],.27,red);
  f(2.21,0,2.79,.14,.14,2.31,yellow);
  f(2.21,0,3.954,.25,.66,.085,gold);
  f(1.42,0,3.39,.034,.034,.606,black);
  f(1.42,0,3.13,.142,.212,.202,red);
  for(const side of [-1,1])f(3.94,side*.191,4.14,1.32,.029,.13,0x335b85,'box',0,.044);
}

// The low concrete service wing north of the station stands just
// behind the works car, with a flat parapet and deep window reveals.
function zhixueDepot(f){
  const wall=0xaaa899,facia=0x878677,beam=0x929083,sill=0xc2bfae;
  const glass=0x435354,metal=0x5e6462,frame=0x676659;
  f(0,0,.01,34,13.84,.31,0x87867a);
  f(0,0,3.56,28,8.58,6.93,wall);
  f(-2,.76,7.83,6.18,3.3,1.97,wall);
  f(-2,.76,8.84,6.7,3.81,.17,beam);
  for(const d of [-1,1]){
    f(0,d*4.32,7.28,28.9,.24,.59,facia);
    f(d*14.32,0,7.28,.24,8.9,.59,facia);
    f(d*14.03,0,4.47,.101,.18,6.12,metal);
    f(d*14.09,-2.17,5.43,.15,1.61,1.26,glass);
    f(d*14.09,1,1.33,.15,2.15,2.4,metal);
    for(let i=0;i<4;i++)f(d*14.19,.36+i*.39,1.33,.057,.05,2.3,frame);
  }
  for(const y of [3.57,6.95])f(0,-4.57,y,29.41,1.26,.28,facia);
  for(let i=0;i<=8;i++){
    const z=(i-4)*3.45;
    f(z,-4.55,3.54,.27,.67,6.97,beam);
    if(i===8)break;
    for(const y of [1.88,5.28]){
      if(i===4&&y<3){
        f(z+1.72,-4.36,1.44,2.56,.23,2.52,metal);
        for(let j=0;j<7;j++)f(z+1.72,-4.49,.41+j*.31,2.56,.052,.055,frame);
        continue;
      }
      f(z+1.72,-4.35,y,2.35,.29,1.41,frame);
      f(z+1.72,-4.522,y,2.16,.069,1.24,glass);
      f(z+1.72,-4.58,y-.77,2.52,.68,.135,sill);
      for(const k of [-1,1])f(z+1.72+k*.352,-4.58,y,.069,.082,1.26,metal);
    }
    if(i%3===1)f(z+1.72,-4.94,.57,2.54,1.23,1.09,0x507340,'crown');
  }
}
