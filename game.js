import * as THREE from '/three.module.js';

const app=document.getElementById('app');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x090d12); scene.fog=new THREE.Fog(0x090d12,18,48);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,100); camera.position.set(0,2.2,8);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; app.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bc8ff,0x17151c,1.7));
const key=new THREE.DirectionalLight(0xc8dcff,2.2); key.position.set(-5,12,8); key.castShadow=true; scene.add(key);
const floorMat=new THREE.MeshStandardMaterial({color:0x252d35,roughness:.78,metalness:.12});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(70,70),floorMat); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
const wallMat=new THREE.MeshStandardMaterial({color:0x303942,roughness:.7});
function wall(w,h,d,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMat);m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;scene.add(m);return m}
wall(70,5,.3,0,2.5,-18); wall(.3,5,70,-25,2.5,0); wall(.3,5,70,25,2.5,0);
// corridor panels, lights, doors
for(let z=-17;z<17;z+=4){for(let x=-20;x<21;x+=4){const line=new THREE.Mesh(new THREE.BoxGeometry(3.7,.03,.03),new THREE.MeshBasicMaterial({color:0x536778}));line.position.set(x,.018,z);scene.add(line)}}
for(let i=-5;i<=5;i++){wall(.8,3.5,.25,i*4,1.75,-17.75)}
const lights=[]; for(let z=-14;z<=14;z+=5){const l=new THREE.Mesh(new THREE.BoxGeometry(3.2,.08,.25),new THREE.MeshBasicMaterial({color:0xb9e1ff}));l.position.set(0,4.85,z);scene.add(l);const pl=new THREE.PointLight(0xaed7ff,1.2,11);pl.position.set(0,4.5,z);scene.add(pl);lights.push(pl)}
// central anime guard
const guard=new THREE.Group(); const suit=new THREE.Mesh(new THREE.CapsuleGeometry(.42,1.15,5,10),new THREE.MeshStandardMaterial({color:0xe3edf4}));suit.position.y=1.25;suit.castShadow=true;guard.add(suit);const head=new THREE.Mesh(new THREE.SphereGeometry(.35,16,12),new THREE.MeshStandardMaterial({color:0xe7bea2}));head.position.y=2.35;guard.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.38,16,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x355174}));hair.position.set(0,2.48,0);guard.add(hair);const eyeMat=new THREE.MeshBasicMaterial({color:0x89cfff});for(const x of [-.12,.12]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),eyeMat);eye.position.set(x,2.38,.32);guard.add(eye)}guard.position.set(0,0,-4);scene.add(guard);
// containment cells
const cells=[]; for(let i=-3;i<=3;i++){const x=i*5; wall(.12,3.2,3,x-1.5,1.6,12); wall(.12,3.2,3,x+1.5,1.6,12); wall(3.2,3.2,.12,x,1.6,10.5);wall(3.2,3.2,.12,x,1.6,13.5);const glow=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1),new THREE.MeshBasicMaterial({color:i===0?0xff4d57:0x6da3d1,transparent:true,opacity:.55}));glow.position.set(x,2.2,10.42);scene.add(glow);cells.push(glow)}

const names=['001','049','096','173','682','939','Void','Doll','Ashen','Seraph','Nyx','Umbra','Mirror','Kestrel','Jester','Reaper'];
const scps=Array.from({length:8000},(_,i)=>{const n=i<16?('SCP-'+names[i]):`SCP-${String(i+1).padStart(4,'0')}`;return {name:n,class:['EUCLID','KETER','THAUMIEL','SAFE'][i%4],risk:20+(i*37)%81,stability:30+(i*53)%70,desc:i<16?'Entidad de clase especial registrada en el núcleo de Contención.':'Entidad no vinculada a los archivos primarios. Patrón de conducta inestable.'}});
let selected=scps[1],inMission=false,blackout=false,camIndex=0;
const list=document.getElementById('scplist');
function renderList(filter=''){list.innerHTML='';scps.filter(s=>s.name.includes(filter.toUpper?filter.toUpperCase():filter)||s.name.toLowerCase().includes(filter.toLowerCase())).slice(0,120).forEach(s=>{const el=document.createElement('div');el.className='scpitem'+(s===selected?' active':'');el.innerHTML=`<div class="portr"></div><div class="scpname"><b>${s.name}</b><span>${s.class} // ACTIVO</span></div><div class="risk">${s.risk}%</div>`;el.onclick=()=>{selected=s;renderList();renderDetail();document.querySelector('[data-tab="detail"]').click()};list.appendChild(el)})}
function renderDetail(){document.getElementById('details').innerHTML=`<div class="detail-head"><div class="portr"></div><div><b>${selected.name}</b><br><span class="risk">${selected.class}</span></div></div><div class="metric"><div class="metricrow"><span>RIESGO</span><b>${selected.risk}%</b></div><div class="bar"><i style="width:${selected.risk}%"></i></div></div><div class="metric"><div class="metricrow"><span>ESTABILIDAD</span><b>${selected.stability}%</b></div><div class="bar"><i style="width:${selected.stability}%"></i></div></div><div class="detailtext">${selected.desc}</div><button class="action" id="selecttarget">VIGILAR EN CÁMARAS</button>`;document.getElementById('selecttarget').onclick=()=>{document.getElementById('targetname').textContent=selected.name;document.getElementById('console').classList.add('closed');document.getElementById('openconsole').classList.add('show')}}
renderList();renderDetail();
document.getElementById('scpsearch').addEventListener('input',e=>renderList(e.target.value));
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.tab,.panel').forEach(x=>x.classList.remove('active'));t.classList.add('active');document.getElementById(t.dataset.tab).classList.add('active')});
document.getElementById('close').onclick=()=>{document.getElementById('console').classList.add('closed');document.getElementById('openconsole').classList.add('show')};document.getElementById('openconsole').onclick=()=>{document.getElementById('console').classList.remove('closed');document.getElementById('openconsole').classList.remove('show')};
function blackoutNow(){if(blackout)return;blackout=true;document.getElementById('blackout').classList.add('show');document.getElementById('poweralert').classList.add('show');document.getElementById('power').textContent='● POWER FAILED';document.getElementById('power').className='danger';document.getElementById('restore').style.display='block';lights.forEach(l=>l.intensity=0)}
function restorePower(){blackout=false;document.getElementById('blackout').classList.remove('show');document.getElementById('poweralert').classList.remove('show');document.getElementById('power').textContent='● POWER STABLE';document.getElementById('power').className='on';document.getElementById('restore').style.display='none';lights.forEach(l=>l.intensity=1.2)}
document.getElementById('restore').onclick=restorePower;
document.getElementById('trigger').onclick=blackoutNow;
setTimeout(()=>{if(!inMission)blackoutNow()},35000);
const camPos=[new THREE.Vector3(0,2.2,8),new THREE.Vector3(-12,3,-6),new THREE.Vector3(12,3,-6),new THREE.Vector3(0,5,13),new THREE.Vector3(0,3,-16)];const camNames=['HALLWAY NORTH','WEST MONITOR','EAST MONITOR','CELL BLOCK','SOUTH ACCESS'];
function setCam(i){camIndex=(i+camPos.length)%camPos.length;camera.position.copy(camPos[camIndex]);camera.lookAt(camIndex===4?new THREE.Vector3(0,1,-10):camIndex===3?new THREE.Vector3(0,1,10):new THREE.Vector3(0,1,-4));document.getElementById('camcode').textContent=`CAMERA 0${camIndex+1} // SECTOR ${['A','W','E','C','S'][camIndex]}`;document.getElementById('camname').textContent=camNames[camIndex]}
document.getElementById('camleft').onclick=()=>setCam(camIndex-1);document.getElementById('camright').onclick=()=>setCam(camIndex+1);
document.getElementById('missionbtn').onclick=()=>{inMission=!inMission;document.getElementById('mission').classList.toggle('show',inMission);document.getElementById('flashlight').classList.toggle('show',inMission);document.getElementById('missionbtn').textContent=inMission?'SALIR DE LAS CELDAS':'IR A LAS CELDAS';if(inMission){camera.position.set(0,1.7,15);camera.lookAt(0,1.5,11)}else setCam(0)};
let yaw=0,pitch=0,keys={};addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let dragging=false,lastX=0,lastY=0;addEventListener('pointerdown',()=>dragging=true);addEventListener('pointerup',()=>dragging=false);addEventListener('pointermove',e=>{if(dragging&&inMission){yaw-=e.movementX*.002;pitch-=e.movementY*.002;pitch=Math.max(-1,Math.min(.8,pitch))}});
function animate(){requestAnimationFrame(animate);guard.rotation.y=Math.sin(performance.now*.001)*.12;if(inMission){const sp=.055,dir=new THREE.Vector3();if(keys.w||keys.arrowup)dir.z-=1;if(keys.s||keys.arrowdown)dir.z+=1;if(keys.a||keys.arrowleft)dir.x-=1;if(keys.d||keys.arrowright)dir.x+=1;if(dir.length()){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.addScaledVector(dir,sp);camera.position.x=Math.max(-20,Math.min(20,camera.position.x));camera.position.z=Math.max(-16,Math.min(14,camera.position.z))}camera.rotation.set(pitch,yaw,0)}else if(!blackout){camera.lookAt(0,1.3,-4)}renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
