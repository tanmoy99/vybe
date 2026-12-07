#!/usr/bin/env node
/**
 * Adds postcodes to the imported NSW suburbs so members can search "2191" as well as "Belfield".
 * Run after import-suburbs.mjs. Re-runnable (postcodes are only ever added once per suburb).
 *
 * Source: Australian Bureau of Statistics, ASGS Edition 3 (2021) Postal Areas (POA),
 * © Commonwealth of Australia, licensed CC BY 4.0. Served by geo.abs.gov.au.
 * POAs approximate Australia Post postcodes; a suburb that spans two postal areas gets both.
 *
 * Usage: SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/import-postcodes.mjs
 * The secret key is only needed for this admin task and must never be committed.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

const POA = "https://geo.abs.gov.au/arcgis/rest/services/ASGS2021/POA/MapServer/0/query";
const WHERE = "poa_code_2021 >= '2000' and poa_code_2021 <= '2999'"; // NSW (and ACT-adjacent) postcodes
const PAGE = 50; // Postal areas are large polygons; small pages keep each request well under limits.

async function getJson(href) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(href);
    if (res.ok) return res.json();
    console.warn(`  ${res.status} from ABS, retrying (${attempt})`);
    await new Promise((r) => setTimeout(r, attempt * 2000));
  }
  throw new Error(`ABS request failed: ${href}`);
}

const count = (await getJson(`${POA}?${new URLSearchParams({ where: WHERE, returnCountOnly: "true", f: "json" })}`)).count;
console.log(`${count} postal areas`);
let assigned = 0;
for (let offset = 0; offset < count; offset += PAGE) {
  const q = new URLSearchParams({
    where: WHERE,
    outFields: "poa_code_2021",
    returnGeometry: "true",
    maxAllowableOffset: "0.0003",
    geometryPrecision: "5",
    outSR: "4326",
    orderByFields: "objectid",
    resultOffset: String(offset),
    resultRecordCount: String(PAGE),
    f: "geojson",
  });
  const page = await getJson(`${POA}?${q}`);
  const { data, error } = await supabase.rpc("import_postcodes", { features: page.features });
  if (error) throw new Error(`import_postcodes failed at offset ${offset}: ${error.message}`);
  assigned += data;
  console.log(`  ${Math.min(offset + PAGE, count)}/${count} postal areas, ${assigned} suburb links`);
}
console.log("Done.");
