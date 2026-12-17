# Pixblix Games — Production Acceptance Plan

## Current verified baseline
- One WebGL driving prototype exists at `/games/engine`.
- One separate 2D canvas racing prototype exists at `/games/racing`.
- The original casual mini-games are not the requested ten high-graphics games.
- The WebGL prototype is not a reusable production engine.
- LAN multiplayer, Android device testing, and complete offline game validation are not yet implemented.

## Required game lineup
1. Battle Royale X (stylized, non-graphic)
2. Ultimate Car Racing
3. Police Chase: City Wars
4. Football Champions 3D
5. Tank Battle Arena
6. Moto GP Legends
7. Cyber Strike 3D
8. Open World Adventure
9. Drift Masters
10. Offroad Extreme

## Acceptance criteria for every game
- A complete playable game loop, not a title screen or placeholder.
- 3D scene, responsive controls, collision/game rules, audio feedback, pause/restart, and clear win/lose or finish states.
- Offline single-player works after the game assets have been cached; no network request is required during a session.
- Touch controls work on Android-sized screens; keyboard controls remain available for desktop.
- Progress/settings persist locally and handle storage being unavailable.
- Graphics presets include low, medium, and high; low preset is tested on a modest Android device.
- Errors such as unavailable WebGL or missing assets are communicated clearly.

## Local multiplayer acceptance criteria
- Host and join devices on the same Wi-Fi/hotspot without internet access.
- Discover or join a room using a documented local address/room code flow.
- Validate player count, disconnect/reconnect, invalid room, and host departure.
- Do not label pass-and-play as LAN multiplayer.
- Test on at least two physical Android devices on the same local network.

## PWA/offline acceptance criteria
- Installable manifest and service worker with versioned asset caching.
- First online visit downloads all assets required for the selected offline games.
- Airplane-mode relaunch and gameplay work on a physical Android device.
- Cache update and recovery behavior are tested; uncached content is not falsely advertised as available offline.

## Release gates
1. Engine foundation and automated test setup.
2. Implement and test each game in small, reviewable increments.
3. Implement LAN transport and test across physical devices.
4. Verify PWA install/offline behavior on Android.
5. Run typecheck, lint, production build, automated tests, and smoke tests.
6. Deploy to Preview; verify routes and runtime behavior.
7. Only then merge to main and deploy Production.

## Honest status
This document is an acceptance plan, not evidence that the features above are complete. Do not mark a game or release gate complete until its checks have been run and recorded.
