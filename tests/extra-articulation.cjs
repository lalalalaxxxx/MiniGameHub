'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {setup} = require('./helpers/extra-browser.cjs');

test('vehicle and character joints follow play time, with no animation state in saves', async t => {
  const h = await setup();
  try {
    for (const id of ['tankguard', 'bombergarden', 'fireice', 'boxtrail', 'buildracer']) {
      await h.page.goto(h.base + 'games/' + id + '/index.html');
      await h.page.waitForFunction(() => window.ExtraGame && window.Extra3D);
      const result = await h.page.evaluate(id => {
        const canvas = document.createElement('canvas');
        canvas.width = 720;
        canvas.height = 800;
        const c = canvas.getContext('2d');
        const g = ExtraGames[id], s = g.create(0, 37);
        const model = Extra3D.model, tire = Extra3D.Studio.prototype.tire;
        let joints;
        const drawImage = c.drawImage;
        c.drawImage = function(image, x, y, w, h) {
          if (image.width === 48 && image.height === 36 && w === 24 && h === 18) {
            const m = c.getTransform();
            joints.push({key: 'boot', x: m.e, y: m.f, angle: Math.atan2(m.b, m.a)});
          }
          return drawImage.apply(this, arguments);
        };
        // Record the actual component transforms at the point the models are drawn.
        Extra3D.model = (ctx, key, x, y, ...rest) => {
          if (ctx === c) {
            const m = c.getTransform(), p = m.transformPoint({x, y});
            joints.push({key, x: p.x, y: p.y, angle: Math.atan2(m.b, m.a)});
          }
          return model(ctx, key, x, y, ...rest);
        };
        Extra3D.Studio.prototype.tire = function(x, y, z, radius, width, spin) {
          if (this.resolution < 2) joints.push({key: 'tire', x, y, z, angle: spin});
          return tire.apply(this, arguments);
        };
        function draw(reduced = false) {
          joints = [];
          const before = JSON.stringify(s);
          g.draw(c, s, {dt: 0, time: s.t, reduced});
          if (JSON.stringify(s) !== before) throw Error(id + ' drawing modified the game state');
          return joints;
        }
        const advance = n => { for (let i = 0; i < n; i++) g.step(s, 1 / 120); };
        try {
          if (id === 'buildracer') {
            s.parts = g.blueprint(true);
            g.act(s, 'start');
            g.act(s, 'boost', {pressed: true});
          }
          const rest = draw();
          if (id !== 'buildracer') g.act(s, 'right', {pressed: true});
          advance(id === 'buildracer' ? 70 : 4);
          const first = draw(), paused = draw();
          advance(8);
          const second = draw();
          const simple = draw(true);
          const select = pose => pose.filter(p => /^(chassis|barrel|boot|shoe|mitt|tire)/.test(p.key));
          return [rest, first, paused, second, simple].map(select);
        } finally {
          Extra3D.model = model;
          Extra3D.Studio.prototype.tire = tire;
        }
      }, id);
      const [rest, first, paused, second, simple] = result;
      assert.deepEqual(first, paused, id + ' paused redraw must keep all joints in place');
      if (id === 'tankguard') {
        const hull = first.find(p => p.key.startsWith('chassis'));
        const turret = first.find(p => p.key.startsWith('barrel'));
        assert.ok(hull.angle > 0 && hull.angle < turret.angle);
        assert.ok(turret.angle < Math.PI / 2);
        assert.ok(second[0].angle > hull.angle);
        assert.ok(Math.abs(simple[0].angle - Math.PI / 2) < .001);
      } else if (id === 'buildracer') {
        assert.equal(first.length, 4);
        assert.notEqual(first[0].angle, second[0].angle);
        assert.ok(first.some((w, i) => Math.abs(rest[i].y - w.y) > .01));
      } else {
        const delta = pose => Math.max(...pose.map(p => p.angle)) - Math.min(...pose.map(p => p.angle));
        assert.notEqual(delta(first), delta(second), id + ' opposite feet must have independent motion');
        assert.ok(Math.abs(delta(simple)) < .001);
      }
      t.diagnostic(id + ' checked individual transforms on two successive simulation frames');
    }
  } finally {
    await h.close();
  }
});
