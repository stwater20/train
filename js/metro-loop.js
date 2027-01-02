/* A loop stores each stop once. Count the closing edge as a normal ride
   and keep the direction explicit when sharing a trip or saving a score. */
'use strict';
function metroLoop(path,i,j,dir){
  const n=path.length, cw=(j-i+n)%n||n, ccw=(i-j+n)%n||n;
  const forward=dir==='cw'||dir!=='ccw'&&cw<=ccw;
  const stops=forward?cw:ccw;
  const at=k=>(i+(forward?k:-k)+n)%n;
  return {forward,stops,dir:forward?'cw':'ccw',at,
    codes:()=>Array.from({length:stops+1},(_,k)=>path[at(k)])};
}
