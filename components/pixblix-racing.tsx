'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type Traffic = { lane:number; depth:number; speed:number; hue:number }
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))

export default function PixblixRacing(){
  const canvasRef=useRef<HTMLCanvasElement>(null)
  const frameRef=useRef(0)
  const stateRef=useRef({lane:1,traffic:[] as Traffic[],distance:0,speed:0.62,alive:false,last:0,spawn:0})
  const [running,setRunning]=useState(false)
  const [distance,setDistance]=useState(0)
  const [best,setBest]=useState(0)
  const [message,setMessage]=useState('Tap START RACE to drive.')
  const [lane,setLane]=useState(1)

  const start=useCallback(()=>{
    const s=stateRef.current
    s.lane=1;s.traffic=[];s.distance=0;s.speed=.62;s.alive=true;s.last=0;s.spawn=0
    setLane(1);setDistance(0);setMessage('Race started — avoid the traffic!')
    setRunning(true)
  },[])
  const steer=useCallback((dir:number)=>{
    const s=stateRef.current
    if(!s.alive)return
    s.lane=clamp(s.lane+dir,0,2);setLane(s.lane)
  },[])

  useEffect(()=>{
    const canvas=canvasRef.current
    if(!canvas)return
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    let raf=0
    const resize=()=>{
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2)
      canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr))
      ctx.setTransform(dpr,0,0,dpr,0,0)
    }
    resize();window.addEventListener('resize',resize)
    const draw=(now:number)=>{
      const w=canvas.clientWidth,h=canvas.clientHeight,s=stateRef.current
      const dt=s.last?Math.min((now-s.last)/16.67,2):1;s.last=now
      const horizon=h*.27,bottom=h*.98,cx=w/2
      ctx.clearRect(0,0,w,h)
      const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#07152f');sky.addColorStop(1,'#235b83')
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizon)
      ctx.fillStyle='#ffcb83';ctx.beginPath();ctx.arc(w*.78,h*.14,Math.min(w,h)*.055,0,Math.PI*2);ctx.fill()
      // Layered mountain silhouettes and a detailed roadside environment.
      ctx.fillStyle='#132b35';ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(w*.10,h*.20);ctx.lineTo(w*.22,h*.31);ctx.lineTo(w*.36,h*.16);ctx.lineTo(w*.49,h*.32);ctx.lineTo(w*.63,h*.19);ctx.lineTo(w*.78,h*.30);ctx.lineTo(w*.90,h*.17);ctx.lineTo(w,h*.27);ctx.lineTo(w,horizon);ctx.fill()
      ctx.fillStyle='#1c4850';ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(w*.14,h*.34);ctx.lineTo(w*.29,h*.25);ctx.lineTo(w*.44,h*.36);ctx.lineTo(w*.62,h*.26);ctx.lineTo(w*.78,h*.35);ctx.lineTo(w*.92,h*.25);ctx.lineTo(w,h*.34);ctx.lineTo(w,horizon);ctx.fill()
      const ground=ctx.createLinearGradient(0,horizon,0,h);ground.addColorStop(0,'#397d4b');ground.addColorStop(1,'#102e2c');ctx.fillStyle=ground;ctx.fillRect(0,horizon,w,h-horizon)
      // Distant city blocks add depth without external image assets.
      for(let i=0;i<13;i++){
        const side=i%2===0?-1:1, x=side<0?w*(.015+(i/2)*.018):w*(.985-(i/2)*.018)
        const bh=h*(.035+(i%4)*.018), bw=Math.max(5,w*.018)
        ctx.fillStyle=i%3===0?'#31515a':'#263f4b';ctx.fillRect(x-bw/2,horizon-bh*.62,bw,bh*.62)
        ctx.fillStyle='rgba(255,218,139,.55)'
        for(let wy=0;wy<3;wy++)ctx.fillRect(x-bw*.28,horizon-bh*.52+wy*bh*.13,Math.max(1,bw*.16),Math.max(1,bh*.045))
      }
      const roadTop=w*.16,roadBottom=w*.94
      ctx.fillStyle='#343b4c';ctx.beginPath();ctx.moveTo(cx-roadTop/2,horizon);ctx.lineTo(cx+roadTop/2,horizon);ctx.lineTo(cx+roadBottom/2,bottom);ctx.lineTo(cx-roadBottom/2,bottom);ctx.closePath();ctx.fill()
      const asphalt=ctx.createLinearGradient(cx-roadBottom/2,0,cx+roadBottom/2,0);asphalt.addColorStop(0,'#202b3b');asphalt.addColorStop(.5,'#465064');asphalt.addColorStop(1,'#202b3b')
      ctx.fillStyle=asphalt;ctx.beginPath();ctx.moveTo(cx-roadTop/2,horizon);ctx.lineTo(cx+roadTop/2,horizon);ctx.lineTo(cx+roadBottom/2,bottom);ctx.lineTo(cx-roadBottom/2,bottom);ctx.closePath();ctx.fill()
      // Reflective roadside barriers.
      for(const side of [-1,1]){
        ctx.strokeStyle='#d5e4e9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx+side*roadTop*.62,horizon);ctx.lineTo(cx+side*roadBottom*.62,bottom);ctx.stroke()
        ctx.strokeStyle='rgba(255,181,86,.85)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx+side*roadTop*.67,horizon);ctx.lineTo(cx+side*roadBottom*.67,bottom);ctx.stroke()
      }
      ctx.strokeStyle='#e6e9ed';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx-roadTop/2,horizon);ctx.lineTo(cx-roadBottom/2,bottom);ctx.moveTo(cx+roadTop/2,horizon);ctx.lineTo(cx+roadBottom/2,bottom);ctx.stroke()
      const roadWidthAt=(z:number)=>roadTop+(roadBottom-roadTop)*z
      const yAt=(z:number)=>horizon+(bottom-horizon)*z
      const laneX=(l:number,z:number)=>cx+(l-1)*roadWidthAt(z)*.29
      for(let i=0;i<18;i++){
        const z=((i/18)+(s.distance*.012)%1)%1
        const y=yAt(z),rw=roadWidthAt(z)
        ctx.fillStyle='#f8e9a7';ctx.fillRect(cx-rw/6-2,y,4+z*2,Math.max(3,z*18))
        ctx.fillRect(cx+rw/6-2,y,4+z*2,Math.max(3,z*18))
      }
      if(s.alive){
        s.distance+=s.speed*dt
        s.spawn+=dt
        if(s.spawn>48){s.spawn=0;s.traffic.push({lane:Math.floor(Math.random()*3),depth:.04,speed:.55+Math.random()*.22,hue:Math.floor(Math.random()*360)})}
        s.traffic=s.traffic.map(t=>({...t,depth:t.depth+(s.speed-t.speed*.35)*.006*dt})).filter(t=>t.depth<1.12)
        for(const t of s.traffic){
          const z=clamp(t.depth,0,1),x=laneX(t.lane,z),y=yAt(z),cw=roadWidthAt(z)*.105,ch=cw*1.55
          ctx.save();ctx.translate(x,y-ch*.5);ctx.fillStyle='hsl('+t.hue+' 75% 55%)'
          ctx.beginPath();ctx.moveTo(-cw*.42,ch*.08);ctx.lineTo(-cw*.34,-ch*.42);ctx.quadraticCurveTo(0,-ch*.62,cw*.34,-ch*.42);ctx.lineTo(cw*.42,ch*.08);ctx.closePath();ctx.fill()
          ctx.fillStyle='#b9e8ff';ctx.fillRect(-cw*.25,-ch*.33,cw*.5,ch*.18)
          ctx.fillStyle='#101522';ctx.fillRect(-cw*.46,ch*.08,cw*.16,ch*.22);ctx.fillRect(cw*.3,ch*.08,cw*.16,ch*.22)
          ctx.restore()
          if(t.depth>.82&&t.depth<1.04&&t.lane===s.lane){
            s.alive=false;setRunning(false);setMessage('Race over! Tap RACE AGAIN to try again.')
            setBest(v=>Math.max(v,Math.floor(s.distance)));break
          }
        }
      }
      const carX=laneX(s.lane,1),carY=h*.88,carW=roadBottom*.105,carH=carW*1.55
      ctx.save();ctx.translate(carX,carY)
      ctx.shadowColor='#25dfff';ctx.shadowBlur=22
      const body=ctx.createLinearGradient(-carW/2,0,carW/2,0);body.addColorStop(0,'#0879bd');body.addColorStop(.5,'#48eaff');body.addColorStop(1,'#1253b4')
      ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(-carW*.48,carH*.5);ctx.lineTo(-carW*.36,-carH*.28);ctx.quadraticCurveTo(0,-carH*.72,carW*.36,-carH*.28);ctx.lineTo(carW*.48,carH*.5);ctx.closePath();ctx.fill()
      ctx.shadowBlur=0;ctx.fillStyle='#0b1c34';ctx.beginPath();ctx.moveTo(-carW*.27,-carH*.24);ctx.lineTo(-carW*.18,-carH*.48);ctx.lineTo(carW*.18,-carH*.48);ctx.lineTo(carW*.27,-carH*.24);ctx.fill()
      ctx.fillStyle='#fff4c2';ctx.fillRect(-carW*.38,carH*.3,carW*.18,carH*.07);ctx.fillRect(carW*.2,carH*.3,carW*.18,carH*.07)
      // Wheels, rear diffuser and glossy body highlights.
      ctx.fillStyle='#080e18';ctx.fillRect(-carW*.52,-carH*.02,carW*.13,carH*.34);ctx.fillRect(carW*.39,-carH*.02,carW*.13,carH*.34)
      ctx.fillStyle='#9ff5ff';ctx.globalAlpha=.72;ctx.fillRect(-carW*.28,-carH*.12,carW*.56,carH*.035);ctx.globalAlpha=1
      ctx.fillStyle='#ff405e';ctx.fillRect(-carW*.34,carH*.39,carW*.2,carH*.07);ctx.fillRect(carW*.14,carH*.39,carW*.2,carH*.07)
      ctx.restore()
      ctx.fillStyle='rgba(3,10,25,.72)';ctx.fillRect(12,12,150,52)
      ctx.fillStyle='#9ceeff';ctx.font='bold 12px system-ui';ctx.fillText('DISTANCE',24,31)
      ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';ctx.fillText(String(Math.floor(s.distance)).padStart(5,'0')+' m',24,54)
      raf=requestAnimationFrame(draw)
    }
    raf=requestAnimationFrame(draw)
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize)}
  },[])

  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(['ArrowLeft','a','A'].includes(e.key)){e.preventDefault();steer(-1)}
      if(['ArrowRight','d','D'].includes(e.key)){e.preventDefault();steer(1)}
      if(e.key===' '&&!stateRef.current.alive){e.preventDefault();start()}
    }
    window.addEventListener('keydown',key)
    return()=>window.removeEventListener('keydown',key)
  },[steer,start])

  useEffect(()=>{const id=window.setInterval(()=>setDistance(Math.floor(stateRef.current.distance)),180);return()=>window.clearInterval(id)},[])

  return <main className="app-shell racing-page">
    <header className="site-header"><a className="nav-link" href="/games">← All games</a><strong>PIXBLIX RACING</strong><a className="nav-link" href="/">Home</a></header>
    <section className="racing-wrap">
      <p className="games-kicker">OFFLINE ARCADE · SINGLE PLAYER</p>
      <h1>Ultimate Highway Racing</h1>
      <p className="games-lead">A playable perspective racing prototype. Dodge traffic, switch lanes and beat your distance record. No internet required after the page is cached.</p>
      <div className="racing-hud"><span>BEST <b>{best} m</b></span><span>NOW <b>{distance} m</b></span><span>LANE <b>{lane+1}/3</b></span></div>
      <canvas ref={canvasRef} className="racing-canvas" aria-label="Perspective highway racing game"/>
      <p className="racing-message" aria-live="polite">{message}</p>
      <div className="racing-controls"><button onClick={()=>steer(-1)} aria-label="Steer left">◀ LEFT</button><button className="racing-start" onClick={start}>{running?'RESTART RACE':'START RACE'}</button><button onClick={()=>steer(1)} aria-label="Steer right">RIGHT ▶</button></div>
      <p className="game-help">Touch the buttons or use ← → / A and D keys. Stay in a different lane from traffic.</p>
      <p className="racing-note">Prototype 01 · Single-player offline. Hotspot multiplayer and the full 3D engine are not included in this prototype yet.</p>
    </section>
  </main>
}
