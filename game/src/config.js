// VOIDLIGHT — tuning and fiction tables.
// Every number that shapes the survey lives here so the rest of the game
// reads like rules, not magic constants.

export const CONFIG = {
  // Canvas the game draws into (screenshots are taken at this size).
  viewWidth: 1280,
  viewHeight: 800,

  // The survey window: ten minutes of ship time.
  surveySeconds: 600,

  // Ship numbers.
  shipThrust: 340, // acceleration, world units per second squared
  shipMaxSpeed: 320,
  shipDrag: 0.35, // velocity kept per second while coasting
  shipRadius: 14,
  fuelMax: 100,
  thrustFuelPerSecond: 5.5,
  harvestFuelCost: 4,
  hullMax: 100,
  asteroidDamage: 12,
  asteroidBounce: 0.55,

  // Scanning and harvesting.
  scanRange: 280,
  scanPoints: 10,
  harvestRange: 130,
  dockRange: 110,
  anomalyRange: 110,

  // Stations.
  fuelPricePerUnit: 0.4, // credits per unit of fuel
  repairPricePerUnit: 0.6, // credits per unit of hull
  fuelBundle: 25,
  repairBundle: 25,

  // Gas-giant scooping (Sable only).
  scoopRange: 260,
  scoopRatePerSecond: 4,

  // World size and camera.
  systemRadius: 4200,
  cameraZoom: 1,
  cameraFollow: 4.5,

  // Asteroid belts.
  beltCount: 2,
  asteroidsPerBelt: 48,
};

// The Kestrel Reach: seven worlds, two stations, three mysteries.
// Values rise with distance from the star — the map rewards going further.
export const PLANETS = [
  { key: 'veyla', name: 'Veyla', orbit: 620, size: 34, kind: 'rocky', color: '#b08968', dark: '#6b4a2f', resource: 'Iron Ore', yield: 3, points: 20, blurb: 'Rust-red highlands, old impact scars.' },
  { key: 'tormund', name: 'Tormund', orbit: 980, size: 42, kind: 'dust', color: '#d9a066', dark: '#8a5a30', resource: 'Silicate Dust', yield: 4, points: 30, blurb: 'Dune seas that never settle.' },
  { key: 'ilys', name: 'Ilys', orbit: 1380, size: 48, kind: 'ocean', color: '#3f8fbf', dark: '#1d4e6e', resource: 'Brine Crystals', yield: 5, points: 45, blurb: 'One ocean, no land, endless weather.' },
  { key: 'sable', name: 'Sable', orbit: 1850, size: 78, kind: 'gas', color: '#d8b36a', dark: '#8a6a2e', resource: 'Helium-3', yield: 6, points: 60, blurb: 'A banded giant. Scoop fuel from its skirts.' },
  { key: 'merrow', name: 'Merrow', orbit: 2380, size: 40, kind: 'ice', color: '#a8d8e8', dark: '#5a8a9e', resource: 'Glacier Ice', yield: 6, points: 70, blurb: 'Frozen methane plains under pale light.' },
  { key: 'cindral', name: 'Cindral', orbit: 2950, size: 44, kind: 'volcanic', color: '#c65a3a', dark: '#6e2413', resource: 'Obsidian Glass', yield: 7, points: 85, blurb: 'Lava rivers write new maps nightly.' },
  { key: 'ostara', name: 'Ostara', orbit: 3560, size: 52, kind: 'jungle', color: '#4fae62', dark: '#1f5c33', resource: 'Spore Samples', yield: 8, points: 110, blurb: 'A green world singing in radio static.' },
];

export const STATIONS = [
  { key: 'harborlight', name: 'Harborlight Station', orbit: 820, angle: 2.4, blurb: 'Fuel, repairs and a warm dock.' },
  { key: 'farwatch', name: 'Farwatch Relay', orbit: 3150, angle: 5.1, blurb: 'The last lit window before the dark.' },
];

export const ANOMALIES = [
  { key: 'halcyon', name: 'Derelict SS Halcyon', orbit: 1650, angle: 0.9, points: 50, blurb: 'Her logs end mid-sentence. Her hold is full.' },
  { key: 'ashen', name: 'Ashen Comet', orbit: 2650, angle: 3.6, points: 40, blurb: 'A dirty snowball older than the Reach.' },
  { key: 'whisper', name: 'Whisper Signal', orbit: 3850, angle: 1.7, points: 70, blurb: 'Something out there is counting, slowly.' },
];

// Ranks handed out when the survey window closes.
export const RANKS = [
  { min: 0, title: 'Drifting Tourist' },
  { min: 120, title: 'Junior Surveyor' },
  { min: 240, title: 'Seasoned Cartographer' },
  { min: 380, title: 'Master of the Reach' },
  { min: 520, title: 'Legend of Kestrel' },
];
