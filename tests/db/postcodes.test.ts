import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, type Db } from "./harness";

let db: Db;

const square = (x0: number, y0: number, x1: number, y1: number) => ({
  type: "Polygon",
  coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]],
});

beforeAll(async () => {
  db = await createDb();
  // Two side-by-side fictional suburbs, each 0.1° wide.
  for (const [id, name, x0] of [[901, "West Testvale", 151.0], [902, "East Testvale", 151.1]] as const) {
    await db.query(
      `insert into public.suburbs (id, sal_code, name, state, boundary, centroid) values ($1, $2, $3, 'NSW',
         extensions.st_geomfromgeojson($4)::extensions.geography,
         extensions.st_pointonsurface(extensions.st_geomfromgeojson($4))::extensions.geography)`,
      [id, `T${id}`, name, JSON.stringify({ ...square(x0, -34, x0 + 0.1, -33.9), crs: { type: "name", properties: { name: "EPSG:4326" } } })],
    );
  }
});

const postcodes = async (id: number) =>
  (await db.query<{ postcodes: string[] }>("select postcodes from public.suburbs where id = $1", [id])).rows[0].postcodes;

describe("suburb postcodes", () => {
  it("assigns postcodes by centroid or major overlap, not slivers", async () => {
    await db.query("select public.import_postcodes($1)", [
      JSON.stringify([
        // Covers all of West and a 10% sliver of East: West only.
        { properties: { poa_code_2021: "2191" }, geometry: square(150.95, -34.05, 151.11, -33.85) },
        // Covers the east half of East (including its centroid): East only.
        { properties: { poa_code_2021: "2192" }, geometry: square(151.15, -34.05, 151.25, -33.85) },
        // Covers 40% of West without its centroid: still counted.
        { properties: { poa_code_2021: "2193" }, geometry: square(150.95, -34.05, 151.04, -33.85) },
        { properties: { poa_code_2021: "bad!" }, geometry: square(150, -35, 152, -33) },
      ]),
    ]);
    expect(await postcodes(901)).toEqual(["2191", "2193"]);
    expect(await postcodes(902)).toEqual(["2192"]);
  });

  it("is idempotent", async () => {
    await db.query("select public.import_postcodes($1)", [
      JSON.stringify([{ properties: { poa_code_2021: "2191" }, geometry: square(150.95, -34.05, 151.11, -33.85) }]),
    ]);
    expect(await postcodes(901)).toEqual(["2191", "2193"]);
  });

  it("members can't run the import", async () => {
    const { rows } = await db.query<{ id: string }>("select gen_random_uuid() id");
    await expect(as(db, "authenticated", rows[0].id, (tx) => tx.query("select public.import_postcodes('[]')"))).rejects.toThrow(/permission denied/);
  });
});
