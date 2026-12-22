// ojcp-occ-validator — VERSION 0.2.0
// 0.2.0 (2026-12-22): an ESCO mandate is evaluated in the release it names (taxonomy_release, RFC §6), not one derived from nbf;
//   a missing or unknown release is rejected; v1 mandates read only the first entry of the array (§6.1); at most two code sets
//   per posting (§3.4); the ISCO-08 assignment may come from any release of the major version (§3.3).
// 0.1.0 (2026-12-19): first version. Unofficial reference checks for OJCP RFC 0016 draft 4 (ESCO and ISCO-08 code sets):
//   validatePosting (schema §7 + rules §3 the schema can't express), coveredByMandate (§4.3, §6), matchesFilter (§4.4, §5).
//   The library ships no taxonomy data: the caller passes the hierarchy it holds (see README, "Hierarchy object").
'use strict';
const Ajv2020 = require('ajv/dist/2020');
const SCHEMA = require('../schemas/occupational-category.json');
const { ONET, ESCO, ISCO, KNOWN, bareCodeSet } = require('./codesets');

const VERSION = '0.2.0';
const ajv = new Ajv2020({ allErrors: true, strict: true });
ajv.addFormat('uri', true); // annotation only: identifiers are opaque strings
const schemaCheck = ajv.compile(SCHEMA);

function entries(posting) {
  const oc = posting && posting.occupationalCategory;
  return Array.isArray(oc) ? oc : [];
}
// RFC 0016 §3.1 / §4.1: the first entry whose inCodeSet equals the code set exactly.
function primaryEntry(posting, codeSet) {
  return entries(posting).find((e) => e && e.inCodeSet === codeSet) || null;
}

// ---- hierarchy helpers (data supplied by the caller) ----
function escoLatest(hierarchy) {
  const rel = ((hierarchy && hierarchy.esco && hierarchy.esco.releases) || []).slice().sort((a, b) => String(a.published).localeCompare(String(b.published)));
  return rel.length ? rel[rel.length - 1] : null;
}
function escoNamed(hierarchy, name) {
  const rel = (hierarchy && hierarchy.esco && hierarchy.esco.releases) || [];
  return (typeof name === 'string' && rel.find((r) => r.release === name)) || null;
}
function escoUnder(release, code, scope) {
  if (!release) return false;
  const seen = new Set();
  let c = code;
  while (c && !seen.has(c)) {
    if (c === scope) return true;
    seen.add(c);
    c = (release.broader || {})[c];
  }
  return false;
}
function iscoUnder(code, scope) { return typeof code === 'string' && typeof scope === 'string' && /^\d{4}$/.test(code) && /^\d{1,4}$/.test(scope) && code.startsWith(scope); }
function socUnder(hierarchy, code, scope) {
  const parents = (hierarchy && hierarchy.onet && hierarchy.onet.parents) || {};
  const seen = new Set();
  let c = code;
  while (c && !seen.has(c)) {
    if (c === scope) return true;
    seen.add(c);
    c = parents[c];
  }
  return false;
}
function isResidual(hierarchy, codeSet, code) {
  const r = (hierarchy && hierarchy.residual && hierarchy.residual[codeSet]) || [];
  return r.indexOf(code) !== -1;
}

// ---- 1. posting validation ----
function validatePosting(posting, opts) {
  const errors = [];
  const oc = posting && posting.occupationalCategory;
  if (oc === undefined) return { ok: true, errors, note: 'absent: unclassified' };
  if (!schemaCheck(oc)) {
    for (const e of schemaCheck.errors) errors.push({ rule: 'schema §7', at: e.instancePath || '/', message: e.message });
    return { ok: false, errors };
  }
  if (typeof oc === 'string') return { ok: true, errors, note: 'string form: display only, never a classification' };
  // §3.4: within one code set, each codeValue appears once (name may differ, so uniqueItems doesn't catch it).
  const seen = {};
  oc.forEach((e, i) => {
    const k = e.inCodeSet + '\u0001' + e.codeValue;
    if (seen[k] != null) errors.push({ rule: '§3.4', at: '/' + i, message: 'codeValue repeated in one code set (also entry ' + seen[k] + ')' });
    else seen[k] = i;
  });
  // §3.4: at most two of the code sets defined for OJCP.
  if (KNOWN.filter((k) => primaryEntry(posting, k)).length > 2) errors.push({ rule: '§3.4', at: '/', message: 'entries in more than two code sets' });
  // §3.3 / §3.1: with an ESCO and an ISCO-08 entry, the primary ISCO-08 entry must be the unit group ESCO assigns to the primary ESCO occupation.
  const h = opts && opts.hierarchy;
  const pE = primaryEntry(posting, ESCO), pI = primaryEntry(posting, ISCO);
  if (pE && pI) {
    const assigned = ((h && h.esco && h.esco.releases) || []).map((r) => (r.isco || {})[pE.codeValue]).filter(Boolean);
    if (!assigned.length) errors.push({ rule: '§3.3', at: '/', message: 'cannot check: hierarchy has no ISCO-08 assignment for the primary ESCO occupation', level: 'warning' });
    else if (assigned.indexOf(pI.codeValue) === -1) errors.push({ rule: '§3.1/§3.3', at: '/', message: 'primary ISCO-08 entry ' + pI.codeValue + ' is not the unit group ESCO assigns (' + assigned.join(', ') + ')' });
  }
  return { ok: errors.filter((e) => e.level !== 'warning').length === 0, errors };
}

// ---- 2. standing-mandate scope (RFC 0008 as amended by RFC 0016 §6) ----
// mandate: { version: 'v1' | 'v2' (default), taxonomy, taxonomy_release (ESCO only), job_families: [codes] }. No crosswalk is ever consulted (§4.3).
function coveredByMandate(posting, mandate, hierarchy) {
  if (!mandate || KNOWN.indexOf(mandate.taxonomy) === -1) return { covered: false, reason: 'taxonomy not supported' };
  const release = mandate.taxonomy === ESCO ? escoNamed(hierarchy, mandate.taxonomy_release) : null;
  if (mandate.taxonomy === ESCO && !release) return { covered: false, rejected: true, reason: 'taxonomy_release missing or not held' };
  if (mandate.taxonomy !== ESCO && mandate.taxonomy_release !== undefined) return { covered: false, rejected: true, reason: 'taxonomy_release is defined for ESCO only' };
  const v1 = mandate.version === 'v1';
  if (v1 && mandate.taxonomy !== ONET) return { covered: false, rejected: true, reason: 'v1 is O*NET-SOC only' };
  const first = entries(posting)[0];
  const p = v1 ? (first && first.inCodeSet === ONET ? first : null) : primaryEntry(posting, mandate.taxonomy);
  if (!p) return { covered: false, reason: 'no entry in the scope code set: unclassified for this mandate' };
  const v = validatePosting(posting, { hierarchy });
  if (!v.ok) return { covered: false, reason: 'posting invalid', errors: v.errors };
  for (const f of mandate.job_families || []) {
    if (p.codeValue === f) return { covered: true, via: f };
    if (isResidual(hierarchy, mandate.taxonomy, p.codeValue)) continue; // residual codes match only when disclosed exactly
    if (mandate.taxonomy === ESCO && escoUnder(release, p.codeValue, f)) return { covered: true, via: f };
    if (mandate.taxonomy === ISCO && iscoUnder(p.codeValue, f)) return { covered: true, via: f };
    if (mandate.taxonomy === ONET && socUnder(hierarchy, p.codeValue, f)) return { covered: true, via: f };
  }
  return { covered: false, reason: 'primary entry not equal to or beneath a disclosed code' };
}

// ---- 3. search_jobs filter (§5): discovery only, never scope ----
function normFilterValue(v) {
  if (v && typeof v === 'object') return KNOWN.indexOf(v.inCodeSet) === -1 ? null : { value: String(v.value), set: v.inCodeSet, qualified: true };
  const set = bareCodeSet(v);
  return set ? { value: v, set, qualified: false } : null;
}
function matchesFilter(posting, values, hierarchy) {
  const vals = (values || []).map(normFilterValue).filter(Boolean);
  if (!vals.length) return { returned: true, note: 'no supported value: filter ignored' };
  const rel = escoLatest(hierarchy);
  for (const fv of vals) {
    for (const e of entries(posting)) {
      if (fv.set === ESCO && e.inCodeSet === ESCO && escoUnder(rel, e.codeValue, fv.value)) return { returned: true, via: fv };
      if (fv.set === ISCO && e.inCodeSet === ISCO && iscoUnder(e.codeValue, fv.value)) return { returned: true, via: fv };
      if (fv.set === ISCO && !fv.qualified && e.inCodeSet === ESCO && rel && rel.isco && iscoUnder(rel.isco[e.codeValue], fv.value)) return { returned: true, via: fv, discovery_only: true };
      if (fv.set === ONET && e.inCodeSet === ONET && socUnder(hierarchy, e.codeValue, fv.value)) return { returned: true, via: fv };
    }
  }
  return { returned: false };
}

module.exports = { VERSION, validatePosting, coveredByMandate, matchesFilter, primaryEntry };
// ojcp-occ-validator — VERSION 0.2.0 END
