import * as T from 'three'

export function rng(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

export function sea(scene, reefs) {
  const random = rng(8791)
  const bytes = new Uint8Array(256*256)
  for (let i=0;i<bytes.length;i++) bytes[i]=random()*256
  const noise = new T.DataTexture(bytes,256,256,T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  const reef = new T.CanvasTexture(reefs)
  reef.flipY=false
  const timer = {value:0}
  const water = new T.Mesh(new T.PlaneGeometry(11000,11000), new T.ShaderMaterial({
    uniforms:{chart:{value:reef},time:timer,rnd:{value:noise}},
    vertexShader:`
      varying vec3 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
    `,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D chart, rnd;
      uniform float time;
      float n(vec2 a){return texture2D(rnd,a/256.).r;}
      void main(){
        vec2 v=p.xz;
        float d=distance(cameraPosition,p);
        vec3 view=normalize(p-cameraPosition);
        float t=time*0.68;
        float chop=n(v*vec2(.31,.93)+vec2(t*.6,-t));
        float roll=n(v*vec2(.17,.52)+vec2(-t*.2,t*.53));
        float swell=n(v*vec2(.048,.16)+.12*t);
        float ripple=chop*.38+roll*.36+swell*.26;
        vec3 map=texture2D(chart,.5+(v+vec2(chop+roll-1.,swell+roll-1.)*2.)/4800.).rgb;
        float aqua=clamp(map.r+(n(v*.021)-.5)*.13+(n(v*.006)-.5)*.25,0.,1.);
        vec3 c=mix(vec3(.025,.32,.68),vec3(.0,.69,.81),smoothstep(.0,.56,aqua));
        c=mix(c,vec3(.24,.90,.82),smoothstep(.5,1.,aqua));
        c+=vec3(.31,.07,-.015)*smoothstep(.76,1.,map.r);
        float fres=pow(1.-max(0.,-view.y),3.);
        c=mix(c,vec3(.43,.81,.96),.58*fres);
        c*=1.+(ripple-.5)*.14;
        c*=1.-.18*smoothstep(.58,.8,n(v*.0045+time*.002)*.75+n(v*.01)*.25);
        float spec=smoothstep(.78,.89,ripple);
        float stripe=smoothstep(.68,.75,roll*.64+chop*.36)*smoothstep(.6,.83,swell);
        float shimmer=smoothstep(.79,.97,dot(view,normalize(vec3(-.52,-.46,-.8))));
        c+=vec3(1.,1.,.88)*(spec*.73+stripe*.42+shimmer*smoothstep(.64,.9,ripple))*(1.-smoothstep(240.,750.,d));
        float surf=map.g+.19*(ripple-.5);
        float breakers=smoothstep(.82,.92,surf)+.64*(1.-smoothstep(.0,.052,abs(surf-.58-.07*sin(time*1.3+p.x*.07+p.z*.05))));
        c=mix(c,vec3(.94,1.,.99),clamp(breakers,0.,1.));
        c=mix(c,vec3(.75,.90,.97),1.-exp(-d*d*.0000015));
        gl_FragColor=vec4(c,1.);
      }
    `
  }))
  water.rotation.x=-Math.PI/2
  scene.add(water)
  const sky = new T.Mesh(new T.SphereGeometry(4100,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 pos;
    void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
    fragmentShader:`varying vec3 pos;
    void main(){
      vec3 dir=normalize(pos);
      float h=max(dir.y,0.);
      vec3 col=mix(vec3(.77,.91,.98),vec3(.18,.64,.96),1.-exp(-h*6.8));
      col=mix(col,vec3(.04,.30,.73),smoothstep(.1,.83,h));
      float sun=max(0.,dot(dir,normalize(vec3(-.65,.44,-.9))));
      col+=vec3(.95,.75,.42)*(.45*pow(sun,20.)+.47*pow(sun,250.)+smoothstep(.9991,.9993,sun));
      gl_FragColor=vec4(col,1.);
    }`
  }))
  sky.renderOrder=-3
  scene.add(sky)
  return (t,cam)=>{timer.value=t;sky.position.copy(cam.position)}
}
