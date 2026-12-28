import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const WIDTH = 140; // 4480px
const HEIGHT = 18; // 576px
const TILE = 32;

const data = new Array(WIDTH * HEIGHT).fill(0);
const setTile = (x, y, id) => {
  if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT) {
    data[y * WIDTH + x] = id;
  }
};

// Floor (rows 16 & 17 -> top at y=512)
for (let x = 0; x < WIDTH; x++) {
  setTile(x, 16, 1);
  setTile(x, 17, 2);
}

// File stack platforms (one-way platforms, 96px step height = 3 tiles)
const platforms = [
  { x1: 10, x2: 16, y: 13 },
  { x1: 20, x2: 26, y: 10 },
  { x1: 35, x2: 41, y: 13 },
  { x1: 49, x2: 53, y: 13 }, // step-up before duct
  { x1: 54, x2: 63, y: 10 }, // upper bypass above duct
  { x1: 72, x2: 78, y: 13 },
  { x1: 86, x2: 92, y: 10 },
  { x1: 103, x2: 109, y: 13 },
  { x1: 122, x2: 126, y: 13 }, // Boss arena side platform
  { x1: 131, x2: 135, y: 13 },
];
for (const p of platforms) {
  for (let x = p.x1; x <= p.x2; x++) {
    setTile(x, p.y, 3);
  }
}

// Low AC duct overhang at cols 55..62, rows 12..13
// Gap above floor (row 16, y=512) is rows 14..15 (64px high) -> Dog (40px) walks right through!
for (let x = 55; x <= 62; x++) {
  setTile(x, 12, 4);
  setTile(x, 13, 4);
}

const objects = [
  { id: 1, name: 'player_spawn', type: 'spawn', x: 96, y: 440, width: 32, height: 32 },
  // Hazards
  { id: 2, name: 'cables_1', type: 'hazard_cables', x: 540, y: 496, width: 96, height: 26 },
  { id: 3, name: 'cables_2', type: 'hazard_cables', x: 2240, y: 496, width: 128, height: 26 },
  { id: 4, name: 'drip_1', type: 'hazard_drip', x: 760, y: 64, width: 16, height: 16 },
  { id: 5, name: 'drip_2', type: 'hazard_drip', x: 1840, y: 64, width: 16, height: 16 },
  { id: 6, name: 'drip_3', type: 'hazard_drip', x: 3350, y: 64, width: 16, height: 16 },
  // Open corridor enemies
  { id: 10, name: 'e1', type: 'enemy_pm', x: 460, y: 440, width: 32, height: 48 },
  { id: 11, name: 'e2', type: 'enemy_ticket_ghost', x: 680, y: 420, width: 32, height: 48 },
  { id: 12, name: 'e3', type: 'enemy_printer', x: 850, y: 440, width: 32, height: 48 },
  { id: 13, name: 'e4', type: 'enemy_pm', x: 1850, y: 260, width: 32, height: 48 },
  { id: 14, name: 'e5', type: 'enemy_audit', x: 2100, y: 440, width: 32, height: 48 },
  { id: 15, name: 'e6', type: 'enemy_ticket_ghost', x: 2350, y: 420, width: 32, height: 48 },
  { id: 16, name: 'e7', type: 'enemy_printer', x: 3450, y: 440, width: 32, height: 48 },
  // Lock Zone 1
  {
    id: 20,
    name: 'lock_zone_1',
    type: 'lock_zone',
    x: 1120,
    y: 0,
    width: 640,
    height: 576,
    properties: [
      { name: 'triggerX', type: 'int', value: 1320 },
      { name: 'waves', type: 'string', value: 'pm,ticket_ghost,printer|audit,pm,ticket_ghost' },
    ],
  },
  // Lock Zone 2
  {
    id: 21,
    name: 'lock_zone_2',
    type: 'lock_zone',
    x: 2580,
    y: 0,
    width: 640,
    height: 576,
    properties: [
      { name: 'triggerX', type: 'int', value: 2780 },
      { name: 'waves', type: 'string', value: 'audit,printer,ticket_ghost|audit,pm,printer,ticket_ghost' },
    ],
  },
  // Boss Arena
  {
    id: 30,
    name: 'boss_arena',
    type: 'boss_trigger',
    x: 3740,
    y: 0,
    width: 740,
    height: 576,
    properties: [
      { name: 'triggerX', type: 'int', value: 3920 },
      { name: 'bossX', type: 'int', value: 4320 },
      { name: 'bossY', type: 'int', value: 380 },
    ],
  },
];

const tiledMap = {
  compressionlevel: -1,
  height: HEIGHT,
  infinite: false,
  layers: [
    {
      data,
      height: HEIGHT,
      id: 1,
      name: 'Ground',
      opacity: 1,
      type: 'tilelayer',
      visible: true,
      width: WIDTH,
      x: 0,
      y: 0,
    },
    {
      draworder: 'topdown',
      id: 2,
      name: 'Objects',
      objects,
      opacity: 1,
      type: 'objectgroup',
      visible: true,
      x: 0,
      y: 0,
    },
  ],
  nextlayerid: 3,
  nextobjectid: 40,
  orientation: 'orthogonal',
  renderorder: 'right-down',
  tiledversion: '1.10.2',
  tileheight: TILE,
  tilesets: [
    {
      columns: 4,
      firstgid: 1,
      image: 'office_tiles',
      imageheight: 32,
      imagewidth: 128,
      margin: 0,
      name: 'office_tiles',
      spacing: 0,
      tilecount: 4,
      tileheight: 32,
      tilewidth: 32,
    },
  ],
  tilewidth: TILE,
  type: 'map',
  version: '1.10',
  width: WIDTH,
};

const outPath = 'public/maps/stage1-office.json';
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(tiledMap, null, 2), 'utf8');
console.log('Generated', outPath);
