// Eye-local coordinates in metres. Forward is -Z, with the camera looking
// slightly down from the driver’s seat. Resize the frame, not the round dial.
import * as T from 'three';

const systems = {
  model:{name: '縱谷模型線', scale: 120, tint: '#ffcf79', body: 0x315861, levels: [0,26,54,86]},
  tra:  {name: '台鐵', scale: 160, tint: '#70d2ff', body: 0x4f6975, levels: [0,45,90,130]},
  thsr: {name: '台灣高鐵', scale: 320, tint: '#ffb267', body: 0x596177, levels: [0,100,220,300]},
  trtc: {name: '台北捷運', scale: 80, tint: '#d7abff', body: 0x516770, levels: [0,30,55,80]}
};
const steel = 0x899da6, black = 0x101922, rubber = 0x18232b, shadow = 0x263440;
const pi = Math.PI, tau = pi * 2;

// Static components have vertex colours and share one draw per moving part.
export function assembly(parent, build) {
  const xyz = [], normals = [], colors = [];
  function add(geometry, color, x, y, z) {
    geometry.translate(x, y, z);
    const {position, normal} = geometry.attributes, index = geometry.index;
    const paint = new T.Color(color);
    for (let i = 0; i < (index?.count ?? position.count); i++) {
      const k = index ? index.getX(i) : i;
      xyz.push(position.getX(k), position.getY(k), position.getZ(k));
      normals.push(normal.getX(k), normal.getY(k), normal.getZ(k));
      colors.push(paint.r, paint.g, paint.b);
    }
    geometry.dispose();
  }
  function box(c, x, y, z, w, h, d, slope = 0, roll = 0) {
    add(new T.BoxGeometry(w, h, d).rotateX(slope).rotateZ(roll), c, x, y, z);
  }
  function cylinder(c, x, y, z, r, h, axis = 'y', n = 16) {
    const g = new T.CylinderGeometry(r, r, h, n);
    if (axis === 'z') g.rotateX(pi / 2);
    if (axis === 'x') g.rotateZ(pi / 2);
    add(g, c, x, y, z);
  }
  function bar(c, x, y, x2, y2, z, width, depth = width) {
    box(c, (x+x2)/2, (y+y2)/2, z, Math.hypot(x2-x,y2-y), width, depth, 0, Math.atan2(y2-y,x2-x));
  }
  build({box, bar, cylinder});
  const geometry = new T.BufferGeometry();
  for (const [key, data] of [['position',xyz], ['normal',normals], ['color',colors]])
    geometry.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({vertexColors:true, fog:false}));
  parent.add(mesh);
  return mesh;
}

// In the over-the-shoulder view the full suspension seat is visible.
// Local origin at the operator's feet, including the sliding tracks.
export function operatorSeat(parent){
  return assembly(parent,({box,cylinder})=>{
    const cloth=0x264753,seam=0x43656a;
    for(const s of [-1,1]){
      box(black,.16*s,.045,0,.056,.05,.59);
      box(steel,.16*s,.074,0,.022,.012,.51);
    }
    cylinder(black,0,.11,0,.228,.066);
    cylinder(steel,0,.32,0,.086,.37);
    for(let i=0;i<7;i++)cylinder(rubber,0,.20+i*.036,0,.129,.028);
    box(black,0,.465,-.09,.445,.088,.49);
    box(cloth,0,.541,-.09,.487,.103,.5);
    box(black,0,.765,.193,.431,.48,.085,.09);
    box(cloth,0,.779,.152,.467,.482,.089,.09);
    cylinder(cloth,0,1.01,.177,.05,.467,'x');
    for(const s of [-1,1]){
      box(seam,.216*s,.778,.235,.013,.44,.014,.09);
      box(black,.237*s,.661,.01,.038,.35,.04);
      box(rubber,.239*s,.83,-.092,.06,.047,.305);
      box(cloth,.239*s,.85,-.092,.065,.029,.301);
      cylinder(steel,.17*s,.632,.239,.012,.026,'z',10);
    }
    box(steel,0,.89,.25,.167,.046,.012);
    box(shadow,0,.89,.258,.154,.032,.01);
    for(let i=-2;i<=2;i++)box(0xeac276,i*.022,.89,.265,.014,.016,.006);
    for(let i=0;i<4;i++)box(rubber,0,.724-i*.026,.24,.21,.013,.012);
  });
}

export function windshield(group) {
  const frame = new T.Group();
  group.add(frame);
  assembly(frame, ({box, bar, cylinder}) => {
    // Folded upper rail, its gasket, the silver trim and the two sunblind clips.
    box(shadow, 0,.856,-1.52, 3.4,.228,.115);
    box(black, 0,.739,-1.538, 3.4,.038,.076);
    box(steel, 0,.762,-1.46, 3.4,.006,.007);
    box(0x394954, 0,.79,-1.474, 3.4,.03,.024);
    // Cab roof and side returns come into view when the driver looks around.
    box(0x43515a,0,.883,-.5,3.39,.118,2.12);
    box(0x25323d,0,.822,-1.194,3.24,.023,.038);
    box(steel,0,.802,-1.187,2.44,.012,.021);
    box(shadow,0,.803,-1.025,.776,.058,.231);
    box(rubber,0,.771,-1.025,.726,.012,.174);

    for (const s of [-1,1]) {
      const wall=s*1.655;
      box(shadow,wall,.745,-.484,.131,.188,2);
      box(black,wall,.655,-.479,.102,.036,2);
      box(shadow,wall,-1.16,-.47,.105,1.12,2.13);
      box(black,wall,-.575,-.474,.114,.074,2.1);
      box(steel,wall,-.61,-.476,.153,.013,2.1);
      for (const z of [-1.481,-.473]) {
        box(black,wall,.022,z,.101,1.296,.181);
        box(0x475863,s*1.632,.025,z,.129,1.292,.129);
        box(shadow,s*1.564,.025,z,.022,1.292,.08);
      }
      for (let i=0;i<8;i++) box(black,s*.821,.816,-1.114+i*.026,.49,.02,.013);
      box(rubber, s*.71,.769,-1.442, .138,.055,.05);
      box(steel, s*.71,.765,-1.413, .087,.008,.011);
      // Angled A-posts leave a narrow side window at both edges.
      bar(black, s*1.29,.78,s*1.477,-.73,-1.537,.144,.065);
      bar(0x465664, s*1.289,.78,s*1.476,-.73,-1.491,.113,.056);
      bar(shadow, s*1.289,.78,s*1.476,-.73,-1.456,.081,.024);
      bar(steel, s*1.24,.78,s*1.427,-.73,-1.464,.006,.005);
      bar(rubber, s*1.075,.785,s*1.295,.548,-1.542,.064,.039);
      bar(0x42525f, s*1.08,.798,s*1.306,.558,-1.505,.056,.037);
      for (const y of [.565,.081,-.412]) {
        const x = s*(1.29+(.78-y)*.124);
        cylinder(black,x,y,-1.438,.016,.008,'z');
        cylinder(steel,x,y,-1.432,.010,.006,'z',8);
        box(black,x,y,-1.428,.011,.002,.001,0,.69);
      }
    }
    cylinder(black,.112,-.617,-1.486,.041,.042,'z');
    cylinder(steel,.112,-.617,-1.459,.019,.017,'z',8);
  });
  // Pivot the linkage around its bolt on the sill, not the blade centre.
  const arm = assembly(frame, ({bar,cylinder}) => {
    bar(black,0,0,.633,.224,-.011,.021,.017);
    bar(shadow,.032,-.003,.63,.202,-.01,.012,.01);
    bar(rubber,.33,.196,1.093,.26,-.048,.019,.019);
    bar(black,.494,.216,.636,.232,-.028,.016);
    bar(black,.636,.232,.897,.25,-.028,.016);
    cylinder(0x3a4850,.636,.225,-.005,.022,.018,'z');
    cylinder(steel,.636,.225,.008,.008,.011,'z',8);
  });
  arm.position.set(.112,-.617,-1.49);
  arm.userData.action='wiper';
  const lamp = new T.Mesh(new T.BoxGeometry(.665,.011,.105), new T.MeshBasicMaterial({fog:false}));
  lamp.position.set(0,.764,-1.025);
  lamp.userData.action='light';
  frame.add(lamp);
  const strip = new T.Mesh(new T.BoxGeometry(2.41,.009,.008),lamp.material);
  strip.position.set(0,.736,-1.442);
  frame.add(strip);
  // A transparent band along the top of the glass fades into an unobstructed view.
  const shade = new T.PlaneGeometry(3.5,.38);
  shade.setAttribute('color', new T.Float32BufferAttribute([
    .07,.26,.33,.31, .07,.26,.33,.31, .3,.55,.64,0, .3,.55,.64,0
  ], 4));
  const glass = new T.Mesh(shade, new T.MeshBasicMaterial({
    transparent:true, opacity:.8, vertexColors:true, depthWrite:false, toneMapped:false, fog:false
  }));
  glass.position.set(0,.567,-1.58);
  frame.add(glass);
  return {frame, arm, lamp};
}

function instruments(panel, spec) {
  const face = document.createElement('canvas');
  face.width = 1280;
  face.height = 300;
  const c = face.getContext('2d');
  const texture = new T.CanvasTexture(face);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  const screen = new T.Mesh(new T.PlaneGeometry(.876,.205), new T.MeshBasicMaterial({
    map:texture, fog:false, toneMapped:false
  }));
  screen.position.z = .002;
  panel.add(screen);
  const white = '#f2fcff', green = '#6ff1bd', amber = '#ffbc60', dim = '#abc0cb';
  const font = '"PingFang TC","Microsoft JhengHei",sans-serif';
  function text(value,x,y,size,color,width,align='center') {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px ' + font;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(value,x,y,width);
  }
  function rect(x,y,w,h,r,color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fill();
  }
  function disc(x,y,r,color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fill();
  }
  function ring(radius,w,start,end,color) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.beginPath();
    c.arc(640,150,radius,start,end);
    c.stroke();
  }
  const gradient = c.createLinearGradient(0,0,0,300);
  for (const [t, color] of [[0,'#283338'],[.08,'#627783'],[.43,'#485863'],[1,'#243442']])
    gradient.addColorStop(t,color);
  const start = pi*.75, span = pi*1.5;
  let previous = '';
  return t => {
    const speed = Math.max(0, Math.round(t.speed));
    const target = t.modelTarget ?? spec.levels[t.level];
    const stops = t.path?.stops ?? [];
    const end = t.modelSign ?? stops.at(-1)?.name ?? '';
    const remaining = Math.max(0, (t.path?.length ?? 0) - t.pos);
    const distance = t.modelLength ?? (remaining < 1000 ? Math.ceil(remaining) + ' m' : (remaining/1000).toFixed(1) + ' km');
    const fraction = Math.round(380*t.pos / (t.path?.length || 1));
    const riders = t.riders?.length || 0;
    const key = [speed, target, distance, end, fraction, riders, t.arrived].join('/');
    if (previous === key) return;
    previous = key;
    const lit = t.level ? green : amber;
    rect(0,0,1280,300,0,gradient);
    for (const x of [10,463,817,1270]) for (const y of [16,284]) {
      disc(x,y,8,'#122025');
      disc(x-1,y-1,5,'#a5b1b7');
      rect(x-5,y-2,8,2,0,'#21333e');
    }
    for (const x of [20,830]) {
      rect(x,12,430,276,20,'#11171a');
      rect(x+3,15,424,270,18,'#28343b');
      rect(x+10,21,410,258,12,'#080f18');
      rect(x+17,28,396,244,6,'#0d232e');
    }

    // Speed selector and its independent lamps. The selector may differ from
    // actual speed during braking or acceleration.
    rect(37,28,396,52,5,'#203845');
    disc(60,54,8,lit);
    text('設定速度',84,55,28,white,165,'left');
    text(t.arrived ? '到站' : ['煞停','慢行','巡航','加速'][t.level],408,55,30,lit,108,'right');
    text(target,185,144,96,lit,212);
    text('km/h',355,162,33,dim,105);
    for (let i=0;i<4;i++) {
      const active = i === t.level, x = 49 + i*95;
      rect(x,207,86,51,5,active ? lit : '#293e4b');
      text(['B','P1','P2','P3'][i], x+43,235,29,active ? '#0a2028' : '#91a8b0',68);
    }

    // Large combined speed gauge. A small amber marker is the selected speed.
    disc(640,150,147,'#101a20');
    ring(139,5,0,tau,'#849399');
    disc(640,150,135,'#07151c');
    ring(121,9,start,start+span,'#263e4b');
    if (speed) ring(121,9,start,start+span*speed/spec.scale,spec.tint);
    for (let i=0; i<=40; i++) {
      const angle = start+span*i/40;
      const major = i%5 === 0;
      ring(major ? 111 : 114,major ? 13 : 7, angle-.011, angle+.011, major ? white : '#9db2ba');
      if (major) text(spec.scale*i/40,640+Math.cos(angle)*91,150+Math.sin(angle)*91,18,dim,39);
    }
    const mark = start + span*target/spec.scale;
    disc(640+129*Math.cos(mark),150+129*Math.sin(mark),6,amber);
    text(speed,640,156,83,white,149);
    text('km/h',640,213,25,dim,89);

    rect(847,28,396,52,5,'#203845');
    text(spec.name,862,55,29,spec.tint,184,'left');
    text((t.modelSign?'同桌 ':'乘客 ') + riders,1227,55,27,white,158,'right');
    text(t.modelSign || end + (t.arrived ? ' 到站' : ' 行'),1045,134,60,white,365);
    rect(855,185,380,8,4,'#334852');
    if (fraction > 0) rect(855,185,fraction,8,4,spec.tint);
    text(t.modelSign?'線路':'距終點',862,234,27,dim,116,'left');
    text(distance,1224,231,44,amber,236,'right');
    texture.needsUpdate = true;
  };
}

// The two illumination states share a single texture. The labelled surface
// is the switch itself, so the hit area always follows the physical part.
function keyFace(parent,action,label,tint,w,h,grip=false) {
  const canvas=document.createElement('canvas');
  canvas.width=224;
  canvas.height=224;
  const c=canvas.getContext('2d');
  const rect=(x,y,width,height,radius,color)=>{
    c.beginPath();c.roundRect(x,y,width,height,radius);c.fillStyle=color;c.fill();
  };
  for(const on of [false,true]){
    rect(0,0,224,112,7,'#0b131b');
    rect(4,3,216,105,8,'#72838a');
    rect(7,7,210,100,6,'#101822');
    rect(10,9,204,on?95:88,5,on?tint:'#22313f');
    const ink=on?'#0d1c25':tint;
    if(!grip){
      rect(24,27,15,52,6,ink);
      if(!on)rect(28,31,7,44,4,'#12212a');
    }
    c.font='700 '+(grip?76:60)+'px "PingFang TC","Microsoft JhengHei",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;
    c.fillText(label,grip?112:125,on?58:54,grip?194:150);
    c.translate(0,112);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.repeat.y=.5;
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,fog:false,toneMapped:false}));
  face.userData.action=action;
  parent.add(face);
  return face;
}

function switchBank(group){
  const bank=new T.Group();
  bank.position.set(0,-.362,-1.123);
  bank.rotation.x=-.25;
  group.add(bank);
  const banks=[-1,1].map(()=>{
    const unit=new T.Group();
    bank.add(unit);
    assembly(unit,({box})=>{
      box(black,0,-.016,-.046,.404,.146,.095);
      box(shadow,0,-.008,-.004,.4,.116,.026);
      box(steel,0,.054,-.036,.402,.006,.079);
    });
    return unit;
  });
  const keys=[
    ['horn','鳴笛','#ffd07d'],['wiper','雨刷','#8fdaff'],
    ['light','照明','#99f7d4'],['disco','派對','#f2acff']
  ].map(([action,label,color],i)=>{
    const key=keyFace(banks[i>>1],action,label,color,.19,.097);
    key.position.set(i%2?.099:-.099,0,.025);
    return key;
  });
  return {bank,banks,keys};
}

function controls(group, side) {
  const unit = new T.Group();
  group.add(unit);
  const base=assembly(unit, ({box,cylinder}) => {
    box(shadow,0,0,0,.195,.078,.224);
    box(steel,0,.041,0,.146,.006,.205);
    box(black,0,.046,0,.068,.006,.179);
    for (let i = 0; i < 6; i++) box(shadow,.054,.046,i*.029-.073,.024,.004,.006);
    for (const sign of [-1,1]) cylinder(black,0,.057,sign*.057,.029,.038,'x');
  });
  const pivot = assembly(unit, ({box,cylinder}) => {
    box(steel,0,.068,0,.035,.135,.026);
    box(shadow,0,.07,.015,.02,.089,.006);
    cylinder(rubber,0,.131,0,.032,.15,'x');
    for (const s of [-1,1]) {
      cylinder(steel,s*.065,.131,0,.034,.008,'x');
      cylinder(black,s*.079,.131,0,.035,.019,'x');
      cylinder(side < 0 ? 0xb33d2a : 0x429a89,s*.09,.131,0,.023,.005,'x');
    }
    for (let i=-4; i<=4; i++) cylinder(0x26313a,i*.013,.131,0,.033,.004,'x');
  });
  pivot.position.y = .055;
  const action=side<0?'brake':'power';
  base.userData.action=pivot.userData.action=action;
  const tag=keyFace(pivot,action,side<0?'煞停':'加速',side<0?'#ff9b84':'#72f2be',.127,.057,true);
  tag.position.set(0,.142,.034);
  tag.rotation.x=-.42;
  return {unit, pivot, tag};
}

export function createCockpit(sys) {
  const spec = systems[sys] || systems.tra;
  const group = new T.Group();
  group.name = '駕駛台';
  const {frame,arm,lamp} = windshield(group);
  const panel = new T.Group();
  panel.position.set(0,-.524,-1.055);
  panel.rotation.x = -.37;
  group.add(panel);
  assembly(group, ({box,cylinder}) => {
    box(shadow,0,-1.117,-1.21,4.8,.902,.9);
    box(spec.body,0,-.665,-1.205,4.8,.028,.91);
    box(rubber,0,-.692,-.751,4.8,.041,.035);
    box(steel,0,-.713,-.74,4.8,.006,.009);
    box(black,0,-1.46,0,5,.08,2.51);
    box(shadow,0,-1.416,-.318,.938,.018,.817);
    for (let i=-12;i<=12;i++) box(rubber,i*.036,-1.402,-.318,.017,.014,.785);
    box(black,0,-.917,-.752,.697,.331,.022);
    box(0x415360,0,-.917,-.737,.678,.316,.018);
    for (let i=0;i<11;i++) box(rubber,0,-.812-i*.021,-.726,.53,.011,.012);
    for (const s of [-1,1]) {
      box(rubber,s*.635,-.972,-.756,.51,.437,.012);
      box(spec.body,s*.635,-.972,-.745,.492,.42,.015);
      cylinder(black,s*.462,-.834,-.73,.029,.018,'z');
      cylinder(steel,s*.462,-.834,-.717,.019,.009,'z');
      box(black,s*.462,-.834,-.71,.005,.028,.006);
    }
    box(black,0,-.638,-1.59,4.8,.042,.065);
    box(steel,0,-.609,-1.571,4.8,.007,.021);
    box(rubber,0,-.648,-.954,.838,.014,.081);
    box(steel,0,-.64,-.986,.813,.006,.01);
    for (const s of [-1,1]) {
      cylinder(steel,s*.386,-.636,-.944,.011,.007,'y',8);
      box(black,s*.386,-.632,-.944,.012,.002,.003);
    }
    // Recessed demister vents, guard rails and stop button on the side shelf.
    for (const s of [-1,1]) {
      for (let i=0;i<5;i++) box(black,s*.862,-.646,-1.392-i*.024,.425,.008,.012);
      box(0x35444d,s*.848,-.623,-1.17,.42,.096,.282,-.09);
      for (let i=0; i<5; i++) {
        const x = s*(.706+i*.067);
        cylinder(black,x,-.572,-1.233,.029,.02);
        cylinder(i === 4 ? 0xe2a839 : steel,x,-.559,-1.233,.021,.019);
        box(rubber,x,-.547,-1.233,.011,.024,.034,.31);
      }
      for (let i=0;i<3;i++) {
        const x = s*(.706+i*.07);
        cylinder(rubber,x,-.562,-1.125,.025,.016);
        cylinder([0x3e9386,0xf2ba58,0x99aeb8][i],x,-.547,-1.125,.019,.018);
      }
      cylinder(0xf2ba54,s*.951,-.562,-1.121,.051,.012);
      cylinder(black,s*.951,-.548,-1.121,.031,.018);
      cylinder(0xbf3224,s*.951,-.525,-1.121,.043,.031);
    }
  });
  assembly(panel, ({box,cylinder}) => {
    box(black,0,0,-.07,1.252,.255,.127);
    box(spec.body,0,-.003,-.031,1.219,.239,.059);
    box(0x8798a1,0,.123,-.049,1.262,.008,.144);
    box(rubber,0,.111,.014,1.26,.018,.042);
    box(black,0,0,-.009,.901,.225,.019);
    for (const s of [-1,1]) {
      // Machined selector housing, lighted windows and an intercom grille.
      const x = s*.532;
      box(0x25323a,x,0,-.002,.137,.21,.012);
      if (s<0) {
        for (let i=0;i<7;i++) box(black,x,.079-i*.012,.007,.107,.007,.005);
        for (const k of [-1,1]) {
          cylinder(black,x+k*.033,-.046,.016,.027,.024,'z');
          cylinder(steel,x+k*.033,-.046,.03,.019,.013,'z');
          box(black,x+k*.033,-.046,.039,.006,.022,.008,0,k*.5);
        }
      } else {
        for (let j=0;j<4;j++) {
          box(black,x,.069-j*.046,.007,.109,.04,.012);
          box([0x55cfaa,0x4c878b,0xe3ae51,0x415262][j],x,.069-j*.046,.016,.092,.026,.012);
        }
      }
    }
  });
  const display = instruments(panel,spec);
  const brake = controls(group,-1), power = controls(group,1);
  const {bank,banks,keys}=switchBank(group);
  // Tint the cab finishes only. No scene light is added, so scenery and
  // approaching trains retain their outdoor colours.
  const paint=[];
  group.traverse(obj=>{
    if(obj.material?.isMeshLambertMaterial && obj!==arm)paint.push(obj.material);
  });
  function resize(aspect) {
    frame.scale.x=aspect/1.7;
    const compact=Math.min(1,aspect*.928);
    panel.scale.setScalar(compact);
    bank.scale.x=Math.min(1,aspect*1.43);
    // Split the two banks for a clear view down the rails when space allows.
    const gap=Math.min(.441, Math.max(.203,aspect*.568-.203));
    banks[0].position.x=-gap;
    banks[1].position.x=gap;
    for(const [i,handle] of [brake,power].entries()){
      handle.unit.scale.setScalar(compact);
      const phone=aspect<.75;
      handle.unit.position.set((i?1:-1)*(phone?.465:.538)*compact,(phone?-.432:-.493)-.155*compact,-.93);
    }
  }
  let phase=0, hue=0, press=0;
  function update(t,dt=1/60) {
    display(t);
    const {light=true,disco=false,wiper=false}=t.props||{};
    const horn=t.hornUntil>performance.now();
    const step=Math.min(.1,Math.max(0,dt));
    if(wiper)phase=(phase+step*2.9)%tau;
    else phase=Math.max(0,Math.min(phase,tau-phase)-step*3.7);
    arm.rotation.z=1.34*(1-Math.cos(phase));
    press=horn?Math.min(1,press+step*16):Math.max(0,press-step*8);
    for(const key of keys){
      const action=key.userData.action;
      const active=action==='horn'?horn:action==='light'?light:action==='wiper'?wiper:disco;
      key.material.map.offset.y=active?0:.5;
      key.position.z=.026-.016*(action==='horn'?press:Number(active));
      if(action==='horn')key.position.y=-press*.009;
    }
    hue=(hue+step*.21)%1;
    if(disco)lamp.material.color.setHSL(hue,.9,.57);
    else lamp.material.color.setHex(light?0xfff2c7:0x29323a);
    for(const [i,mat] of paint.entries()){
      mat.color.setScalar(light?1:.14);
      if(disco)mat.emissive.setHSL((hue+i*.033)%1,.92,light?.09:.065);
      else mat.emissive.setHex(0);
    }
    brake.pivot.rotation.x=t.level===0?.36:-.18;
    power.pivot.rotation.x=.31-(t.modelTarget==null?t.level*.21:t.modelTarget/86*.63);
    brake.tag.material.map.offset.y=t.level===0?0:.5;
    power.tag.material.map.offset.y=t.level>0?0:.5;
    return !!(disco||wiper||phase||horn||press);
  }
  resize(1.7);
  return {group,update,resize};
}
