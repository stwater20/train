/* Light on the East Rift Valley. The folds are surface detail over the
 * elevation grid. Neither rail coordinates nor surveyed samples move.
 * Valley light and low cloud reference, notably the view over Mugua:
 * https://mnya.tw/yo/word/2068.html
 */
export function valleyLight(T,weather){
  // A shared, seamless grain for relief, cloud and leaf shade. Pack four
  // octaves into one 128 KiB-or-smaller mip chain, rather than evaluating
  // several layers of procedural noise for every screen pixel.
  const N=128, data=new Uint8Array(N*N*4);
  let state=7281;
  const noise=Float32Array.from({length:N*N},()=>{
    state=Math.imul(1664525,state)+1013904223|0;
    return (state>>>0)/4294967296;
  });
  for(let k=0;k<4;k++){
    const period=8<<k, step=period/N, mask=period-1;
    for(let y=0;y<N;y++){
      const b=y*step,i=Math.floor(b),f=b-i,v=f*f*(3-2*f),a=i*N,d=((i+1)&mask)*N;
      for(let x=0;x<N;x++){
        const e=x*step,j=Math.floor(e),l=(j+1)&mask,g=e-j,u=g*g*(3-2*g);
        data[(y*N+x)*4+k]=255*((noise[a+j]*(1-u)+noise[a+l]*u)*(1-v)+(noise[d+j]*(1-u)+noise[d+l]*u)*v);
      }
    }
  }
  const grain=new T.DataTexture(data,N,N);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.minFilter=T.LinearMipmapLinearFilter;
  grain.magFilter=T.LinearFilter;
  grain.generateMipmaps=true;
  grain.needsUpdate=true;
  const uniforms={...weather,grainMap:{value:grain},detail:{value:1}};
  function ridge(forest,base){
    return new T.ShaderMaterial({
      side:T.DoubleSide,toneMapped:false,uniforms:{...uniforms,forest:{value:forest}},
      vertexShader:`varying vec3 p,n;
        void main(){
          p=position;n=normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:base+`
        varying vec3 p,n;
        uniform sampler2D forest,grainMap;
        uniform float detail;
        float billow(vec4 sample4){
          return dot(sample4,vec4(.48,.29,.16,.07));
        }
        void main(){
          float d=length(cameraPosition-p);
          vec3 normal=normalize(n);
          if(normal.y<0.)normal=-normal;
          // The two ranges run along the valley. Break up the etched folds
          // with branching gullies that fan out towards the valley floor.
          vec2 axis=vec2(.913,-.41);
          vec2 q=vec2(dot(p.xz,axis),dot(p.xz,axis.yx*vec2(-1.,1.)));
          vec4 wide=texture2D(grainMap,q/3650.);
          vec2 slope=vec2(q.y+.33*q.x+.19*p.y, .60*p.y-.26*abs(q.x));
          vec4 cuts=texture2D(grainMap,(slope+vec2(260.,135.)*(wide.rg-.5))/1090.);
          float groove=billow(cuts);
          float cleft=abs(2.*groove-1.);
          float gully=smoothstep(.04,.59,cleft+(.5-wide.g)*.41);
          vec4 thicket=texture2D(grainMap,(q+cuts.rg*63.+p.y*vec2(-.45,.71))/371.);
          float rime=thicket.r;
          float facing=dot(normal,sunDir);
          float relief=smoothstep(.10,.98,facing+.91*(groove-.52)+.42*(wide.r-.5));
          float flank=smoothstep(.21,.77,groove*.73+wide.g*.27);
          vec3 weight=normal*normal;
          vec3 leaf=texture2D(forest,p.xz*.0036).rgb*weight.y+
                    texture2D(forest,p.zy*.0036).rgb*weight.x+
                    texture2D(forest,p.xy*.0036).rgb*weight.z;
          vec4 wrack=texture2D(grainMap,q/4850.+vec2(time*.00052,-time*.00019));
          float direct=smoothstep(.27,.66,billow(wrack)+.14*cuts.g);
          vec3 shadow=vec3(.028,.117,.153)+leaf*vec3(.17,.38,.42);
          vec3 sun=vec3(.096,.18,.095)+leaf*vec3(.85,.80,.69);
          vec3 woods=mix(shadow,sun,relief*(.36+.64*direct));
          woods*=.61+.53*flank+.18*cuts.b+.15*rime;
          woods=mix(woods,shadow*.86,gully*(.45+.35*rime));
          float crowns=smoothstep(.29,.73,dot(thicket.gba,vec3(.44,.34,.22)));
          woods*=.80+.39*crowns;
          woods+=vec3(.048,.06,.018)*relief*crowns*flank;
          woods+=vec3(.09,.075,.034)*smoothstep(.41,.91,groove*.58+cuts.b*.21+rime*.21)*relief;
          // Scattered pale scree in the steepest recesses, below tree cover.
          float rock=smoothstep(.86,1.04,length(normal.xz)+.31*cuts.b+.09*wide.a);
          woods=mix(woods,vec3(.36,.40,.42)+.37*relief,rock*.43);
          float haze=1.-exp(-d*(.000251+.00028*rain));
          vec3 blue=lightAt(mix(vec3(.23,.44,.66),vec3(.59,.73,.88),haze));
          vec3 c=mix(lightAt(woods),blue,.13+.62*haze);
          float floorMist=1.-smoothstep(20.,405.,p.y+125.*(groove-.5));
          c=mix(c,air,min(.85,.25*haze*haze+rain*.14+floorMist*(.085+.27*haze)));
          // Long, torn cloud banks drifting at a nearly constant elevation.
          // Use position on the hillside rather than screen space, so the
          // layer stays attached to a contour through a turn or camera cut.
          if(p.y>48.&&p.y<1000.&&d>410.&&night<.99){
            vec2 drift=vec2(.00183*time,.00011*time);
            vec2 uv=vec2(q.y*.78+.24*q.x, .81*p.y+.11*q.x-.21*q.y);
            vec4 bank=texture2D(grainMap,uv/1480.+drift*.38);
            float centre=360.+175.*(wide.r-.5)+128.*(wrack.g-.5)-rain*85.;
            float z=(p.y-centre)/(115.+rain*47.);
            vec4 flecks=texture2D(grainMap,(uv+37.*bank.rg)/482.+drift);
            float torn=billow(bank)*.57+billow(flecks)*.43;
            if(detail>.1){
              vec4 curls=texture2D(grainMap,(uv+flecks.rg*21.)/153.+drift*3.14);
              torn+=(billow(curls)-.5)*.44+.24*(valueNoise(q*.023+drift*8.)-.5);
            }
            float density=torn+.34*(wrack.r-.47)+rain*.11-.22*abs(z-.54*(bank.r-.5));
            float alpha=smoothstep(.39,.69,density)*smoothstep(410.,1150.,d);
            vec3 mist=mix(vec3(.49,.63,.78),vec3(1.,.986,.93),smoothstep(-.58,.69,z+flecks.g*.65));
            c=mix(c,lightAt(mist),alpha*(.69+.10*rain)*(1.-night));
          }
          gl_FragColor=outputColor(mix(c,air,veil*smoothstep(24.,215.,d)));
          #include <encodings_fragment>
        }`
    });
  }
  return {uniforms,ridge};
}

// Project the same crown used by the tree from the sun's direction.
// This pass uses one instanced strip per terrain sector. The trees are
// excluded from the normal shadow map, since their leaves face the viewer.
export function canopyMaterial(T,uniforms,atlas){
  const mat=new T.ShaderMaterial({
    uniforms:{...uniforms,atlas:{value:atlas}},
    transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      uniform vec3 sunDir;
      uniform float night,rain,detail;
      varying vec2 st;
      varying float alpha;
      void main(){
        vec3 root=instanceMatrix[3].xyz;
        float d=length(cameraPosition-root);
        float id=fract(root.x*.86+root.z*.29);
        float w=length(instanceMatrix[0].xyz);
        float h=length(instanceMatrix[1].xyz);
        vec3 back=instanceMatrix[2].xyz;
        float grade=length(back)-1.;
        vec2 axis=normalize(sunDir.xz);
        vec2 right=vec2(axis.y,-axis.x);
        bool fork=id>.47;
        bool flipped=fract(id*17.)>.5;
        float anchor=(flipped?-1.:1.)*(fork?.035:.21);
        vec2 offset=w*right*(position.x+anchor)-axis*uv.y*h*min(2.32,length(sunDir.xz)/max(.2,sunDir.y));
        vec3 world=root+vec3(offset.x,-grade*dot(offset,normalize(back.xz)),offset.y);
        st=uv;
        if(flipped)st.x=1.-uv.x;
        st.x=fork?st.x*.525:.526+.473*st.x;
        alpha=(1.-smoothstep(65.,137.,d))*(1.-night)*(1.-rain*.91)*.49*detail;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying float alpha;
      varying vec2 st;
      void main(){
        float leaf=texture2D(atlas,st,1.85).a;
        if(leaf<.04)discard;
        gl_FragColor=vec4(.011,.026,.048,leaf*alpha);
        #include <encodings_fragment>
      }`
  });
  mat.name='valley-leaf-shade';
  return mat;
}
