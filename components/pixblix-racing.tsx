'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

type TrafficCar = { group: THREE.Group; lane: number; speed: number }
const clamp = (n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))

function makeCar(color:number){
  const group=new THREE.Group()
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.05,.42,2),new THREE.MeshStandardMaterial({color,metalness:.48,roughness:.3}))
  body.position.y=.48;group.add(body)
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(.72,.42,.9),new THREE.MeshStandardMaterial({color:0x172b43,metalness:.25,roughness:.2}))
  cabin.position.set(0,.88,-.12);group.add(cabin)
  const glass=new THREE.Mesh(new THREE.BoxGeometry(.68,.25,.82),new THREE.MeshStandardMaterial({color:0x8deaff,metalness:.55,roughness:.12,transparent:true,opacity:.72}))
  glass.position.set(0,.9,-.12);group.add(glass)
  const wheelMat=new THREE.MeshStandardMaterial({color:0x10131b,roughness:.9})
  for(const x of [-.57,.57])for(const z of [-.62,.62]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.16,16),wheelMat)
    wheel.rotation.z=Math.PI/2;wheel.position.set(x,.25,z);group.add(wheel)
  }
  const lampMat=new THREE.MeshBasicMaterial({color:0xfff0b0})
  for(const x of [-.32,.32]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.2,.1,.04),lampMat);lamp.position.set(x,.48,1.02);group.add(lamp)}
  return group
}

export default function PixblixRacing(){
  const mountRef=useRef<HTMLDivElement>(null)
  const stateRef=useRef({lane:0,targetLane:0,distance:0,alive:false,last:0,spawn:0,traffic:[] as TrafficCar[],frame:0})
  const [running,setRunning]=useState(false)
  const [distance,setDistance]=useState(0)
  const [best,setBest]=useState(0)
  const [message,setMessage]=useState('Tap START RACE to drive.')
  const [lane,setLane]=useState(2)

  const start=useCallback(()=>{
    const s=stateRef.current
    s.lane=0;s.targetLane=0;s.distance=0;s.alive=true;s.last=0;s.spawn=0
    s.traffic.forEach(t=>{t.group.parent?.remove(t.group);t.group.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}})})
    s.traffic=[];setLane(2);setDistance(0);setMessage('Race started! Avoid the traffic and stay on the road.');setRunning(true)
  },[])
  const steer=useCallback((dir:number)=>{
    const s=stateRef.current
    if(!s.alive)return
    s.targetLane=clamp(s.targetLane+dir,-1,1);setLane(s.targetLane+2)
  },[])

  useEffect(()=>{
    const mount=mountRef.current
    if(!mount)return
    let renderer:THREE.WebGLRenderer
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false})}
    catch{setMessage('This device could not start WebGL 3D graphics. Try a browser with hardware acceleration.');return}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7))
    renderer.setSize(mount.clientWidth,mount.clientHeight)
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFSoftShadowMap
    renderer.outputColorSpace=THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd5ed);scene.fog=new THREE.Fog(0x9bd5ed,35,145)
    const camera=new THREE.PerspectiveCamera( sixty(),mount.clientWidth/mount.clientHeight,.1,220)
    camera.position.set(0,6.2,12.5);camera.lookAt(0,0,-12)
    scene.add(new THREE.HemisphereLight(0xc9edff,0x35402c,2))
    const sun=new THREE.DirectionalLight(0xffedcf,2.1);sun.position.set(-7,15,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun)
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,240),new THREE.MeshStandardMaterial({color:0x477b49,roughness:1}))
    ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-75);ground.receiveShadow=true;scene.add(ground)
    const road=new THREE.Mesh(new THREE.PlaneGeometry(10.5,230),new THREE.MeshStandardMaterial({color:0x252b35,roughness:.95}))
    road.rotation.x=-Math.PI/2;road.position.set(0,0,-75);road.receiveShadow=true;scene.add(road)
    const edgeMat=new THREE.MeshStandardMaterial({color:0xf3f0d7})
    for(const x of [-5.05,5.05]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,230),edgeMat);edge.position.set(x,.025,-75);scene.add(edge)}
    const dashMat=new THREE.MeshStandardMaterial({color:0xe8e5c9,emissive:0x343124})
    const dashes:THREE.Mesh[]=[]
    for(const x of [-1.75,1.75])for(let i=0;i<24;i++){const dash=new THREE.Mesh(new THREE.BoxGeometry(.09,.025,3),dashMat);dash.position.set(x,.03,-i*9);scene.add(dash);dashes.push(dash)}
    const scenery:THREE.Group[]=[]
    for(let i=0;i<48;i++)for(const side of [-1,1]){
      const tree=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,1.1,7),new THREE.MeshStandardMaterial({color:0x765034}));trunk.position.y=.55;tree.add(trunk)
      const crown=new THREE.Mesh(new THREE.ConeGeometry(.8,2.3,8),new THREE.MeshStandardMaterial({color:i%2?0x236b45:0x2d8050,roughness:1}));crown.position.y=2;tree.add(crown)
      tree.position.set(side*(8+Math.random()*5),0,-i*5-8);scene.add(tree);scenery.push(tree)
    }
    const player=makeCar(0x08bde9);player.position.set(0,0,5);player.castShadow=true;scene.add(player)
    let active=true
    const resize=()=>{if(!active)return;const w=Math.max(1,mount.clientWidth),h=Math.max(1,mount.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
    const animate=(now:number)=>{
      if(!active)return
      const s=stateRef.current,dt=s.last?Math.min((now-s.last)/16.67,2):1;s.last=now
      s.lane+=(s.targetLane-s.lane)*Math.min(.22*dt,1)
      player.position.x=s.lane*3.5;player.rotation.z=(s.lane-s.targetLane)*-.12
      camera.position.x+=(player.position.x*.22-camera.position.x)*.04
      camera.lookAt(player.position.x*.18,.2,-12)
      if(s.alive){
        s.distance+=dt*.32;s.spawn+=dt
        if(s.spawn>56){s.spawn=0;const lane=Math.floor(Math.random()*3)-1,car=makeCar([0xff744f,0xf5c542,0x8a78ff,0x42c78b][Math.floor(Math.random()*4)]);car.position.set(lane*3.5,0,-95);scene.add(car);s.traffic.push({group:car,lane,speed:.42+Math.random()*.16})}
        for(const t of s.traffic){t.group.position.z+=dt*(.52-t.speed*.22);t.group.rotation.y=Math.sin(now*.001+t.lane)*.015}
        for(let i=s.traffic.length-1;i>=0;i--){const t=s.traffic[i];if(t.group.position.z>14){scene.remove(t.group);t.group.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}});s.traffic.splice(i,1);continue}
          if(Math.abs(t.group.position.z-player.position.z)<1.9&&Math.abs(t.group.position.x-player.position.x)<1.65){s.alive=false;setRunning(false);setMessage('Race finished! You hit traffic. Tap RACE AGAIN to retry.');setBest(v=>Math.max(v,Math.floor(s.distance)));break}
        }
      }
      for(const dash of dashes){dash.position.z+=dt*(s.alive?1.05:.45);if(dash.position.z>12)dash.position.z-=216}
      for(const tree of scenery){tree.position.z+=dt*(s.alive?1.05:.45);if(tree.position.z>15)tree.position.z-=240}
      renderer.render(scene,camera);s.frame=requestAnimationFrame(animate)
    }
    stateRef.current.frame=requestAnimationFrame(animate)
    window.addEventListener('resize',resize)
    return()=>{active=false;cancelAnimationFrame(stateRef.current.frame);window.removeEventListener('resize',resize);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}});renderer.dispose();renderer.domElement.remove()}
  },[])

  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if(['ArrowLeft','a','A'].includes(e.key)){e.preventDefault();steer(-1)}if(['ArrowRight','d','D'].includes(e.key)){e.preventDefault();steer(1)}if(e.key===' '&&!stateRef.current.alive){e.preventDefault();start()}}
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
  },[steer,start])
  useEffect(()=>{const id=window.setInterval(()=>setDistance(Math.floor(stateRef.current.distance)),180);return()=>window.clearInterval(id)},[])

  return <main className="app-shell racing-page">
    <header className="site-header"><a className="nav-link" href="/games">← All games</a><strong>PIXBLIX 3D RACING</strong><a className="nav-link" href="/">Home</a></header>
    <section className="racing-wrap">
      <p className="games-kicker">3D ARCADE · OFFLINE SINGLE PLAYER</p>
      <h1>Ultimate Highway Racing</h1>
      <p className="games-lead">A real-time 3D highway racer with a chase camera, traffic, lane steering and touch controls. Load once while online to cache it for offline play.</p>
      <div className="racing-hud"><span>BEST <b>{best} m</b></span><span>DISTANCE <b>{distance} m</b></span><span>LANE <b>{lane}/3</b></span></div>
      <div ref={mountRef} className="racing-canvas" role="img" aria-label="Three dimensional highway racing game"/>
      <p className="racing-message" aria-live="polite">{message}</p>
      <div className="racing-controls"><button onClick={()=>steer(-1)} aria-label="Steer left">◀ LEFT</button><button className="racing-start" onClick={start}>{running?'RESTART RACE':'START RACE'}</button><button onClick={()=>steer(1)} aria-label="Steer right">RIGHT ▶</button></div>
      <p className="game-help">Use touch buttons or ← → / A and D. Avoid traffic. Best score is kept for this session.</p>
      <p className="racing-note">3D game prototype 01 · Offline single-player. Local multiplayer and the other nine full 3D games are still in development.</p>
    </section>
  </main>
}

function sixty(){return 60}
