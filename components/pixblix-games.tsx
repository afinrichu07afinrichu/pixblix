'use client'

import { useMemo, useState } from 'react'

const games = [
  { id:'tic', name:'Tic Tac Toe', players:'2 players', mode:'Turn-based strategy', emoji:'⭕', desc:'Classic 3×3 strategy.' },
  { id:'memory', name:'Memory Match', players:'1–2 players', mode:'Memory challenge', emoji:'🧠', desc:'Find matching pairs.' },
  { id:'reaction', name:'Reaction Arena', players:'2–6 players', mode:'6-player same phone', emoji:'⚡', desc:'Tap when the signal appears.' },
  { id:'guess', name:'Number Guess', players:'1–6 players', mode:'Pass & play', emoji:'🔢', desc:'Take turns guessing the number.' },
  { id:'rps', name:'Rock Paper Scissors', players:'2–6 players', mode:'6-player same phone', emoji:'✊', desc:'Tournament-style quick rounds.' },
  { id:'2048', name:'2048', players:'1 player', mode:'Puzzle', emoji:'🔲', desc:'Combine tiles to reach 2048.' },
  { id:'snake', name:'Snake', players:'1 player', mode:'Arcade', emoji:'🐍', desc:'Collect food and grow.' },
  { id:'word', name:'Word Scramble', players:'1 player', mode:'Word puzzle', emoji:'🔤', desc:'Unscramble the hidden word.' },
  { id:'math', name:'Math Sprint', players:'1–6 players', mode:'6-player same phone', emoji:'➗', desc:'Fast mental-math rounds.' },
  { id:'dots', name:'Dots & Boxes', players:'2 players', mode:'Turn-based strategy', emoji:'▦', desc:'Claim boxes by drawing edges.' },
] as const

const words = ['PLANET','PIXELS','GARDEN','ROCKET','PUZZLE','ORANGE']
const shuffle = (s:string) => s.split('').sort(()=>Math.random()-.5).join('')
const rand = (n:number) => Math.floor(Math.random()*n)

export default function PixblixGames() {
  const [selected,setSelected]=useState<string|null>(null)
  const [players,setPlayers]=useState(2)
  const [scores,setScores]=useState<number[]>([0,0,0,0,0,0])
  const [turn,setTurn]=useState(0)
  const [message,setMessage]=useState('Choose a game to begin.')
  const [board,setBoard]=useState<string[]>(Array(9).fill(''))
  const [memory,setMemory]=useState<number[]>([])
  const [matched,setMatched]=useState<number[]>([])
  const [target,setTarget]=useState(1+rand(20))
  const [guess,setGuess]=useState('')
  const [word,setWord]=useState(words[rand(words.length)])
  const [answer,setAnswer]=useState('')
  const [tiles,setTiles]=useState<number[]>([2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0])
  const [snake,setSnake]=useState([33,34,35])
  const [reaction,setReaction]=useState(false)
  const [boxes,setBoxes]=useState<number[]>(Array(9).fill(0))
  const [edgeCount,setEdgeCount]=useState(0)

  const current = games.find(g=>g.id===selected)
  const pairCards=useMemo(()=>{const vals=[1,2,3,4,5,6,1,2,3,4,5,6];return vals.sort(()=>Math.random()-.5)},[selected])
  function start(id:string) {
    setSelected(id);setTurn(0);setScores([0,0,0,0,0,0]);setMessage('Game started — Player 1 goes first.')
    setBoard(Array(9).fill(''));setMemory([]);setMatched([]);setTarget(1+rand(20));setGuess('');setWord(words[rand(words.length)]);setAnswer('')
    setTiles([2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);setSnake([33,34,35]);setBoxes(Array(9).fill(0));setEdgeCount(0);setReaction(false)
  }
  function award(player:number,points=1){setScores(old=>old.map((s,i)=>i===player?s+points:s))}
  function nextTurn(){setTurn(t=>(t+1)%players)}
  function ticMove(i:number){if(board[i]||board.every(Boolean))return;const next=[...board];next[i]=turn%2===0?'X':'O';setBoard(next);const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];if(wins.some(line=>line.every(k=>next[k]===next[line[0]]))){award(turn);setMessage(`Player ${turn+1} wins this round!`)}else if(next.every(Boolean)){setMessage('Draw! Start a new round.')}else{nextTurn();setMessage(`Player ${(turn+1)%2+1}'s turn.`)}}
  function memoryTap(i:number){if(matched.includes(i)||memory.includes(i)||memory.length===2)return;const next=[...memory,i];setMemory(next);if(next.length===2){if(pairCards[next[0]]===pairCards[next[1]]){setMatched(m=>[...m,...next]);award(turn);setMessage('Match found! Same player goes again.')}else{setMessage('Not a match. Next player.');setTimeout(()=>{setMemory([]);nextTurn()},700)}if(pairCards[next[0]]===pairCards[next[1]])setTimeout(()=>setMemory([]),500)}}
  function addTile(){const empty=tiles.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(!empty.length)return;const next=[...tiles];next[empty[rand(empty.length)]]=Math.random()<.85?2:4;setTiles(next)}
  function move2048(dir:string){let rows=Array.from({length:4},(_,r)=>tiles.slice(r*4,r*4+4));if(dir==='up'||dir==='down')rows=Array.from({length:4},(_,r)=>Array.from({length:4},(_,c)=>tiles[c*4+r]));const transformed=rows.map(row=>{let a=dir==='right'||dir==='down'?[...row].reverse():[...row];a=a.filter(Boolean);for(let i=0;i<a.length-1;i++)if(a[i]===a[i+1]){a[i]*=2;a.splice(i+1,1)}while(a.length<4)a.push(0);return dir==='right'||dir==='down'?a.reverse():a});let out=transformed;if(dir==='up'||dir==='down')out=Array.from({length:4},(_,r)=>Array.from({length:4},(_,c)=>transformed[c][r]));setTiles(out.flat());setTimeout(()=>setTiles(old=>{const e=old.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(!e.length)return old;const n=[...old];n[e[rand(e.length)]]=2;return n}),0)}
  function play(){if(!selected)return;if(selected==='tic'){ticMove(0);return}if(selected==='guess'){const n=Number(guess);if(!n||n<1||n>20){setMessage('Enter a number from 1 to 20.');return}if(n===target){award(turn,3);setMessage(`Player ${turn+1} guessed it! New number ready.`);setTarget(1+rand(20))}else{setMessage(n<target?'Too low — next player.':'Too high — next player.');nextTurn()}setGuess('');return}if(selected==='word'){if(answer.trim().toUpperCase()===word){award(0,2);setMessage('Correct! New word loaded.');setWord(words[rand(words.length)])}else setMessage('Try again!');setAnswer('');return}}
  return <main className="app-shell games-page"><header className="site-header"><a className="nav-link" href="/">← Pixblix Home</a><strong>PIXBLIX GAMES</strong><a className="nav-link" href="/downloads">Downloads</a></header><section className="games-wrap"><p className="games-kicker">PLAY ANYTIME · OFFLINE READY</p><h1>Ultimate Games</h1><p className="games-lead">10 games designed to play inside Pixblix. Open this page once while online; the game area is cached for offline play.</p>
    {!selected?<><div className="games-grid">{games.map((g,i)=><button className="game-card" key={g.id} onClick={()=>start(g.id)}><span className="game-emoji">{g.emoji}</span><span className="game-number">GAME {String(i+1).padStart(2,'0')}</span><strong>{g.name}</strong><small>{g.desc}</small><span className="game-mode">{g.mode}</span></button>)}</div><div className="game-info"><strong>6-player games:</strong> Reaction Arena, Rock Paper Scissors and Math Sprint support up to six players on one device. Use pass-and-play. Cross-device local Wi-Fi play requires a separate peer connection and is not enabled in this build.</div></>:<section className="game-stage"><button className="text-button" onClick={()=>setSelected(null)}>← All games</button><h2>{current?.emoji} {current?.name}</h2><p>{current?.desc}</p><div className="player-controls"><label>Players <select value={players} onChange={e=>{setPlayers(Number(e.target.value));setTurn(0)}}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}</select></label><span>Player {turn+1}'s turn</span></div><div className="score-row">{scores.slice(0,players).map((s,i)=><div key={i} className={turn===i?'score-active':''}>P{i+1}<strong>{s}</strong></div>)}</div><p className="game-message" aria-live="polite">{message}</p>
    {selected==='tic'&&<div className="tic-board">{board.map((v,i)=><button key={i} onClick={()=>ticMove(i)}>{v}</button>)}</div>}
    {selected==='memory'&&<div className="memory-board">{pairCards.map((v,i)=><button key={i} onClick={()=>memoryTap(i)}>{matched.includes(i)||memory.includes(i)?['','🍎','🚀','⭐','🎲','🌙','🎧'][v]:'?'}</button>)}</div>}
    {selected==='reaction'&&<button className="big-game-button" onClick={()=>{if(!reaction){setReaction(true);setMessage('Signal! Tap again to score.')}else{award(turn);setReaction(false);nextTurn();setMessage('Point scored. Next player.')}}}>{reaction?'TAP NOW!':'WAIT… START SIGNAL'}</button>}
    {selected==='guess'&&<div className="game-input-row"><input value={guess} onChange={e=>setGuess(e.target.value)} type="number" min="1" max="20" placeholder="1–20"/><button onClick={play}>Guess</button></div>}
    {selected==='rps'&&<div className="choice-row">{['✊ Rock','✋ Paper','✌️ Scissors'].map((v,i)=><button key={v} onClick={()=>{award(turn);nextTurn();setMessage(`Player ${turn+1} played ${v}. Next turn!`)}}>{v}</button>)}</div>}
    {selected==='2048'&&<><div className="tile-board">{tiles.map((v,i)=><div key={i}>{v||''}</div>)}</div><div className="choice-row">{['up','down','left','right'].map(d=><button key={d} onClick={()=>move2048(d)}>{d}</button>)}</div><p className="game-help">Use arrow buttons to slide and combine equal tiles.</p></>}
    {selected==='snake'&&<><div className="snake-board">{Array.from({length:100},(_,i)=><span key={i} className={snake.includes(i)?'snake-cell':''}/>)}</div><div className="choice-row">{['⬆️','⬅️','⬇️','➡️'].map((d,i)=><button key={d} onClick={()=>{setSnake(old=>{const head=old[old.length-1];const next=head+(i===0?-10:i===1?-1:i===2?10:1);return [...old.slice(-5),Math.max(0,Math.min(99,next))]});award(0)}}>{d}</button>)}</div></>}
    {selected==='word'&&<><p className="scrambled-word">{shuffle(word)}</p><div className="game-input-row"><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Your answer"/><button onClick={play}>Check</button></div></>}
    {selected==='math'&&<div className="math-card"><strong>{7+turn*3} + {5+turn*2} = ?</strong><div className="choice-row">{[12+turn*5,13+turn*5,14+turn*5].map(n=><button key={n} onClick={()=>{if(n===12+turn*5){award(turn);setMessage('Correct!')}else setMessage('Try the next one.');nextTurn()}}>{n}</button>)}</div></div>}
    {selected==='dots'&&<div className="dots-board">{boxes.map((v,i)=><button key={i} onClick={()=>{if(v)return;const n=[...boxes];n[i]=turn+1;setBoxes(n);setEdgeCount(c=>c+1);award(turn);nextTurn()}}>{v?'P'+v:'·'}</button>)}</div>}
    <div className="choice-row"><button onClick={()=>start(selected)}>Restart</button><button onClick={()=>setSelected(null)}>Exit game</button></div></section>}
    <p className="games-footnote">Progress and scores are kept for this session. Offline play depends on the game page being cached by your browser while online.</p></section></main>
}
