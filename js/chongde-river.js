'use strict';
// K39+900–57+800. TRA bridge inventory, p.61, nos.79–86.
// https://www.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=61
// The original and second tracks have different surveyed chainages. Fit
// the banks between the portals and the points on the common game axis.
const chongdeRivers=[[2810,2850],[6800,7280],[11014,11046],[13446,13525.2],[16917,17016]];

function chongdeBridges(api,{lot,paint,concrete,beam,bed,water}){
  const {T,scene,ribbon,shrub,tree}=api;
  const sea=fr(7900).y-18;
  // Keep Lambert bridge shadows while breaking up the pale slate with
  // a second, small-scale grain. The same gravel darkens as it gets wet.
  bed.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 shingle=texture2D(map,vUv).rgb;
      vec3 stones=texture2D(map,vec2(vUv.y,-vUv.x)*.218).rgb;
      vec3 vein=texture2D(map,vUv*.061+shingle.xy*.008).rgb;
      diffuseColor.rgb*=shingle*(stones*.77+.37)*(vein*.93+.23);
    `);
  };
  const dark=0x454f51,zinc=0x829190,pearl=0xc6c7bd;
  const sides=[-1,1],steel=paint(0x657473);
  function surface(a,b,mat,p,t,idx,colors){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(t,2));
    if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);
    mesh.receiveShadow=true;scene.add(mesh);R3x.yilanTiles.push([mesh,a,b]);
  }
  // River bed meets precisely the same beach profile on the upstream
  // and downstream lips. Water descends over the alluvial fan to sea level.
  function gorge(a,b,i){
    const wide=i===1,span=b-a,center=(a+b)*.5;
    const low=fr(center).y-[7.4,12.8,8.9,8.5,12.9][i];
    const datum=x=>low+(sea-low)*smooth(18,chongdeShore(center)-2,-x)
      +Math.max(0,Math.min(2.84,x*.021))+(wide?10.9*smooth(150,218,x):0);
    const channels=x=>{
      const bend=Math.sin(x*.039+i*2.28)+.38*Math.sin(x*.13);
      const middle=wide?center+16*bend+.22*x:center+bend*span*.038;
      const half=wide?26+6*Math.cos(.059*x):Math.min(span*.072,4.7)*(.96+.18*bend);
      return [middle-half,middle+half];
    };
    const p=[],t=[],idx=[],colors=[],tone=new T.Color(),grid=[],banks=[];
    const shore=chongdeShore(center);
    for(let x=-shore-4;x<(wide?224:201);x+=2.37)grid.push(x);
    // Add the coast breakpoints at both lips for an exact seam. The
    // seaward limit can vary substantially across a wide river mouth.
    for(const s of [a,b])for(const [x] of chongdeSection(s,fr(s).y))grid.push(x);
    const w=[...new Set(grid)].sort((a,b)=>a-b);
    const edge=(s,x)=>{
      const y=fr(s).y,row=chongdeSection(s,y);
      for(let j=1;j<row.length;j++)if(x<=row[j][0]){
        const [u,v]=row[j-1],[r,h]=row[j];
        return y+v+(h-v)*clamp((x-u)/(r-u),0,1);
      }
      return y+row.at(-1)[1];
    };
    for(const [k,x] of w.entries()){
      const [l,r]=channels(x),h=datum(x),m=(l+r)*.5;
      const q=wide?Math.sin(x*.053)*.24+.12*rnd(k):-.51;
      const n=edge(a,x),v=edge(b,x),strand=smooth(shore-21,shore+1,-x);
      const scatter=.26*Math.sin(x*.49)+.17*Math.sin(x*.13+i);
      const rows=[
        [a,n,0x767e48],[a+(l-a)*.075,n-.23,0x959962],
        [a+(l-a)*.24,h+2.35,0x8c8c72],[a+(l-a)*.39,h+2.16+scatter,0x9d9e86],
        [a+(l-a)*.61,h+1.74+scatter,0xbcb49f],[l-(l-a)*.18,h+.93+scatter,0xb4ada2],
        [l-(l-a)*.06,h+.29,0x89877a],[l,h-.035,0x7b7463],
        [l+(r-l)*.18,h-.69,0x73736e],[m-(r-l)*.12,h+.36*q,0x928c7c],
        [m+(r-l)*.14,h+q,0xc5bc9f],[r-(r-l)*.12,h-.54,0x6b6c61],
        [r,h-.083,0x867f6f],[r+(b-r)*.07,h+.37,0x918e77],
        [r+(b-r)*.23,h+.86+scatter,0xb9b29f],[r+(b-r)*.44,h+1.82+scatter,0xbab6a4],
        [r+(b-r)*.67,h+2.22+scatter,0x969883],[b-(b-r)*.09,v-.23,0x918c61],[b,v,0x798347]
      ];
      banks.push(rows);
      const count=rows.length;
      for(const [j,[s,y,c]] of rows.entries()){
        const f=fr(s),u=p.length/3,fade=strand*smooth(0,.16,Math.min(s-a,b-s)/span);
        p.push(f.x+f.rx*x,y+(sea-.77-y)*fade,f.z+f.rz*x);
        t.push(x*.18,s*.17);
        tone.setHex(c).multiplyScalar((.67+.39*rnd(u+i))*(.56+.44*smooth(4,14,Math.abs(x-3))));
        colors.push(tone.r,tone.g,tone.b);
        if(j&&k)idx.push(u-count-1,u-1,u-count,u-count,u-1,u);
      }
    }
    surface(a,b,bed,p,t,idx,colors);
    const wp=[],wt=[],tri=[];
    for(const [k,x] of w.entries()){
      const [l,r]=channels(x);
      for(const s of [l-1,r+1]){
        const f=fr(s),u=wp.length/3;
        wp.push(f.x+f.rx*x,datum(x)-.11*smooth(shore-6,shore,-x),f.z+f.rz*x);
        wt.push(s*.09,x*.059);
        if(k&&s>l)tri.push(u-3,u-1,u-2,u-2,u-1,u);
      }
    }
    surface(a,b,water,wp,wt,tri);
    // Sample the actual sloping banks rather than burying stones in
    // the steeper fans at the two short tunnels.
    const bankY=(s,x)=>{
      const k=w.findIndex(u=>u>x),m=Math.max(k,1);
      function on(rows){
        for(let j=1;j<rows.length;j++)if(s<=rows[j][0]){
          const [a,y]=rows[j-1],[b,h]=rows[j];
          return y+(h-y)*clamp((s-a)/(b-a),0,1);
        }
        return rows.at(-1)[1];
      }
      const left=on(banks[m-1]),right=on(banks[m]);
      return left+(right-left)*clamp((x-w[m-1])/(w[m]-w[m-1]),0,1)-fr(s).y;
    };
    const stone=[0x88857c,0xb9b39f,0x827e72,0x837665,0xc1bca8];
    for(let j=0;j<(wide?1050:202);j++){
      const k=j*59+a,x=-shore+21+rnd(k+3)*(shore+87);
      const side=j%2,bank=channels(x)[side],u=.025+.89*rnd(k+17);
      const s=bank+((side?b:a)-bank)*u;
      if(x<40-shore&&u>.51)continue;
      const r=.36+(wide?1.96:1.42)*rnd(k+83);
      const v=bankY(s,x)-.12*r;
      lot(s,x)(0,0,v,r*1.68,r*1.83,r,stone[j%5],'rock',.42*rnd(k+2),0,k);
      if(u>.48&&j%4===0&&Math.abs(x)>18){
        shrub(s,x,v,2.14*r,1.53*r,k);
        if(wide&&j%7===0)tree(s,x,v,3+rnd(k+71)*4,k);
      }
    }
    if(wide)for(let j=0;j<225;j++){
      const k=j+8205,x=136+62*rnd(k),s=a+(b-a)*rnd(k+28),[l,r]=channels(x);
      if(s>l-7&&s<r+7)continue;
      const y=bankY(s,x)-.52;
      shrub(s,x,y,4.5+6*rnd(k+18),3.8+4.2*rnd(k+2),k);
      if(j%2)tree(s,x,y,6+8*rnd(k+9),k);
    }
    for(const d of sides)for(let j=0;j<53;j++){
      const k=91*j+d*a,x=-shore+26+rnd(k)*(shore+42);
      const s=d<0?a-.45-rnd(k+2)*1.5:b+.45+rnd(k+2)*1.5;
      if(x>-6.4&&x<16.7||x<42-chongdeShore(s))continue;
      const y=edge(s,x)-fr(s).y;
      shrub(s,x,y-.54,2.21+4*rnd(k+5),1.73+4*rnd(k+41),k);
      if(j%3===0)tree(s+d*1.18,x,y-.39,3.2+rnd(k+39)*6.9,k+57);
    }
    return datum;
  }
  // Independent running decks and deep abutments. A short masonry
  // approach continues to the edge of the other track's longer span.
  function crossing(i,x,a,b,count,r,datum,truss=false){
    const [lo,hi]=chongdeRivers[i],left=x-r,right=x+r;
    ribbon(a,b,2,[[left,-.035],[right,-.035],[right,-.46],[left,-.46]],concrete,{closed:true,cast:true});
    const girder=(m,n,y)=>{
      if(m>=n)return;
      ribbon(m,n,2,[[left+.24,-.44],[right-.24,-.44],[right-.41,y],[left+.41,y]],beam,{closed:true,caps:true});
    };
    girder(a,b,truss?-1.13:i===1?-2.15:-1.48);
    for(const [l,h] of [[lo,a],[b,hi]]){
      if(h<=l)continue;
      ribbon(l,h,2,[[left,-.035],[right,-.035],[right,-.5],[left,-.5]],concrete,{closed:true,cast:true});
      // Large sloped end fills alongside the longer western bridge at Heren.
      if(i===1){
        ribbon(l,h,3,[[right-.35,-.49],[right-.55,-14.1],[left-12,-14.1],[left,-.49]],paint(0x746e57),{closed:true,caps:true});
        for(let s=l+1;s<h;s+=1.21){
          const slope=1.12+rnd(s+7)*6.6;
          shrub(s,left-slope,-.99-1.13*slope,2.32+rnd(s)*3.1,1.24+3.7*rnd(s+5),s);
          if(slope>5&&rnd(s+29)>.48)tree(s,left-slope,-.91-1.13*slope,4+3*rnd(s),s+7);
        }
      }else girder(l,h,-14.1);
      if(i!==1)for(let s=l+1.2;s<h;s+=5.6)for(const d of sides)
        lot(s,x)(0,d*(r-.4),-6.12,.38,.73,11.9,0x989481);
    }
    for(const d of sides){
      if(i===1&&((x===0&&d>0)||(x>0&&d<0)))continue;
      const edge=x+r*d;
      ribbon(lo,hi,3,[[edge,-.39],[edge,.27],[edge-.27*d,.27],[edge-.27*d,.01]],concrete);
      for(const h of [.62,1.11])
        ribbon(lo,hi,3,[[edge,h],[edge,h+.089],[edge-d*.13,h+.089]],steel);
      for(let s=lo+.67;s<hi;s+=2.28){
        const f=lot(s,0);
        f(0,edge,.68,.109,.13,1.01,zinc);
        f(0,edge,.27,.27,.19,.119,dark);
        f(0,edge+d*.017,-.39,.17,.09,.32,0x717a78);
      }
    }
    for(let k=0;k<=count;k++){
      const s=a+(b-a)*k/count,f=lot(s,x);
      const bottom=datum(x)-fr(s).y-1.21;
      const abut=k===0||k===count,cap=truss?-1.29:i===1?-2.36:-1.81;
      f(0,0,cap,2.18,r*1.85,.81,0xa09f97);
      f(0,0,cap-.36,2.12,r*1.77,.19,0x7e7c72);
      f(0,0,-.18,.11,r*2+.05,.37,0x575c57);
      for(const d of sides)f(0,r*d*.51,cap+.45,1.01,.76,.19,dark);
      f(0,0,(bottom+cap)/2,2.1,abut?r*2.01:r*1.38,cap-bottom,
        abut?0xa59d8b:0x9f9e98,abut?'box':'round');
      if(abut){
        // Construction joints in the concrete cheeks and a darker toe
        // below the wash line. Avoid a single flat wall facing the river.
        f(0,0,bottom+1.05,2.28,r*2.08,1.96,0x7e8178);
        for(let y=cap-1.31;y>bottom+2.16;y-=1.34){
          f(0,0,y,2.16,r*2.04,.074,0x878677);
          for(let j=-2;j<=2;j++)
            f(0,j*r*.31,y+.35,2.18,.064,.089,0x656763);
        }
      }else{
        f(0,0,bottom+1.29,2.72,r*1.51,1.24,0x7c817b,'round');
        f(0,0,bottom+2.05,2.16,r*1.4,.43,0x868980,'round');
        f(0,0,cap-.89,2.32,r*1.49,.62,0x8f928b,'round');
      }
    }
  }
  // West Xiaoqingshui reopened with a pale green through truss in
  // December 2024. Its top is open, with no pier in the torrent.
  // TRA reconstruction report, design Fig.6 and in-service photo 11.
  // https://www.railway.gov.tw/tra-tip-web/tip/file/02893999-0b93-4abf-baec-6ed37ebada37#page=13
  function greenTruss(a,b){
    const green=0x9acb97,lip=0xb8dfab,web=0x63a37e;
    const joints=[0,4.15,7.11,10.07,13.38,16.69,20,23.31,26.62,29.93,32.89,35.85,40];
    const base={...fr(a)},girder=paint(green);
    for(const d of sides){
      const x=9.6+d*2.54;
      const pt=(s,h,u=0)=>{
        const v=fr(a+s),dx=v.x+v.rx*(x+u)-base.x,dz=v.z+v.rz*(x+u)-base.z;
        return [dx*base.dx+dz*base.dz,dx*base.rx+dz*base.rz,h+v.y-base.y];
      };
      const f=lot(a,0);
      ribbon(a,b,3,[[x-.32,-.96],[x+.32,-.96],[x+.32,.24],[x-.32,.24]],girder,{closed:true,caps:true});
      ribbon(a+4.15,b-4.15,3,[[x-.31,2.46],[x+.31,2.46],[x+.31,3.09],[x-.31,3.09]],girder,{closed:true,caps:true});
      for(let j=0;j<joints.length-1;j++){
        const z=joints[j],w=joints[j+1],left=pt(z,j%2?2.72:-.26),right=pt(w,j%2?-.26:2.72);
        f.bar(left,right,.58,green,'box',.49);
        for(const u of [-1,1]){
          f.bar([left[0],left[1]+u*.297,left[2]],[right[0],right[1]+u*.297,right[2]],.071,lip,'box',.53);
        }
      }
      for(const [index,j] of joints.entries()){
        const y=index%2?2.74:-.34;
        f(...pt(j,y),1.56,.69,.74,web);
        for(const side of sides){
          f(...pt(j,y,.36*side),1.36,.07,.56,green);
          for(let n=0;n<6;n++)f(...pt(j-.5+.2*n,y,.406*side),.061,.069,.088,web);
        }
      }
    }
  }
  chongdeRivers.forEach(([a,b],i)=>{
    const h=gorge(a,b,i);
    if(i===0)crossing(i,2.1,a,b,2,5.39,h);
    if(i===1){
      crossing(i,0,6892,7148,8,2.08,h);
      crossing(i,4.2,a,b,15,2.08,h);
    }
    if(i===2){
      crossing(i,0,a,b,1,3.13,h);
      crossing(i,9.6,11024,11044,1,3.15,h);
    }
    if(i===3){
      crossing(i,0,a,b,4,3.2,h);
      crossing(i,9.6,13474,13514,1,3.2,h,true);
      greenTruss(13474,13514);
    }
    if(i===4){
      crossing(i,0,a,b,5,3.04,h);
      crossing(i,9.6,a,b,5,3.19,h);
    }
  });
  // Highway alignments are compressed to fit the game valley. The twin
  // Zhongren portals, Kanan Bridge and single-bore Renshui are based on
  // Highway Bureau pp. 123–138 and © OpenStreetMap contributors.
  // https://ws.thb.gov.tw/001/Upload/OldFile/resource/upload/FlipBook/7572bd95-0415-4682-ab55-8a92eeb61c11.pdf#page=125
  const highway=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  function road(points,r,span,divided=false){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const length=curve.getLength(),steps=Math.ceil(length/5);
    const rows=[];
    for(let j=0;j<=steps;j++){
      const t=j/steps,v=curve.getPointAt(t),axis=curve.getTangentAt(t);
      const f=fr(v.x),u=axis.x/Math.hypot(axis.x,axis.y),w=axis.y/Math.hypot(axis.x,axis.y);
      rows.push({s:v.x,x:f.x+f.rx*v.y,y:f.y+v.z,z:f.z+f.rz*v.y,
        rx:f.rx*u-f.dx*w,rz:f.rz*u-f.dz*w});
    }
    // Share a single coloured road mesh for the deck, kerbs and
    // markings. Use the local road normal to keep a constant width.
    for(let start=0;start<steps;start+=108){
      const end=Math.min(start+108,steps),p=[],t=[],colors=[],idx=[],tone=new T.Color();
      function band(m,h,n,k,c){
        tone.setHex(c);
        for(let j=start;j<=end;j++){
          const v=rows[j],i=p.length/3;
          p.push(v.x+v.rx*m,v.y+h,v.z+v.rz*m,v.x+v.rx*n,v.y+k,v.z+v.rz*n);
          t.push(m,0,n,0);
          for(let u=0;u<2;u++)colors.push(tone.r,tone.g,tone.b);
          if(j>start)idx.push(i-2,i,i-1,i-1,i,i+1);
        }
      }
      band(-r,0,r,0,0x555960);
      band(-r*.54,-2.06,r*.54,-2.06,0x747874);
      for(const d of sides){
        const q=r*d;
        band(q,-.55,q*.69,-.73,0x84857e);
        band(q*.69,-.73,q*.54,-2.06,0x9e9c93);
        band(q,-.56,q,.72,0xbab9af);
        band(q,.72,q-d*.35,.72,0xd2ccc0);
        band(q-d*.35,.72,q-d*.57,0,0xabaaa5);
        band(q-d*1.24,.046,q-d*1.41,.046,0xecead6);
        if(!divided)band(d*.098,.046,d*.259,.046,0xf0bf47);
      }
      surface(rows[start].s,rows[end].s,highway,p,t,idx,colors);
    }
    for(let m=span*.51;m<length;m+=span){
      const v=curve.getPointAt(m/length),axis=curve.getTangentAt(m/length);
      const {x:s,y:x,z:h}=v,turn=-Math.atan2(axis.y,axis.x);
      const above=chongdeRivers.some(([a,b])=>s>=a-24&&s<=b+24);
      if((x>-12&&x<21)||(!above&&h<2.06))continue;
      const f=lot(s,0),bottom=above?-17:-3.4;
      f(0,x,h-2.1,2.87,r*1.21,.64,0x92938a,'box',0,0,turn);
      f(0,x,h-2.63,2.65,r*.95,.58,pearl,'box',0,0,turn);
      f(0,x,(h-2.76+bottom)/2,2.62,2.62,h-2.76-bottom,0xb7b4a8,'round');
      if(above)f(0,x,bottom+3.5,3.54,3.54,7,0x999482,'round');
    }
    for(let m=12;m<length-10;m+=18){
      const v=curve.getPointAt(m/length),a=curve.getTangentAt(m/length);
      const f=lot(v.x,0),d=m%108<54?-1:1,turn=-Math.atan2(a.y,a.x);
      const pt=(w,h)=>[-d*w*a.y,v.y+d*w*a.x,v.z+h];
      f(0,v.y,v.z-.28,.095,2*r+.03,.59,0x888a86,'box',0,0,turn);
      if(m%54>13)continue;
      f.bar(pt(r-.16,.62),pt(r-.16,7.82),.157,0x6e787a);
      f.bar(pt(r-.16,7.81),pt(r-2.16,8.34),.157,0x6e787a);
      f(...pt(r-2.21,8.31),1.11,.54,.23,0xffe4b2,'arch',0,0,turn);
    }
  }
  function portal(s,x,h,d,r){
    const f=lot(s,0);
    // Ribbed cut-and-cover hood, with the dark inner vault recessed.
    f(d*3.6,x,h+1.92,7,r*2,4.41,0x2d3434);
    f(d*1.48,x,h+4.1,r*2,r*2,2,0x2d3434,'round',0,Math.PI/2);
    for(const side of sides){
      f(d*3,x+(r+.52)*side,h,7,1.25,8.6,0x999a8c);
      f(0,x+(r+.49)*side,h+2.16,.85,1.39,4.31,pearl);
      f(1.4*d,x+side*(r+3),h+1.12,5,4.8,6.02,0x9d9a8e);
    }
    for(let j=0;j<18;j++){
      const t=(j+.5)*Math.PI/18;
      for(const [a,w,k,c] of [[3.7,7.3,.69,0xb5b2a3],[0,.76,1.03,pearl]]){
        f(a*d,x+(r+.47)*Math.cos(t),h+4.12+(r+.47)*Math.sin(t),w,k,(r+1.3)*.18,c,'box',t);
      }
    }
    f(0,x,h+r+4.81,.94,3.59,.81,0x657369);
  }
  const bluff=api.cliff;
  function spur(s,x,h,d,r){
    // Wing walls, gridded slope reinforcement and a wooded spur
    // behind the mouth of the cut-and-cover tunnel.
    const f=lot(s,0),n=Math.ceil(r/2),roof=h+1.2;
    f(4.08*d,x,roof*.5-2,2.1,r*2,roof+4,0x8e8c7c);
    for(let j=0;j<39;j++){
      const k=s+j*3.46,q=s+d*(4+89*rnd(k)),side=j%2?-1:1;
      const w=x+side*(r+4*rnd(k+21));
      const y=chongdeRivers.some(([a,b])=>q>a&&q<b)?-2.2:-.48;
      shrub(q,w,y,4.21+3*rnd(k+27),4.63+4*rnd(k+45),k+5);
      if(j%2||j%3===0)tree(q,w,y,7.16+8*rnd(k+2),k+78);
    }
    for(let j=0;j<=n*2;j++){
      const q=x-r+r*j/n;
      f(2.89*d,q,roof*.5,.55,.37,roof,0xb1afa3);
      shrub(s+4*d,q,roof-.47,2.5+2*rnd(q),2.6+rnd(q+33),s+j);
      if(j%2===0)tree(s+4*d,q,roof-.64,4+rnd(j+s)*7,q+s);
    }
    for(let y=roof;y>1;y-=2.1)f(2.91*d,x,y,.59,r*2,.34,0xb1afa3);
    yilanStrip(api,Math.min(s+d*3,s+d*102),Math.max(s+d*3,s+d*102),3,t=>{
      const q=(t-s)*d,k=smooth(3,43,q),tail=smooth(63,101,q);
      const rise=roof+k*(14.6+6*Math.sin(q*.083));
      return [[-r-6,-4],[-r,roof*.81],[-r*.78,rise*.86],[-r*.16,rise],[r*.37,rise+2*k],
        [r*.89,rise*.74],[r,roof*.71],[r+14,-3]].map(([u,v])=>[x+u,v-(v+5)*tail,0]);
    },bluff);
  }
  // Let the bridge girders settle into the hillside instead of ending
  // abruptly against the skyline. Each wing wraps the uphill shoulder.
  function wing(s,x,d,h){
    const half=x<0?13:21;
    const crest=z=>(h+3.6+3*Math.sin(z*.128))*smooth(-17,9,z)*(1-smooth(29,53,z))-1;
    yilanStrip(api,Math.min(s-17*d,s+53*d),Math.max(s-17*d,s+53*d),3,t=>{
      const top=crest((t-s)*d);
      return [[-half,-2],[-half*.72,top*.53],[-8,top*.95],[0,top],
        [7,top*.97],[half*.87,top*.28],[half+1,-3]].map(([u,y])=>[x+u,y,0]);
    },bluff);
    for(let i=0;i<47;i++){
      const seed=s+i*23,x1=x+(i%2?1:-1)*(6.73+1.11*rnd(seed+3));
      const z=44*rnd(seed)-6,t=s+d*z,level=crest(z)*.78-1.26;
      shrub(t,x1,level,3.77+rnd(seed+8)*3.17,3.7+4.5*rnd(seed+17),seed);
      if(i%3===0)tree(t,x1,level-.13,6.4+rnd(seed+23)*8,seed+87);
    }
  }
  road([[2180,40,.1],[2210,40,.12],[2270,51,.19]],8.25,35);
  for(const [d,x] of [[-1,102],[1,120]]){
    road([[2264,51+d*3.53,.13],[2380,86+d*6,.3],[2500,x,.4],[2580,x,.6]],4.86,37,true);
    portal(2580,x,.6,1,5.07);
  }
  spur(2580,111,9.71,1,18.2);
  road([[2265,48,.1],[2530,64,.14],[2821,89,.55],[3240,104,.11],[3570,102,.15]],5.04,29);
  for(const d of sides){
    road([[6860,125+d*8.61,5.61],[6885,125+d*8.61,5.57],[6985,125+d*4.12,5.44]],4.18,40,true);
    portal(6860,125+d*8.61,5.61,-1,5.08);
  }
  spur(6860,125,15.7,-1,17.65);
  road([[6984,125,5.44],[7110,121,5.3],[7390,110,4.23],[7900,84,.3],[8100,78,.22]],8.32,40);
  portal(8100,78,.22,1,8.47);
  spur(8100,78,13.02,1,16.32);
  road([[10987,70,7],[11047,70,7],[11135,61,7.28],[11254,49,8.22],[11296,43,8.24]],6.21,33);
  wing(11265,48,1,8.24);
  portal(10987,70,7,-1,6.38);
  spur(10987,70,17.8,-1,13.13);
  // The road swings inland across Xiaoqingshui before returning to
  // the coast beyond Huide. Its exposed length here is deliberately
  // shortened, with the approaches hidden by the two rocky spurs.
  road([[13364,59,11.37],[13415,77,11.28],[13484,89,11],[13556,96,10.9],
    [13609,102,10.74]],5.79,39);
  wing(13392,69,-1,11.27);
  wing(13561,96,1,10.9);
  wing(16204,-34,-1,12.4);
  road([[16150,-39,12],[16214,-33,12.5],[16282,0,13],[16390,41,11],[16750,40,9.8],
    [17065,51,8.7],[17350,65,6],[17532,91,.51],[17600,91,.1]],5.8,36);
}
