// Walkable station, metres in the same frame as stepStation() in walk.mjs.
// Every surface is owned by the scene, including the shared station atlas.
import * as T from 'three';
import {createKit,seeded,texture,text,pi,ink,teal,brass,cream,amber,red,steel,wood,sandal} from './village-kit.mjs?v=2027010112';
import {landscape} from './village-valley.mjs?v=2027010112';
import {villageMaterials} from './village-surface.mjs?v=2027010112';
import {localTrain} from './village-train.mjs?v=2027010112';

function stationLabels({label},north){
  const name=north?'池上':'關山',roman=north?'Chishang':'Guanshan';
  const theme=north?'#007567':'#27628a';
  const board=label('station',(c,w,h)=>{
    const enamel=c.createLinearGradient(0,0,0,h);
    enamel.addColorStop(0,'#b9c2b9');enamel.addColorStop(.19,'#eef0e2');
    enamel.addColorStop(.57,'#fffef2');enamel.addColorStop(1,'#dedcca');
    c.fillStyle=enamel;c.fillRect(0,0,w,h);
    c.fillStyle=theme;c.fillRect(0,0,w,16);c.fillRect(0,h-83,w,83);
    const dark='#173041';
    text(c,name[0]+'  '+name[1],w/2,104,155,dark);
    text(c,roman,w/2,214,61,theme);
    text(c,north?'← 富里':'← 海端',170,303,49);
    text(c,north?'海端 →':'瑞和 →',w-170,303,49);
    text(c,north?'6070':'6050',w/2,305,49,'#ffe28f');
    for(const s of [-1,1]){
      const x=w/2+s*364;
      c.strokeStyle=theme;c.lineWidth=9;
      c.beginPath();c.arc(x,125,68,0,pi*2);c.stroke();
      c.fillStyle='#ec9a38';c.beginPath();c.arc(x+20,99,26,0,2*pi);c.fill();
      c.fillStyle=theme;c.beginPath();c.moveTo(x-56,136);c.lineTo(x-16,93);
      c.lineTo(x+11,128);c.lineTo(x+29,112);c.lineTo(x+58,137);c.closePath();c.fill();
      for(let i=0;i<3;i++)c.fillRect(x-38+i*6,145+i*12,76-i*12,6);
    }
    for(const x of [17,w-17])for(const y of [31,h-28]){
      c.fillStyle='#102c35';c.beginPath();c.arc(x,y,6,0,pi*2);c.fill();
      c.fillStyle='#aab8bc';c.beginPath();c.arc(x,y-1,4,0,pi*2);c.fill();
      c.fillStyle='#fff';c.fillRect(x-3,y-3,6,2);
    }
    const shine=c.createLinearGradient(0,0,w,h);
    shine.addColorStop(0,'#ffffff16');shine.addColorStop(.389,'#ffffff04');
    shine.addColorStop(.391,'#ffffff2b');shine.addColorStop(.58,'#ffffff01');
    shine.addColorStop(.71,'#ffffff03');shine.addColorStop(.718,'#1832400c');shine.addColorStop(1,'#17344219');
    c.fillStyle=shine;c.fillRect(0,0,w,h);
    c.strokeStyle='#263e405c';c.lineWidth=9;c.strokeRect(0,0,w,h);
  },1008,344);
  const local=label('local',(c,w,h)=>{
    c.fillStyle=theme;c.fillRect(0,0,w,h);
    text(c,'1   '+name+'站',w/2,h*.55,89,'#fff7d9');
  });
  const clock=label('time',(c,w,h)=>{
    c.translate(w/2,h/2);
    c.fillStyle='#ffefd0';c.beginPath();c.arc(0,0,w*.49,0,pi*2);c.fill();
    for(let j=0;j<60;j++){
      c.rotate(pi/30);c.fillStyle='#184557';const l=j%5?6:17;
      c.fillRect(-l*.23,94,l*.46,l);
    }
    c.rotate(-.87);c.fillRect(-7,-66,14,87);c.rotate(2.02);c.fillRect(-5,-88,10,101);
    c.fillStyle='#de5b27';c.beginPath();c.arc(0,0,10,0,pi*2);c.fill();
  },248,248);
  return {board,local,clock};
}

function paving(parent,b,art){
  const {box}=b;
  const rnd=seeded(2341);
  function sheet(map){
    const points=[],uv=[];
    return {
      add(x,z,w,d,h=.001,repeatX=w/5.4,repeatY=d/5.4){
        for(const [i,j] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
          const a=x+(i-.5)*w,t=z+(j-.5)*d;
          points.push(a,h,t);uv.push(repeatX<0?1-i:i*repeatX,j*repeatY);
        }
      },
      finish(){
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
        map.wrapS=map.wrapT=T.RepeatWrapping;
        const m=art.floor(map);parent.add(new T.Mesh(g,m));return m;
      }
    };
  }
  const tiles=sheet(texture(512,512,c=>{
    c.fillStyle='#938976';c.fillRect(0,0,512,512);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64,y=j*64;
      c.fillStyle='#f0ead3';c.fillRect(x+1,y+1,63,63);
      c.fillStyle=['#d6d2c2','#cbcbbf','#d6cfc0','#ded9c9'][Math.floor(rnd()*4)];
      c.fillRect(x+2,y+2,62,62);
    }
    // Chips and embedded aggregate. Keep the grout in world alignment
    // across all four slabs alongside the underground entrance.
    for(let j=0;j<23450;j++){
      c.fillStyle=j%2?'#4d33243f':'#fff8e955';
      c.fillRect(512*rnd(),512*rnd(),1+rnd()*.52,1);
    }
    for(let j=0;j<246;j++){
      const x=Math.floor(8*rnd())*64,y=rnd()*512;
      c.fillStyle='#624c383d';c.fillRect(x-.8,y,1+rnd()*2.4,1+rnd()*1.75);
    }
    for(let j=0;j<7;j++){
      let x=Math.floor(8*rnd())*64,y=rnd()*512;
      c.beginPath();c.moveTo(x,y);
      for(let k=0;k<6;k++){x+=1.44+rnd()*3.1;y+=rnd()*7-3.8;c.lineTo(x,y);}
      c.strokeStyle='#4a41394d';c.lineWidth=.71;c.stroke();
    }
  }));
  function deck(a,t,c,d){
    box(0x777e77,(a+t)/2,-.63,(c+d)/2,t-a,1.21,d-c);
    tiles.add((a+t)/2,(c+d)/2,t-a,d-c,.001,(t-a)/5.4,(d-c)/5.4);
  }
  deck(-15,-6,-6,7);
  const edge=sheet(texture(256,512,c=>{
    c.fillStyle='#bbbcb3';c.fillRect(0,0,256,512);
    c.fillStyle='#f3f3de';c.fillRect(230,0,21,512);
    c.fillStyle='#595f56';c.fillRect(251,0,5,512);
    c.fillStyle='#eca528';c.fillRect(23,0,131,512);
    for(let y=0;y<512;y+=25.6){
      if(y%128<1){c.fillStyle='#c48a1b';c.fillRect(23,y,131,2);}
      for(let x=37;x<154;x+=25.6){
        for(const [off,color] of [[2,'#c48a26'],[-1,'#ffdc62']]){
          c.beginPath();c.arc(x,y+14+off,7.5,0,pi*2);c.fillStyle=color;c.fill();
        }
      }
    }
  }));
  for(const [left,right,u,v,rail] of [[-6,0,-5.7,-2.9,0],[7.4,14,9,11.8,7.4]]){
    deck(left,right,-8,36);deck(left,right,-36,-22);deck(left,u,-22,-8);deck(v,right,-22,-8);
    edge.add(rail?7.77:-.37,0,.74,72,.006,rail?-1:1,48);
    for(let z=-35;z<36;z+=2){
      box(steel,rail?7.41:-.011,-.633,z,.055,1.075,.09);
      b.lamp(0xffb449,rail?7.386:.014,-.126,z,.038,.038,.359);
    }
    for(const z of [-36,36]){
      for(const y of [.34,1])box(teal,(left+right)/2,y,z,right-left,.059,.065);
      for(let x=left+.2;x<right;x+=.75)box(steel,x,.52,z,.062,1.04,.07);
    }
  }
  for(const z of [-19,1,21]){
    for(const s of [-1,1]){
      box(0x317f85,-1.24,.01,z+1.035*s,1,.009,.063);
      for(let i=0;i<2;i++)for(const k of [-1,1])
        box(0xfffcdf,-1.46+.372*i,.01,z+s*1.312+k*.076,.261,.009,.049,0,k*.717);
    }
    box(0xffde75,-.39,.012,z,.66,.009,1.457);
  }
  edge.finish();
  return tiles.finish();
}

function railway(parent,b){
  const {box,rod,shadow,tube}=b;
  const rnd=seeded(1993);
  const stones=texture(256,256,c=>{
    c.fillStyle='#68574e';c.fillRect(0,0,256,256);
    for(let i=0;i<8000;i++){
      const x=rnd()*256,y=rnd()*256,r=1+rnd()*4;
      c.fillStyle=['#544e49','#5d524d','#938877','#94816f','#665f56'][i%5];
      c.fillRect(x,y,r,r*.81);c.fillStyle='#f8efe349';c.fillRect(x,y,r,1);
    }
  });
  stones.wrapS=stones.wrapT=T.RepeatWrapping;stones.repeat.set(4,150);
  const bed=new T.Mesh(new T.PlaneGeometry(7.72,300),new T.MeshLambertMaterial({map:stones}));
  bed.position.set(3.71,-1.233,0);bed.rotation.x=-pi/2;parent.add(bed);
  for(const x of [1.6,5.8]){
    for(let j=-104;j<=104;j++){
      const z=j*.69;
      box(j%3?0x868681:0x70675e,x,-1.175,z,2.04,.133,.225);
      if(Math.abs(z)<=38)for(const s of [-1,1])box(0x563b2c,x+s*.535,-1.106,z,.275,.109,.196);
    }
    for(const s of [-1,1]){
      box(0x75442d,x+s*.535,-1.069,0,.055,.134,292);
      box(0xbdc3b8,x+s*.535,-.989,0,.084,.054,292);
      box(0x464646,x+s*.535,-1.117,0,.143,.041,292);
    }
    // Contact wires and inclined support arms are independent of the
    // shelter roof. Keep the space directly above the entrance open.
    for(let j=-6;j<=6;j++){
      const z=j*19+6;
      if(j<6){
        box(0x2c4650,x,4.145,z+9.5,.018,.025,19);
        rod(steel,x,5.062,z,x,4.59,z+9.5,.012);
        rod(steel,x,4.59,z+9.5,x,5.062,z+19,.012);
        for(const f of [.25,.5,.75])rod(steel,x,4.145,z+19*f,x,4.58+Math.abs(.5-f)*.94,z+19*f,.011);
      }
      const dx=x<3?1:-1;
      rod(steel,3.7,5.535,z,x-dx*.247,5.041,z,.058);
      rod(steel,3.7,3.753,z,x+dx*.348,5.175,z,.045);
      rod(ink,x,5.026,z,x,4.144,z,.018);
      rod(steel,x,4.144,z,x+dx*.65,4.483,z,.027);
      if(x>3)continue;
      box(0x68767a,3.7,2.303,z,.175,7.041,.17);
      box(0x828b83,3.7,-.585,z,.47,1.247,.51);
      for(let k=0;k<6;k++)tube(cream,3.7,4.59+k*.074,z,.147,.038);
      shadow(3.69,-1.22,z,.563,.64);
    }
  }
}

function passage({box,lamp,rod,label,sign},accent){
  const tile=0xe3decd;
  const slope=-Math.atan2(4.3,14),length=Math.hypot(14,4.3);
  box(tile,3.05,-4.391,-24,17.5,.182,4);
  box(0x9e9c8a,3.05,-1.515,-24,17.5,.31,4);
  box(tile,3.05,-2.945,-26.07,17.56,2.748,.14);
  box(tile,3.05,-2.945,-21.932,11.91,2.748,.136);
  for(const z of [-25.98,-22.021]){
    const w=z<-24?17.5:11.91;
    box(accent,3.05,-3.608,z,w,.162,.016);
    box(brass,3.05,-3.723,z,w,.048,.02);
  }
  for(let i=-2;i<=2;i++){
    const x=3.05+i*3.41;
    box(ink,x,-1.693,-24,2.618,.092,.355);lamp(0xfff8e1,x,-1.751,-24,2.501,.034,.23);
    if(Math.abs(i)<2)for(const z of [-25.91,-22.09])rod(steel,x,-1.676,z,x,-4.301,z,.052);
  }
  for(let i=0;i<23;i++)box(0xb29b76,-5.324+i*.761,-4.295,-24,.02,.01,3.98);
  for(const z of [-22.55,-25.45])box(0xecab2a,3.05,-4.287,z,17.23,.016,.117);
  const mural=label('mural',(c,w,h)=>{
    c.fillStyle='#8ecddd';c.fillRect(0,0,w,h);
    c.fillStyle='#ffc557';c.beginPath();c.arc(718,96,72,0,pi*2);c.fill();
    for(let j=0;j<3;j++){
      c.fillStyle=['#388ba1','#17685d','#799f40'][j];c.beginPath();c.moveTo(0,h);
      for(let x=0;x<=w;x+=14)c.lineTo(x,139+43*j+48*Math.sin(x*.012+j*3)+19*Math.sin(x*.02+j));
      c.lineTo(w,h);c.fill();
    }
    c.fillStyle='#fff3c5';c.fillRect(65,61,292,83);
    text(c,'花 東 縱 谷',209,104,43,'#1a5854');
  },1008,296);
  for(const [id,x] of [[1,-4.3],[2,10.4]]){
    box(tile,x,-2.22,-15,2.82,.146,length,slope);
    const direction=id===1?-1:1;
    const dest=id===1?'往 2 月台  →':'←  往 1 月台';
    const slide=label('ramp'+id,'↘   往 '+(3-id)+' 月台');
    const exit=label('exit'+id,dest);
    box(ink,x,2.52,-8.44,2.85,.66,.135);
    sign(slide,x,2.52,-8.36,2.31,.559);
    sign(label('landing'+id,id+' 月台'),x,2.52,-8.52,2.28,.553,pi);
    box(tile,x+direction*1.467,-2.965,-24,.135,2.751,4);
    sign(exit,x,-2.63,-25.98,2.38,.616);
    // These side walls are seen from both directions. Use arrows only
    // on the wall directly facing a passenger coming down the ramp.
    sign(label('tunnel'+id,id+' 月台出口'),x+direction*1.383,-2.66,-24,2.447,.618,-direction*pi/2);
    for(const s of [-1,1]){
      const edge=x+s*1.4;
      box(tile,edge,-2.11,-15,.12,4.32,14);
      box(0x67767b,edge,.49,-15,.116,1.129,14.12);
      box(cream,edge,.57,-15,.126,.747,14.122);
      box(accent,edge,1.045,-15,.145,.096,14.15);
      rod(brass,edge-s*.139,.831,-8,edge-s*.139,-3.47,-22,.041);
      box(accent,edge-s*.065,-1.56,-15,.025,.161,length,slope);
      box(steel,edge,1.296,-8.44,.094,2.64,.092);
      for(let i=0;i<=8;i++){
        const y=.831-i*.5375,z=-8-i*1.75;
        rod(steel,edge,y-.13,z,edge-s*.139,y-.13,z,.029);
        rod(steel,edge-s*.139,y-.13,z,edge-s*.139,y,z,.029);
      }
    }
    for(let j=1;j<29;j++){
      const y=-4.3*j/29,z=-8-14*j/29;
      box(j%5?0xb09f81:0xeeb23b,x,y+.01,z,2.72,.012,.045,slope);
    }
    box(0x839899,x,.5,-22,2.855,1.06,.136);
    box(accent,x,1.04,-22,2.9,.105,.15);
  }
  for(let j=-1;j<=1;j++)sign(mural,3.05+j*3.74,-2.793,-25.97,3.47,1.059);
}

function bench({box,rod,shadow},x,z,side){
  const plank=(color,dx,y,dz,w,h,d)=>side?box(color,x+dz,y,z+dx,d,h,w):box(color,x+dx,y,z+dz,w,h,d);
  for(const i of [-1,1]){
    plank(ink,i*1.15,.242,0,.097,.472,.54);
    plank(ink,i*1.15,.671,-.251,.07,.715,.085);
    plank(teal,i*1.15,.701,0,.09,.055,.531);
  }
  for(let i=-2;i<=2;i++){
    plank(i%2?sandal:wood,0,.481,.105*i,2.832,.081,.09);
    plank(i%2?wood:sandal,0,.821+.102*i,-.277,2.832,.087,.066);
  }
  shadow(x,.021,z,side?.746:2.94,side?2.94:.746);
}

function shelter(b,labels,north){
  const {box,rod,lamp,tube,sign,label,shadow,oval}=b;
  const accent=north?teal:0x365988;
  for(const x of [-5.935,13.956]){
    for(const [lo,hi] of x<0?[[-36,-6],[7,36]]:[[-36,36]]){
      for(const y of [.26,.88,1.035])box(x<0?wood:teal,x,y,(lo+hi)/2,.084,.081,hi-lo);
      for(let z=lo;z<hi;z+=1.26)box(steel,x,.519,z,.092,1.081,.088);
    }
    for(const z of [-31,-23,-7,12,23,33]){
      const side=x<0?1:-1;
      tube(ink,x,1.762,z,.081,3.524);
      tube(brass,x,.53,z,.094,.159);
      rod(ink,x,3.47,z,x+.58*side,3.86,z,.056);
      rod(ink,x+.573*side,3.86,z,x+1.027*side,3.86,z,.056);
      box(ink,x+1.021*side,3.784,z,.63,.128,.345);
      lamp(0xffdf8a,x+1.021*side,3.694,z,.523,.086,.279);
    }
  }
  // A projecting timber nameboard is framed in the first view; its mast and
  // joinery sit outside the walkway and the entire lower edge clears 2.2 m.
  for(const [x,z] of [[-2.472,26.653],[-2.472,-29],[10.07,20.55],[10.07,-29]]){
    const side=x<0?-1:1,post=side<0?-5.876:13.868;
    const end=x-side*1.719;
    box(wood,post,2.054,z,.238,4.108,.219);
    box(ink,post,.279,z,.295,.558,.31);
    for(const y of [3.904,3.624])box(y>3.8?wood:sandal,(post+end)/2,y,z,Math.abs(end-post),.151,.239);
    rod(sandal,post,2.534,z,post-side*1.996,3.904,z,.092);
    const centre=(post+end)/2,length=Math.abs(end-post);
    box(accent,centre,4.024,z,length+.226,.095,.647);
    for(const s of [-1,1]){
      box(ink,centre,4.066,z+s*.297,length+.233,.028,.082);
      box(brass,centre,3.978,z+s*.317,length+.225,.021,.031);
      box(0x58311d,centre,3.548,z+s*.098,length,.025,.027);
      for(const dx of [-1.124,1.124]){
        box(steel,x+dx,3.602,z+s*.132,.112,.151,.031);
        box(0xa6b2ab,x+dx,3.602,z+s*.153,.048,.036,.017);
        box(ink,x+dx,3.383,z+s*.108,.129,.178,.028);
      }
      box(ink,end+side*.06,3.783,z+s*.133,.157,.412,.035);
      for(let i=0;i<2;i++)box(brass,end+side*.06,3.651+i*.235,z+s*.163,.05,.053,.038);
    }
    for(const s of [-1,1])rod(ink,x+s*1.124,3.126,z,x+s*1.124,3.703,z,.026);
    box(ink,x,2.867,z,2.96,1.059,.199);
    box(brass,x,2.348,z,2.951,.034,.212);
    box(ink,x,2.307,z,2.978,.037,.242);
    box(steel,x,3.419,z,3.039,.058,.287);
    for(const s of [-1,1]){
      box(0xbfccd0,x,3.442,z+s*.113,3.036,.018,.141);
      box(0x223c48,x+s*1.463,2.867,z,.06,1.11,.232);
      box(0x93a7a9,x+s*1.477,2.867,z,.011,1.084,.251);
      box(0x394c53,x+s*1.079,3.493,z,.076,.148,.106);
      box(0xbab69b,x+s*1.079,3.488,z,.102,.037,.116);
    }
    for(const s of [-1,1])sign(labels.board,x,2.863,z+s*.106,2.846,.965,s>0?0:pi);
    const cx=post-side*.589;
    tube(ink,cx,2.954,z,.443,.227,pi/2);
    tube(0x809398,cx,2.954,z,.427,.25,pi/2);
    tube(ink,cx,2.954,z,.418,.257,pi/2);
    sign(labels.clock,cx,2.954,z+.13,.806,.806);
    sign(labels.clock,cx,2.954,z-.13,.806,.806,pi);
    const drop=end+side*.057;
    rod(ink,drop,3.73,z,drop,3.381,z,.011);
    tube(ink,drop,3.401,z,.103,.063);
    tube(ink,drop,3.058,z,.103,.064);
    tube(north?0xef4e1b:0x4ab4b7,drop,3.229,z,.148,.303,0,0,true);
    for(let j=0;j<4;j++)tube(north?0xb1301c:0x1b7783,drop,3.15+.052*j,z,.15,.008);
    for(const y of [3.111,3.344])tube(0xffcd5e,drop,y,z,.151,.021);
    for(const i of [-1,0,1])rod(brass,drop,3.033,z,drop+.042*i,2.919,z,.013);
  }
  for(const x of [-2.973,10.831]){
    const post=x<0?-5.84:13.861;
    for(const s of [-1,1]){
      const cx=x+s*1.529;
      box(north?0x2a6565:0x445f76,cx,4.134,.49,3.34,.231,16.4,0,0,-s*.206);
      for(let j=-3;j<=3;j++)box(sandal,cx+j*.447,3.965-s*.093*j,.49,.091,.079,16.38);
      box(amber,x+s*3.107,3.791,.49,.222,.106,16.41);
      for(const z of [-5.76,.5,6.74]){
        lamp(0xffeead,cx,3.761,z,.16,.078,2.734);
        box(wood,cx,3.883,z,3.236,.201,.148,0,0,-s*.2);
      }
    }
    for(const z of [-7.416,7.852]){
      box(wood,post,1.93,z,.21,3.86,.198);
      rod(sandal,post,2.601,z,x,4.046,z,.103);
      box(wood,x,3.801,z,6.121,.163,.165);
      for(const s of [-1,1])rod(steel,x+s*.66,3.34,z,x+s*.66,3.801,z,.021);
      box(ink,x,3.04,z,2.446,.675,.129);
      for(const s of [-1,1])sign(x<0?labels.local:label('outlook','2  觀景月台'),x,3.04,z+s*.074,2.34,.57,s<0?pi:0);
    }
  }
  const stamp=label('stamp',(c,w,h)=>{
    c.fillStyle='#b53f2b';c.fillRect(0,0,w,h);c.strokeStyle='#f9dca9';c.lineWidth=4;
    c.strokeRect(8,8,w-16,h-16);text(c,'紀念戳章',w/2,h*.54,81,'#fff3c2');
  });
  box(wood,-5.112,.469,19,1.094,.938,1.809);
  box(sandal,-5.098,.968,19,1.22,.106,1.976);
  box(wood,-5.637,1.586,19,.092,1.28,1.928);
  sign(stamp,-5.579,1.912,19,1.817,.478,pi/2);
  sign(stamp,-5.093,.611,19.91,.972,.27);
  box(cream,-4.867,1.035,19,.426,.041,.772);
  for(let k=0;k<3;k++){
    box(0xbda283,-4.861,1.026+k*.011,19,.433,.003,.771);
    box(0xb35935,-4.862,1.058,18.655+k*.042,.389,.003,.021);
  }
  for(const s of [-1,1]){
    box(wood,-5.58,1.624,19+s*.978,.16,1.43,.123);
    rod(sandal,-5.545,1.671,19+s*.968,-5.103,2.104,19+s*.965,.043);
    box(steel,-5.12,2.144,19+s*1.097,1.503,.064,.063);
    for(let j=-3;j<4;j++){
      box(0x3e9384,-5.135+j*.188,2.391,19+s*.552,.043,.039,1.162,s*.264);
    }
  }
  for(const s of [-1,1]){
    box(teal,-5.136,2.318,19+s*.551,1.433,.111,1.188,s*.264);
    box(ink,-4.794,1.061,19+s*.587,.328,.062,.277);
    tube(red,-4.794,1.131,19+s*.587,.101,.08);
    rod(wood,-4.794,1.123,19+s*.587,-4.794,1.363,19+s*.587,.046);
    oval(brass,-4.794,1.366,19+s*.587,.082,.084,.082);
  }
  const poster=label('vintage',(c,w,h)=>{
    c.fillStyle='#f6d17d';c.fillRect(0,0,w,h);
    text(c,north?'池 上':'關 山',w/2,h*.48,92,'#a2412b');
  });
  sign(poster,-5.577,1.381,19,1.669,.431,pi/2);
  for(let j=-4;j<=4;j++)box(j%2?sandal:wood,-4.548,.467,19+j*.2,.051,.776,.18);
  sign(label('seal',(c,w,h)=>{
    c.fillStyle='#f7e7c4';c.fillRect(0,0,w,h);
    c.strokeStyle='#a72f28';c.lineWidth=9;c.beginPath();c.arc(123,123,111,0,pi*2);c.stroke();
    text(c,north?'池上':'關山',123,103,81,'#ac3029');
    text(c,north?'6070':'6050',123,168,41,'#ac3029');
  },248,248),-4.495,.489,19,.59,.59,pi/2);
  shadow(-5.026,.018,19,1.22,2.1);
  bench(b,-5.235,25.5,true);
  const vx=13.296,vz=11;
  tube(ink,vx,.553,vz,.094,1.162);tube(teal,vx,.119,vz,.316,.21);
  box(brass,vx,1.18,vz,.303,.392,.337);
  for(const s of [-1,1]){
    tube(teal,vx,1.457,vz+s*.102,.109,.564,0,pi/2);
    tube(ink,vx-.297,1.457,vz+s*.102,.094,.099,0,pi/2);
    tube(0x79b8b3,vx-.351,1.457,vz+s*.102,.074,.014,0,pi/2);
  }
  sign(label('look','縱谷望遠鏡'),vx-.178,.966,vz,.744,.195,-pi/2);
}

// Warm pools under the station lamps are inexpensive even on WebGL 1.
// Ground decals and flowers add scale without putting obstacles in the path.
function blossoms(group,north){
  const r=seeded(north?76:834);
  const hue=north?['#fa6755','#ffbb31','#ed6c9d','#fff2d8']:['#ef491e','#ffb238','#fff4c8','#ffce9d'];
  const flowers=texture(512,192,c=>{
    for(let i=0;i<165;i++){
      const x=8+r()*496,y=47+r()*126;
      c.strokeStyle='#506425';c.lineWidth=1.8;
      c.beginPath();c.moveTo(x,195);c.quadraticCurveTo(x+19,y+37,x,y);c.stroke();
      for(let j=0;j<5;j++){
        const k=r();
        c.save();c.translate(x,188-k*(188-y));c.rotate((.36+r())*(r()<.5?1:-1));
        c.fillStyle=['#27513a','#3c682a','#638834','#8fab42'][j%4];
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(13,-15,-3,-27);
        c.quadraticCurveTo(-12,-16,0,0);c.fill();c.restore();
      }
    }
    for(let j=0;j<59;j++){
      const x=17+r()*478,y=23+r()*78;
      c.save();c.translate(x,y);c.rotate(r()*pi);
      c.scale(.61+r()*.55,.49+r()*.57);
      const tint=hue[(j+(x/12|0))%4];
      c.fillStyle='#33160f49';c.beginPath();c.ellipse(1,5,14,17,0,0,pi*2);c.fill();
      for(let k=0;k<9;k++){
        c.rotate(pi*2/9);
        c.fillStyle=tint;c.beginPath();c.ellipse(0,-9,4.1,8,r()*.37,0,pi*2);c.fill();
        c.fillStyle='#fff6d46e';c.beginPath();c.ellipse(0,-13,2,3,.29,0,pi*2);c.fill();
      }
      c.fillStyle='#b85d16';c.beginPath();c.arc(0,0,5.1,0,pi*2);c.fill();
      c.fillStyle='#fcc83a';c.beginPath();c.arc(-1,-1,3.8,0,pi*2);c.fill();c.restore();
    }
  });
  const bloom=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({
    map:flowers,alphaTest:.47,side:T.DoubleSide}),40);
  const tile=new T.Object3D();
  group.add(bloom);let n=0;
  return (x,z)=>{
    for(const i of [-1,0,1]){
      tile.position.set(x+i*.112,1.159,z);
      tile.scale.set(2.126,Math.abs(i)===1?.423:.53,1);
      tile.rotation.set(0,pi/2,i*.084,'YXZ');
      tile.updateMatrix();bloom.setMatrixAt(n++,tile.matrix);
    }
    for(const i of [-1,1]){
      tile.position.set(x,1.131,z+.946*i);
      tile.scale.set(.39,.417,1);tile.rotation.set(0,.13*i,0);
      tile.updateMatrix();bloom.setMatrixAt(n++,tile.matrix);
    }
    bloom.count=n;
  };
}

function details(group,b,north){
  const {box,rod,shadow}=b;
  const planter=blossoms(group,north);
  const rnd=seeded(north?83:93);
  const glow=texture(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#ffd677f7');g.addColorStop(.57,'#ffb85a60');g.addColorStop(1,'#ffb83900');
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
  const mat=new T.MeshBasicMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const pools=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,38);
  const spot=new T.Object3D();spot.rotation.x=-pi/2;
  let n=0;
  function light(x,z,w,d,y=.024){
    spot.scale.set(w,d,1);spot.position.set(x,y,z);spot.updateMatrix();
    pools.setMatrixAt(n++,spot.matrix);
  }
  for(const x of [-3.186,10.532])for(const z of [-30,-7,1.2,7.07,14,23,28,33])light(x,z,6.147,8.31);
  for(const z of [-4.5,0,4.5])light(-10.567,z,8.2,5.79);
  for(const x of [-3,.11,3.33,7,10])light(x,-24,4.34,3.95,-4.26);
  pools.count=n;group.add(pools);
  for(const [x,z] of [[-6.023,29],[-6.023,22],[-6.023,14],[14,22],[14,9],[14,-4],[-6.023,-27]]){
    box(wood,x,.734,z,.336,.38,2.094);
    box(sandal,x,.937,z,.371,.068,2.131);
    box(0x532e25,x,.975,z,.271,.034,2.07);
    planter(x,z);
    for(const s of [-1,1]){
      box(steel,x,.713,z+s*.74,.367,.388,.061);
      box(0xcab175,x-Math.sign(x)*.187,.748,z+s*.74,.021,.039,.038);
    }
    shadow(x-Math.sign(x)*.163,.018,z,.29,2.317);
  }
  // Wind gathers dried leaves against the railing, with a few scattered
  // further out. Both folded sides of each leaf share one vertex buffer.
  const leaves=[],tints=[],shade=new T.Color();
  for(let i=0;i<137;i++){
    const x=-5.841+rnd()**2*4.43,z=i<54?27+8.58*rnd():-35+70*rnd();
    if(z< -8&&z> -22)continue;
    const a=2*pi*rnd(),size=.04+rnd()*.074;
    shade.setHex([0x984f1d,0xbd782a,0xcba135,0x746129,0x9b9428][i%5]);
    for(const s of [-1,1])for(const [u,v] of [[-.58,0],[.19,.236*s],[.57,0]]){
      leaves.push(x+size*(Math.cos(a)*u+Math.sin(a)*v),v?.013:.007,z+size*(Math.sin(a)*u-Math.cos(a)*v));
      const f=s<0?.72:1;tints.push(shade.r*f,shade.g*f,shade.b*f);
    }
  }
  const litter=new T.BufferGeometry();
  litter.setAttribute('position',new T.Float32BufferAttribute(leaves,3));
  litter.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  litter.computeVertexNormals();
  group.add(new T.Mesh(litter,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
  if(!north){
    // A pair of rental bicycles parked outside Guanshan's viewing platform.
    for(const [x,z,c] of [[14.622,13.2,0xff732b],[15.038,14.3,0x3696b5]]){
      for(const s of [-1,1])for(let j=0;j<18;j++){
        const a=j*pi/9,b=a+pi/9;
        rod(ink,x,-.551+.326*Math.sin(a),z+s*.53+.326*Math.cos(a),
          x,-.551+.326*Math.sin(b),z+s*.53+.326*Math.cos(b),.038);
      }
      for(const s of [-1,1]){
        rod(c,x,-.551,z+s*.53,x,-.19,z+s*.38,.032);
        rod(c,x,-.19,z+s*.38,x,-.545,z,.029);
        rod(c,x,-.54,z,x,-.54,z+s*.53,.031);
      }
      rod(c,x,-.19,z-.38,x,-.19,z+.38,.031);
      rod(steel,x,-.19,z+.38,x,.2,z+.357,.025);
      box(ink,x,.21,z+.357,.472,.081,.063);
      box(wood,x,-.071,z-.38,.16,.105,.262);
    }
  }
  return ({light,weather})=>{
    mat.opacity=light==='night'?.62:light==='sunset'?.33:weather==='rain'?.28:.113;
  };
}

function hall(b,labels,north){
  const {box,rod,lamp,tube,sign,label}=b;
  const paint=north?0xd28347:0x356577,accent=north?teal:0x335186;
  box(cream,-15.075,2.093,.5,.15,4.196,13.15);
  box(cream,-10.56,4.169,.5,9.244,.183,13.206);
  for(let j=0;j<7;j++){
    const z=-5.37+j*1.96;
    box(wood,-10.553,4.008,z,9.254,.202,.146);
    lamp(0xffe4a0,-10.31,3.874,z,2.445,.088,.175);
  }
  for(const s of [-1,1]){
    const z=.5+s*6.555;
    box(cream,-10.507,.649,z,9.061,1.298,.115);
    box(cream,-10.507,3.588,z,9.061,1.248,.115);
    box(paint,-10.51,.422,z-s*.088,9.062,.841,.062);
    box(wood,-10.564,.932,z-s*.096,9.165,.147,.081);
    for(let j=0;j<5;j++){
      const x=-14.033+j*1.728;
      for(const side of [-1,1]){
        box(cream,x+side*.864,2.144,z,.46,1.863,.115);
        box(wood,x+side*.689,2.145,z-s*.095,.109,1.779,.16);
        box(wood,x,2.14+side*.85,z-s*.09,1.48,.126,.157);
      }
      box(wood,x,2.14,z-s*.09,.053,1.72,.062);
      box(wood,x,2.632,z-s*.09,1.384,.062,.061);
      box(sandal,x,1.239,z-s*.115,1.574,.091,.321);
      box(0xe2b56e,x,2.908,z-s*.176,1.434,.083,.134);
    }
    const cx=-10.53+s*2.568;
    box(accent,cx,5.33,.5,5.784,.245,14.577,0,0,-s*.376);
    for(let j=0;j<27;j++)box(north?0x35837c:0x556477,cx,5.458,-6.478+j*.539,5.81,.083,.063,0,0,-s*.376);
    for(const z0 of [-6.303,7.303])rod(wood,-10.5,6.335,z0,-10.5+s*5.25,4.271,z0,.156);
  }
  bench(b,-10.5,-5.201,false);
  box(ink,-10.516,3.527,-5.935,2.618,.621,.14);
  sign(label('waiting','候車室  WAITING'),-10.516,3.521,-5.844,2.324,.48);
  tube(wood,-8.643,3.495,-5.949,.351,.195,pi/2);
  sign(labels.clock,-8.643,3.495,-5.833,.677,.677);
  box(wood,-14.317,.467,3,1.366,.934,4.701);
  box(sandal,-13.324,.521,3,.639,1.042,4.831);
  box(wood,-13.345,1.05,3,.782,.096,4.998);
  for(let i=0;i<18;i++)box(0xda9753,-12.995,.546,.756+i*.263,.041,.854,.206);
  box(ink,-14.94,1.719,3,.17,1.975,4.874);
  const tins=['茶','米','蜜','梅'].map((str,i)=>label('produce'+i,(c,w,h)=>{
    const color=['#295534','#8f3e31','#1a6155','#956127'][i];
    c.fillStyle='#e6d6af';c.fillRect(0,0,w,h);
    c.strokeStyle=color;c.lineWidth=4;c.strokeRect(5,5,w-10,h-10);
    text(c,str,w*.5,h*.44,69,color);
    text(c,north?'池 上':'關 山',w*.5,h*.827,18,color);
  },120,120));
  for(let j=0;j<3;j++){
    box(sandal,-14.712,1.193+j*.526,3,.477,.113,4.69);
    box(0x663115,-14.462,1.157+j*.526,3,.049,.038,4.697);
    lamp(0xffdf8a,-14.604,1.13+j*.526,3,.065,.021,4.457);
    for(let k=0;k<12;k++){
      const z=.913+.384*k,y=1.40+j*.526;
      const color=[0x669b57,red,teal,amber][(k+j)%4];
      tube(color,-14.632,y,z,.121,.303);
      tube(cream,-14.632,y,z,.126,.125);
      tube(wood,-14.632,y+.17,z,.091,.067);
      sign(tins[(k+j)%4],-14.502,y,z,.171,.151,pi/2);
    }
  }
  if(north)for(let i=0;i<6;i++)for(let j=0;j<=i%3;j++){
    const z=1.337+i*.445,y=1.164+j*.142;
    box(0xf7bd6a,-13.276,y,z,.399,.124,.342);
    box(cream,-13.276,y+.052,z,.412,.04,.357);
    box(red,-13.274,y+.003,z,.417,.146,.059);
    box(0xad7339,-13.267,y-.044,z,.42,.011,.34);
    box(0xb78d64,-13.257,y+.057,z,.417,.004,.33);
    box(0xefc76a,-13.059,y,z,.01,.112,.011);
    box(0xa8632e,-13.061,y-.024,z+.109,.007,.024,.081);
  }
  else for(let j=0;j<7;j++){
    const z=1.179+j*.566;
    b.oval(0xf2dcab,-13.27,1.345,z,.238,.326,.274);
    tube(sandal,-13.27,1.626,z,.091,.103);
    b.cone(0xffeec5,-13.27,1.737,z,.14,.154,.126,pi);
    box(j%2?accent:red,-13.065,1.352,z,.03,.186,.187);
    sign(label('rice',(c,w,h)=>{
      c.fillStyle='#245143';c.fillRect(0,0,w,h);
      c.strokeStyle='#f8db95';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12);
      text(c,'米',w*.5,h*.41,62,'#fff2c7');
      text(c,'關 山',w*.5,h*.79,21,'#f9cc77');
    },120,120),-13.043,1.352,z,.171,.171,pi/2);
  }
  for(let j=0;j<13;j++)box(j%2?cream:red,-13.793,2.876,.737+j*.376,1.639,.175,.382,0,0,-.201);
  const menu=label('bento',(c,w,h)=>{
    const paint=c.createLinearGradient(0,0,0,h);
    paint.addColorStop(0,'#102e33');paint.addColorStop(.69,'#246357');paint.addColorStop(1,'#143d3a');
    c.fillStyle=paint;c.fillRect(0,0,w,h);
    c.strokeStyle='#ddb679';c.lineWidth=3;c.strokeRect(7,7,w-14,h-14);
    text(c,north?'池上便當舖':'關山米舖',w/2,h*.39,h*.59,'#ffdc85',w*.923);
    text(c,north?'RAILWAY   BENTO':'GUANSHAN   RICE',w/2,h*.823,h*.223,'#fff3cd');
  },504,184);
  box(wood,-13.39,3.446,3,.156,1.138,3.373);
  for(const s of [-1,1]){
    box(0xffd98e,-13.299,2.901,3+s*.775,.108,.043,1.482);
    box(wood,-13.22,1.911,3+s*2.342,.11,1.892,.115);
    rod(steel,-13.47,3.901,3+s*1.253,-13.47,4.099,3+s*1.253,.021);
    box(0x553628,-13.327,.954,3+s*2.166,.83,.051,.151);
    for(let j=0;j<3;j++){
      const z=3+s*(1.73+j*.182);
      box(0x233842,-13.383,1.208,z,.245,.21,.139);
      box(0xe3b96b,-13.255,1.208,z,.024,.136,.061);
    }
  }
  sign(menu,-13.307,3.446,3,3.116,1.032,pi/2);
  sign(menu,-12.966,.624,3,1.952,.651,pi/2);
  box(wood,-14.918,2.098,-3.403,.141,1.983,3.641);
  sign(labels.board,-14.832,2.134,-3.403,3.311,1.149,pi/2);
  const desk=-.555;
  box(wood,-14.93,1.388,desk,.124,2.774,1.812);
  box(0x354859,-14.853,1.753,desk,.036,1.212,1.547);
  b.glazing(-14.84,1.755,desk,.026,1.196,1.492);
  box(steel,-14.81,2.153,desk,.051,.031,1.468);
  tube(steel,-14.803,1.715,desk,.139,.031,0,pi/2);
  tube(ink,-14.772,1.715,desk,.123,.033,0,pi/2);
  for(let j=-2;j<=2;j++)box(steel,-14.745,1.715+j*.032,desk,.022,.009,.126);
  for(const s of [-1,1])box(sandal,-14.797,1.756,desk+s*.51,.052,1.216,.052);
  box(sandal,-14.799,2.372,desk,.126,.117,1.793);
  box(brass,-14.812,1.085,desk,.359,.104,1.852);
  box(ink,-14.685,1.151,desk,.121,.035,.439);
  for(const s of [-1,1]){
    box(cream,-14.823,1.566,desk+s*.61,.026,.564,.224);
    for(let j=0;j<4;j++)box(j?steel:red,-14.806,1.765-j*.098,desk+s*.61,.022,.034,.137);
    box(steel,-14.832,.553,desk+s*.373,.088,.732,.66);
    box(sandal,-14.784,.553,desk+s*.373,.034,.656,.588);
  }
  sign(label('ticket','售票口   TICKETS'),-14.845,2.591,desk,1.705,.359,pi/2);
  const print=label('print',(c,w,h)=>{
    c.fillStyle=north?'#f5c66b':'#97cfdd';c.fillRect(0,0,w,h);
    c.fillStyle='#fff9da';c.beginPath();c.arc(159,161,59,0,2*pi);c.fill();
    c.fillStyle='#4d9386';c.beginPath();c.moveTo(0,218);c.lineTo(87,133);c.lineTo(202,251);
    c.lineTo(w,211);c.lineTo(w,h);c.lineTo(0,h);c.fill();
    c.fillStyle='#185862';c.beginPath();c.moveTo(0,258);c.lineTo(172,187);c.lineTo(w,227);
    c.lineTo(w,h);c.lineTo(0,h);c.fill();
    text(c,north?'池 上':'關 山',w/2,65,72,'#163646');
    text(c,north?'CHISHANG':'GUANSHAN',w/2,298,31,'#fff6e1');
    text(c,'花 東 縱 谷',w/2,344,28,'#ffcf78');
  },248,376);
  for(const x of [-11.666,-9.227]){
    sign(print,x,2.249,-5.702,.735,1.114);
    for(const y of [1.674,2.823])box(wood,x,y,-5.698,.813,.044,.067);
  }

}

export function createVillage(scene,station,asset=path=>path,wake=()=>{}){
  const north=station==='6070';
  const group=new T.Group();group.name='valley-station-'+station;scene.add(group);
  const art=villageMaterials(asset,wake);
  const kit=createKit(art),b=kit.batch(group,art.station);
  const sky=landscape(scene,kit.batch,station,art.maps);
  const train=localTrain(group,kit.batch,north?'關山':'池上',art);
  const labels=stationLabels(b,north);
  const floor=paving(group,b,art);
  const lamps=details(group,b,north);
  railway(group,b);
  passage(b,north?teal:0x32678d);
  shelter(b,labels,north);
  hall(b,labels,north);
  b.finish();art.bake(group);
  return {update(state){
    art.update(state);
    sky(state);train(state);lamps(state);
    floor.color.setHex(state.weather==='rain'?0xb2c1ce:0xffffff);
    kit.signs.color.setHex(state.light==='night'?0xffdeb8:0xffffff);
  }};
}
