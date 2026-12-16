export type Mode = 'title' | 'ready' | 'run' | 'tumble' | 'over';

export type Frame = 'up' | 'mid' | 'down' | 'sleepy' | 'faceplant';

export type Kind = 'pillow' | 'blanket' | 'mug' | 'clock' | 'teddy' | 'lamp' | 'bed';

export type LocalRect = { x: number; y: number; w: number; h: number };

export type Layout = {
  dpr: number;
  scale: number;
  worldW: number;
  worldH: number;
  vs: number;
  hs: number;
  floorY: number;
  ceilY: number;
  guyX: number;
  hitRx: number;
  hitRy: number;
  gravity: number;
  puffSpeed: number;
  maxFall: number;
};
