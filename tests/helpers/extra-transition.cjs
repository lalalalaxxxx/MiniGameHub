'use strict';
const assert = require('node:assert/strict');

// Tests that reload a completed round deliberately exercise the interrupted
// path. Other tests let the actual scheduler enter the next playable board.
async function pauseAfterWin(page) {
  await page.evaluate(() => {
    const queue = GameUX.queueNext;
    GameUX.queueNext = options => {
      queue(options);
      GameUX.cancelNext();
    };
  });
}

async function watchAdvance(page) {
  await page.evaluate(() => {
    const queue = GameUX.queueNext;
    const overlay = document.querySelector('#overlay');
    window.roundResult = { flashed: false };
    new MutationObserver(records => {
      // A change from hidden to visible counts even when reverted in one task.
      if (!overlay.hidden || records.some(r => r.oldValue === null)) roundResult.flashed = true;
    }).observe(overlay, { attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });
    GameUX.queueNext = options => {
      roundResult.winner = (window.ExtraGame || window.FairGame).snapshot();
      queue(options);
    };
  });
}

async function advanced(page, level = 1) {
  await page.waitForFunction(level => ExtraGame.snapshot().level === level, level, {timeout:25000});
  const report = await page.evaluate(() => ({
    ...roundResult, paused: ExtraGame.paused(), next: ExtraGame.snapshot(), pending: GameUX.transitioning(),
  }));
  assert.equal(report.winner.phase, 'won');
  assert.equal(report.winner.level, level - 1);
  assert.equal(report.next.phase, 'playing');
  assert.equal(report.paused, false);
  assert.equal(report.pending, false);
  assert.equal(report.flashed, false, 'neither a result nor a start dialog flashes between rounds');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  return report.winner;
}

module.exports = { pauseAfterWin, watchAdvance, advanced };
