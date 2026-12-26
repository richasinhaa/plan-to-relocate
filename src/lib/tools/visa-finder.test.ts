import { describe, expect, it } from "vitest";
import { checkRoutes, cleanVisaAnswers, VISA_COUNTRIES } from "./visa-finder";

const ids = (c: ReturnType<typeof checkRoutes>, fit: string) => c.filter((x) => x.fit === fit).map((x) => x.route.id);

describe("visa finder", () => {
  it("has official links for every route", () => {
    for (const c of Object.values(VISA_COUNTRIES)) for (const r of c.routes) expect(r.url).toMatch(/^https:\/\//);
  });
  it("puts Skilled Worker first for a UK job offer and rules out Youth Mobility for Indian citizens", () => {
    const r = checkRoutes({ country: "united-kingdom", situation: "offer", degree: "bachelor", age: "30", citizen: "india" });
    expect(ids(r, "best")).toContain("uk-skilled-worker");
    expect(ids(r, "no")).toContain("uk-youth-mobility");
  });
  it("offers Express Entry to Canada job seekers without an offer", () => {
    const r = checkRoutes({ country: "canada", situation: "search", degree: "bachelor", age: "35", citizen: "india" });
    expect(ids(r, "best")).toContain("ca-express-entry");
    expect(ids(r, "best")).not.toContain("ca-employer-work-permit");
  });
  it("finds Portugal's digital nomad visa for remote workers", () => {
    const r = checkRoutes({ country: "portugal", situation: "remote", degree: "none", age: "35", citizen: "us" });
    expect(ids(r, "best")).toEqual(["pt-d8-remote-work"]);
  });
  it("applies age limits", () => {
    const r = checkRoutes({ country: "australia", situation: "search", degree: "bachelor", age: "99", citizen: "india" });
    expect(ids(r, "no")).toContain("au-skilled-independent-189");
  });
  it("lets EU citizens use free movement in Germany", () => {
    const r = checkRoutes({ country: "germany", situation: "offer", degree: "bachelor", age: "35", citizen: "eu" });
    expect(r[0].route.id).toBe("de-eu-free-movement");
  });
  it("rejects bad answers", () => {
    expect(cleanVisaAnswers({ country: "mars", situation: "offer", degree: "none", age: "30", citizen: "india" })).toBeNull();
  });
});
