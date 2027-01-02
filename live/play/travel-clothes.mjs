// Tailored around the avatar's bind pose, forward along -Z. Long contours
// use fitted rings, with narrow strips for stitched edges and fastenings.
// Everything is baked into the same rigidly weighted mesh as the head.
const canvas=0xf6e8d7,brass=0xc4965d,leather=0x754125,ink=0x292a2c;
const pi=Math.PI;
function shade(rgb,t){
  const scale=v=>Math.round(Math.min(255,v*t));
  return (scale(rgb>>16)<<16)|(scale((rgb>>8)&255)<<8)|scale(rgb&255);
}

export function tailor({bone,part,loft,hips,chest,bag,skin,style,pack,outfit,uniform,coat,trim,pants}){
  const slim=style===1||style===3;
  const anorak=!uniform&&outfit===2,shell=!uniform&&outfit===3;
  const hood=anorak||shell;
  const narrow=slim?.93:1;
  const dark=shade(coat,.68),crease=shade(coat,.83),selvedge=shade(pants,1.19);
  const arms=[],shoulder=slim?.138:.151;
  // Most tabs are only a few pixels across at platform distances.
  function tab(b,c,x,y,z,w,h,d,rz=0,rx=0,shape=.35){
    part(b,c,x,y,z,w,h,d,shape,rz,rx,6);
  }
  // Follow several points on a moving piece of clothing. Use four
  // corners for a woven band, as opposed to a round cord.
  function band(b,col,w,d,path){
    loft(b,col,path.map(([x,y,z,l=1])=>[y,w,d,x,z,l]),4,.55);
  }
  const body=(c,rows,n=8,k=.8)=>loft(chest,c,rows,n,k);
  const stud=(x,y,z,c=brass,r=.009)=>body(c,[[y-r*.49,r*.72,.005,x,z,.71],[y,r,.006,x,z],[y+r*.49,r*.72,.005,x,z,1.15]],4);

  // Waist and collar are separate so the shirt overlaps the trousers
  // when the wearer sits down or turns at the waist.
  loft(hips,pants,[
    [-.045,.173,.099,0,.007,.73],[-.029,.228,.161,0,.004,.89],
    [.028,.235,.171,0,.004,1],[.083,.208,.144,0,.006,.83]
  ],8,.75);
  body(skin,[
    [.344,.125,.103,0,.01,.63],[.389,.085,.084,0,.008,.98],
    [.44,.087,.088,0,.008,.64],[.482,.113,.094,0,.004,.64]
  ]);
  const breadth=(hood?.287:.277)*narrow;
  const bottom=uniform?.045:anorak?-.005:shell?.012:.001;
  const w=(hood?.261:.247)*narrow;
  const waist=(hood?.24:slim?.213:.228);
  body(coat,[
    [bottom,w*1.012,.181,0,.006,.72],
    [bottom+.008,w*1.031,.192,0,.004,.86],
    [.064,w*.959,.181,-.001,.002,.95],
    [.083,w*.942,.177,.001,.001,.81],
    [.099,w,.192,.003,.001,.89],
    [.132,waist,.169,.001,.005,.98],
    [.211,breadth*.92,.177,0,0,.93],
    [.277,breadth,.196,0,-.003,1.03],
    [.323,breadth,.169,0,0,.97],
    [.351,breadth*.875,.138,0,.004,1.14],
    [.371,.127,.11,0,.004,.94],
    [.372,.076,.075,0,.003,.63]
  ],12,.78);
  if(uniform){
    body(0x203045,[[.039,.245,.192,0,0,.72],[.051,.275,.208],[.079,.263,.202]],8,.68);
    tab(chest,brass,0,.064,-.101,.048,.029,.009);
    tab(chest,ink,0,.064,-.107,.028,.016,.005);
    body(canvas,[[.208,.005,.021,0,-.092],[.293,.083,.034,0,-.091],[.341,.106,.043,0,-.07],[.366,.108,.099,0,-.013]],8,.55);
    body(0xad382b,[[.193,.005,.009,0,-.098],[.208,.033,.012,0,-.11],
      [.294,.018,.011,0,-.114],[.332,.028,.013,0,-.101],[.344,.019,.011,0,-.089]],6);
    tab(chest,brass,0,.253,-.12,.027,.007,.004);
    for(const s of [-1,1]){
      tab(chest,canvas,.031*s,.34,-.066,.038,.055,.021,-s*.57,.45);
      tab(chest,dark,s*.102,.353,.006,.089,.019,.059,-s*.19);
      for(const dx of [.107,.122])tab(chest,brass,s*dx,.362,.005,.008,.008,.049,-s*.19);
      band(chest,dark,.019,.017,[[0,.157,-.086],[.039*s,.256,-.095],[.054*s,.291,-.092],[.078*s,.344,-.056]]);
    }
    tab(chest,brass,-.074,.244,-.084,.052,.022,.013);
    tab(chest,canvas,-.074,.245,-.091,.041,.011,.004);
    stud(-.012,.121,-.095);stud(-.012,.163,-.095);
  }else if(anorak){
    // Half-zip pullover, welt chest and box-pleated hand warmer.
    body(crease,[[-.01,w*.92,.166,0,0,.62],[-.002,w,.191],[.017,w*1.014,.197]],12,.76);
    body(crease,[[.029,.207,.031,0,-.074,.7],[.039,.219,.05,0,-.074],
      [.094,.188,.065,0,-.071,.93],[.144,.163,.042,0,-.074,.69]],8,.46);
    tab(chest,coat,0,.129,-.102,.177,.037,.017,0,-.17);
    for(const s of [-1,1]){
      stud(s*.072,.128,-.113,0x938379,.007);
      band(chest,trim,.005,.006,[[s*.093,.04,-.097],[s*.079,.109,-.098]]);
      band(chest,ink,.005,.008,[[s*.083,.259,-.095],[s*.077,.319,-.087],[s*.067,.346,-.075]]);
      tab(chest,ink,s*.083,.259,-.096,.009,.019,.012);
    }
    band(chest,dark,.018,.013,[[0,.199,-.093],[0,.28,-.102],[0,.347,-.074]]);
    band(chest,0xbfb098,.004,.008,[[0,.205,-.101],[0,.281,-.107],[0,.344,-.081]]);
    tab(chest,brass,0,.266,-.112,.008,.024,.008);
    body(canvas,[[.307,.013,.019,0,-.088],[.36,.098,.029,0,-.061],[.377,.11,.084,0,-.026]],8,.61);
  }else{
    // A contrasting inner layer runs under both lapels. Each ring follows
    // the chest profile rather than floating on a flat decal.
    const tuck=outfit===0;
    body(0xffecdc,[
      [tuck?.083:.018,tuck?.121:.14,.018,0,-.089,.65],
      [tuck?.095:.028,.133,.031,0,-.087,.96],
      [.114,.113,.039,0,-.079,.91],[.135,.108,.036,.002,-.078,1.05],
      [.218,.082,.035,0,-.083,.98],[.277,.076,.029,0,-.094,.98],
      [.329,.079,.035,0,-.076,.99],[.359,.092,.035,0,-.062,.98],
      [.372,.088,.058,0,-.035,.76]
    ],8,.63);
    if(tuck){
      body(pants,[[.012,.161,.029,0,-.086],[.089,.122,.033,0,-.084]],8,.48);
      tab(chest,0x533924,0,.085,-.102,.126,.025,.01);
      tab(chest,brass,0,.085,-.11,.034,.024,.008);
      tab(chest,0x563f30,0,.085,-.115,.022,.014,.005);
    }
    if(shell){
      band(chest,0xc0986b,.003,.005,[[0,.029,-.105],[0,.14,-.1],[0,.268,-.111],[0,.33,-.097]]);
      for(const [y,z] of [[.073,-.107],[.155,-.099],[.223,-.103],[.298,-.105]])stud(-.004,y,z,0x9c724a,.007);
    }
    for(const s of [-1,1]){
      const edge=[[s*.069,bottom,-.084,.63],[s*.058,.078,-.089,.89],
        [s*.044,.142,-.086],[s*.036,.223,-.096],[s*.033,.277,-.101],
        [s*.034,.327,-.087],[s*.044,.364,-.058,1.07]];
      band(chest,dark,.03,.031,edge);
      band(chest,coat,.031,.032,edge.map(([x,y,z,l])=>[x+s*.009,y,z-.005,l]));
      if(s===1)for(const [x,y,z] of [[.069,.033,-.106],[.064,.089,-.109],
        [.053,.146,-.107],[.046,.207,-.116],[.043,.272,-.123],[.044,.314,-.113]])stud(x,y,z,shell?brass:0x624b3d,.007);
      const x=s*(slim?.077:.083);
      if(shell){
        tab(chest,crease,x,.088,-.083,.069,.085,.021,-s*.104);
        tab(chest,trim,x,.116,-.1,.074,.032,.013,-s*.174);
        stud(x+s*.014,.113,-.108,0x876338);
      }else{
        tab(chest,crease,x,.226,-.079,.061,.075,.023,-s*.055);
        tab(chest,coat,x,.223,-.084,.057,.068,.021,-s*.055);
        tab(chest,trim,x,.255,-.096,.069,.026,.015,-s*.064);
        stud(x,.255,-.106,0x8e664a,.008);
      }
    }
    body(canvas,[[.354,.076,.026,0,-.075,.82],[.362,.089,.019,0,-.075],[.371,.088,.017,0,-.067]],8,.62);
  }
  if(!uniform){
    if(!hood)body(crease,[[.262,.192,.051,0,.063,.88],[.267,.189,.054,0,.064,1.06]],8,.71);
    if(hood){
      body(crease,[[.239,.057,.023,0,.093,.6],[.298,.201,.081,0,.089,.92],
        [.354,.226,.109,0,.077,1.05],[.39,.193,.087,0,.074,.88]],10);
      body(dark,[[.342,.154,.105,0,.024],[.38,.169,.124,0,.031,.66],[.393,.143,.085,0,.045,.56]],8);
    }else{
      body(crease,[[.348,.169,.112,0,.024],[.381,.13,.096,0,.025,.96],[.394,.108,.096,0,.021,1.07]]);
    }
    for(const s of [-1,1]){
      body(hood?trim:coat,[
        [hood?.286:.303,.008,.011,s*(hood?.009:.086),-.106,.62],
        [.331,hood?.051:.065,.034,s*(hood?.046:.061),-.087,1.04],
        [.36,.067,.056,s*.065,-.052,1.05],
        [.383,.043,.054,s*.062,-.014,1.19],
        [hood?.396:.39,.022,.038,s*.054,.009,1.05]
      ],6,.7);
    }
  }


  // Pack straps bend forward at the collar and curve back under the
  // upper arms. Bag-attached pieces vanish with the pack when seated.
  if(pack===1){
    const hide=0x965328,edge=0x653a20,flap=0xbf7432;
    loft(bag,hide,[
      [.022,.174,.09,0,.15,.59],[.041,.213,.139,0,.157,.86],
      [.135,.226,.153,0,.157],[.245,.212,.137,0,.15,.93],
      [.3,.186,.116,0,.147],[.318,.135,.077,0,.139,1.06]
    ],8,.52);
    loft(bag,edge,[[.026,.184,.118,0,.156,.63],[.043,.22,.148,0,.156],[.064,.227,.147,0,.156]],8,.49);
    tab(bag,edge,0,.248,.218,.206,.123,.061);
    tab(bag,flap,0,.257,.216,.211,.117,.078);
    tab(bag,hide,0,.115,.246,.166,.083,.047);
    tab(bag,flap,0,.148,.263,.166,.039,.024);
    tab(bag,0xd29b5f,0,.257,.255,.051,.031,.009);
    for(const s of [-1,1]){
      const path=[[s*.124,.102,-.019,.61],[s*.112,.188,-.064],
        [s*.104,.267,-.084],[s*.105,.328,-.068],
        [s*.096,.369,-.018,1.14],[s*.094,.372,.034,1.1]];
      band(bag,edge,.032,.02,path);
      band(bag,hide,.024,.017,path.map(([x,y,z,l])=>[x,y,z-.006,l]));
      band(bag,hide,.034,.026,[[s*.078,.243,.149],[s*.089,.327,.084],[s*.094,.371,.032]]);
      tab(bag,brass,s*.104,.259,-.097,.028,.031,.009,-s*.077);
      tab(bag,leather,s*.104,.26,-.104,.02,.014,.007,-s*.077);
      band(bag,edge,.026,.024,[[s*.061,.127,.262,.76],[s*.061,.191,.253],[s*.061,.236,.252]]);
      tab(bag,brass,s*.061,.193,.269,.026,.029,.008);
    }
  }else if(pack===2){
    const ochre=0xb77e42;
    band(bag,ochre,.024,.017,[[.142,.063,-.101],[.079,.147,-.093],[.009,.243,-.11],
      [-.051,.314,-.108],[-.087,.365,-.04],[-.091,.379,.005]]);
    band(bag,ochre,.023,.023,[[.143,.031,-.097],[.137,.052,.012],[.08,.144,.081],[.012,.218,.097],
      [-.038,.292,.098],[-.079,.359,.079],[-.091,.379,.005]]);
    tab(bag,brass,-.024,.278,-.122,.031,.017,.011,.57);
    loft(bag,0x79461f,[
      [-.054,.121,.051,.146,-.097,.6],[-.04,.163,.079,.142,-.095,.89],
      [.063,.158,.074,.137,-.096],[.076,.142,.067,.137,-.092,.81]
    ],8,.39);
    tab(bag,ochre,.142,.009,-.131,.143,.116,.026,.044);
    tab(bag,leather,.138,.046,-.14,.153,.069,.018,.044);
    tab(bag,0xd0944f,.138,.053,-.146,.154,.067,.017,.044);
    tab(bag,leather,.14,.015,-.157,.021,.079,.011,.044);
    tab(bag,brass,.14,.015,-.165,.032,.026,.006,.044);
    tab(bag,leather,.14,.016,-.17,.016,.012,.004,.044);
  }else if(pack===3){
    // Rangefinder with a stepped metal lens barrel and blue glass.
    for(const s of [-1,1])band(chest,0x392e26,.012,.014,[
      [s*.048,.185,-.131],[s*.048,.287,-.124],[s*.048,.341,-.099],
      [s*.052,.374,-.062],[s*.054,.384,.014]
    ]);
    tab(chest,ink,0,.155,-.137,.133,.078,.074);
    tab(chest,0x76675b,0,.188,-.14,.134,.017,.066);
    tab(chest,0x29282a,.011,.199,-.14,.045,.022,.04);
    tab(chest,ink,.044,.199,-.138,.02,.012,.022);
    tab(chest,0x998776,-.041,.174,-.177,.024,.012,.005);
    for(const [r,z,c] of [[.069,-.171,0x10171d],[.062,-.183,0x807568],
      [.056,-.189,ink],[.043,-.195,0x16252d]]){
      part(chest,c,.008,.154,z,r,.021,r,.94,0,pi/2,8);
    }
    tab(chest,0x91b6b7,.016,.161,-.206,.013,.007,.005,.6);
  }

  for(const s of [-1,1]){
    const stride=(slim?.009:.014)*s;
    const thigh=bone(hips,.062*s,0,0),shin=bone(thigh,stride,-.284,0);
    const arm=bone(chest,s*shoulder,.323,0),elbow=bone(arm,0,-.181,0);
    const ankle=bone(shin,stride,-.29,0);
    arms.push({s,thigh,shin,ankle,arm,elbow});
    // A slight splay separates the shoes while retaining the Y position
    // of every pivot. It is part of the bind pose, including during a sit.
    function trouser(joint,c,rows,n=8,k=.9){
      const length=joint===shin?.29:.284;
      loft(joint,c,rows.map(([y,w,d,x=0,z=0,t=1])=>[y,w,d,x-stride*y/length,z,t]),n,k);
    }

    // Loose tapered trousers. The knee crease sits on the thigh side of
    // the bend. The shin goes high enough to cover the pivot in a deep sit.
    trouser(thigh,pants,[
      [-.313,.076,.077,0,.003,.6],[-.28,.099,.103,0,-.003,.81],
      [-.247,.107,.119,-s*.002,-.006,1.09],[-.236,.105,.107,s*.003,-.004,.69],
      [-.171,.116,.115,0,-.002],[-.093,.125,.136,s*.001,0,.97],
      [-.045,.126,.15,s*.002,0,1.01],[-.019,.126,.158,-s*.002,0,.83],
      [.019,.118,.139,0,.005,.84],[.051,.105,.127,0,.009,.65]
    ],8,.77);
    trouser(shin,pants,[
      [-.232,.077,.085,0,.002,.71],[-.2,.084,.085,0,.006,.95],
      [-.172,.097,.101,-s*.002,.008,.89],[-.12,.101,.111,0,.009,1.01],
      [-.059,.102,.105,-s*.003,.006,1.04],[-.044,.104,.108,s*.001,-.003,.78],
      [-.015,.097,.103,0,-.002,1.03],[.022,.091,.09,0,0,.83],
      [.04,.061,.064,0,-.003,.65]
    ],8,.79);
    trouser(shin,slim&&!uniform?(anorak?0xbdafa1:0x908480):selvedge,[
      [-.245,.086,.084,0,.005,.6],[-.241,.096,.096,0,.006,.93],
      [-.212,.099,.098,0,.005,1.04],[-.207,.092,.094,0,.005,1.13]
    ],8,.65);
    trouser(shin,uniform?ink:skin,[[-.303,.044,.055,0,.004,.73],[-.271,.049,.055],
      [-.229,.061,.062,0,.004,.81]],6);
    const runner=uniform?0x302e2b:slim?anorak?0x9e8874:0xead3ae:0x54473a;
    const sole=uniform?ink:slim?0xb49c7f:0x2a2623;
    loft(ankle,sole,[[-.083,.088,.169,0,-.036,.59],[-.074,.101,.189,0,-.038],
      [-.061,.101,.191,0,-.037,1.06]],8,.57);
    loft(ankle,uniform?0x211e1c:slim?canvas:0xc9ac83,[
      [-.064,.103,.195,s*.002,-.036,.83],[-.053,.104,.194,s*.002,-.037],
      [-.043,.097,.181,s*.004,-.036,1.03]
    ],8,.55);
    loft(ankle,runner,[
      [-.056,.097,.177,s*.003,-.036,.74],[-.033,.094,.169,s*.004,-.037,.98],
      [-.019,.083,.134,s*.003,-.019,1.12],[.003,.081,.102,0,-.005,.84],
      [.012,.068,.078,0,.001,.67]
    ],8,.66);
    if(!uniform){
      band(thigh,selvedge,.006,.012,[[s*.047,-.197,-.039],[s*.05,-.113,-.048],[s*.04,-.07,-.059]]);
      band(ankle,shade(runner,.74),.031,.012,[[0,-.049,.05],[0,-.009,.047],[0,.008,.042]]);
      for(let i=0;i<3;i++)tab(ankle,slim&&!anorak?0xfff1d8:0xc4a685,s*.006,
        -.013+.01*i,-.079+.013*i,.055-i*.007,.006,.008,i%2?-.17:.17);
    }

    // Soft shoulders, two tuck folds at the elbow and either a turned
    // sleeve or the gathered cuff of the windbreaker.
    const sw=(hood?.102:.096)*narrow;
    loft(arm,coat,[
      [-.216,.066,.075,0,0,.57],[-.189,sw,.096,s*.001,.004,.87],
      [-.17,sw*1.06,.102,s*.004,0,1.03],[-.148,sw*.966,.093,0,.002,.67],
      [-.134,sw*1.025,.099,s*.003,.001,1.04],[-.08,sw*.966,.101,s*.002,.001,.97],
      [-.032,sw,.111,-s*.004,.001,.99],[.005,sw*.94,.105,-s*.011,.002,1.09],
      [.026,sw*.661,.077,-s*.019,.006,1.11],[.032,.041,.051,-s*.023,.007,1.04]
    ],8,.91);
    const cuff=uniform||shell?.151:anorak?.1:.048;
    loft(elbow,coat,[
      [-cuff,.068,.072,0,.003,.76],[-cuff*.76,sw*.85,.082,s*.002,-.002,1.04],
      [-cuff*.48,sw*.906,.089,0,-.004,.87],[-.008,sw,.097,s*.002,0,1.01],
      [.026,.074,.084,0,.001,.89],[.035,.051,.067,0,.001,.69]
    ],8);
    const roll=uniform?.018:shell?.024:.039;
    loft(elbow,uniform?crease:hood?dark:trim,[
      [-cuff-roll*.57,.073,.075,0,.001,.64],[-cuff-roll*.41,.089,.089,0,.001,.88],
      [-cuff+roll*.49,.103,.103,0,.001,1.11],[-cuff+roll*.59,.094,.096,0,.001,.93]
    ],8,.8);
    if(uniform)loft(elbow,brass,[[-.151,.102,.104,0,.001],[-.143,.108,.11,0,.001]],8,.8);
    if(!uniform&&!shell){
      loft(elbow,skin,[[-.182,.042,.043,0,0,.87],[-.145,.047,.047],
        [-.104,.057,.054],[-cuff,.068,.067,0,.002,.76]],8);
      if(s===-1&&outfit!==0){
        loft(elbow,ink,[[-.157,.055,.056],[-.14,.057,.059]],6);
        tab(elbow,0x4c5053,s*.026,-.147,-.005,.011,.03,.032,0,0,.89);
      }
    }
    loft(elbow,skin,[
      [-.222,.038,.059,0,-.006,.77],[-.2,.045,.063,0,-.003],
      [-.173,.043,.047],[-.15,.047,.051,0,.001,.83]
    ],8,.84);
    // Four gently curled fingers plus an opposing thumb. Their position
    // deliberately leaves room for the handheld bell on the same joint.
    for(let j=0;j<4;j++){
      const size=[.038,.041,.039,.033][j],z=-.027+j*.016;
      tab(elbow,skin,-s*.004,-.215-size*.4,z,.027,size+.012,.018,-s*.22,.086,.81);
    }
    tab(elbow,skin,-s*.014,-.199,-.032,.026,.052,.026,-s*.36,.48,.85);
  }
  return arms;
}
