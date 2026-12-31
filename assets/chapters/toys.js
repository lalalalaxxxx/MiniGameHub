// Chapter pieces have a fixed viewing angle. Render each colour/shape once,
// then composite the cached cutouts with the moving pieces on the 2D board.
import { table } from '../js/fair/table.js';

const ink = '#244268', white = '#fffbee', gold = '#ffc038', red = '#fe5868';

function sculpt(t, type, color) {
  const { box, disk, ball, shade, cone, rock, pine, buddy } = t;
  if (type === 'bead') {
    shade(90, 104, 85, 81);
    ball(90, 122, 61, 59, 59, 59, color);
    ball(70, 106, 111, 10, 11, 6, white);
  } else if (type === 'rock' || type === 'crate') {
    shade(90, 116, 90, 76);
    box(90, 103, 26, 57, 54, 25, color);
    if (type === 'rock') {
      rock(69, 83, 54, 18, 8, 4, '#7290a6');
      rock(104, 111, 54, 9, 7, 4, '#7290a6');
    } else {
      for (const d of [-1, 1]) {
        box(90 + d * 48, 106, 29, 10, 55, 30, '#bf6e42');
        box(90, 106 + d * 42, 29, 59, 9, 30, '#eda558');
        disk(90 + d * 48, 139, 61, 5, 5, 4, white);
      }
    }
  } else if (type === 'robot') {
    shade(90, 123, 85, 64);
    box(90, 108, 37, 48, 39, 37, color);
    for (const d of [-1, 1]) {
      box(90 + d * 53, 111, 25, 8, 30, 17, ink);
      ball(90 + d * 22, 135, 7, 15, 17, 8, ink);
    }
    box(90, 123, 63, 39, 16, 27, ink, 0, -.9);
    for (const d of [-1, 1]) ball(90 + d * 16, 136, 82, 7, 9, 8, '#72fff0');
    disk(90, 79, 80, 4, 4, 26, ink);
    ball(90, 79, 106, 10, 10, 10, red);
  } else if (type === 'car' || type === 'bus') {
    const w = type === 'car' ? 60 : 73, h = type === 'car' ? 27 : 21;
    shade(90, 108, 92, 50);
    for (const d of [-1, 1]) {
      for (const k of [-1, 1]) box(90 + d * (w - 20), 98 + k * h, 10, 10, 7, 10, ink);
    }
    box(90, 103, 19, w, h, 16, color);
    box(90, 103, 31, w - 16, h - 4, 14, ink);
    box(88, 103, 41, w - 30, h - 5, 9, color);
    for (const d of [-1, 1]) {
      ball(90 + w - 5, 104 + d * h * .55, 32, 5, 5, 5, white);
      box(90 - w + 4, 104 + d * h * .55, 32, 4, 5, 4, red);
    }
  } else if (type === 'tower') {
    shade(90, 126, 88, 59);
    disk(90, 119, 12, 55, 53, 10, ink);
    disk(90, 119, 36, 40, 41, 27, white);
    box(90, 152, 35, 12, 11, 19, ink);
    for(const side of [-1,1]){
      box(90+side*26,144,43,6,9,12,ink);
      box(90+side*26,151,43,4,4,8,gold);
    }
    disk(90,119,62,47,46,6,ink);
    cone(90, 119, 91, 51, 52, 55, color);
    disk(90,119,77,45,45,3,gold);
    ball(90, 119, 147, 9, 9, 9, gold);
  } else if (type === 'fish') {
    // The tail moves independently about the caudal joint.
    ball(90, 117, 52, 57, 42, 36, color);
    for(const d of [-1,1])ball(73,117+d*30,71,22,13,9,color,.32*d);
    for(let j=0;j<3;j++)ball(62+j*10,105,84,3,5,4,white);
    ball(121, 123, 86, 12, 13, 11, white);
    ball(124, 127, 95, 7, 7, 7, ink);
    ball(122,126,101,2.8,2.8,2.8,white);
    ball(64, 149, 79, 14, 10, 6, white);
  } else if (type === 'pine') {
    pine(90, 132, 0, 51);
  } else if (type === 'berries') {
    for (const d of [-1, 1]) {
      ball(90 + d * 25, 121, 37, 30, 30, 31, red);
      ball(90 + d * 17, 85, 69, 25, 14, 14, '#378548', d * .5);
    }
  } else if (type === 'stew') {
    ball(90, 114, 31, 51, 46, 36, ink);
    disk(90, 107, 53, 54, 46, 7, white);
    disk(90, 107, 62, 46, 39, 4, '#ea8d45');
    for (const d of [-1, 0, 1]) ball(90 + 21 * d, 101 + d * d * 16, 69, 11, 11, 10, d ? white : red);
  } else if (type === 'tent') {
    cone(90, 119, 65, 63, 56, 70, gold);
    disk(90,119,130,3,3,16,ink);
    box(105,119,141,15,4,9,red,0,-.87);
    cone(90, 152, 40, 24, 24, 40, ink);
  } else buddy(type, 90, 121, 57, 0, color);
}

export function makeToys(ctx) {
  const t = table(180, 180, .55, 1.5);
  if (!t) return null;
  const cache = new Map();
  let ready = true;
  t.canvas.addEventListener('webglcontextlost', () => { ready = false; });
  t.canvas.addEventListener('webglcontextrestored', () => { ready = true; });
  return (kind, x, y, r, color, dir = 1) => {
    const key = kind + color;
    let cutout = cache.get(key);
    if (!cutout) {
      if (!ready) return false;
      t.begin();
      sculpt(t, kind, color);
      t.end();
      cutout = document.createElement('canvas');
      cutout.width = cutout.height = t.canvas.width;
      cutout.getContext('2d').drawImage(t.canvas, 0, 0);
      cache.set(key, cutout);
    }
    const c = ctx();
    c.save();
    c.translate(x, y);
    if (dir < 0) c.scale(-1, 1);
    if (kind === 'car' || kind === 'bus') c.scale(1, kind === 'car' ? .75 : .68);
    if(kind==='fish'){
      const wave=Voyage.still?0:Math.sin((Voyage.artTime||0)*13+y*.02);
      c.save();c.translate(-r*.69,0);c.rotate(wave*.31);
      c.fillStyle=color;
      for(const sign of [-1,1]){
        c.beginPath();
        c.ellipse(-r*.34,sign*r*.22,r*.47,r*.178,-sign*.55,0,Math.PI*2);
        c.fill();
      }
      c.restore();
    }
    c.drawImage(cutout, -1.5 * r, -1.5 * r, 3 * r, 3 * r);
    c.restore();
    return true;
  };
}
