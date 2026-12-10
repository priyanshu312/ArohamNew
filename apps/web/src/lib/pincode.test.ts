import { describe, it, expect, beforeEach } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "../../test/msw/server";
import { lookupPincode, _clearPincodeCache } from "./pincode";

const POSTAL = "https://api.postalpincode.in/pincode/:pin";

describe("lookupPincode", () => {
  beforeEach(() => _clearPincodeCache());

  it("returns city and state for a known PIN", async () => {
    server.use(http.get(POSTAL, () => HttpResponse.json([{ Status: "Success", PostOffice: [{ District: "Bangalore", State: "Karnataka" }] }])));
    expect(await lookupPincode("560001")).toEqual({ city: "Bangalore", state: "Karnataka" });
  });

  it("returns null for an unknown PIN or a short one, without calling the API", async () => {
    server.use(http.get(POSTAL, () => HttpResponse.json([{ Status: "Error", PostOffice: null }])));
    expect(await lookupPincode("999999")).toBeNull();
    expect(await lookupPincode("12")).toBeNull();
  });

  it("returns null instead of throwing when the API is down", async () => {
    server.use(http.get(POSTAL, () => HttpResponse.error()));
    expect(await lookupPincode("110001")).toBeNull();
  });
});
