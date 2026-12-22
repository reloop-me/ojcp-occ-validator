<!-- ojcp-occ-validator README — VERSION 0.2.0 (22 Dec 2026) · 0.2.0: ESCO mandates evaluated in the release they name (taxonomy_release), v1 and v2 mandates, at most two code sets per posting; 16 RFC cases. 0.1.1: removed a note about the JSON Schema version; OJCP schemas already declare 2020-12. No code change. 0.1.0 (19 Dec 2026): first version. -->
# OJCP occupation code validator (unofficial)

Conformance checks for **OJCP RFC 0016, draft 4** (ESCO and ISCO-08 occupation code sets). It turns the RFC's rules into tests, so a provider can check its postings, its standing-mandate scope checks and its `search_jobs` filters before the RFC is adopted.

Unofficial: not published by ojcp-org, and RFC 0016 is a proposal. If the maintainers want it, it can move under ojcp-org.

## What it checks

1. **Postings** (`validatePosting`): the `occupationalCategory` schema from §7, plus what the schema can't express: each `codeValue` once per code set and at most two code sets (§3.4), and the primary ISCO-08 entry equal to the unit group ESCO assigns to the primary ESCO occupation (§3.1, §3.3).
2. **Standing-mandate scopes** (`coveredByMandate`): RFC 0008 as amended by §6. Only the primary entry in the scope's own code set counts, by that code set's own hierarchy; the ESCO hierarchy is the release the mandate names in `taxonomy_release`, and a mandate that names none, or one you don't hold, is rejected; residual codes match only when disclosed exactly; no crosswalk is ever used (§4.3).
3. **Filters** (`matchesFilter`): §5. A bare ISCO-08 value also returns ESCO-only postings through ESCO's own assignment; a code-set-qualified value never crosses code sets. A filter match is discovery, never scope (§4.4).

## Conformance fixtures

`fixtures/cases.json` holds the 16 cases listed under "Affected areas" in the RFC, split into single-outcome checks where a case has two outcomes, plus a few added cases (marked "added"). 29 checks in all. Run them with:

```
npm install
npm test
```

## Hierarchy object

The library ships no taxonomy data. The caller passes the hierarchy it holds:

```json
{
  "esco": { "releases": [ { "release": "v1.2.1", "published": "2025-12-10",
                            "broader": { "<narrower URI>": "<broader URI>" },
                            "isco": { "<occupation URI>": "2221" } } ] },
  "onet": { "parents": { "29-1141.00": "29-1141" } },
  "residual": { "https://isco.ilo.org/en/isco-08": ["2619"] }
}
```

ISCO-08 groups nest by digits, so they need no table. The fixtures use `fixtures/hierarchy.fictional.json`: invented URIs and relations, not ESCO data.

## Licence and attribution

Apache-2.0. This repository contains no ESCO, ISCO-08 or O\*NET data. Using it with real data: "This service uses the ESCO classification of the European Commission." ISCO-08 © International Labour Organization. O\*NET® is a trademark of USDOL/ETA.

<!-- ojcp-occ-validator README — VERSION 0.2.0 END -->
