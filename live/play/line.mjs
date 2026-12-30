// Metres from the origin are shared with /live and the server. Smooth the
// bearings for the view, since the source map is a polyline, not a cab spline.
const clamp=(min,max,value)=>Math.max(min,Math.min(max,value));
const KX=Math.cos(23.75*Math.PI/180);
const step=6;
const TAU=Math.PI*2;
export function alignment(path,sys){
  const n=Math.ceil(path.length/step)+1;
  const bearings=new Float64Array(n), x=new Float64Array(n), z=new Float64Array(n);
  const radius=sys==='thsr'?825:sys==='trtc'?148:215;
  const width=sys==='thsr'?200:68;
  let st=0;
  for(let i=0;i<n;i++){
    const s=i*step;
    while(st+1<path.stops.length && path.stops[st].pos<s-84)st++;
    const stop=path.stops[st].pos;
    // Keep each station straight through its platform.
    const u=clamp(0,1,(Math.abs(s-stop)-62)/22);
    const at=stop+(s-stop)*u*u*(3-2*u);
    const a=path.at(at-width),b=path.at(at+width);
    let yaw=Math.atan2((a[0]-b[0])*KX,b[1]-a[1]);
    if(i)yaw+=TAU*Math.round((bearings[i-1]-yaw)/TAU);
    bearings[i]=yaw;
  }
  // Limit curvature symmetrically so bends begin before sharp map vertices.
  for(let i=n-2;i>=0;i--)bearings[i]=bearings[i+1]+clamp(-step/radius,step/radius,bearings[i]-bearings[i+1]);
  for(let i=1;i<n;i++){
    bearings[i]=bearings[i-1]+clamp(-step/radius,step/radius,bearings[i]-bearings[i-1]);
    const yaw=(bearings[i-1]+bearings[i])*.5;
    x[i]=x[i-1]-Math.sin(yaw)*step;
    z[i]=z[i-1]-Math.cos(yaw)*step;
  }
  return function pose(s,offset=0){
    const i=clamp(0,n-2,Math.floor(s/step)),f=s/step-i;
    const yaw=bearings[i]+(bearings[i+1]-bearings[i])*clamp(0,1,f);
    return {x:x[i]+(x[i+1]-x[i])*f+offset*Math.cos(yaw),
      z:z[i]+(z[i+1]-z[i])*f-offset*Math.sin(yaw),yaw};
  };
}

// Keep the cab and map on exactly the same interpolation between snapshots.
export const positionAt=(t,now)=>t.start+(t.pos-t.start)*clamp(0,1,(now-t.received)/500);
