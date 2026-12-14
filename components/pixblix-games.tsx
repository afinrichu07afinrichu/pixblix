'use client'
import { useEffect, useMemo, useState } from 'react'

const games = [
 {id:'tic',name:'Tic Tac Toe',emoji:'⭕',desc:'Get three marks in a row.',players:'2'},
 {id:'memory',name:'Memory Match',emoji:'🧠',desc:'Find matching pairs and earn points.',players:'1–6'},
 {id:'reaction',name:'Reaction Arena',emoji:'⚡',desc:'Wait for GO, then tap quickly.',players:'2–6'},
 {id:'guess',name:'Number Guess',emoji:'🔢',desc:'Find the secret number with smart clues.',players:'1'},
 {id:'rps',name:'Rock Paper Scissors',emoji:'✊',desc:'Secret choices and a group reveal.',players:'2–6'},
 {id:'2048',name:'2048',emoji:'🔲',desc:'Slide and merge matching tiles.',players:'1'},
 {id:'space',name:'Galaxy Defender',emoji:'🚀',desc:'Dodge meteor showers in a neon space arcade.',players:'1'},
 {id:'word',name:'Word Scramble',emoji:'🔤',desc:'Unscramble the hidden word.',players:'1'},
 {id:'math',name:'Math Sprint',emoji:'➗',desc:'Solve quick number challenges.',players:'1'},
 {id:'dots',name:'Dots & Boxes',emoji:'▦',desc:'Draw edges and complete boxes.',players:'2'}
] as const
type GameId = typeof games[number]['id']
type Choice = 'rock'|'paper'|'scissors'
const words = ['PLANET','PIXELS','GARDEN','ROCKET','PUZZLE','ORANGE','RAINBOW','JOURNEY','LIBRARY','MOUNTAIN']
const icons = ['🍎','🚀','⭐','🎲','🌙','🎧']
const rand = (n:number) => Math.floor(Math.random()*n)
const shuffle = <T,>(a:T[]) => [...a].sort(()=>Math.random()-.5)
const makeTiles = () => { const a=Array(16).fill(0); a[rand(16)]=2; return a }
const makeQuestion = () => { const a=2+rand(19), b=2+rand(15); return {a,b,answer:a+b} }
function slide(source:number[], direction:string) {
 const out=Array(16).fill(0); let changed=false
 for(let line=0;line<4;line++){
  const ids=Array.from({length:4},(_,i)=>direction==='left'?line*4+i:direction==='right'?line*4+3-i:direction==='up'?i*4+line:(3-i)*4+line)
  const vals=ids.map(i=>source[i]).filter(Boolean), merged:number[]=[]
  for(let i=0;i<vals.length;i++){if(vals[i]===vals[i+1]){merged.push(vals[i]*2);i++}else merged.push(vals[i])}
  while(merged.length<4)merged.push(0)
  ids.forEach((id,i)=>{out[id]=merged[i];if(out[id]!==source[id])changed=true})
 }
 return {tiles:out,changed}
}

export default function PixblixGames(){
 const [selected,setSelected]=useState<GameId|null>(null), [players,setPlayers]=useState(2), [turn,setTurn]=useState(0), [scores,setScores]=useState(Array(6).fill(0)), [round,setRound]=useState(1), [message,setMessage]=useState('Choose a game to begin.')
 const [tic,setTic]=useState(Array(9).fill(''))
 const [ticFinished,setTicFinished]=useState(false)
 const [deck,setDeck]=useState(shuffle([...Array(6).keys(),...Array(6).keys()])), [opened,setOpened]=useState<number[]>([]), [matched,setMatched]=useState<number[]>([])
 const [target,setTarget]=useState(1+rand(50)), [guess,setGuess]=useState('')
 const [reaction,setReaction]=useState('ready'), [reactionStart,setReactionStart]=useState(0), [reactionMs,setReactionMs]=useState<number|null>(null)
 const [rps,setRps]=useState<Choice[]>([]), [revealed,setRevealed]=useState(false)
 const [tiles,setTiles]=useState(makeTiles()), [tileTouchStart,setTileTouchStart]=useState<{x:number;y:number}|null>(null)
 const [shipLane,setShipLane]=useState(1), [meteors,setMeteors]=useState<number[]>([]), [spaceScore,setSpaceScore]=useState(0), [spaceOver,setSpaceOver]=useState(false), [spacePlaying,setSpacePlaying]=useState(false)
 const [word,setWord]=useState(words[rand(words.length)]), [answer,setAnswer]=useState('')
 const [math,setMath]=useState(makeQuestion()), [mathInput,setMathInput]=useState(''), [mathDone,setMathDone]=useState(Array(6).fill(false))
 const [edges,setEdges]=useState(Array(12).fill(false)), [boxes,setBoxes]=useState(Array(4).fill(0))
 const current=games.find(g=>g.id===selected)
 const playerOptions=selected==='tic'||selected==='dots'?[2]:selected==='reaction'||selected==='rps'?[2,3,4,5,6]:selected==='memory'?[1,2,3,4,5,6]:[1]
 const memoryDone=matched.length===12
 const scrambled=useMemo(()=>{const a=word.split('');for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}if(a.join('')===word)a.reverse();return a.join(' ')},[word])
 const tileWon=tiles.some(v=>v>=2048), tileOver=!tiles.includes(0)&&!['left','right','up','down'].some(d=>slide(tiles,d).changed)

 useEffect(()=>{
  if(selected!=='memory'||opened.length!==2)return
  const [a,b]=opened
  if(deck[a]===deck[b]){
   setMatched(old=>[...old,a,b]);setScores(old=>old.map((v,i)=>i===turn?v+1:v));setMessage('Match! One point and another turn.')
   const t=window.setTimeout(()=>setOpened([]),500);return()=>window.clearTimeout(t)
  }
  setMessage('No match. Next player.')
  const t=window.setTimeout(()=>{setOpened([]);setTurn(v=>(v+1)%players)},850);return()=>window.clearTimeout(t)
 },[opened,deck,selected,turn,players])

 useEffect(()=>{
  if(selected!=='space'||!spacePlaying||spaceOver)return
  const timer=window.setInterval(()=>{
   setMeteors(old=>{
    const moved=old.map(v=>v+3).filter(v=>v<18)
    const next=Math.random()<0.58?[...moved,rand(3)]:moved
    if(next.some(v=>v>=15&&v<18&&v%3===shipLane)){setSpaceOver(true);setSpacePlaying(false);setMessage('Meteor impact! Your final score: '+spaceScore)}
    setSpaceScore(score=>score+old.filter(v=>v>=15).length)
    return next
   })
  },520)
  return()=>window.clearInterval(timer)
 },[selected,spacePlaying,spaceOver,shipLane,spaceScore])
 useEffect(()=>{
  if(selected!=='space')return
  const key=(event:KeyboardEvent)=>{
   if(event.key==='ArrowLeft'){event.preventDefault();setShipLane(v=>Math.max(0,v-1))}
   if(event.key==='ArrowRight'){event.preventDefault();setShipLane(v=>Math.min(2,v+1))}
   if(event.key===' '&&!spacePlaying&&!spaceOver){event.preventDefault();setMeteors([]);setSpaceScore(0);setSpaceOver(false);setSpacePlaying(true);setMessage('Dodge the incoming meteor shower!')}
  }
  window.addEventListener('keydown',key)
  return()=>window.removeEventListener('keydown',key)
 },[selected,spacePlaying,spaceOver])
 useEffect(()=>{
  if(selected!=='reaction'||reaction!=='waiting')return
  const t=window.setTimeout(()=>{setReactionStart(Date.now());setReaction('go');setMessage('GO! Tap now!')},1200+rand(2800))
  return()=>window.clearTimeout(t)
 },[selected,reaction,round])

 function award(p:number,n=1){setScores(old=>old.map((v,i)=>i===p?v+n:v))}
 function next(count=players){setTurn(v=>(v+1)%count)}
 function start(id:GameId){
  setSelected(id);setPlayers(id==='memory'||id==='reaction'||id==='rps'||id==='tic'||id==='dots'?2:1);setTurn(0);setScores(Array(6).fill(0));setRound(1);setMessage('Game started. Player 1 goes first.')
  setTic(Array(9).fill(''));setTicFinished(false);setDeck(shuffle([...Array(6).keys(),...Array(6).keys()]));setOpened([]);setMatched([])
  setTarget(1+rand(50));setGuess('');setReaction('ready');setReactionMs(null);setRps([]);setRevealed(false)
  setTiles(makeTiles());setShipLane(1);setMeteors([]);setSpaceScore(0);setSpaceOver(false);setSpacePlaying(false)
  setWord(words[rand(words.length)]);setAnswer('');setMath(makeQuestion());setMathInput('');setMathDone(Array(6).fill(false));setEdges(Array(12).fill(false));setBoxes(Array(4).fill(0))
 }
 function ticMove(i:number){
  if(ticFinished||tic[i]||tic.every(Boolean))return
  const n=[...tic];n[i]=turn===0?'X':'O';setTic(n)
  const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
  if(wins.some(line=>line.every(k=>n[k]===n[line[0]]))){setTicFinished(true);award(turn);setMessage('Player '+(turn+1)+' wins! Restart for another round.')}
  else if(n.every(Boolean)){setTicFinished(true);setMessage('Draw! Restart for another round.')}
  else{setTurn(v=>1-v);setMessage('Player '+(turn===0?2:1)+' turn.')}
 }
 function memoryTap(i:number){if(opened.length===2||opened.includes(i)||matched.includes(i))return;setOpened(v=>[...v,i])}
 function submitGuess(){
  const n=Number(guess);if(!Number.isInteger(n)||n<1||n>50){setMessage('Enter a whole number from 1 to 50.');return}
  if(n===target){award(turn,3);setMessage('Player '+(turn+1)+' found it! New number ready.');setTarget(1+rand(50));setRound(v=>v+1)}
  else{setMessage(n<target?'Too low. Next player.':'Too high. Next player.');next()}
  setGuess('')
 }
 function reactionTap(){
  if(reaction==='waiting'){setReaction('ready');setMessage('False start! Restart the round and wait for GO.');return}
  if(reaction==='go'){const ms=Date.now()-reactionStart;setReactionMs(ms);award(turn,Math.max(1,Math.round(1000/Math.max(ms,100))));setReaction('done');setTurn(v=>(v+1)%players);setMessage('Player '+(turn+1)+': '+ms+' ms. Pass to the next player.')}
 }
 function startReaction(){setReaction('waiting');setReactionMs(null);setMessage('Wait for the GO signal. Do not tap early!')}
 function chooseRps(choice:Choice){
  if(revealed)return
  const n=[...rps,choice];setRps(n)
  if(n.length===players){
   setRevealed(true);const unique=[...new Set(n)]
   if(unique.length===1||unique.length===3)setMessage('Draw! Start another round.')
   else{
    const win:Choice=unique.includes('rock')&&unique.includes('scissors')?'rock':unique.includes('paper')&&unique.includes('rock')?'paper':'scissors'
    const winners=n.map((v,i)=>v===win?i:-1).filter(i=>i>=0);winners.forEach(i=>award(i));setMessage('Player '+winners.map(i=>i+1).join(', ')+' win!')
   }
  }else setMessage('Choice saved. Pass the phone to Player '+(n.length+1)+'.')
 }
 function move2048(d:string){
  if(tileWon||tileOver)return
  const m=slide(tiles,d);if(!m.changed)return
  const n=[...m.tiles],empty=n.map((v,i)=>v===0?i:-1).filter(i=>i>=0)
  if(empty.length)n[empty[rand(empty.length)]]=Math.random()<.9?2:4
  setTiles(n)
 }
 function startSpace(){setShipLane(1);setMeteors([]);setSpaceScore(0);setSpaceOver(false);setSpacePlaying(true);setMessage('Dodge the incoming meteor shower!')}
 function submitWord(){if(answer.trim().toUpperCase()===word){award(0,2);setWord(words[rand(words.length)]);setMessage('Correct! +2 points. New word loaded.')}else setMessage('Try again!');setAnswer('')}
 function submitMath(){
  if(mathDone[turn])return
  if(Number(mathInput)===math.answer){award(turn);setMessage('Correct, Player '+(turn+1)+'!')}else setMessage('Answer: '+math.answer+'. Next player.')
  const done=[...mathDone];done[turn]=true;setMathDone(done);setMathInput('')
  if(done.slice(0,players).every(Boolean))setMessage('Everyone answered. Start the next round.')
  else{let nextPlayer=(turn+1)%players;while(done[nextPlayer])nextPlayer=(nextPlayer+1)%players;setTurn(nextPlayer)}
 }
 function nextMath(){setMath(makeQuestion());setMathDone(Array(6).fill(false));setTurn(0);setRound(v=>v+1);setMessage('New round. Player 1 goes first.')}
 function drawEdge(i:number){
  if(edges[i])return
  const e=[...edges];e[i]=true;const b=[...boxes],be=[[0,2,6,7],[1,3,7,8],[2,4,9,10],[3,5,10,11]]
  let count=0;be.forEach((list,k)=>{if(!b[k]&&list.every(x=>e[x])){b[k]=turn+1;count++}})
  setEdges(e);setBoxes(b)
  if(count){award(turn,count);setMessage('Player '+(turn+1)+' completed '+count+' box(es) and goes again.')}
  else{next(2);setMessage('Player '+(turn===0?2:1)+' turn.')}
  if(b.every(Boolean)){const a=b.filter(v=>v===1).length,c=b.filter(v=>v===2).length;setMessage(a===c?'Draw!':'Player '+(a>c?1:2)+' wins '+Math.max(a,c)+'–'+Math.min(a,c)+'!')}
 }

 return <main className="app-shell games-page">
  <header className="site-header"><a className="nav-link" href="/">← Pixblix Home</a><strong>PIXBLIX GAMES</strong><a className="nav-link" href="/downloads">Downloads</a></header>
  <section className="games-wrap">
   <p className="games-kicker">PLAY ANYTIME · OFFLINE READY</p><h1>Ultimate Games</h1>
   <p className="games-lead">10 built-in games. No separate game downloads or external accounts needed. Open this page while online once so your browser can cache it for offline play.</p>
   {!selected?<div className="games-grid">{games.map((g,i)=><button className="game-card" key={g.id} onClick={()=>start(g.id)}><span className="game-emoji">{g.emoji}</span><span className="game-number">GAME {String(i+1).padStart(2,'0')}</span><strong>{g.name}</strong><small>{g.desc}</small><span className="game-mode">{g.players} players</span></button>)}</div>:
   <section className="game-stage">
    <button className="text-button" onClick={()=>setSelected(null)}>← All games</button><h2>{current?.emoji} {current?.name}</h2><p>{current?.desc}</p>
    <div className="player-controls"><label>Players <select value={players} onChange={e=>{setPlayers(Number(e.target.value));setTurn(0);setMathDone(Array(6).fill(false))}}>{playerOptions.map(n=><option key={n} value={n}>{n}</option>)}</select></label><span>Round {round} · Player {turn+1}</span></div>
    <div className="score-row">{scores.slice(0,selected==='tic'||selected==='dots'?2:players).map((v,i)=><div key={i} className={turn===i?'score-active':''}>P{i+1}<strong>{v}</strong></div>)}</div>
    <p className="game-message" aria-live="polite">{message}</p>
    {selected==='tic'&&<div className="tic-board">{tic.map((v,i)=><button key={i} disabled={ticFinished||!!v||tic.every(Boolean)} onClick={()=>ticMove(i)}>{v}</button>)}</div>}
    {selected==='memory'&&<><div className="memory-board">{deck.map((v,i)=><button key={i} disabled={matched.includes(i)||opened.includes(i)||opened.length===2} onClick={()=>memoryTap(i)}>{matched.includes(i)||opened.includes(i)?icons[v]:'?'}</button>)}</div><p className="game-help">{matched.length/2} of 6 pairs found. Each match scores one point. {memoryDone?'All pairs found! Highest score wins.':''}</p></>}
    {selected==='reaction'&&<><button className={'big-game-button reaction-'+reaction} onClick={reaction==='ready'||reaction==='done'?startReaction:reactionTap}>{reaction==='waiting'?'WAIT…':reaction==='go'?'GO! TAP NOW':reaction==='done'?'NEXT PLAYER':'START ROUND'}</button>{reactionMs!==null&&<p className="game-help">Reaction time: {reactionMs} ms</p>}<p className="game-help">2–6 players take turns. A false start resets the round.</p></>}
    {selected==='guess'&&<><p className="game-help">Secret number: 1 to 50. A correct guess earns 3 points.</p><div className="game-input-row"><input aria-label="Your guess" type="number" min="1" max="50" value={guess} onChange={e=>setGuess(e.target.value)} placeholder="Enter 1–50" onKeyDown={e=>e.key==='Enter'&&submitGuess()}/><button onClick={submitGuess}>Guess</button></div></>}
    {selected==='rps'&&<><p className="game-help">{revealed?'Round revealed.':'Player '+(rps.length+1)+' of '+players+': choose privately, then pass the phone.'}</p>{!revealed?<div className="choice-row"><button onClick={()=>chooseRps('rock')}>✊ Rock</button><button onClick={()=>chooseRps('paper')}>✋ Paper</button><button onClick={()=>chooseRps('scissors')}>✌️ Scissors</button></div>:<><div className="rps-results">{rps.map((v,i)=><div key={i}><span>Player {i+1}</span><strong>{v==='rock'?'✊':v==='paper'?'✋':'✌️'}</strong><small>{v}</small></div>)}</div><div className="choice-row"><button onClick={()=>{setRps([]);setRevealed(false);setRound(v=>v+1);setMessage('Player 1: make a secret choice.')}}>Next round</button></div></>}</>}
    {selected==='2048'&&<><div className="tile-board" onTouchStart={e=>{const t=e.touches[0];if(t)setTileTouchStart({x:t.clientX,y:t.clientY})}} onTouchEnd={e=>{const t=e.changedTouches[0];if(!t||!tileTouchStart)return;const dx=t.clientX-tileTouchStart.x,dy=t.clientY-tileTouchStart.y;setTileTouchStart(null);if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;move2048(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'))}}>{tiles.map((v,i)=><div key={i} className={v?'tile-value':''}>{v||''}</div>)}</div><div className="choice-row">{['up','down','left','right'].map(d=><button key={d} disabled={tileWon||tileOver} onClick={()=>move2048(d)}>{d==='up'?'⬆️':d==='down'?'⬇️':d==='left'?'⬅️':'➡️'} {d}</button>)}</div><p className="game-help">{tileWon?'You reached 2048!':tileOver?'No moves left. Restart to play again.':'Use arrow buttons to merge equal tiles.'}</p></>}
    {selected==='space'&&<><div className="space-hud"><span>GALAXY RUN</span><strong>✦ {spaceScore}</strong><span>LEVEL 01</span></div><div className="space-arena"><div className="space-stars"/>{Array.from({length:18},(_,i)=><div key={i} className={'space-cell '+(meteors.includes(i)?'meteor-cell':'')+(i===15+shipLane?' ship-cell':'')}>{meteors.includes(i)?'☄️':i===15+shipLane?'🚀':''}</div>)}</div><div className="space-controls"><button aria-label="Move left" onClick={()=>setShipLane(v=>Math.max(0,v-1))}>◀</button><button className="launch-button" onClick={startSpace} disabled={spacePlaying&&!spaceOver}>{spacePlaying?'MISSION ACTIVE':spaceOver?'PLAY AGAIN':'START MISSION'}</button><button aria-label="Move right" onClick={()=>setShipLane(v=>Math.min(2,v+1))}>▶</button></div><p className="game-help">Use ◀ ▶ or keyboard arrow keys to dodge meteors. {spaceOver?'Mission ended. Try again!':'Stay in the safe lane and survive.'}</p></>}
    {selected==='word'&&<><p className="scrambled-word">{scrambled}</p><div className="game-input-row"><input aria-label="Unscrambled word" value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Type the word" onKeyDown={e=>e.key==='Enter'&&submitWord()}/><button onClick={submitWord}>Check</button></div><p className="game-help">Each correct word earns 2 points.</p></>}
    {selected==='math'&&<><div className="math-card"><strong>{math.a} + {math.b} = ?</strong><div className="game-input-row"><input aria-label="Math answer" type="number" value={mathInput} onChange={e=>setMathInput(e.target.value)} placeholder="Your answer" disabled={mathDone[turn]} onKeyDown={e=>e.key==='Enter'&&submitMath()}/><button disabled={mathDone[turn]} onClick={submitMath}>Submit</button></div></div><p className="game-help">{mathDone.slice(0,players).filter(Boolean).length} / {players} players answered.</p>{mathDone.slice(0,players).every(Boolean)&&<div className="choice-row"><button onClick={nextMath}>Next round</button></div>}</>}
    {selected==='dots'&&<div className="dots-game"><div className="dots-board" aria-label="Dots and Boxes board">{Array.from({length:25},(_,cell)=>{const r=Math.floor(cell/5),col=cell%5;if(r%2===0&&col%2===0)return <span className="dot" key={cell}/>;if(r%2===0&&col%2===1){const edge=(r/2)*2+(col-1)/2;const used=edges[edge];return <button key={cell} className={'dot-edge horizontal '+(used?'edge-used':'')} aria-label={'Draw horizontal edge '+(edge+1)} disabled={used} onClick={()=>drawEdge(edge)}>{used?'━':''}</button>}if(r%2===1&&col%2===0){const edge=6+Math.floor(r/2)*3+col/2;const used=edges[edge];return <button key={cell} className={'dot-edge vertical '+(used?'edge-used':'')} aria-label={'Draw vertical edge '+(edge-5)} disabled={used} onClick={()=>drawEdge(edge)}>{used?'┃':''}</button>}const box=Math.floor(r/2)*2+Math.floor(col/2),owner=boxes[box];return <div key={cell} className={'box-cell '+(owner===1?'box-player-one':owner===2?'box-player-two':'')}>{owner?'P'+owner:''}</div>})}</div><p className="game-help">Tap a line between dots to draw it. Complete a box to score and keep your turn.</p></div>}
    <div className="choice-row"><button onClick={()=>selected&&start(selected)}>Restart</button><button onClick={()=>setSelected(null)}>Exit game</button></div>
   </section>}
   <p className="games-footnote">Games run inside Pixblix with no external game downloads. Offline access is available after this page and its assets have been cached while online. The three 6-player games use pass-and-play on one device, not online matchmaking.</p>
  </section>
 </main>
}