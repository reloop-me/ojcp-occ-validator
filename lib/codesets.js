// ojcp-occ-validator — VERSION 0.2.0
'use strict';
const ONET = 'https://www.onetcenter.org/taxonomy/2019/list.html';
const ESCO = 'https://esco.ec.europa.eu/en/about-esco/escopedia/escopedia/esco-v12';
const ISCO = 'https://isco.ilo.org/en/isco-08';
const KNOWN = [ONET, ESCO, ISCO];
const ESCO_URI_RE = /^http:\/\/data\.europa\.eu\/esco\/occupation\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ISCO_RE = /^\d{1,4}$/;
const SOC_RE = /^\d{2}-\d{4}(\.\d{2})?$/;
// Bare filter value -> code set, by form (RFC 0016 §5, "Telling bare values apart").
function bareCodeSet(v) {
  if (typeof v !== 'string') return null;
  if (ESCO_URI_RE.test(v)) return ESCO;
  if (ISCO_RE.test(v)) return ISCO;
  if (SOC_RE.test(v)) return ONET;
  return null;
}
module.exports = { ONET, ESCO, ISCO, KNOWN, ESCO_URI_RE, bareCodeSet };
// ojcp-occ-validator — VERSION 0.2.0 END
