// ojcp-occ-validator tests — VERSION 0.2.0. Run: node --test test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validatePosting, coveredByMandate, matchesFilter } = require('../lib');
const H = require('../fixtures/hierarchy.fictional.json');
const { cases } = require('../fixtures/cases.json');
for (const c of cases) {
  test(c.id + ' ' + c.title + ' (' + c.rfc + ')', () => {
    if (c.kind === 'posting') assert.equal(validatePosting(c.posting, { hierarchy: H }).ok, c.expect.ok);
    if (c.kind === 'mandate' || c.kind === 'filter_and_mandate') assert.equal(coveredByMandate(c.posting, c.mandate, H).covered, c.expect.covered);
    if (c.expect.rejected) assert.equal(coveredByMandate(c.posting, c.mandate, H).rejected, true);
    if (c.kind === 'filter' || c.kind === 'filter_and_mandate') assert.equal(matchesFilter(c.posting, c.filter, H).returned, c.expect.returned);
  });
}
// ojcp-occ-validator tests — VERSION 0.2.0 END
