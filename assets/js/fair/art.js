'use strict';
Object.assign(
  Arcade,
  (() => {
    let c;
    const { range } = Arcade,
      ink = '#293e5d',
      paper = '#fffdf3',
      red = '#ed6171',
      teal = '#168773',
      blue = '#397bdd',
      gold = '#ffbe46',
      lilac = '#9166cf';
    const colors = [red, blue, teal, gold, lilac, '#e88143'];
    const setContext = (ctx) => {
      c = ctx;
      c.lineJoin = c.lineCap = 'round';
    };
    function paint(fill, edge, w) {
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = w;
        c.stroke();
      }
    }
    function box(x, y, w, h, r, fill = paper, edge = null, weight = 3) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      paint(fill, edge, weight);
    }
    function dot(x, y, r, fill = paper, edge = null, w = 3, ry = r) {
      c.beginPath();
      c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
      paint(fill, edge, w);
    }
    function poly(coords, fill = null, edge = null, w = 4) {
      c.beginPath();
      for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
      if (fill) c.closePath();
      paint(fill, edge, w);
    }
    const line = (a, b, x, y, color = ink, w = 5) => poly([a, b, x, y], null, color, w);
    function text(str, x, y, size = 26, color = ink, max = 560) {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold ' + size + 'px "Microsoft YaHei",system-ui,sans-serif';
      c.fillStyle = color;
      c.fillText(str, x, y, max);
    }
    function local(x, y, k, angle, fn) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(k, k);
      fn();
      c.restore();
    }
    function star(x, y, r, fill = gold, edge = '#be782d', tips = 5) {
      const pts = range(tips * 2, (i) => {
        let a = (i * Math.PI) / tips,
          radius = r * (i % 2 ? 0.53 : 1);
        return [x + Math.sin(a) * radius, y - Math.cos(a) * radius];
      }).flat();
      poly(pts, fill, edge, r * 0.1);
      dot(x - r * 0.13, y - r * 0.26, r * 0.11, '#fff9');
    }
    function face(x, y, r) {
      for (let k of [-1, 1]) {
        dot(x + k * 0.53 * r, y + 0.17 * r, 0.14 * r, '#ff8e91cc', null, 0, 0.08 * r);
        dot(x + k * 0.33 * r, y, 0.087 * r, ink, null, 0, 0.115 * r);
        dot(x + k * 0.33 * r + 0.016 * r, y - 0.039 * r, 0.033 * r, 'white');
      }
      c.beginPath();
      c.arc(x, y + 0.1 * r, r * 0.14, 0.16, Math.PI - 0.16);
      paint(null, ink, 0.05 * r);
    }
    function pet(x, y, r, type = 0, angle = 0) {
      local(x, y, r / 50, angle, () => {
        const coat = ['#fffaf0', '#f4ac69', '#ffc0ca', '#a5e5cc', '#a9cbff', '#ffda72'][type % 6],
          edge = '#503e58';
        for (let k of [-1, 1]) {
          if (type % 3 === 0)
            local(k * 23, -32, 1, k * 0.25, () => {
              dot(0, 0, 12, coat, edge, 3, 28);
              dot(0, 1, 5, '#ffa4ac', null, 0, 20);
            });
          if (type % 3 === 1) {
            dot(k * 30, -25, 17, coat, edge);
            dot(k * 30, -25, 10, '#e37a69');
          }
          if (type % 3 === 2) poly([k * 11, -26, k * 38, -47, k * 41, -5], coat, edge, 3);
        }
        dot(0, 4, 46, coat, edge, 3, 37);
        dot(0, 25, 23, '#fff9', null, 0, 11);
        face(0, 4, 46);
      });
    }
    function token(x, y, r, i) {
      const fill = colors[i % 6];
      dot(x, y + r * 0.1, r, '#23374c64');
      dot(x, y, r, fill, paper, Math.max(2, r * 0.09));
      dot(x - r * 0.22, y - r * 0.55, r * 0.3, '#fff5', null, 0, r * 0.12);
      if (i % 6 === 0) poly([x, y - r * 0.52, x + r * 0.42, y + r * 0.28, x - r * 0.42, y + r * 0.28], paper);
      if (i % 6 === 1) dot(x, y, r * 0.37, null, paper, r * 0.17);
      if (i % 6 === 2) box(x - r * 0.32, y - r * 0.32, r * 0.64, r * 0.64, r * 0.07, paper);
      if (i % 6 === 3) star(x, y, r * 0.55, paper, '#ba7026');
      if (i % 6 === 4) poly([x, y - r * 0.55, x + r * 0.36, y, x, y + r * 0.55, x - r * 0.36, y], paper);
      if (i % 6 === 5) {
        line(x - r * 0.36, y, x + r * 0.36, y, paper, r * 0.2);
        line(x, y - r * 0.36, x, y + r * 0.36, paper, r * 0.2);
      }
    }
    function tile(x, y, size, fill = paper, edge = null) {
      box(x - size / 2, y - size / 2 + 4, size, size, size * 0.18, '#28436a36');
      box(x - size / 2, y - size / 2, size, size, size * 0.18, fill, edge, 4);
    }
    function bar(items, sel = -1, y = 537, w = 540, h = 82) {
      let u = w / items.length;
      items.forEach((a, i) => {
        const x = 300 - w / 2 + (i + 0.5) * u;
        box(x - u / 2 + 5, y - h / 2 + 5, u - 10, h, 18, '#2340654d');
        box(
          x - u / 2 + 5,
          y - h / 2,
          u - 10,
          h,
          18,
          sel === i ? '#ffe7a4' : paper,
          sel === i ? '#db8430' : '#ffffffdd',
          4,
        );
        if (typeof a === 'function') a(x, y);
        else text(a, x, y, 28, ink, u - 17);
      });
    }
    const arrows = ['←', '↑', '↓', '→'];
    function flag(x, y, r, fill = red) {
      line(x - r * 0.43, y + r * 0.74, x - r * 0.43, y - r * 0.75, ink, r * 0.13);
      poly(
        [x - r * 0.4, y - r * 0.72, x + r * 0.7, y - r * 0.32, x - r * 0.4, y + 0.08 * r],
        fill,
        ink,
        r * 0.06,
      );
      dot(x - r * 0.43, y - r * 0.78, 0.14 * r, gold);
    }
    function gem(x, y, r, fill = blue) {
      poly(
        [
          x - r,
          y - r * 0.28,
          x - r * 0.57,
          y - r * 0.78,
          x + r * 0.57,
          y - r * 0.78,
          x + r,
          y - r * 0.28,
          x,
          y + r * 0.87,
        ],
        fill,
        ink,
        r * 0.08,
      );
      poly(
        [
          x - r * 0.95,
          y - r * 0.28,
          x - r * 0.5,
          y - r * 0.74,
          x + r * 0.57,
          y - r * 0.74,
          x + r * 0.95,
          y - r * 0.28,
        ],
        '#fff7',
      );
      poly([x - r * 0.41, y - r * 0.28, x + r * 0.4, y - r * 0.28, x, y + r * 0.77], '#fff6');
    }
    function flower(x, y, r, i) {
      for (let j = 0; j < 6; j++)
        dot(
          x + 0.57 * r * Math.sin((j * Math.PI) / 3),
          y + 0.57 * r * Math.cos((j * Math.PI) / 3),
          r * 0.4,
          colors[i],
          paper,
          r * 0.05,
        );
      dot(x, y, r * 0.38, '#ffe780', '#d58342', r * 0.056);
    }
    function fish(x, y, r, danger = false, dir = 1) {
      local(x, y, r / 45, dir === 1 ? 0 : Math.PI, () => {
        const color = danger ? red : gold;
        poly([-26, 0, -49, -23, -49, 23], color, ink, 3);
        if (danger) poly([-12, -22, -1, -40, 8, -22, 16, -35, 24, -15], ink);
        dot(0, 0, 36, color, ink, 3, 26);
        dot(13, -4, 11, paper);
        dot(16, -4, 5, ink);
        dot(-12, 7, 12, '#fff9', null, 0, 6);
      });
    }
    function car(x, y, r, a = 0, color = red) {
      local(x, y, r / 48, a, () => {
        for (let k of [-1, 1]) for (let j of [-1, 1]) box(k * 23 - 11, j * 25 - 7, 22, 14, 5, ink);
        box(-44, -25, 88, 50, 16, color, ink, 3);
        box(-27, -20, 48, 40, 13, '#b4ebff', ink, 3);
        box(-17, -21, 21, 42, 4, color);
        for (let k of [-1, 1]) dot(33, k * 13, 6, '#ffe590');
      });
    }
    function target(x, y, r) {
      [red, paper, red, paper, gold].forEach((f, i) => dot(x, y, r * (1 - i * 0.19), f, i ? null : ink, 3));
    }
    function backdrop(kind, tone = 0) {
      const pairs = [
        ['#75d5ee', '#fff1cc'],
        ['#8cadf1', '#f9d3da'],
        ['#8edbcc', '#fff5be'],
        ['#9dacdf', '#f9cee6'],
        ['#ffb895', '#fff0b1'],
      ];
      const a = pairs[tone % pairs.length];
      let grad = c.createLinearGradient(0, 0, 0, 600);
      grad.addColorStop(0, a[0]);
      grad.addColorStop(1, a[1]);
      box(0, 0, 600, 600, 0, grad);
      if (kind === 'sky' || kind === 'sea') {
        dot(480, 100, 65, '#ffffff33');
        dot(480, 100, 48, '#ffeb9f');
        for (let [x, y] of [
          [66, 117],
          [388, 178],
          [190, 54],
          [586, 62],
        ]) {
          box(x - 73, y - 9, 146, 32, 16, '#fffaf3');
          dot(x - 13, y - 9, 30, '#fffaf3');
          dot(x + 23, y, 21, '#fffaf3');
        }
        for (let j = 0; j < 2; j++)
          for (let i = -1; i < 4; i++) {
            dot(
              i * 245 + 120 * j,
              580 + 100 * j,
              255,
              kind === 'sea' ? ['#4fadce', '#2896b3'][j] : ['#8dcdb0', '#58af93'][j],
              null,
              0,
              210 + i * 18,
            );
          }
        for (let i = 0; i < 32; i++) {
          let x = (i * 83) % 619,
            y = 480 + ((i * 37) % 130);
          dot(x, y, 9, '#ffffff52', null, 0, 4);
        }
      } else {
        for (let i = 0; i < 13; i++)
          for (let j = 0; j < 13; j++) dot(i * 50 + (j % 2) * 25, j * 50, 4, '#ffffff52');
      }
    }
    return {
      ink,
      paper,
      red,
      teal,
      blue,
      gold,
      lilac,
      colors,
      setContext,
      box,
      dot,
      poly,
      line,
      text,
      local,
      star,
      face,
      pet,
      token,
      tile,
      bar,
      arrows,
      flag,
      gem,
      flower,
      fish,
      car,
      target,
      backdrop,
    };
  })(),
);
