const $=id=>document.getElementById(id);
const fields=['pbr','ibl','shadow','detail','tone','grass'];
const deepOpt=new URLSearchParams(location.search).get('opt');
if(deepOpt&&($(deepOpt)||deepOpt==='scale')){
 const target=deepOpt==='scale'?$('scale').closest('label')||$('scale'):$(deepOpt)?.closest('label');
 target?.classList.add('opt-focus');
}
let started=false, update=()=>{}, reset=()=>{};
function preset(on){fields.forEach(k=>$(k).checked=on);$('baseline').setAttribute('aria-pressed',String(!on));$('cinema').setAttribute('aria-pressed',String(on));update();}
$('baseline').onclick=()=>preset(false);$('cinema').onclick=()=>preset(true);$('resetCamera').onclick=()=>reset();
fields.forEach(k=>$(k).onchange=()=>{$('baseline').setAttribute('aria-pressed','false');$('cinema').setAttribute('aria-pressed','false');update();});$('scale').onchange=()=>update();
 $('startLab').onclick=async()=>{
 if(started)return;started=true;$('startLab').disabled=true;$('startLab').textContent='加载中…';
 if(deepOpt&&fields.includes(deepOpt)){$('cinema').setAttribute('aria-pressed','false');}
 try{
 const T=await import('./vendor/three.module.js');
 const {OrbitControls}=await import('./vendor/OrbitControls.js');
 const canvas=$('sceneCanvas');const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!context)throw new Error('WebGL 2 unavailable on this browser'); const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene();scene.background=new T.Color(0x8fa9bb);scene.fog=new T.FogExp2(0x8fa9bb,.027);
 const camera=new T.PerspectiveCamera(43,1,.1,80);
 canvas.hidden=false;
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=4;controls.maxDistance=20;controls.maxPolarAngle=Math.PI/2.02;
 reset=()=>{camera.position.set(8.4,5.6,11.7);controls.target.set(0,1.45,0);controls.update()};reset();
 const envScene=new T.Scene();envScene.background=new T.Color(0x7f9bb1);
 const softbox=(color,intensity,x,y,z,sx,sy)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.material.color.multiplyScalar(intensity);m.position.set(x,y,z);m.lookAt(0,0,0);envScene.add(m);};
 softbox(0xffe6ba,5,5,7,3,6,4);softbox(0xc1d7ff,2.2,-5,3,-2,5,4);softbox(0xffaa76,2,1,1,-6,4,2);const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromScene(envScene,.045).texture;pmrem.dispose();scene.environment=env;scene.environmentIntensity=.7;
 envScene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 const ambient=new T.HemisphereLight(0xd3e3f1,0x74614a,1.15);scene.add(ambient);
 const key=new T.DirectionalLight(0xffddb0,3.1);key.position.set(-3.5,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=7;key.shadow.camera.bottom=-7;key.shadow.camera.near=.2;key.shadow.camera.far=22;key.shadow.normalBias=.025;key.shadow.bias=-.00015;scene.add(key);
 const fill=new T.DirectionalLight(0xaacfff,.8);fill.position.set(3,4,-5);scene.add(fill);
 // Deterministic procedural bump map. It alters shading, not mesh geometry.
 let rng=1843;const rand=()=>{rng=(1664525*rng+1013904223)>>>0;return rng/4294967296};
 const texCan=document.createElement('canvas');texCan.width=texCan.height=128;const ctx=texCan.getContext('2d'),data=ctx.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const n=(y*128+x)*4,v=128+15*Math.sin(x*.17)*Math.cos(y*.21)+(rand()-.5)*42;data.data[n]=data.data[n+1]=data.data[n+2]=v;data.data[n+3]=255;}ctx.putImageData(data,0,0);const bumps=new T.CanvasTexture(texCan);bumps.wrapS=bumps.wrapT=T.RepeatWrapping;bumps.repeat.set(3,3);
 const mats=[],basic=[];
 function mat(color,roughness,metalness=0,bump=.025){const a=new T.MeshStandardMaterial({color,roughness,metalness,bumpMap:bumps,bumpScale:bump});const b=new T.MeshLambertMaterial({color});mats.push(a);basic.push(b);return {a,b};}
 const ivory=mat(0xdab78c,.77,0,.045),clay=mat(0xbc6847,.62,0,.05),bronze=mat(0xc18a42,.29,.85,.01),teal=mat(0x237c78,.28,.32,.014),stone=mat(0x7b8a83,.86,0,.035),sand=mat(0xaaa378,.98,0,.03),leaf=mat(0x426e49,.9,0,0),leaf2=mat(0x7b9f52,.95,0,0);const registry=[];
 const mesh=(g,m,x,y,z,parent=scene)=>{const o=new T.Mesh(g,m.a);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);registry.push([o,m]);return o;};
 const disk=mesh(new T.CylinderGeometry(5.05,4.68,.6,96),sand,0,-.3,0);const trim=mesh(new T.CylinderGeometry(4.75,4.78,.10,96),ivory,0,.035,0);
 // Museum-style miniature courtyard. The rest of the terrain stays simple.
 const slabGeo=new T.BoxGeometry(1,.10,1);
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){if(i*i+j*j>14)continue;const tile=mesh(slabGeo,((i+j)%4===0)?stone:ivory,i*1.05,.13,j*1.05);tile.rotation.y=(rand()-.5)*.025;}
 const back=new T.Group();scene.add(back);
 const colGeo=new T.CylinderGeometry(.24,.30,2.2,24);const capGeo=new T.BoxGeometry(.68,.16,.68);
 for(const x of [-2.05,2.05])for(const z of [-1.15,1.15]){
  mesh(new T.BoxGeometry(.77,.20,.77),stone,x,.31,z);mesh(colGeo,ivory,x,1.44,z);mesh(capGeo,clay,x,2.62,z);
  for(let k=0;k<4;k++)mesh(new T.TorusGeometry(.26,.027,8,32),bronze,x,.55+k*.12,z).rotation.x=Math.PI/2;
 }
 const archShape=new T.Shape();archShape.absarc(0,0,2.38,0,Math.PI,false);archShape.lineTo(-1.85,0);archShape.absarc(0,0,1.85,Math.PI,0,true);archShape.closePath();
 const archGeo=new T.ExtrudeGeometry(archShape,{depth:.3,curveSegments:36,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.06,bevelThickness:.05});
 const arch=mesh(archGeo,ivory,0,2.62,-1.32);const arch2=mesh(archGeo,clay,0,2.62,1);arch2.scale.set(.98,.98,.68);
 // Pedestals and material samples.
 for(const [x,z,m] of [[-1.35,.1,bronze],[0,-.1,teal],[1.35,.1,clay]]){
  mesh(new T.CylinderGeometry(.54,.70,.24,36),stone,x,.34,z);
  mesh(new T.CylinderGeometry(.45,.51,.70,36),ivory,x,.78,z);
  mesh(new T.CylinderGeometry(.56,.51,.16,36),clay,x,1.2,z);
  mesh(new T.SphereGeometry(.54,48,32),m,x,1.81,z);
  const ring=mesh(new T.TorusGeometry(.60,.042,12,64),bronze,x,1.32,z);ring.rotation.x=Math.PI/2;
 }
 for(let i=0;i<12;i++){const a=2*Math.PI*i/12;const o=mesh(new T.DodecahedronGeometry(.32+rand()*.14,1),stone,Math.cos(a)*4.22,.25,Math.sin(a)*4.22);o.rotation.set(rand(),rand(),rand());}
 // Instanced sculptural vegetation, 900 blades with seeded placement.
 const dummy=new T.Object3D();const g=new T.ConeGeometry(.075,.62,4,1);g.translate(0,.31,0);
 const grass=new T.InstancedMesh(g,leaf.a,900);grass.castShadow=false;grass.receiveShadow=true;scene.add(grass);registry.push([grass,leaf]);
 const grassColor=new T.Color();
 for(let i=0;i<900;i++){const a=rand()*Math.PI*2,r=3.68+rand()*.81;dummy.position.set(Math.cos(a)*r,.14,Math.sin(a)*r);dummy.rotation.set((rand()-.5)*.55,rand()*Math.PI,(rand()-.5)*.48);dummy.scale.setScalar(.5+rand()*.85);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grassColor.setHSL(.23+rand()*.10,.40+rand()*.15,.35+rand()*.23);grass.setColorAt(i,grassColor);}grass.instanceMatrix.needsUpdate=true;
 const pot=mesh(new T.CylinderGeometry(.27,.38,.43,20),clay,0,.34,2.65);
 for(let i=0;i<7;i++){const a=i*2.399;const stem=mesh(new T.SphereGeometry(.24,16,12),i%2?leaf:leaf2,Math.cos(a)*.22,.68+i*.07,2.65+Math.sin(a)*.22);stem.scale.set(.72,1.5,.65);stem.rotation.z=Math.cos(a)*.8;}
 // Vast low-detail background silhouettes to create distance.
 for(let i=0;i<19;i++){const a=i/19*Math.PI*2,r=12+rand()*7,peak=mesh(new T.ConeGeometry(2.6+rand()*2.2,4+rand()*4,5),stone,Math.cos(a)*r,-1.8,Math.sin(a)*r);peak.castShadow=false;peak.receiveShadow=false;peak.rotation.y=rand()*6;}
 const plane=mesh(new T.PlaneGeometry(90,90),mat(0x8f9e9f,1),0,-.65,0);plane.rotation.x=-Math.PI/2;plane.castShadow=false;
 let lastW=0,lastH=0,lastScale=0;
 function resize(){const v=$('viewport'),w=Math.max(1,v.clientWidth),h=Math.max(1,v.clientHeight),scale=Number($('scale').value);if(w===lastW&&h===lastH&&scale===lastScale)return;lastW=w;lastH=h;lastScale=scale;renderer.setPixelRatio(Math.min(Math.min(devicePixelRatio||1,1.5)*scale,2048/Math.max(w,h)));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 update=()=>{const p=$('pbr').checked,details=$('detail').checked,shadow=$('shadow').checked;scene.environment=$('ibl').checked?env:null;renderer.shadowMap.enabled=shadow;key.castShadow=shadow;renderer.toneMapping=$('tone').checked?T.ACESFilmicToneMapping:T.NoToneMapping;
 for(const [o,m] of registry){o.material=p?m.a:m.b;m.a.bumpMap=details?bumps:null;m.a.needsUpdate=true;m.b.needsUpdate=true;}grass.visible=$('grass').checked;resize();};update();
 $('placeholder').hidden=true;$('liveBadge').hidden=false;
 let prior=performance.now(),frames=0,elapsed=0,intervals=[];
 let labVisible=true;const vis=new IntersectionObserver(entries=>{labVisible=entries.some(e=>e.isIntersecting)},{threshold:0.05});vis.observe(canvas);
 renderer.setAnimationLoop(now=>{if(document.hidden||!labVisible){prior=now;frames=0;elapsed=0;intervals=[];return;}resize();controls.update();renderer.render(scene,camera);const dt=now-prior;prior=now;if(dt>0&&dt<1000){frames++;elapsed+=dt;intervals.push(dt);}if(elapsed>=800){$('fps').textContent=(frames*1000/elapsed).toFixed(0);$('ms').textContent=(elapsed/frames).toFixed(1);$('draws').textContent=renderer.info.render.calls.toLocaleString();$('tris').textContent=renderer.info.render.triangles.toLocaleString();const sorted=intervals.slice().sort((a,b)=>a-b);$('statsNote').textContent='实际帧间隔 P95 '+sorted[Math.floor((sorted.length-1)*.95)].toFixed(1)+' ms · '+canvas.width+' × '+canvas.height+' 渲染像素。帧间隔不是纯 GPU 时间。';frames=0;elapsed=0;intervals=[];}});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);$('liveBadge').textContent='GPU 上下文丢失，请刷新重试';});
 }catch(e){console.warn('WebGL lab unavailable:',e);$('labError').textContent='当前浏览器无法启动 WebGL 实验。仍可阅读下方技术路线及 101 张图卡。';$('startLab').disabled=false;$('startLab').textContent='重试';$('sceneCanvas').hidden=true;started=false;}
};
if(deepOpt||location.hash==='#experiment'){$('experiment').scrollIntoView();$('startLab').click();}
