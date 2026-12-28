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

// Steel catwalk platforms (one-way tile 3, 96px step height)
const platforms = [
  { x1: 12, x2: 19, y: 13 },
  { x1: 24, x2: 32, y: 10 },
  { x1: 42, x2: 50, y: 13 },
  { x1: 62, x2: 72, y: 13 }, // catwalk above forklift lane
  { x1: 82, x2: 90, y: 10 },
  { x1: 102, x2: 110, y: 13 },
  { x1: 121, x2: 126, y: 13 }, // Boss arena side catwalk
  { x1: 131, x2: 135, y: 13 },
];
for (const p of platforms) {
  for (let x = p.x1; x <= p.x2; x++) {
    setTile(x, p.y, 3);
  }
}

const objects = [
  { id: 1, name: 'player_spawn', type: 'spawn', x: 96, y: 440, width: 32, height: 32 },
  // PM2.5 Purple Smog Zones (Horse dash shines here!)
  { id: 2, name: 'smog_1', type: 'hazard_smog', x: 640, y: 340, width: 360, height: 172 },
  { id: 3, name: 'smog_2', type: 'hazard_smog', x: 2040, y: 340, width: 420, height: 172 },
  // Forklift patrol lanes
  {
    id: 4,
    name: 'forklift_1',
    type: 'hazard_forklift',
    x: 1520,
    y: 472,
    width: 96,
    height: 76,
    properties: [
      { name: 'minX', type: 'int', value: 1440 },
      { name: 'maxX', type: 'int', value: 1960 },
    ],
  },
  {
    id: 5,
    name: 'forklift_2',
    type: 'hazard_forklift',
    x: 3200,
    y: 472,
    width: 96,
    height: 76,
    properties: [
      { name: 'minX', type: 'int', value: 3060 },
      { name: 'maxX', type: 'int', value: 3580 },
    ],
  },
  // Corridor enemies
  { id: 10, name: 'e1', type: 'enemy_audit', x: 480, y: 440, width: 32, height: 48 },
  { id: 11, name: 'e2', type: 'enemy_ticket_ghost', x: 780, y: 400, width: 32, height: 48 },
  { id: 12, name: 'e3', type: 'enemy_pm', x: 1080, y: 440, width: 32, height: 48 },
  { id: 13, name: 'e4', type: 'enemy_ticket_ghost', x: 2240, y: 400, width: 32, height: 48 },
  { id: 14, name: 'e5', type: 'enemy_audit', x: 2560, y: 440, width: 32, height: 48 },
  { id: 15, name: 'e6', type: 'enemy_printer', x: 3420, y: 440, width: 32, height: 48 },
  // Ambush Zone 1
  {
    id: 20,
    name: 'lock_zone_1',
    type: 'lock_zone',
    x: 1160,
    y: 0,
    width: 640,
    height: 576,
    properties: [
      { name: 'triggerX', type: 'int', value: 1280 },
      { name: 'waves', type: 'string', value: 'audit,ticket_ghost,pm|audit,pm,ticket_ghost' },
    ],
  },
  // Ambush Zone 2
  {
    id: 21,
    name: 'lock_zone_2',
    type: 'lock_zone',
    x: 2620,
    y: 0,
    width: 640,
    height: 576,
    properties: [
      { name: 'triggerX', type: 'int', value: 2740 },
      { name: 'waves', type: 'string', value: 'audit,printer,ticket_ghost|audit,audit,ticket_ghost' },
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
      { name: 'bossY', type: 'int', value: 360 },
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

const outPath = 'public/maps/stage2-plant.json';
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(tiledMap, null, 2), 'utf8');
console.log('Generated', outPath);
