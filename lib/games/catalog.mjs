/** Pixblix's ten-game roadmap. Statuses are deliberately evidence-based. */
export const pixblixGames = [
  { id: "battle-royale-x", name: "Battle Royale X", genre: "Stylized survival", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "ultimate-car-racing", name: "Ultimate Car Racing", genre: "3D racing", status: "prototype", threeD: false, offlineSinglePlayer: true, lanMultiplayer: false, note: "The existing racing route is a 2D canvas prototype, not the finished 3D game." },
  { id: "police-chase-city-wars", name: "Police Chase: City Wars", genre: "Driving action", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "football-champions-3d", name: "Football Champions 3D", genre: "Sports", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "tank-battle-arena", name: "Tank Battle Arena", genre: "Vehicle arena", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "moto-gp-legends", name: "Moto GP Legends", genre: "Motorcycle racing", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "cyber-strike-3d", name: "Cyber Strike 3D", genre: "Sci-fi action", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "open-world-adventure", name: "Open World Adventure", genre: "Open world", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "drift-masters", name: "Drift Masters", genre: "Drifting", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false },
  { id: "offroad-extreme", name: "Offroad Extreme", genre: "Off-road driving", status: "planned", threeD: false, offlineSinglePlayer: false, lanMultiplayer: false }
];

export const pixblixEnginePrototype = {
  id: "neon-highway-3d",
  name: "Neon Highway 3D",
  status: "prototype",
  route: "/games/engine",
  threeD: true,
  offlineSinglePlayer: true,
  lanMultiplayer: false,
  note: "A WebGL driving demo; it is not yet a complete production game or reusable engine."
};
