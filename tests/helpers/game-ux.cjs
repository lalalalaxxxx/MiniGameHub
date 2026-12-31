'use strict';
async function uxControl(page, selector) {
  const control = page.locator(selector);
  if (await control.evaluate(el => !!el.closest('#game-tools')) && !await page.locator('#game-tools').evaluate(el => el.open)) {
    await page.locator('#game-more').click({force:true});
  }
  return control;
}
module.exports = {uxControl};
