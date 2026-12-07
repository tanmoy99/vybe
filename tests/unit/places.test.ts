import { describe, expect, it } from "vitest";
import { avatarSchema, DEFAULT_AVATAR, parseAvatar } from "@/lib/avatar";
import { mapsEmbedUrl, mapsOpenUrl, parsePlaceInput } from "@/lib/places";

describe("parsePlaceInput", () => {
  it("treats plain text as a place to search", () => {
    expect(parsePlaceInput("  Bald Hill Lookout ")).toEqual({ name: "Bald Hill Lookout" });
    expect(parsePlaceInput("   ")).toBeNull();
  });

  it("reads the place name and precise pin from a full Google Maps link", () => {
    const p = parsePlaceInput(
      "https://www.google.com/maps/place/Bald+Hill+Lookout/@-34.2276,150.9799,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-34.2266123!4d150.9827456",
    );
    expect(p).toMatchObject({ name: "Bald Hill Lookout", lat: -34.22661, lng: 150.98275 });
  });

  it("keeps short share links as links, with any label typed before them", () => {
    expect(parsePlaceInput("Meet here https://maps.app.goo.gl/AbC123xyz")).toEqual({
      name: "Meet here",
      url: "https://maps.app.goo.gl/AbC123xyz",
      lat: undefined,
      lng: undefined,
    });
  });

  it("accepts typed coordinates as a dropped pin", () => {
    expect(parsePlaceInput("-33.8568, 151.2153")).toEqual({ name: "Dropped pin", lat: -33.8568, lng: 151.2153 });
  });

  it("refuses links that aren't Google Maps", () => {
    expect(parsePlaceInput("https://evil.example.com/maps/place/Free+Prize")).toBeNull();
    expect(parsePlaceInput("https://www.google.com.evil.io/maps")).toBeNull();
    expect(parsePlaceInput("https://www.google.com.de/maps/place/Fake")).toBeNull();
    expect(parsePlaceInput("https://www.google.com.au/maps/place/Kiama+Blowhole")).toMatchObject({ name: "Kiama Blowhole" });
  });

  it("builds open and preview links", () => {
    expect(mapsOpenUrl({ name: "Cronulla Beach" })).toBe("https://www.google.com/maps/search/?api=1&query=Cronulla%20Beach");
    expect(mapsOpenUrl({ name: "Pin", lat: -34.1, lng: 151.1 })).toContain("query=-34.1%2C151.1");
    expect(mapsOpenUrl({ name: "Meet here", url: "https://maps.app.goo.gl/x" })).toBe("https://maps.app.goo.gl/x");
    expect(mapsEmbedUrl({ name: "Shared place", url: "https://maps.app.goo.gl/x" })).toBeNull();
    expect(mapsEmbedUrl({ name: "Cronulla" })).toContain("output=embed");
  });
});

describe("parseAvatar", () => {
  it("returns null for nothing and fills unknown parts with defaults", () => {
    expect(parseAvatar(null)).toBeNull();
    expect(parseAvatar({ hair: "curly", skin: 99, glasses: "monocle" })).toEqual({ ...DEFAULT_AVATAR, hair: "curly" });
  });

  it("round-trips a valid recipe", () => {
    const a = { ...DEFAULT_AVATAR, headwear: "hijab" as const, skin: 5 };
    expect(avatarSchema.parse(a)).toEqual(a);
    expect(parseAvatar(a)).toEqual(a);
  });
});
