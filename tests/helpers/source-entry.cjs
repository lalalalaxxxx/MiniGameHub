'use strict';
// Exercise archived variants of shared engines in development. Discovery and
// offline tests always use the public manifest and the real bookmark URLs.
const retired = require('../../tools/retired-games.json');
module.exports = id => (Object.hasOwn(retired, id) ? 'archive/' : 'games/') + id + '/index.html';
