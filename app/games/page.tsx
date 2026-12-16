import PixblixGames from '@/components/pixblix-games'
import '@/app/games/games.css'

export default function GamesPage(){
  return <>
    <div className="racing-feature">
      <div><span>NEW · WEBGL 3D PROTOTYPE</span><strong>🚘 Neon Highway 3D</strong><small>Real-time WebGL scene · Offline single player</small></div>
      <a href="/games/engine">PLAY 3D DEMO →</a>
    </div>
    <div className="racing-feature">
      <div><span>PLAYABLE 2D PROTOTYPE</span><strong>🏎️ Ultimate Highway Racing</strong><small>Perspective racing · Offline single player</small></div>
      <a href="/games/racing">PLAY RACING →</a>
    </div>
    <PixblixGames/>
  </>
}
