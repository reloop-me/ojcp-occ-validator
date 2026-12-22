#!/usr/bin/env node
// ojcp-occ-validator CLI — VERSION 0.2.0. Usage: node bin/validate.js <posting.json> [hierarchy.json]
'use strict';
const fs = require('fs');
const { validatePosting } = require('../lib');
const [, , postingPath, hPath] = process.argv;
if (!postingPath) { console.error('usage: node bin/validate.js <posting.json> [hierarchy.json]'); process.exit(2); }
const posting = JSON.parse(fs.readFileSync(postingPath, 'utf8'));
const hierarchy = hPath ? JSON.parse(fs.readFileSync(hPath, 'utf8')) : null;
const r = validatePosting(posting, { hierarchy });
console.log(JSON.stringify(r, null, 2));
process.exit(r.ok ? 0 : 1);
// ojcp-occ-validator CLI — VERSION 0.2.0 END
