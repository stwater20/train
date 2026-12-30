'use strict';
// TRA structure inventory pp.59,61 (352.1 / 480 / 1200 m).
// https://tip.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=61
// Fit the Heping bridge between the two levees of the simulated alignment.
// Relative sides and crossings © OpenStreetMap contributors. Lateral
// distances are compressed to fit the width of the rendered landscape.
const hepingRivers=[[1231,1583],[4060,4540],[18440,19640]];

function hepingRoads(api,{lot,paint,concrete,beam}){
  const {T,scene}=api;
  const asphalt=paint(0x5e6062),stone=paint(0xbebdb4),stripe=paint(0xe2ddc8);
  // Highway Bureau, Suhua Improvement Plan pp.73,81,108–112. The Heping
  // carriageway curves out over the tracks and back across at the levee.
  // https://ws.thb.gov.tw/001/Upload/OldFile/resource/upload/FlipBook/7572bd95-0415-4682-ab55-8a92eeb61c11.pdf#page=108
  function road(nodes,span,wide=false){
    const path=new T.CatmullRomCurve3(nodes.map(v=>new T.Vector3(...v)));
    const total=path.getLength(),r=wide?10.6:6.16;
    // Actual normals to the road, so an oblique crossing doesn't narrow
    // to a sliver above the catenary. Sample a common spine for all faces.
    const rows=[],num=Math.ceil(total/6);
    for(let i=0;i<=num;i++){
      const u=i/num,v=path.getPointAt(u),t=path.getTangentAt(u);
      const f=fr(v.x),len=Math.hypot(t.x,t.y),c=t.x/len,d=t.y/len;
      rows.push({s:v.x,x:f.x+v.y*f.rx,z:f.z+v.y*f.rz,y:f.y+v.z,
        rx:c*f.rx-d*f.dx,rz:c*f.rz-d*f.dz});
    }
    function sheet(profile,mat,cast=false){
      for(let i=0;i<num;i+=72){
        const end=Math.min(i+72,num),p=[],index=[];
        for(let j=i;j<=end;j++){
          const v=rows[j];
          for(let n=0;n<profile.length;n++){
            const [dx,h]=profile[n],k=p.length/3,prev=k-profile.length;
            p.push(v.x+dx*v.rx,v.y+h,v.z+dx*v.rz);
            if(j>i&&n)index.push(prev-1,prev,k-1,k-1,prev,k);
          }
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setIndex(index);g.computeVertexNormals();
        const m=new T.Mesh(g,mat);
        m.receiveShadow=true;m.castShadow=cast;scene.add(m);
        R3x.yilanTiles.push([m,rows[i].s,rows[end].s]);
      }
    }
    sheet([[-r,0],[r,0]],asphalt);
    sheet([[-r,0],[-r,-.63],[-r*.62,-.72],[-r*.46,-2.97],
      [r*.46,-2.97],[r*.62,-.72],[r,-.63],[r,0]],concrete,true);
    for(const d of [-1,1]){
      sheet([[r*d,-.4],[r*d,.92],[(r-.31)*d,.92],[(r-.55)*d,0]],stone);
      sheet([[r*d,-.47],[(r+.03)*d,-.14]],beam);
      sheet([[(r-1.44)*d,.048],[(r-1.24)*d,.048]],stripe);
      sheet([[.12*d,.048],[.27*d,.048]],stripe);
    }
    // Flaring heads and round columns. Omit columns over the rail
    // corridor, including the yard ladders at both ends of Hanben.
    for(let m=span*.45;m<total;m+=span){
      const v=path.getPointAt(m/total),t=path.getTangentAt(m/total);
      const s=v.x,x=v.y,h=v.z,turn=-Math.atan2(t.y,t.x),f=lot(s,0);
      if(Math.abs(x-2.1)<17||h<3.4||wide&&s>1224&&s<1466)continue;
      const bottom=hepingRivers.some(([a,b])=>s>a-15&&s<b+15)?-18:-3;
      f(0,x,h-2.98,4.2,.95*r,.39,0x847f74,'box',0,0,turn);
      f(0,x,h-3.55,3.94,r*.94,.96,0xa4a19a,'box',0,0,turn);
      f(0,x,h-4.23,3.47,r*.71,.97,0xb2b1ab,'box',0,0,turn);
      f(0,x,(bottom+h-4.46)/2,3.45,3.45,h-4.46-bottom,0xbdbcb3,'round');
      f(0,x,bottom+3.5,4.25,4.25,7,0x918c82,'round');
    }
    // Casting joints and side drains, only on the closer spans.
    for(let m=9;m<total;m+=18){
      const v=path.getPointAt(m/total),t=path.getTangentAt(m/total);
      if(Math.abs(v.y)>90)continue;
      const f=lot(v.x,0),turn=-Math.atan2(t.y,t.x);
      f(0,v.y,v.z-.38,.13,2*r+.06,.66,0x777871,'box',0,0,turn);
      f(0,v.y,v.z-2.94,.17,.93*r,.15,0x74756e,'box',0,0,turn);
      for(const d of [-1,1]){
        const pt=w=>[-d*w*t.y,v.y+d*w*t.x,v.z-.68];
        f.bar(pt(.6*r),pt(r),.21,0x939894);
      }
    }
    for(let m=13;m<total-10;m+=46){
      const v=path.getPointAt(m/total),t=path.getTangentAt(m/total);
      const sign=m%92>46?-1:1,c=sign*t.x,d=sign*t.y;
      const f=lot(v.x,0),pt=(w,h)=>[-d*w,v.y+c*w,v.z+h];
      f.bar(pt(r-.17,.83),pt(r-.17,7.38),.14,0x566468);
      f.bar(pt(r-.17,7.38),pt(r-2,7.85),.14,0x566468);
      f(...pt(r-2,7.82),1.06,.49,.19,0xffebbe,'arch',0,0,-Math.atan2(t.y,t.x));
    }
  }

  // Double pylons of the Nan’ao North extradosed bridge. Deck anchors
  // use world coordinates to stay attached through the bend into Wuta.
  road([[732,-168,1],[1050,-126,9.8],[1280,-103,10],[1410,-103,10],
    [1550,-112,10.3],[1700,-207,10.3],[1760,-262,10]],48,true);
  for(const s of [1280,1410]){
    const f=lot(s,0),c=-103,origin={...fr(s)},white=0xeeeede;
    f(0,c,6.57,7.7,22.6,2.13,0xc3bfb9);
    f(0,c,-3.91,6.27,8.5,20.9,0xadaca2);
    for(const d of [-1,1]){
      f(0,c+d*2.25,20.3,4.87,3.68,26.8,white);
      f(0,c+d*4.13,23.1,2.97,.19,19.3,0xafb5b3);
      f(0,c+d*2.25,33.87,4.89,3.71,.34,0xd7dcd6);
      for(const dir of [-1,1])for(let j=0;j<9;j++){
        const q=s+dir*(18+j*5.3),v=fr(q);
        const x=c+d*3.35+(q<1280?(q-1280)*.047:q>1410?(1410-q)*.029:0);
        const dx=v.x+x*v.rx-origin.x,dz=v.z+x*v.rz-origin.z;
        const end=[dx*origin.dx+dz*origin.dz,dx*origin.rx+dz*origin.rz,v.y+9.88-origin.y];
        f.bar([dir*2.36,c+d*2.25,19.6+1.45*j],end,.21,0xe0e2e0);
      }
    }
    f(0,c,30.2,3.8,6,1.66,white);
  }
  road([[3075,-239,10.8],[3170,-120,13.4],[3290,2,15.6],[3410,119,12.8],
    [3495,174,9],[3555,217,7],[3588,245,5]],50);
  for(const d of [-1,1])road([[3820,218+d*13,7.1],[4030,139+d*13,8.6],[4260,110+d*13,9.3],
    [4510,118+d*13,8.5],[4670,166+d*13,7.3],[4980,243+d*13,4.6]],61);
  road([[15524,201,11],[15750,147,12],[16000,110,12],[16450,89,10.2],[16900,67,9],
    [17250,49,10.7],[17500,42,14],[17650,2,16.6],[17820,-47,13.2],[18040,-64,11.8],
    [18440,-85,10.4],[18780,-46,8.9],[19130,-32,10.3],[19360,-48,14.9],
    [19465,-44,16.4],[19546,2,17.1],[19598,104,15.8],[19651,241,13.6]],68);
  // Heren–Hanben No. 2. The white tower flares above the cylindrical
  // flood plinth. Silhouette and proportions estimated from THB p.108.
  const station=18935,base=fr(19040).y-fr(station).y,ivory=0xf0efea;
  const tower=lot(station,-141,base);
  tower(0,0,-5.3,7.8,7.8,15.2,0x98948c,'round');
  tower(0,0,2.8,11.6,14.5,2.4,0xb4b1ab,'round');
  tower(0,0,4.05,12.5,17.9,.78,ivory,'round');
  for(const dir of [-1,1]){
    const support=tower,a=dir*542,b=dir*20;
    support(a,b,13.1,2.46,2.46,51.9,0xb2b3ad,'taper');
    for(const j of [7,9,11]){
      const h=4.17+3.12*j,w=5.08+j*.34;
      support(a,b,h,.74,2*w,.54,0xa0a39f);
      for(const d of [-1,1])support(a,b+d*w,h-1.21,.38,.38,2.47,0x536568,'round');
    }
  }
  const widths=[8.2,5,3.4,2.43,1.97,1.74,1.72,1.98,2.73,3.78,5.32,7.16];
  for(const d of [-1,1]){
    for(const side of [-1,1]){
      const point=j=>[side*(1.11+3.58*Math.exp(-.55*j)),d*widths[j],4.17+3.12*j];
      for(let j=0;j<widths.length-1;j++){
        tower.bar(point(j),point(j+1),j<3?1.4:.82,ivory,'round');
        if(j>2)tower.bar(point(j),[-point(j+1)[0],...point(j+1).slice(1)],.31,ivory);
      }
    }
    for(const j of [7,9,11]){
      const h=4.17+3.12*j,w=d*(5.08+j*.34);
      tower.bar([0,d*widths[j],h],[0,w,h],.55,ivory);
      tower(0,w,h-1.21,.38,.38,2.47,0x536568,'round');
      for(const dir of [-1,1]){
        const pt=t=>[dir*542*t,w+dir*20*t,h-2.43-47*t*(1-t)];
        for(let n=0;n<12;n++)tower.bar(pt(n/12),pt((n+1)/12),.082,0x4b5c60);
      }
    }
  }
}
