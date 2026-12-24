/*
  AnsDamp — the humidity maths behind anscalc.com/damp/.

  This is the website's copy of the Ans Damp engine. The app's specification
  (DAMP-SPEC.md in the AnsDamp repository, 17 December 2026) is the source of
  truth, and its reference implementation (Tools/damp_reference.py) prints the
  fourteen test vectors that both the app and this file must reproduce —
  tests/damp.test.js pins them. The free checker and the app therefore give
  the same answer to the same reading, digit for digit. Change a rule here
  only by changing the spec first.

  No external requests and no dependencies: the same file loads in the
  browser (global AnsDamp) and in Node for the headless tests.

      node tests/damp.test.js

  Saturation vapour pressure is Bolton's (1980) Magnus form over liquid
  water, used at every temperature because sensors and weather services
  report humidity relative to water below 0 °C as well:

      es(T) = 6.112 · exp(17.67 T / (T + 243.5))      hPa, T in °C

  Every decision is made on the numbers the screen shows. Values are rounded
  half away from zero to their display precision first — temperatures and
  absolute humidity to a tenth, humidity to a whole percent — and every
  threshold compares those integers. A verdict can never contradict the
  figures printed beside it, and no decision depends on floating point.
*/
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();          // Node (tests)
  } else {
    root.AnsDamp = factory();            // browser (pages)
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---- constants (DAMP-SPEC.md §2, §3, §5, §6) ----------------------------

  var SVP_A_HPA = 6.112;
  var SVP_B = 17.67;
  var SVP_C_DEG = 243.5;
  var AH_FACTOR = 216.7;          // g/m³ from hPa and kelvin: 100 × 1000 ÷ 461.5
  var KELVIN = 273.15;

  var MIN_TEMPERATURE = -40;
  var MAX_TEMPERATURE = 60;

  var WATCH_FROM = 70;            // displayed surface humidity, %
  var HIGH_FROM = 80;             // BS EN ISO 13788's mould criterion
  var CONDENSATION_FROM = 100;

  var DRYING_THRESHOLD_TENTHS = 10;   // 1.0 g/m³: the owner's DRYING_THRESHOLD
  var DAMP_AIR_FROM = 60;             // a room at or above this needs drying
  // Below this outdoor temperature an "open" verdict adds the open-wide,
  // not-on-the-latch line: roughly the heating season (DAMP-SPEC.md §7).
  var SHORT_AND_WIDE_BELOW_TENTHS = 100;   // 10.0°C

  // The coldest wall, as a temperature factor f (fRsi). 0.75 is the UK
  // design minimum at junctions and corners (BRE IP1/06).
  var WALL_PRESETS = [
    { id: "insulated", label: "Newer, insulated home", f: 0.85 },
    { id: "typical", label: "Typical home", f: 0.75, isDefault: true },
    { id: "solid", label: "Older home, solid walls", f: 0.60 }
  ];

  // ---- rounding (DAMP-SPEC.md §4) ----------------------------------------

  function halfAway(x) {
    return x < 0 ? -Math.floor(-x + 0.5) : Math.floor(x + 0.5);
  }

  // `value` in units of 10^-places, rounded half away from zero, as an
  // integer. The product is first cleaned to six decimal places so that
  // 20.45, stored as 20.4499999…, rounds to 20.5 as a person expects.
  function roundTo(value, places) {
    var scaled = value * Math.pow(10, places);
    var cleaned = halfAway(scaled * 1e6) / 1e6;
    var result = halfAway(cleaned);
    return result === 0 ? 0 : result;    // never −0
  }

  // ---- physics -----------------------------------------------------------

  function saturationVapourPressure(t) {
    return SVP_A_HPA * Math.exp(SVP_B * t / (t + SVP_C_DEG));
  }

  function vapourPressure(t, rh) {
    return rh / 100 * saturationVapourPressure(t);
  }

  function dewPointFromVapourPressure(e) {
    var g = Math.log(e / SVP_A_HPA);
    return SVP_C_DEG * g / (SVP_B - g);
  }

  function dewPoint(t, rh) {
    return dewPointFromVapourPressure(vapourPressure(t, rh));
  }

  function absoluteHumidity(t, rh) {
    return AH_FACTOR * vapourPressure(t, rh) / (t + KELVIN);
  }

  // Unclamped: above 100 means the air would condense at t.
  function relativeHumidity(e, t) {
    return 100 * e / saturationVapourPressure(t);
  }

  function wallSurfaceTemperature(tIn, tOut, f) {
    return tOut + f * (tIn - tOut);
  }

  // ---- assessment --------------------------------------------------------

  function band(surfaceRHDisplay) {
    if (surfaceRHDisplay >= CONDENSATION_FROM) { return "condensation"; }
    if (surfaceRHDisplay >= HIGH_FROM) { return "high"; }
    if (surfaceRHDisplay >= WATCH_FROM) { return "watch"; }
    return "low";
  }

  function verdict(ahInTenths, ahOutTenths, rhInDisplay, risk) {
    var difference = ahInTenths - ahOutTenths;
    var needsDrying = rhInDisplay >= DAMP_AIR_FROM || risk !== "low";
    if (difference > DRYING_THRESHOLD_TENTHS) {
      return needsDrying ? "open" : "notNeeded";
    }
    if (difference < 0) { return "keepClosed.outdoorWetter"; }
    return "keepClosed.littleDifference";
  }

  // Everything a room card shows, in display units: tenths of a degree,
  // tenths of a gram, whole percent.
  function assess(tIn, rhIn, tOut, rhOut, f) {
    var eIn = vapourPressure(tIn, rhIn);
    var eOut = vapourPressure(tOut, rhOut);
    var surfaceT = wallSurfaceTemperature(tIn, tOut, f);
    var surfaceRH = relativeHumidity(eIn, surfaceT);
    var afterAiring = relativeHumidity(eOut, tIn);

    var rhIn0 = roundTo(rhIn, 0);
    var ahIn1 = roundTo(absoluteHumidity(tIn, rhIn), 1);
    var ahOut1 = roundTo(absoluteHumidity(tOut, rhOut), 1);
    var surfaceRH0 = roundTo(surfaceRH, 0);
    var risk = band(surfaceRH0);

    return {
      tInTenths: roundTo(tIn, 1),
      tOutTenths: roundTo(tOut, 1),
      rhInPercent: rhIn0,
      rhOutPercent: roundTo(rhOut, 0),
      dewPointInTenths: roundTo(dewPoint(tIn, rhIn), 1),
      absoluteHumidityInTenths: ahIn1,
      absoluteHumidityOutTenths: ahOut1,
      wallTemperatureTenths: roundTo(surfaceT, 1),
      wallHumidityPercent: surfaceRH0,
      risk: risk,
      verdict: verdict(ahIn1, ahOut1, rhIn0, risk),
      afterAiringPercent: roundTo(afterAiring, 0),
      factor: f
    };
  }

  // ---- formatting (DAMP-SPEC.md §4) --------------------------------------

  var MINUS = "\u2212";
  // A figure is held to its unit, and ≈ to its figure, by a no-break space,
  // and g/m³ carries a word joiner after its slash, where a line could
  // otherwise break: the app's iPad room page once ended a line on
  // "10.1 g/". The app writes them the same way, so the checker's sentences
  // and the app's are the same characters, not merely the same words.
  var NBSP = "\u00A0", WORD_JOINER = "\u2060";

  function tenths(n) {
    var sign = n < 0 ? MINUS : "";
    var a = Math.abs(n);
    return sign + Math.floor(a / 10) + "." + (a % 10);
  }

  function temperature(tenthsOfDegree) { return tenths(tenthsOfDegree) + "°C"; }
  function percent(p) { return p + "%"; }
  function grams(tenthsOfGram) { return tenths(tenthsOfGram) + NBSP + "g/" + WORD_JOINER + "m³"; }
  function hectopascals(tenthsOfHPa) { return tenths(tenthsOfHPa) + NBSP + "hPa"; }
  // Wall figures rest on an assumed factor, so they carry ≈; a condensing
  // wall reads ≈ 100% while the band keeps the true figure.
  function wallTemperature(a) { return "≈" + NBSP + temperature(a.wallTemperatureTenths); }
  function wallHumidity(a) { return "≈" + NBSP + percent(Math.min(a.wallHumidityPercent, 100)); }

  // ---- what it says (DAMP-SPEC.md §7) ------------------------------------

  var HEADLINES = {
    "open": "Open a window",
    "notNeeded": "No need to open a window",
    "keepClosed.outdoorWetter": "Keep windows closed",
    "keepClosed.littleDifference": "Keep windows closed"
  };

  var RISK_LABELS = { low: "Low", watch: "Watch", high: "High", condensation: "Condensing" };
  // Colour is never the only cue: each band has its own shape and word.
  var RISK_SHAPES = { low: "circle", watch: "triangle", high: "square", condensation: "drop" };

  function needsDrying(a) {
    return a.rhInPercent >= DAMP_AIR_FROM || a.risk !== "low";
  }

  function verdictWhy(a) {
    var out = grams(a.absoluteHumidityOutTenths);
    var inside = grams(a.absoluteHumidityInTenths);
    switch (a.verdict) {
      case "open":
        if (a.rhOutPercent >= 90 && a.tOutTenths < a.tInTenths) {
          return "It's " + percent(a.rhOutPercent) + " humid outside, but cold air holds little water: " +
            out + " against " + inside + " in here. Airing still dries the room.";
        }
        return "Outside air holds " + out + " of water, this room " + inside + ". Airing swaps damp air for drier air.";
      case "notNeeded":
        return "The air in here is " + percent(a.rhInPercent) +
          " and your coldest wall should be fine. Airing would make the room drier, but it would also let heat out.";
      case "keepClosed.outdoorWetter":
        return "Outside air holds " + out + " of water, more than the " + inside + " in here. Opening up would add moisture.";
      default:
        return "Outside air holds about as much water as this room (" + out + " against " + inside + "), so airing won't dry it much.";
    }
  }

  // The detail lines beneath the "why", in the order the app shows them.
  function verdictDetails(a) {
    var lines = [];
    if (a.verdict === "open" || a.verdict === "notNeeded") {
      lines.push("Warmed to " + temperature(a.tInTenths) + ", outside air would be about " +
        percent(a.afterAiringPercent) + " humid in here.");
    }
    if (a.verdict === "open" && a.tOutTenths < SHORT_AND_WIDE_BELOW_TENTHS) {
      lines.push("In cold weather, open wide for 5 to 10 minutes rather than leaving a window on the latch.");
    }
    // Not an extractor fan: the air it pulls in to replace what it removes
    // comes from outside, so it can't dry a room that a window can't. It
    // helps only at the source, while steam is being made (Mat, 24
    // December 2026; the app's DampExplanation says the same from 1.0.1).
    if (a.verdict.indexOf("keepClosed") === 0 && needsDrying(a)) {
      lines.push("A dehumidifier will dry this room better. Showering or cooking? Run the extractor fan until the steam clears.");
    }
    return lines;
  }

  // The wall is worked out, never measured, so its sentences hedge, as the
  // app's do (DampExplanation.wallLine; owner, 20 December 2026). A wall
  // reads 100% when its humidity rounds there, which can leave its figure
  // level with the dew point's or a tenth above it, so it is "below" the dew
  // point only when its figure is lower, and "right at" it otherwise, again
  // as the app says it.
  function wallWhy(a) {
    var start = "Your coldest wall is probably around " + temperature(a.wallTemperatureTenths);
    var air = ", so the air right against it is about " + percent(a.wallHumidityPercent) + " humid. ";
    var relation = a.wallTemperatureTenths < a.dewPointInTenths ? "below" : "right at";
    switch (a.risk) {
      case "condensation":
        return start + ", " + relation + " this room's dew point of " + temperature(a.dewPointInTenths) +
          ". Water is likely to condense on it.";
      case "high":
        return start + air + "Mould can grow if it stays above " + HIGH_FROM + "%.";
      case "watch":
        return start + air + "Mould needs about " + HIGH_FROM + "%, so keep an eye on it.";
      default:
        return start + air + "Mould needs about " + HIGH_FROM + "%.";
    }
  }

  // ---- the dew point calculator (the website's own, not in the app) -------

  // Any two of air temperature, relative humidity and dew point fix the
  // third, because the dew point is the temperature whose saturation vapour
  // pressure is the air's own: e = es(Td) = RH/100 · es(T). The same
  // coefficients run both ways, so each answer is the exact inverse of the
  // others. Pass null for the one to solve. Returns raw values, or an
  // `error` when the two given cannot describe real air, worded for the
  // display's second line as the science pages word theirs: short, lower
  // case, no full stop.
  function solveAir(t, rh, td) {
    var e;
    if (td === null) {
      e = vapourPressure(t, rh);
      return air(t, rh, dewPointFromVapourPressure(e), e);
    }
    if (rh === null) {
      if (td > t) { return { error: "the dew point can't be above the air temperature" }; }
      e = saturationVapourPressure(td);
      return air(t, relativeHumidity(e, t), td, e);
    }
    e = saturationVapourPressure(td);
    // Air is never colder than its own dew point, and the dew point is
    // already in range, so the only way out is too warm. max() keeps the
    // round trip's last digit from putting the air below its dew point, and
    // the range is judged on the figure the page will show, so 100% at 60°C
    // is 60.0°C and allowed rather than a hair over and refused.
    var solved = Math.max(td, dewPointFromVapourPressure(e * 100 / rh));
    if (!validTemperature(roundTo(solved, 1) / 10)) {
      return { error: "the air would be warmer than " + MAX_TEMPERATURE + "°C" };
    }
    return air(solved, rh, td, e);
  }

  function air(t, rh, td, e) {
    return {
      t: t, rh: rh, td: td, e: e,
      ah: AH_FACTOR * e / (t + KELVIN),
      tTenths: roundTo(t, 1),
      rhPercent: roundTo(rh, 0),
      dewPointTenths: roundTo(td, 1),
      absoluteHumidityTenths: roundTo(AH_FACTOR * e / (t + KELVIN), 1),
      vapourPressureTenths: roundTo(e, 1)
    };
  }

  // The humidity of this air against a surface at `surfaceT`: the window,
  // the wall, the pipe. Unclamped, with the band the app would give it.
  function atSurface(a, surfaceT) {
    var percentAtSurface = roundTo(relativeHumidity(a.e, surfaceT), 0);
    return { percent: percentAtSurface, risk: band(percentAtSurface) };
  }

  // What the dew point page says about a surface, in the app's own words for
  // its bands. `s` is atSurface(); temperatures in tenths. The surface is
  // typed, not estimated, so the words are plain; but, as on the wall, a
  // surface typed at the dew point is "right at" it, never below it.
  function surfaceWhy(surfaceTenths, s, dewPointTenths) {
    var at = temperature(surfaceTenths);
    if (s.risk === "condensation") {
      var relation = surfaceTenths < dewPointTenths ? "below" : "right at";
      return "A surface at " + at + " is " + relation + " the dew point of " + temperature(dewPointTenths) +
        ", so water condenses on it.";
    }
    var line = "Against a surface at " + at + ", this air is " + percent(s.percent) + " humid. ";
    if (s.risk === "high") { return line + "Mould can grow if it stays above " + HIGH_FROM + "%."; }
    if (s.risk === "watch") { return line + "Mould needs about " + HIGH_FROM + "%, so keep an eye on it."; }
    return line + "Mould needs about " + HIGH_FROM + "%.";
  }

  // ---- input -------------------------------------------------------------

  // Accepts "19.5", "19,5", " 19.5 °C", "65%", "−4". Returns NaN for anything
  // else, including an empty field: Number("") is 0, which is a real
  // temperature and must not be mistaken for one.
  function parse(text) {
    var s = String(text == null ? "" : text).trim()
      .replace(/\s*(°\s*c|%)$/i, "")
      .replace(",", ".")
      .replace(MINUS, "-");
    return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }

  // A reading outside these is a sensor fault or a typing slip, not
  // weather, and is never assessed (DAMP-SPEC.md §3).
  function validTemperature(t) {
    return isFinite(t) && t >= MIN_TEMPERATURE && t <= MAX_TEMPERATURE;
  }

  function validHumidity(rh) {
    return isFinite(rh) && rh > 0 && rh <= 100;
  }

  return {
    constants: {
      SVP_A_HPA: SVP_A_HPA, SVP_B: SVP_B, SVP_C_DEG: SVP_C_DEG,
      AH_FACTOR: AH_FACTOR, KELVIN: KELVIN,
      MIN_TEMPERATURE: MIN_TEMPERATURE, MAX_TEMPERATURE: MAX_TEMPERATURE,
      WATCH_FROM: WATCH_FROM, HIGH_FROM: HIGH_FROM, CONDENSATION_FROM: CONDENSATION_FROM,
      DRYING_THRESHOLD_TENTHS: DRYING_THRESHOLD_TENTHS, DAMP_AIR_FROM: DAMP_AIR_FROM,
      SHORT_AND_WIDE_BELOW_TENTHS: SHORT_AND_WIDE_BELOW_TENTHS
    },
    WALL_PRESETS: WALL_PRESETS,
    HEADLINES: HEADLINES,
    RISK_LABELS: RISK_LABELS,
    RISK_SHAPES: RISK_SHAPES,
    roundTo: roundTo,
    saturationVapourPressure: saturationVapourPressure,
    vapourPressure: vapourPressure,
    dewPoint: dewPoint,
    dewPointFromVapourPressure: dewPointFromVapourPressure,
    absoluteHumidity: absoluteHumidity,
    relativeHumidity: relativeHumidity,
    wallSurfaceTemperature: wallSurfaceTemperature,
    band: band,
    verdict: verdict,
    assess: assess,
    needsDrying: needsDrying,
    verdictWhy: verdictWhy,
    verdictDetails: verdictDetails,
    wallWhy: wallWhy,
    solveAir: solveAir,
    atSurface: atSurface,
    surfaceWhy: surfaceWhy,
    format: {
      temperature: temperature,
      percent: percent,
      grams: grams,
      hectopascals: hectopascals,
      wallTemperature: wallTemperature,
      wallHumidity: wallHumidity
    },
    parse: parse,
    validTemperature: validTemperature,
    validHumidity: validHumidity
  };
});
