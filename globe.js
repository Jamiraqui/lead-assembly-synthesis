// Assembly photographs on curved spherical patches. No photo is sent to another service.
const wrap=document.querySelector('.globe-wrap'),canvas=document.querySelector('#photo-globe');
try{
 const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.setClearColor(0,0);
 const camera=new THREE.PerspectiveCamera(2*Math.asin(1/3.7)*180/Math.PI*1.015,1,.1,20);camera.position.z=3.7;
 const scene=new THREE.Scene(),group=new THREE.Group();scene.add(group);group.rotation.set(.2,-.6,0);
 const files=['6153','6005','6056','5883','5898','5918','5959','5963','5980','5993','6042','6046','6049','6063','6088','6090','6865'];
 const loader=new THREE.TextureLoader();let loaded=0;
 const textures=files.map(n=>loader.load(`PAO_${n}.webp`,()=>{loaded++},undefined,()=>{loaded++}));
 textures.forEach(t=>{t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())});
 let seed=20261113;const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};const rad=Math.PI/180;
 const heights=[11,14,17,21,24,21,17,14,11],gap=2.1*rad;
 let theta=(Math.PI-heights.reduce((a,b)=>a+b,0)*rad-gap*8)/2;const tiles=[];
 const vertex=`varying vec2 vUv;varying float vFacing;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);vFacing=clamp(dot(n,normalize(-mv.xyz)),0.,1.);gl_Position=projectionMatrix*mv;}`;
 const fragment=`uniform sampler2D photo;uniform vec4 rect;uniform float opacity;uniform float aspect;varying vec2 vUv;varying float vFacing;void main(){vec2 p=(vUv-.5)*vec2(aspect,1.);vec2 b=vec2(aspect,1.)*.5;float r=.085;vec2 q=abs(p)-b+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;float edge=max(fwidth(d)*1.2,.0001);float mask=1.-smoothstep(-edge,edge,d);float a=mask*opacity;if(a<.003)discard;vec3 c=texture2D(photo,rect.xy+vUv*rect.zw).rgb;c=mix(c,vec3(.89411765,.87058824,.82745098),pow(1.-vFacing,2.2)*.62);gl_FragColor=vec4(c*a,a);}`;
 for(let ring=0;ring<heights.length;ring++){
  const height=heights[ring]*rad,mid=theta+height/2,sin=Math.sin(mid);const widths=[];let total=0;
  while(total<Math.PI*2){const width=height*(.82+random()*.62)/sin;widths.push(width);total+=width+gap/sin}
  const factor=Math.PI*2/total,start=random()*Math.PI*2;let phi=start;
  widths.forEach((width,j)=>{
   const span=width*factor;let h=height,t=theta;
   if(random()<.45){h*=1-random()*.2;if(random()<.5)t+=height-h}
   const aspect=span*Math.sin(t+h/2)/h;
   // Centre crop the supplied landscape photograph to each patch's surface aspect.
   const imageAspect=files[tiles.length%files.length]==='6153'?2020/1127:2020/1347;
   let u=.035,v=.035,uw=.93,vh=.93;
   if(imageAspect>aspect){uw=.93*aspect/imageAspect;u=(1-uw)/2}else{vh=.93*imageAspect/aspect;v=(1-vh)/2}
   const material=new THREE.ShaderMaterial({uniforms:{photo:{value:textures[tiles.length%textures.length]},rect:{value:new THREE.Vector4(u,v,uw,vh)},opacity:{value:reduced.matches?1:0},aspect:{value:aspect}},vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:true,side:THREE.FrontSide,premultipliedAlpha:true,extensions:{derivatives:true}});
   const geometry=new THREE.SphereGeometry(1,Math.max(6,Math.ceil(span/(3*rad))),Math.max(6,Math.ceil(h/(3*rad))),phi,span,t,h);
   const mesh=new THREE.Mesh(geometry,material);mesh.scale.setScalar(reduced.matches?1:.9);group.add(mesh);tiles.push({mesh,delay:(8-ring)*.2+j/widths.length*.42});phi+=span+gap/sin*factor;
  });theta+=height+gap;
 }
 const resize=()=>{const size=wrap.clientWidth;renderer.setSize(size,size,false);camera.aspect=1;camera.updateProjectionMatrix()};new ResizeObserver(resize).observe(wrap);resize();
 let velocity=0,tilt=.2,rotation=-.6,dragging=false,lastX=0,lastY=0,lastTime=0,dragVelocity=0,visible=true,raf=0,previous=0,introStart=null,sequenceDone=false,dirty=true;
 const loadStart=performance.now();
 const ease=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3);
 function wake(){dirty=true;if(!raf)raf=requestAnimationFrame(frame)}
 function frame(now){raf=0;const dt=Math.min((now-(previous||now))/1000,.05);previous=now;
  if(introStart===null&&(loaded===textures.length||now-loadStart>=4000))introStart=now;
  const elapsed=introStart===null?0:(now-introStart)/1000;
  if(reduced.matches){group.scale.setScalar(1);group.position.y=0;tiles.forEach(t=>{t.mesh.material.uniforms.opacity.value=1;t.mesh.scale.setScalar(1)});sequenceDone=true}
  else if(!sequenceDone&&introStart!==null){const p=ease(elapsed/1.1),s=.42+.58*p;group.scale.set(s,s*(.22+.78*p),s);group.position.y=-(1-p)*.62;rotation+=Math.pow(1-p,2)*2.6*dt;tiles.forEach(t=>{const a=ease((elapsed-t.delay)/.5);t.mesh.material.uniforms.opacity.value=a;t.mesh.scale.setScalar(.9+.1*a)});if(elapsed>2.6){sequenceDone=true;tiles.forEach(t=>{t.mesh.material.uniforms.opacity.value=1;t.mesh.scale.setScalar(1)})}}
  if(!dragging){rotation+=velocity*dt;velocity*=Math.exp(-2.6*dt);tilt+=(.2-tilt)*(1-Math.exp(-2.2*dt))}
  group.rotation.set(tilt,rotation,0);
  if(visible||!sequenceDone||dirty)renderer.render(scene,camera);dirty=false;
  if(!document.hidden&&(!sequenceDone||(visible&&(dragging||Math.abs(velocity)>.001||Math.abs(tilt-.2)>.001))))raf=requestAnimationFrame(frame);
 }
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){previous=0;wake()}},{rootMargin:'120px'}).observe(wrap);
 let lastScroll=scrollY;addEventListener('scroll',()=>{const delta=scrollY-lastScroll;lastScroll=scrollY;if(!reduced.matches&&visible){velocity=Math.max(-6,Math.min(6,velocity+delta*.0042));wake()}},{passive:true});
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;dragging=true;canvas.setPointerCapture(e.pointerId);canvas.classList.add('drag');velocity=0;dragVelocity=0;lastX=e.clientX;lastY=e.clientY;lastTime=e.timeStamp;wake()});
 canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY,factor=2.6/wrap.clientWidth;rotation+=dx*factor;tilt=Math.max(-.55,Math.min(.75,tilt+dy*factor*.8));dragVelocity=.6*dragVelocity+.4*(dx*factor/Math.max(.008,(e.timeStamp-lastTime)/1000));lastX=e.clientX;lastY=e.clientY;lastTime=e.timeStamp;wake()});
 const release=()=>{if(!dragging)return;dragging=false;canvas.classList.remove('drag');velocity=reduced.matches?0:Math.max(-6,Math.min(6,dragVelocity));wake()};canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
 document.querySelector('.globe-reset').addEventListener('click',()=>{tilt=.2;rotation=-.6;velocity=0;wake()});
 reduced.addEventListener('change',()=>{velocity=0;wake()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){previous=0;wake()}});canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.documentElement.classList.add('no-webgl')});
 wake();
}catch(error){document.documentElement.classList.add('no-webgl');document.querySelector('.globe-reset').hidden=true;document.querySelector('.globe-caption span').textContent='Assembly photographs';console.warn('Photo globe unavailable; showing the assembly photograph.',error)}
