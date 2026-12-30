// 通用洗衣機 3D 模型（按真實闊×深×高，單位換算為米）+ 360° 檢視
function roundedShape(w,h,r){const s=new THREE.Shape(),x=-w/2;
 s.moveTo(x+r,0);s.lineTo(x+w-r,0);s.quadraticCurveTo(x+w,0,x+w,r);s.lineTo(x+w,h-r);s.quadraticCurveTo(x+w,h,x+w-r,h);
 s.lineTo(x+r,h);s.quadraticCurveTo(x,h,x,h-r);s.lineTo(x,r);s.quadraticCurveTo(x,0,x+r,0);return s}

function buildGeneric(p){
 const W=p.w/1000,D=p.d/1000,H=p.h/1000,g=new THREE.Group(),b=0.008,foot=0.012,BH=H-foot;
 const white=new THREE.MeshStandardMaterial({color:0xf3f4f6,roughness:.42,metalness:.05});
 const grey=new THREE.MeshStandardMaterial({color:0xd5d9e0,roughness:.35,metalness:.3});
 const dark=new THREE.MeshStandardMaterial({color:0x1b1f27,roughness:.6});
 const geo=new THREE.ExtrudeGeometry(roundedShape(W-2*b,BH-2*b,0.03),{depth:D-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:8});
 geo.translate(0,b+foot,b-D/2);
 const body=new THREE.Mesh(geo,white);body.castShadow=true;body.receiveShadow=true;g.add(body);
 const fz=D/2; // 前面 z
 // 腳
 for(const sx of[-1,1])for(const sz of[-1,1]){const f=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,foot,12),dark);f.position.set(sx*(W/2-.05),foot/2,sz*(D/2-.05));g.add(f)}
 // 控制面板
 const py=foot+BH*0.9;
 const panel=new THREE.Mesh(new THREE.BoxGeometry(W*0.9,BH*0.12,0.006),grey);panel.position.set(0,py,fz+0.001);g.add(panel);
 const drawer=new THREE.Mesh(new THREE.BoxGeometry(W*0.26,BH*0.065,0.008),white);drawer.position.set(-W*0.27,py,fz+0.005);g.add(drawer);
 const disp=new THREE.Mesh(new THREE.BoxGeometry(W*0.2,BH*0.05,0.008),new THREE.MeshStandardMaterial({color:0x0b1620,emissive:0x0a5560,roughness:.3}));disp.position.set(W*0.06,py,fz+0.005);g.add(disp);
 const knob=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.018,24),white);knob.rotation.x=Math.PI/2;knob.position.set(W*0.30,py,fz+0.008);g.add(knob);
 // 機門
 const R=Math.min(0.255,W*0.40),cy=foot+BH*0.42;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(R,0.026,20,72),grey);ring.position.set(0,cy,fz+0.012);ring.castShadow=true;g.add(ring);
 const gasket=new THREE.Mesh(new THREE.CircleGeometry(R,64),dark);gasket.position.set(0,cy,fz+0.002);g.add(gasket);
 const drum=new THREE.Mesh(new THREE.TorusGeometry(R*0.72,0.012,12,64),new THREE.MeshStandardMaterial({color:0x9aa3b2,metalness:.6,roughness:.35}));drum.position.set(0,cy,fz+0.006);g.add(drum);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(R*0.96,48,16,0,Math.PI*2,0,0.55),new THREE.MeshPhysicalMaterial({color:0x6d7f99,transparent:true,opacity:.38,roughness:.05,metalness:.1,clearcoat:1}));
 cap.scale.set(1,0.35,1);cap.rotation.x=Math.PI/2;cap.position.set(0,cy,fz+0.012);
 // 球冠軸向：SphereGeometry 頂點朝 +y，旋轉後朝 +z
 g.add(cap);
 g.userData={W,D,H};return g}


// ===== 實物貼圖模型：用官方產品相（前/後/側）貼喺真實尺寸方箱上 =====
const _tl=new THREE.TextureLoader();
function tex(url,max){const t=_tl.load(typeof TEX_DATA!=='undefined'&&TEX_DATA[url]?TEX_DATA[url]:url);t.encoding=THREE.sRGBEncoding;t.anisotropy=max||4;return t}
function buildGlb(p){
 const W=p.w/1000,D=p.d/1000,H=p.h/1000,g=new THREE.Group();
 new THREE.GLTFLoader().load(p.glb,gl=>{const m=gl.scene;m.rotation.y=Math.PI;
  m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;const mt=o.material;if(mt&&mt.map)mt.map.anisotropy=8;if(mt&&mt.name=='glassm'){mt.transparent=true;mt.opacity=.18;mt.transmission=0;mt.envMapIntensity=2;mt.depthWrite=false;o.renderOrder=3}}});
  g.add(m)},undefined,e=>{console.warn('glb fail',e)});
 g.userData={W,D,H,textured:true,glb:true};return g}
function buildTextured(p){if(p.glb)return buildGlb(p);
 const W=p.w/1000,D=p.d/1000,H=p.h/1000,g=new THREE.Group(),foot=0.012,BH=H-foot,b=0.01;
 const t=p.tex,u=f=>t.dir+f,ani=8;
 const paint=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.38,metalness:.02,clearcoat:.7,clearcoatRoughness:.18,envMapIntensity:.9});
 const dark=new THREE.MeshStandardMaterial({color:0x1b1f27,roughness:.6});
 const geo=new THREE.ExtrudeGeometry(roundedShape(W-2*b,BH-2*b,0.035),{depth:D-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:5,curveSegments:14});
 geo.translate(0,b+foot,b-D/2);
 const body=new THREE.Mesh(geo,paint);body.castShadow=true;body.receiveShadow=true;g.add(body);
 for(const sx of[-1,1])for(const sz of[-1,1]){const f=new THREE.Mesh(new THREE.CylinderGeometry(.018,.02,foot,14),dark);f.position.set(sx*(W/2-.05),foot/2,sz*(D/2-.05));g.add(f)}
 const photo=(f,shade)=>{const m=new THREE.MeshStandardMaterial({map:tex(u(f),ani),roughness:.5,metalness:0,envMapIntensity:.2,color:new THREE.Color(shade*.55,shade*.55,shade*.55),emissive:0xffffff,emissiveMap:tex(u(f),ani),emissiveIntensity:.6});return m};
 const fw=W-b*0.4,fh=BH-b*0.4;
 const front=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),photo(t.front,.97));front.position.set(0,foot+BH/2,D/2+b*0.55);g.add(front);
 if(t.back){const back=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),photo(t.back,.95));back.rotation.y=Math.PI;back.position.set(0,foot+BH/2,-D/2-b*0.55);g.add(back)}
 // 門玻璃：位置按官方相片估算（fx,fy,fr 為相片比例）
 const dd=t.door||{x:.5,y:.45,r:.41};
 const R=dd.r*fw,cx=(dd.x-.5)*fw,cy=foot+BH-(dd.y*fh)-(fh-BH)/2,hgt=Math.min(0.045,R*.16),Rs=(R*R+hgt*hgt)/(2*hgt),th=Math.asin(R/Rs);
 const glass=new THREE.Mesh(new THREE.SphereGeometry(Rs,64,24,0,Math.PI*2,0,th),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.16,roughness:.02,metalness:0,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:2.2,depthWrite:false,side:THREE.FrontSide}));
 glass.rotation.x=Math.PI/2;glass.position.set(cx,cy,D/2+b*0.55+hgt-Rs);glass.renderOrder=2;g.add(glass);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(R*1.0,.006,12,96),new THREE.MeshStandardMaterial({color:0xcfd4dc,roughness:.25,metalness:.7,envMapIntensity:1.2}));
 rim.position.set(cx,cy,D/2+b*0.55+.002);g.add(rim);
 g.userData={W,D,H,textured:true};return g}


function makeLabel(text,sub,scale){const c=document.createElement("canvas");c.width=512;c.height=sub?128:84;const x=c.getContext("2d");
 x.fillStyle="rgba(255,255,255,.88)";x.fillRect(0,0,c.width,c.height);x.fillStyle="#1d2433";x.textAlign="center";
 x.font=(sub?"bold 34px":"bold 48px")+" sans-serif";x.fillText(text,256,sub?48:56);if(sub){x.font="26px sans-serif";x.fillStyle="#555";x.fillText(sub,256,96)}
 const t=new THREE.CanvasTexture(c),s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));
 s.scale.set(scale,scale*c.height/c.width,1);s.renderOrder=10;return s}

function dimLine(a,b,text,color){const m=new THREE.LineBasicMaterial({color:color||0xc0392b,depthTest:false});
 const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),m);l.renderOrder=9;
 const s=makeLabel(text,null,0.34);s.position.copy(a).add(b).multiplyScalar(.5);const g=new THREE.Group();g.add(l,s);return g}

function mountScene(el,fill,opt){
 const w=el.clientWidth||600,h=el.clientHeight||360;
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h);renderer.outputEncoding=THREE.sRGBEncoding;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xe9ecf1);
 {const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene(),wall=new THREE.MeshBasicMaterial({color:0xb8c0cc,side:THREE.BackSide});
  es.add(new THREE.Mesh(new THREE.BoxGeometry(20,10,20),wall));
  const lt=(w,h,x,y,z,c,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
  lt(8,5,0,4.6,0,0xffffff,5);lt(6,4,-8,2,5,0xffffff,4);lt(6,4,8,2,-3,0xfff2e0,3);lt(10,2,0,1,9,0xffffff,2.5);
  scene.environment=pm.fromScene(es,.03).texture;pm.dispose()}
 scene.add(new THREE.HemisphereLight(0xffffff,0x9aa3b2,.7));
 const dl=new THREE.DirectionalLight(0xffffff,.55);dl.position.set(1.5,3,2.5);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);dl.shadow.radius=6;dl.shadow.bias=-.0004;
 Object.assign(dl.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.5,far:10});scene.add(dl);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.ShadowMaterial({opacity:.1}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const cc=document.createElement("canvas");cc.width=cc.height=256;{const x=cc.getContext("2d"),gr=x.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,"rgba(0,0,0,.55)");gr.addColorStop(.55,"rgba(0,0,0,.22)");gr.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=gr;x.fillRect(0,0,256,256)}
 const contact=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cc),transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.y=.001;scene.add(contact);
 const box=fill(scene); // THREE.Box3
 {const sz0=box.getSize(new THREE.Vector3()),c0=box.getCenter(new THREE.Vector3());contact.scale.set(sz0.x*1.5+.2,sz0.z*1.5+.2,1);contact.position.x=c0.x;contact.position.z=c0.z}
 const cam=new THREE.PerspectiveCamera(35,w/h,.05,50);
 const c=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3());
 const dist=Math.max(sz.x/(2*Math.tan(17.5*Math.PI/180)*(w/h)),sz.y/(2*Math.tan(17.5*Math.PI/180)))*1.3+sz.z*0.8;
 cam.position.set(c.x+dist*.55,c.y+dist*.35,c.z+dist*.85);
 const ctl=new THREE.OrbitControls(cam,renderer.domElement);ctl.target.copy(c);ctl.enableDamping=true;ctl.maxPolarAngle=Math.PI/2.02;
 ctl.autoRotate=opt&&opt.auto!==false;ctl.autoRotateSpeed=2.2;ctl.update();
 let anim=null,alive=true;(function loop(){if(!alive)return;requestAnimationFrame(loop);if(anim)anim(performance.now());ctl.update();renderer.render(scene,cam)})();
 const ro=new ResizeObserver(()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;renderer.setSize(W,H);cam.aspect=W/H;cam.updateProjectionMatrix()});ro.observe(el);
 function setView(name){const d=dist*0.95,cc=c.clone(),dirs={front:[0,.05,1],back:[0,.05,-1],left:[-1,.05,0],right:[1,.05,0],top:[0,1,.001],iso:[.55,.35,.85]};
  const v=dirs[name]||dirs.iso,to=new THREE.Vector3(...v).normalize().multiplyScalar(d).add(cc),from=cam.position.clone(),t0=performance.now();ctl.autoRotate=false;
  anim=t=>{const k=Math.min(1,(t-t0)/450),e=k*k*(3-2*k);cam.position.lerpVectors(from,to,e);ctl.update();if(k>=1)anim=null}}
 return{renderer,scene,cam,ctl,setView,setAuto(v){ctl.autoRotate=v},dispose(){alive=false;ro.disconnect();ctl.dispose();renderer.dispose();renderer.domElement.remove()}}}

function mountSingle(el,p){return mountScene(el,scene=>{
 const m=buildWasher(p);scene.add(m);const{W,D,H}=m.userData;
 const dc=.06;
 scene.add(dimLine(new THREE.Vector3(-W/2,.0,D/2+dc),new THREE.Vector3(W/2,.0,D/2+dc),`闊 ${p.w}`));
 scene.add(dimLine(new THREE.Vector3(W/2+dc,0,D/2+dc),new THREE.Vector3(W/2+dc,H,D/2+dc),`高 ${p.h}`));
 scene.add(dimLine(new THREE.Vector3(W/2+dc,0,-D/2),new THREE.Vector3(W/2+dc,0,D/2),`深 ${p.d}`));
 return new THREE.Box3(new THREE.Vector3(-W/2,0,-D/2),new THREE.Vector3(W/2,H,D/2))})}

function mountCompare(el,L){return mountScene(el,scene=>{
 const gap=.25;let total=L.reduce((s,p)=>s+p.w/1000,0)+gap*(L.length-1),x=-total/2,maxH=0,maxD=0;
 L.forEach(p=>{const m=buildWasher(p),{W,D,H}=m.userData;m.position.x=x+W/2;x+=W+gap;scene.add(m);
  const lb=makeLabel(p.brand.split(" ")[0]+" "+p.model,`${p.w}×${p.d}×${p.h}`,.5);lb.position.set(m.position.x,H+.12,0);scene.add(lb);maxH=Math.max(maxH,H);maxD=Math.max(maxD,D)});
 return new THREE.Box3(new THREE.Vector3(-total/2,0,-maxD/2),new THREE.Vector3(total/2,maxH+.2,maxD/2))})}

function buildWasher(p){return p.tex?buildTextured(p):buildGeneric(p)}
