'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const catalog = require('../../tools/fair-catalog.json');
const source = ['core', 'art', ...catalog.map((g) => g.key)]
  .map((name) => fs.readFileSync(path.join(__dirname, '../../assets/js/fair', name + '.js'), 'utf8'))
  .join('\n');
module.exports = vm.runInNewContext(source + '\nArcade');
