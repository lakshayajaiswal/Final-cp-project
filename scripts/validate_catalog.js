/**
 * GramKalyan — Static Catalog Integrity Validator (TASK-4.5)
 * Validates data/schemes.json, data/centers.json, and data/helplines.json
 * prior to Cloudflare Pages deployment. Fails build if any invalid URL,
 * missing Kannada/English field, or malformed entry is detected.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function fail(msg) {
  console.error(`❌ CATALOG VALIDATION FAILED: ${msg}`);
  process.exit(1);
}

// 1. Validate schemes.json
const schemesPath = path.join(ROOT, 'data', 'schemes.json');
const schemes = JSON.parse(fs.readFileSync(schemesPath, 'utf8'));
if (!Array.isArray(schemes) || schemes.length < 10) {
  fail('data/schemes.json must contain at least 10 scheme records.');
}

const slugs = new Set();
for (const s of schemes) {
  if (!s.slug || slugs.has(s.slug)) fail(`Duplicate or missing slug: ${s.slug}`);
  slugs.add(s.slug);

  if (!s.title?.en || !s.title?.kn) fail(`Missing bilingual title for ${s.slug}`);
  if (!s.summary?.en || !s.summary?.kn) fail(`Missing bilingual summary for ${s.slug}`);
  if (!s.benefits?.description_en || !s.benefits?.description_kn) fail(`Missing bilingual benefit description for ${s.slug}`);
  if (!s.department?.code || !s.department?.name_en || !s.department?.name_kn) fail(`Missing department metadata for ${s.slug}`);

  const portal = s.application_process?.official_portal_url || s.department?.official_portal;
  if (portal && !/^https:\/\//i.test(portal)) {
    fail(`Insecure or invalid portal URL on ${s.slug}: ${portal}`);
  }
}

// 2. Validate centers.json
const centersPath = path.join(ROOT, 'data', 'centers.json');
const centers = JSON.parse(fs.readFileSync(centersPath, 'utf8'));
if (!Array.isArray(centers) || centers.length < 100) {
  fail('data/centers.json must contain at least 100 verified centers.');
}

for (const c of centers) {
  if (!c.id || !c.district_id || !c.name_en || !c.name_kn || !c.contact_phone) {
    fail(`Incomplete center entry: ${JSON.stringify(c)}`);
  }
}

// 3. Validate helplines.json
const helplinesPath = path.join(ROOT, 'data', 'helplines.json');
const helplines = JSON.parse(fs.readFileSync(helplinesPath, 'utf8'));
if (!Array.isArray(helplines) || helplines.length < 8) {
  fail('data/helplines.json must contain at least 8 verified helplines.');
}

for (const h of helplines) {
  if (!h.number || !h.official_source || !h.verification_date || h.status !== 'verified') {
    fail(`Unverified or incomplete helpline entry: ${h.id || h.number}`);
  }
}

console.log(`✓ Catalog validated successfully: ${schemes.length} schemes, ${centers.length} centers, ${helplines.length} helplines.`);
