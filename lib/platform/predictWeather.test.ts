import assert from "node:assert/strict";
import test from "node:test";
import { weatherShift, weatherShots, weatherStats, weatherSwing } from "./predictWeather";
import { parseRoundConditions } from "./weather/providers/nws";

test("weather shots: wind, rain and cold add up; calm adds nothing (owner 2026-12-17)", () => {
  assert.equal(weatherShots(null), 0);
  assert.equal(weatherShots({ windMph: 8, rainChance: 20, tempF: 70 }), 0, "calm");
  assert.equal(weatherShots({ windMph: 20, rainChance: 0, tempF: 70 }), 2, "+1 per 5 mph over 10");
  assert.equal(weatherShots({ windMph: 45, rainChance: 0, tempF: 70 }), 4, "wind tops out at +4");
  assert.equal(weatherShots({ windMph: 0, rainChance: 60, tempF: 70 }), 1.5);
  assert.equal(weatherShots({ windMph: 0, rainChance: 0, tempF: 45 }), 1);
  assert.equal(weatherShots({ windMph: 0, rainChance: 0, tempF: 35 }), 2);
  const storm = { windMph: 20, rainChance: 80, tempF: 45 };
  assert.ok(weatherShift(storm, 20) > weatherShift(storm, 2), "higher handicaps lose more");
  assert.ok(weatherSwing(storm) > 1 && weatherStats(storm).hit < 1 && weatherStats(storm).threePutt > 1);
});

test("a round date's golf hours come out of the hourly forecast", () => {
  const hour = (t: string, wind: string, temp: number, rain: number) => ({ startTime: t, windSpeed: wind, temperature: temp, temperatureUnit: "F", probabilityOfPrecipitation: { value: rain } });
  const json = { properties: { periods: [
    hour("2027-03-01T06:00:00-05:00", "30 mph", 20, 90), // too early
    hour("2027-03-01T09:00:00-05:00", "10 mph", 48, 10),
    hour("2027-03-01T13:00:00-05:00", "15 to 20 mph", 55, 70),
    hour("2027-03-02T10:00:00-05:00", "5 mph", 70, 0),
  ] } };
  assert.deepEqual(parseRoundConditions(json, "2027-03-01"), { windMph: 15, rainChance: 70, tempF: 48 });
  assert.equal(parseRoundConditions(json, "2027-03-09"), null, "past the forecast");
});

test("a windy forecast raises that round's scores only", async () => {
  const { buildPlayerModel, simulateTrip } = await import("./predictModel");
  const par = Array.from({ length: 18 }, () => 4);
  const model = buildPlayerModel("a", "a", [], 10);
  const calm = { par, rating: null, slope: null }, windy = { ...calm, weather: { windMph: 30, rainChance: 80, tempF: 45 } };
  const sim = simulateTrip([model], [calm, windy], 2000, 4);
  const avg = (r: number) => sim.results.reduce((a, s) => a + s[0][r].total, 0) / sim.sims;
  assert.ok(avg(1) > avg(0) + 4, `windy ${avg(1).toFixed(1)} vs calm ${avg(0).toFixed(1)}`);
});
