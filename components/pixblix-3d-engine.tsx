'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type Obstacle = { lane: number; z: number; color: [number, number, number] }
const vertexShader = `attribute vec3 aPosition; uniform mat4 uMvp; void main(){ gl_Position=uMvp*vec4(aPosition,1.0); }`
const fragmentShader = `precision mediump float; uniform vec4 uColor; void main(){ gl_FragColor=uColor; }`
const obstacleColors: [number, number, number][] = [[1,.32,.2],[1,.65,.16],[.72,.35,1]]
const cube = new Float32Array([
  -.5,-.5,-.5, .5,-.5,-.5, .5,.5,-.5, -.5,-.5,-.5, .5,.5,-.5, -.5,.5,-.5,
  -.5,-.5,.5, .5,.5,.5, .5,-.5,.5, -.5,-.5,.5, -.5,.5,.5, .5,.5,.5,
  -.5,-.5,-.5, -.5,.5,-.5, -.5,.5,.5, -.5,-.5,-.5, -.5,.5,.5, -.5,-.5,.5,
  .5,-.5,-.5, .5,-.5,.5, .5,.5,.5, .5,-.5,-.5, .5,.5,.5, .5,.5,-.5,
  -.5,.5,-.5, .5,.5,-.5, .5,.5,.5, -.5,.5,-.5, .5,.5,.5, -.5,.5,.5,
  -.5,-.5,-.5, .5,-.5,.5, .5,-.5,-.5, -.5,-.5,-.5, -.5,-.5,.5, .5,-.5,.5
])
const identity = () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1])
function multiply(a: Float32Array,b: Float32Array){
  const o=new Float32Array(16)
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]
  return o
}
function perspective(fov:number,aspect:number,near:number,far:number){
  const f=1/Math.tan(fov/2),nf=1/(near-far),o=new Float32Array(16)
  o[0]=f/aspect;o[5]=f;o[10]=(far+near)*nf;o[11]=-1;o[14]=2*far*near*nf
  return o
}
function lookAt(eye:number[],center:number[],up:number[]){
  const norm=(v:number[])=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)}
  const cross=(a:number[],b:number[])=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const sub=(a:number[],b:number[])=>a.map((v,i)=>v-b[i])
  const z=norm(sub(eye,center)),x=norm(cross(up,z)),y=cross(z,x),o=identity()
  o[0]=x[0];o[1]=y[0];o[2]=z[0];o[4]=x[1];o[5]=y[1];o[6]=z[1];o[8]=x[2];o[9]=y[2];o[10]=z[2]
  o[12]=-x.reduce((s,v,i)=>s+v*eye[i],0);o[13]=-y.reduce((s,v,i)=>s+v*eye[i],0);o[14]=-z.reduce((s,v,i)=>s+v*eye[i],0)
  return o
}

export default function Pixblix3DEngine(){
  const canvasRef=useRef<HTMLCanvasElement>(null)
  const game=useRef({lane:0,obstacles:[] as Obstacle[],distance:0,alive:false,last:0,spawn:0})
  const [playing,setPlaying]=useState(false)
  const [distance,setDistance]=useState(0)
  const [best,setBest]=useState(0)
  const [webglAvailable,setWebglAvailable]=useState(true)
  const [status,setStatus]=useState('A WebGL 3D driving demo. Start to play offline.')
  const start=useCallback(()=>{
    game.current={lane:0,obstacles:[{lane:-1,z:-24,color:[1,.32,.2]},{lane:1,z:-42,color:[.72,.35,1]}],distance:0,alive:true,last:0,spawn:0}
    setDistance(0);setStatus('Drive through the neon highway. Avoid the blocks.');setPlaying(true)
  },[])
  const steer=useCallback((direction:number)=>{
    if(game.current.alive)game.current.lane=Math.max(-1,Math.min(1,game.current.lane+direction))
  },[])

  useEffect(()=>{
    const canvas=canvasRef.current
    const gl=canvas?.getContext('webgl',{antialias:true,alpha:false})
    if(!canvas||!gl){setWebglAvailable(false);setStatus('WebGL is unavailable on this browser or device. Try a browser with WebGL enabled.');return}
    setWebglAvailable(true)
    const compile=(type:number,source:string)=>{
      const shader=gl.createShader(type)!
      gl.shaderSource(shader,source);gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)||'Shader compile failed')
      return shader
    }
    const program=gl.createProgram()!
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'WebGL program link failed')
    gl.useProgram(program)
    const buffer=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,cube,gl.STATIC_DRAW)
    const position=gl.getAttribLocation(program,'aPosition')
    gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0)
    const mvpLocation=gl.getUniformLocation(program,'uMvp')
    const colorLocation=gl.getUniformLocation(program,'uColor')
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE)
    const draw=(viewProjection:Float32Array,x:number,y:number,z:number,sx:number,sy:number,sz:number,color:[number,number,number,number])=>{
      const model=identity();model[0]=sx;model[5]=sy;model[10]=sz;model[12]=x;model[13]=y;model[14]=z
      gl.uniformMatrix4fv(mvpLocation,false,multiply(viewProjection,model));gl.uniform4fv(colorLocation,color);gl.drawArrays(gl.TRIANGLES,0,36)
    }
    let raf=0
    const frame=(now:number)=>{
      const d=game.current,dt=d.last?Math.min((now-d.last)/1000,.04):0;d.last=now
      const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(window.devicePixelRatio||1,2)
      if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){canvas.width=Math.floor(w*ratio);canvas.height=Math.floor(h*ratio)}
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.025,.055,.12,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      const projection=perspective(Math.PI/3,canvas.width/Math.max(1,canvas.height),.1,100)
      const view=lookAt([0,5.2,9],[0,0,-10],[0,1,0]),vp=multiply(projection,view)
      draw(vp,0,-.25,-13,15,.5,38,[.07,.24,.25,1])
      draw(vp,0,-.08,-13,7.2,.12,38,[.12,.15,.22,1])
      for(const x of [-1.2,1.2])for(let i=0;i<12;i++)draw(vp,x,-.005,-i*3-1,.055,.025,1.25,[.25,.85,.96,1])
      for(const x of [-4.3,4.3])draw(vp,x,.35,-13,.18,.7,38,[.04,.55,.64,1])
      if(d.alive){
        d.distance+=dt*34;d.spawn+=dt
        if(d.spawn>1.25){d.spawn=0;d.obstacles.push({lane:Math.floor(Math.random()*3)-1,z:-48,color:obstacleColors[Math.floor(Math.random()*obstacleColors.length)]})}
        d.obstacles.forEach(o=>o.z+=dt*(12+Math.min(d.distance*.018,10)))
        d.obstacles=d.obstacles.filter(o=>o.z<4)
        for(const o of d.obstacles){
          draw(vp,o.lane*2.4,.72,o.z,1.25,1.45,1.25,[o.color[0],o.color[1],o.color[2],1])
          if(Math.abs(o.z-1.5)<1.05&&o.lane===d.lane){d.alive=false;setPlaying(false);setStatus('Run finished. Start again to beat your distance.');setBest(v=>{const next=Math.max(v,Math.floor(d.distance));try{window.localStorage.setItem('pixblix-neon-high-score',String(next))}catch{}return next});break}
        }
        draw(vp,d.lane*2.4,.58,1.5,1.35,.72,2.1,[.05,.78,.96,1])
        draw(vp,d.lane*2.4,.99,1.35,.86,.16,1.05,[.62,.96,1,1])
      }else{
        draw(vp,d.lane*2.4,.58,1.5,1.35,.72,2.1,[.05,.78,.96,1])
        draw(vp,d.lane*2.4,.99,1.35,.86,.16,1.05,[.62,.96,1,1])
      }
      raf=requestAnimationFrame(frame)
    }
    raf=requestAnimationFrame(frame)
    const resize=()=>{canvas.width=0}
    window.addEventListener('resize',resize)
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);gl.deleteBuffer(buffer);gl.deleteProgram(program)}
  },[])
  useEffect(()=>{try{const saved=Number(window.localStorage.getItem('pixblix-neon-high-score')||0);if(Number.isFinite(saved))setBest(saved)}catch{}},[])
  useEffect(()=>{const id=window.setInterval(()=>setDistance(Math.floor(game.current.distance)),150);return()=>window.clearInterval(id)},[])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a'){e.preventDefault();steer(-1)}if(e.key==='ArrowRight'||e.key.toLowerCase()==='d'){e.preventDefault();steer(1)}if(e.key===' '&&!game.current.alive){e.preventDefault();start()}}
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
  },[start,steer])

  return <main className="app-shell" style={{minHeight:'100dvh'}}>
    <header className="site-header"><a className="nav-link" href="/games">← Games</a><strong>PIXBLIX · WEBGL ENGINE</strong><a className="nav-link" href="/">Home</a></header>
    <section style={{width:'min(100% - 28px,980px)',margin:'32px auto 70px',position:'relative',zIndex:1}}>
      <p style={{color:'#00f0ff',fontSize:11,letterSpacing:'.16em'}}>3D ENGINE FOUNDATION · PROTOTYPE 01</p>
      <h1 style={{fontSize:'clamp(28px,6vw,48px)',lineHeight:1.08,margin:'8px 0'}}>Neon Highway 3D</h1>
      <p style={{color:'var(--muted-foreground)',maxWidth:650}}>A real-time WebGL 3D scene with perspective camera, depth testing, 3D geometry and offline single-player controls. Avoid the neon barriers.</p>
      <div style={{display:'flex',gap:12,flexWrap:'wrap',margin:'18px 0',color:'var(--muted-foreground)',fontSize:13}}><span>BEST: {best} m</span><span>·</span><span>DISTANCE: {distance} m</span><span>·</span><span>MODE: OFFLINE SOLO</span></div>
      {!webglAvailable&&<p role="alert" style={{padding:14,border:'1px solid #f4b65d',borderRadius:12,color:'#f4b65d'}}>3D graphics are not supported in this browser session.</p>}
      <canvas ref={canvasRef} aria-label="Playable WebGL 3D neon highway game" style={{display:'block',width:'100%',height:'min(62vh,560px)',minHeight:330,border:'1px solid rgba(0,240,255,.3)',borderRadius:18,background:'#071126',touchAction:'none'}}/>
      <p aria-live="polite" style={{color:'var(--muted-foreground)',fontSize:13}}>{status}</p>
      <div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:12,flexWrap:'wrap'}}>
        <button onClick={()=>steer(-1)} style={controlStyle}>◀ LEFT</button><button onClick={start} style={{...controlStyle,background:'#00e7f4',color:'#04111d',minWidth:150}}>{playing?'RESTART':'START 3D RACE'}</button><button onClick={()=>steer(1)} style={controlStyle}>RIGHT ▶</button>
      </div>
      <p style={{color:'var(--muted-foreground)',fontSize:11,textAlign:'center'}}>Keyboard: ← → or A / D · Touch controls supported · WebGL required</p>
      <p style={{color:'#f4b65d',fontSize:11}}>Prototype status: 3D single-player foundation only. LAN multiplayer and the remaining nine games are not implemented yet.</p>
    </section>
  </main>
}

const controlStyle:React.CSSProperties={minHeight:46,padding:'0 18px',border:'1px solid rgba(0,240,255,.35)',borderRadius:12,background:'rgba(15,23,42,.9)',color:'#eafaff',fontWeight:650,cursor:'pointer'}
