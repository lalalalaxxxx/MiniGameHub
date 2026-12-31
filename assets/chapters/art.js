/* Shared illustration primitives. All plates, faces and backgrounds are drawn locally. */
(() => {
  const { range, rand, tau, pick } = Voyage;
  const ink = '#142845',
    white = '#faffff',
    gold = '#ffd465',
    mint = '#67f1c3',
    coral = '#ff746f',
    blue = '#66cfff',
    violet = '#bc97ff',
    pink = '#ff91d2',
    colors = [coral, blue, gold, mint, violet, pink, '#ff9b55', '#d7eeff'];
  let c;
  function paint(fill, stroke, w) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w || 3;
      c.stroke();
    }
  }
  function B(x, y, w, h, r, fill, stroke, l) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(fill, stroke, l);
  }
  function O(x, y, r, fill, stroke, w) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    paint(fill, stroke, w);
  }
  function E(x, y, rx, ry, fill, stroke, w) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    paint(fill, stroke, w);
  }
  function L(x, y, a, b, color = white, w = 4) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    paint(null, color, w);
  }
  function P(pts, fill, stroke, w) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    paint(fill, stroke, w);
  }
  function T(t, x, y, size = 28, fill = white, width = 670, weight = 850) {
    c.font = weight + ' ' + size + 'px system-ui, "Microsoft YaHei",sans-serif';
    c.fillStyle = fill;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(t, x, y, width);
  }
  function grad(y, h, a, b) {
    let g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function transform(x, y, rot, k, fn) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(k, k);
    fn();
    c.restore();
  }
  function star(x, y, r, col = gold, rot = -tau / 4) {
    P(
      range(10, (i) => [
        x + Math.cos(rot + (i * tau) / 10) * r * (i % 2 ? 0.52 : 1),
        y + Math.sin(rot + (i * tau) / 10) * r * (i % 2 ? 0.52 : 1),
      ]).flat(),
      col,
    );
  }
  function glow(x, y, r, col) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    O(x, y, r, g);
  }
  function tile(x, y, w, h, col, txt = '', size = 30, fg = ink) {
    let r = Math.min(20, w * 0.23, h * 0.25);
    B(x - w / 2, y - h / 2 + 6, w, h, r, '#08133188');
    B(x - w / 2, y - h / 2, w, h, r, col);
    B(x - w / 2, y - h / 2, w, h, r, grad(y - h / 2, h, '#ffffff42', '#17295424'), '#ffffff4a', 2);
    L(x - w / 2 + r, y - h / 2 + 4, x + w / 2 - r, y - h / 2 + 4, '#ffffff61', 2);
    if (txt !== '') T(txt, x, y, size, fg, w - 8);
  }
  function eye(x, y, r) {
    O(x, y, r, ink);
    O(x - r * 0.32, y - r * 0.38, r * 0.32, white);
  }
  function bead(x, y, r, col, txt = '') {
    if (Voyage.toy?.('bead', x, y, r, col)) {
      if (txt !== '') T(txt, x, y + r * 0.04, r * 0.92, ink, 1.6 * r);
      return;
    }
    E(x, y + r * 0.48, r * 0.9, r * 0.67, '#08182f77');
    O(x, y, r, col);
    const g = c.createRadialGradient(x - r * 0.32, y - r * 0.45, 1, x, y, r);
    g.addColorStop(0, '#ffffff82');
    g.addColorStop(0.55, '#ffffff08');
    g.addColorStop(1, '#110d5045');
    O(x, y, r, g, '#ffffff77', 1.8);
    E(x - r * 0.37, y - r * 0.58, r * 0.22, r * 0.11, '#ffffffad');
    if (txt !== '') T(txt, x, y + r * 0.04, r * 0.92, ink, 1.6 * r);
  }
  function pet(x, y, r, col = gold, kind = 0) {
    if (Voyage.toy?.(['bear', 'cat', 'rabbit', 'sheep', 'frog', 'wolf'][kind % 6], x, y, r, col)) return;
    transform(x, y, 0, r / 40, () => {
      const type = kind % 5;
      E(0, 21, 37, 23, '#08163849');
      for (let d of [-1, 1]) {
        if (type === 1) P([12 * d, -24, 33 * d, -45, 38 * d, -9], col, ink, 2.5);
        else if (type === 2) {
          E(17 * d, -31, 11, 24, col, ink, 2);
          E(17 * d, -32, 6, 17, pink);
        } else if (type !== 3) {
          O(25 * d, -22, 14, col, ink, 2);
          O(25 * d, -22, 8, '#af565970');
        }
      }
      E(0, 0, 40, 35, col, ink, 2.5);
      E(0, 0, 39, 34, grad(-36, 74, '#ffffff5e', '#57246424'));
      if (type === 4) for (let i = -1; i < 2; i++) L(10 * i, -31, 9 * i, -22, '#995034', 4);
      for (let d of [-1, 1]) {
        eye(14 * d, -3, 5);
        E(24 * d, 8, 6, 4, '#ff647c99');
      }
      if (type === 3) P([-9, 3, 0, 0, 9, 3, 0, 12], '#ffad39', ink, 1.8);
      else {
        E(0, 7, 5, 3.6, ink);
        c.beginPath();
        c.arc(0, 9, 7, 0.35, Math.PI - 0.35);
        paint(null, ink, 2.7);
      }
    });
  }
  function fish(x, y, r, col, dir = 1) {
    if (Voyage.toy?.('fish', x, y, r, col, dir)) return;
    c.save();
    c.translate(x, y);
    c.scale((dir * r) / 40, r / 40);
    P([-25, 0, -53, -22, -47, 2, -54, 23], col, '#10354b', 2);
    P([-14, -20, -10, -36, 13, -22], col);
    E(0, 0, 37, 25, col, '#123a50', 2);
    E(0, 0, 36, 24, grad(-24, 48, '#ffffff80', '#00256522'));
    E(-11, 4, 11, 8, '#ffffff6b');
    eye(18, -3, 6);
    L(25, 8, 30, 6, ink, 2);
    c.restore();
  }
  function base(s, title, sub) {
    B(12, 12, 696, 696, 37, '#08173568', '#d1faff26', 2);
    if (title) T(title, 360, 54, 33, white, 642);
    if (sub) T(sub, 360, 667, 26, '#e2f6ff', 650);
  }
  function landscape(zone, level) {
    const n = zone === 'night',
      warm = zone === 'sun',
      rng = { rng: level * 13440 };
    const [a, b, d] = n
      ? ['#111e46', '#4e458d', '#fc8796']
      : warm
        ? ['#227fae', '#81d6d4', '#ffd28f']
        : ['#135878', '#46b4ad', '#f2dc98'];
    const sky = c.createLinearGradient(0, 0, 0, 720);
    sky.addColorStop(0, a);
    sky.addColorStop(0.68, b);
    sky.addColorStop(1, d);
    B(0, 0, 720, 720, 0, sky);
    const sun = level % 2 ? 575 : 125;
    glow(sun, 127, 178, '#ffe68a72');
    O(sun, 127, 53, n ? '#fdf3cf' : '#fff0a8');
    for (let i = 0; i < 80; i++) {
      const x = rand(rng) * 720,
        y = rand(rng) * 540;
      if (n) star(x, y, i % 8 ? 1.9 : 4, '#ffffffbb');
      else if (i % 9 === 0) {
        E(x, y, 65, 11, '#ffffff40');
        E(x - 9, y - 11, 25, 16, '#ffffff2e');
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = 455 + j * 90;
      c.beginPath();
      c.moveTo(-10, 730);
      for (let k = -2; k <= 11; k++) c.lineTo(k * 78, y - rand(rng) * 140);
      c.lineTo(760, 730);
      c.closePath();
      paint([n ? '#31336b' : '#206c83a0', n ? '#1e2858' : '#235677cb', '#112744'][j]);
    }
    if (!warm)
      for (let k = 0; k < 42; k++) {
        const x = rand(rng) * 720,
          y = 730 - rand(rng) * 65,
          h = 35 + rand(rng) * 115;
        for (let j = 0; j < 3; j++)
          P(
            [
              x,
              y - h + j * h * 0.22,
              x - h * 0.22,
              y - h * 0.51 + j * h * 0.26,
              x + h * 0.22,
              y - h * 0.51 + j * h * 0.26,
            ],
            '#0c2340',
          );
      }
  }

  // Scenery is baked once per level; moving pieces draw on the foreground canvas.
  function scene(s, zone) {
    const id = s.id,
      level = s.l,
      dice = { rng: [...id].reduce((h, a) => h * 7 + a.charCodeAt(0), level) >>> 0 };
    const has = (ids) => ids.split(' ').includes(id),
      R = (a, b) => a + rand(dice) * (b - a);
    const sea = has('aquarium minnows petlink bubblepop pipes leapfrog');
    const orbit = has('shooter robot starpath snake mirrorlight');
    const shop = has('market englishshop icecream fairshare fruitcut');
    const chalk = has('wordbuilder hanzi mathtrain sudoku sentencepost colormix quietbook bearclock rhythm');
    const fort = has('toydefense den mooninn fourfall campfire');
    const pastel = has('critterdrop candyland birdblast ropefeast snailquest');
    const frosty = has('tetris brickball 2048');
    const forest = has('firefly twinhike pvz sheepguard boxtrail bridge');
    if (sea) {
      B(0, 0, 720, 720, 0, grad(0, 720, level % 2 ? '#348eb7' : '#199ca5', '#102450'));
      for (let i = 0; i < 10; i++) {
        let x = R(-40, 840);
        P([x, 0, x + R(16, 47), 0, x - 85, 540, x - 187, 540], grad(0, 520, '#9dfff553', '#9dfff500'));
      }
      for (let i = 0; i < 54; i++) {
        let x = R(0, 720),
          y = R(0, 720),
          r = R(3, 14);
        O(x, y, r, '#b5f7ff12', '#bcfffe4a', 1.6);
        E(x - r * 0.32, y - r * 0.58, r * 0.24, r * 0.12, '#ffffff8f');
      }
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 12; i++) {
          const x = i * 68,
            y = 632 + j * 47 + Math.sin(i * 0.6 + j) * 34;
          E(x, y + 57, 110, 67, ['#155676', '#174266', '#122b50'][j]);
          if (i > 1 && i < 9) continue;
          for (let k = 0; k < 7; k++) {
            const w = R(-28, 28),
              h = R(73, 238),
              a = x + R(-36, 36);
            c.beginPath();
            c.moveTo(a, y + 70);
            c.bezierCurveTo(a + w - 77, y - h * 0.3, a - w + 38, y - h * 0.6, a + w, y - h);
            c.quadraticCurveTo(a + w + 32, y - h * 0.47, a, y + 70);
            paint(['#1d8390', '#24a69f', '#0e586b'][j]);
          }
        }
      return;
    }
    if (orbit) {
      const nebula = ['#654ab4', '#973a76', '#2566b5', '#26747c'][level % 4];
      B(0, 0, 720, 720, 0, grad(0, 720, '#0b1c39', '#1a1f4b'));
      glow(144, 443, 432, nebula + 'c0');
      glow(584, 117, 310, '#4a99ff66');
      for (let i = 0; i < 235; i++) {
        let x = R(0, 720),
          y = R(0, 720);
        O(x, y, R(0.35, 1.7), '#dcf1ffe0');
        if (i % 24 === 0) {
          glow(x, y, 13, '#87daff91');
          star(x, y, 4, white);
        }
      }
      transform(level % 2 ? 585 : 150, 167, -0.37, 1, () => {
        const r = 72 + level * 4;
        E(0, 0, r * 1.48, r * 0.34, null, '#cfa7ff40', 13);
        O(0, 0, r, grad(-r, 2 * r, '#81b6df', nebula), '#bdd7ff77', 3);
        c.save();
        c.clip();
        for (let i = 0; i < 12; i++) E(15, -r + i * 19, 130, R(2, 8), i % 2 ? '#fff4d726' : '#0c21393d');
        O(r * 0.46, r * 0.32, r * 1.13, '#14255488');
        c.restore();
        c.beginPath();
        c.ellipse(0, 0, r * 1.48, r * 0.34, 0, 0, Math.PI);
        paint(null, '#f8dbfbad', 8);
      });
      if (id === 'robot') for (let i = 0; i < 14; i++) E(R(0, 720), R(698, 820), 137, 80, '#7272a2');
      return;
    }
    if (chalk || shop) {
      const a = shop
        ? ['#268682', '#196778', '#c47342']
        : level % 2
          ? ['#227e83', '#17597b', '#895448']
          : ['#5565ab', '#384177', '#995b47'];
      B(0, 0, 720, 720, 0, grad(0, 570, a[0], a[1]));
      for (let i = 0; i < 16; i++) {
        L(0, 46 * i, 720, 46 * i, '#edffff11', 1.5);
        L(46 * i, 0, 46 * i, 720, '#edffff11', 1.5);
      }
      glow(280, 210, 445, '#b8f0f824');
      if (shop) {
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 7; i++) {
            let x = 40 + i * 111,
              y = 320 + j * 174;
            B(x - 32, y - 45, 64, 90, 15, '#ffe49042', '#ffefd144', 3);
            B(x - 38, y - 51, 76, 15, 6, '#ffefd161');
            for (let k = 0; k < 8; k++) O(x + R(-19, 19), y + R(0, 31), 10, colors[i % 6] + '4a');
          }
        for (let y of [364, 540]) tile(360, y, 752, 22, '#aa6852');
        for (let i = 0; i < 10; i++) {
          let x = i * 72;
          B(x, -13, 72, 69, 23, '#0b203752');
          B(x, -22, 72, 72, 26, i % 2 ? '#ff8b77' : '#ffdaae');
        }
        B(116, 12, 488, 79, 34, '#144d61');
      } else {
        for (let i = 0; i < 22; i++) {
          const x = i % 2 ? R(19, 90) : R(630, 707),
            y = R(78, 573);
          transform(x, y, R(-0.48, 0.48), 1, () =>
            T(pick(dice, ['✦', '☆', '×', '+', '△', '○', '◇']), 0, 0, R(24, 48), '#ffffff46'),
          );
        }
        for (let side of [-1, 1])
          transform(360 + side * 242, 87, side * 0.48, 1, () => {
            tile(0, 0, 115, 20, '#ffbd51');
            P([-57, -10, -57, 10, -83, 0], '#fcede0');
            P([-74, -4, -74, 4, -83, 0], ink);
            B(41, -10, 18, 20, 4, coral);
          });
      }
      for (let i = 0; i < 4; i++) {
        let y = 589 + i * 40;
        B(0, y, 720, 40, 0, grad(y, 40, a[2], '#80473b'));
        L(0, y, 720, y, '#65362c', 3);
        for (let k = 0; k < 12; k++) {
          let x = R(0, 720);
          L(x, y + k * 3, x + R(20, 119), y + k * 3, '#ffdfaa24', 1.5);
        }
      }
      B(96, 637, 528, 64, 29, '#213355c9');
      return;
    }
    landscape(fort ? 'night' : zone, level);
    if (fort) {
      for (let i = 0; i < 17; i++) {
        const x = i * 50 - 35,
          y = R(280, 547);
        B(x, y, 46, 660 - y, 3, '#282859');
        P([x - 5, y + 6, x + 23, y - 50, x + 51, y + 6], '#30306b');
        for (let j = 0; j < 4; j++) B(x + 19, y + 27 + j * 66, 11, 29, 5, '#ffcd789e');
      }
      if (id === 'campfire') {
        P([56, 706, 158, 494, 310, 706], '#f7a555');
        P([110, 706, 158, 526, 199, 706], '#a3393a');
        glow(520, 643, 160, '#ff723dc9');
        for (let i = 0; i < 5; i++)
          P([429 + i * 35, 674, 460 + i * 27, R(502, 612), 507 + i * 25, 674], i % 2 ? gold : coral);
      }
    }
    if (pastel || frosty) {
      B(
        0,
        0,
        720,
        720,
        0,
        grad(0, 705, pastel ? '#7152a6a6' : '#14396c88', pastel ? '#ff8c9a80' : '#3fcaed5b'),
      );
      for (let i = 0; i < 11; i++) {
        let x = i * 78 - 97,
          y = R(500, 730);
        E(x, y, 130, 63, '#e1edffaa');
        E(x + 47, y + 15, 130, 59, '#fdeaffaa');
      }
      for (let i = 0; i < 48; i++) {
        let x = R(0, 720),
          y = R(0, 720);
        if (frosty) star(x, y, R(2, 10), '#c5f6ffcb');
        else O(x, y, R(7, 37), '#ffeff012', '#ffffff33', 2);
      }
    }
    if (forest) {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 14; i++) {
          let x = R(0, 720),
            y = R(625, 757);
          E(x, y, 87, 52, ['#2e8966', '#186164', '#0c404e'][j]);
          if (i % 3 === 0)
            for (let n = 0; n < 4; n++)
              O(
                x + Math.sin((n * tau) / 4) * 7,
                y - 30 + Math.cos((n * tau) / 4) * 7,
                6,
                colors[(i + j) % 6],
              );
        }
      for (let i = 0; i < 33; i++) {
        let x = R(0, 720),
          y = R(58, 704);
        glow(x, y, 18, '#ffea6766');
        O(x, y, 2.5, '#fff4ac');
      }
    }
  }
  Object.assign(Voyage, {
    ink,
    white,
    gold,
    mint,
    coral,
    blue,
    violet,
    pink,
    colors,
    B,
    O,
    E,
    L,
    P,
    T,
    grad,
    transform,
    star,
    glow,
    tile,
    eye,
    bead,
    pet,
    fish,
    base,
    scene,
    ctx: () => c,
    use(context) {
      c = context;
      c.lineJoin = c.lineCap = 'round';
    },
  });
})();
