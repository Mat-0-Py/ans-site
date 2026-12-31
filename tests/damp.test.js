/*
  Headless tests for the damp maths and the pages that quote it.

      node tests/damp.test.js

  Pure Node, no dependencies, in the style of physics.test.js.

  The fourteen vectors below are the Ans Damp specification's own
  (DAMP-SPEC.md §14, printed by the app repository's
  `python3 Tools/damp_reference.py --vectors` on 17 December 2026). The app's
  DampEngineTests assert the same rows, so if this file passes, the free
  checker and the app give the same answer to the same reading. Do not edit a
  row to make a test pass: change the spec, regenerate, and paste.

  The second half reads the damp pages back. Every number a page prints — a
  worked figure in the FAQ, the room cards on the app's page, the verdict
  shown before any script runs — is recomputed here, because a page that
  explains the maths must never quote a figure the maths does not give.
*/
"use strict";

var fs = require("fs");
var path = require("path");
var D = require("../assets/js/damp.js");

var SITE = path.join(__dirname, "..");
var pass = 0, fail = 0;

function approx(name, got, want, rel) {
  rel = rel || 1e-9;
  report(Math.abs(got - want) <= Math.abs(want) * rel + 1e-12, name, got, want);
}

function equal(name, got, want) {
  report(got === want, name, got, want);
}

function ok(name, condition, detail) {
  report(!!condition, name, detail === undefined ? condition : detail, "true");
}

function report(good, name, got, want) {
  if (good) { pass++; }
  else {
    fail++;
    console.error("FAIL " + name + "\n   got:  " + got + "\n   want: " + want);
  }
}

// ---- the specification's vectors ---------------------------------------
// tIn, rhIn, tOut, rhOut, f → dew point, AH in, AH out (tenths), wall °C
// (tenths), wall %, risk, verdict, after airing %.

var VECTORS = [
  [20.0, 45.0, 10.0, 40.0, 0.75, 77, 78, 38, 175, 53, "low", "notNeeded", 21],
  [21.0, 70.0, 10.0, 40.0, 0.75, 153, 128, 38, 183, 83, "high", "open", 20],
  [20.0, 55.0, 5.0, 90.0, 0.75, 107, 95, 61, 163, 70, "watch", "open", 34],
  [20.0, 55.0, 0.0, 90.0, 0.75, 107, 95, 44, 150, 75, "watch", "open", 24],
  [20.0, 60.0, 5.0, 95.0, 0.6, 120, 104, 65, 140, 88, "high", "open", 35],
  [18.0, 75.0, 2.0, 100.0, 0.6, 135, 115, 56, 116, 113, "condensation", "open", 34],
  [19.0, 65.0, -3.0, 85.0, 0.75, 123, 106, 33, 135, 92, "high", "open", 19],
  [22.0, 60.0, 25.0, 70.0, 0.75, 139, 116, 161, 228, 57, "low", "keepClosed.outdoorWetter", 84],
  [20.0, 50.0, 18.0, 62.0, 0.75, 93, 86, 95, 195, 52, "low", "keepClosed.outdoorWetter", 55],
  [20.0, 58.0, 5.0, 90.0, 0.85, 115, 100, 61, 178, 67, "low", "notNeeded", 34],
  [16.0, 80.0, 8.0, 85.0, 0.75, 126, 109, 70, 140, 91, "high", "open", 50],
  [23.0, 40.0, 12.0, 80.0, 0.75, 87, 82, 85, 203, 47, "low", "keepClosed.outdoorWetter", 40],
  [20.0, 52.0, 12.0, 78.0, 0.75, 99, 90, 83, 180, 59, "low", "keepClosed.littleDifference", 47],
  [21.5, 48.0, 21.5, 48.0, 0.75, 100, 90, 90, 215, 48, "low", "keepClosed.littleDifference", 48]
];

VECTORS.forEach(function (v, i) {
  var a = D.assess(v[0], v[1], v[2], v[3], v[4]);
  var name = "vector " + (i + 1) + " (" + v.slice(0, 5).join(", ") + ") ";
  equal(name + "dew point", a.dewPointInTenths, v[5]);
  equal(name + "AH in", a.absoluteHumidityInTenths, v[6]);
  equal(name + "AH out", a.absoluteHumidityOutTenths, v[7]);
  equal(name + "wall °C", a.wallTemperatureTenths, v[8]);
  equal(name + "wall %", a.wallHumidityPercent, v[9]);
  equal(name + "risk", a.risk, v[10]);
  equal(name + "verdict", a.verdict, v[11]);
  equal(name + "after airing", a.afterAiringPercent, v[12]);
});

// Where the wall's bands start (DAMP-SPEC.md §14's second table, printed by
// `damp_reference.py --thresholds`): the owner's Back Bedroom, the example's
// bathroom, a dry room, then the three rounding edges.
// tIn, rhIn, tOut, f → wall °C, wall % as shown, mould risk at, dew point, risk.
[
  [19.2, 72, 12.0, 0.75, 174, 81, 175, 140, "high"],
  [20.0, 82, 6.0, 0.75, 165, 100, 204, 168, "condensation"],
  [20.0, 45, 10.0, 0.75, 175, 53, 110, 77, "low"],
  [16.0, 66, 4.2, 0.75, 131, 80, 131, 97, "high"],
  [16.0, 82, 4.0, 0.75, 130, 99, 164, 129, "high"],
  [16.0, 72, 3.6, 0.6, 110, 100, 144, 110, "condensation"]
].forEach(function (v, i) {
  var a = D.assess(v[0], v[1], v[2], 80, v[3]);
  var name = "threshold " + (i + 1) + " ";
  equal(name + "wall °C", a.wallTemperatureTenths, v[4]);
  equal(name + "wall % shown", a.wallHumidityShownPercent, v[5]);
  equal(name + "mould risk at", a.mouldRiskFromTenths, v[6]);
  equal(name + "dew point", a.dewPointInTenths, v[7]);
  equal(name + "risk", a.risk, v[8]);
});

// ---- the curve against published values --------------------------------
// Saturation vapour pressure over water at 20 °C is 23.39 hPa (IAPWS); a
// Magnus form is good to well under 1 %. Dew point tables give 9.3 °C for
// 20 °C at 50 %, with 8.65 g/m³ of vapour.

approx("es(0) is the Magnus anchor", D.saturationVapourPressure(0), 6.112);
approx("es(20) against IAPWS", D.saturationVapourPressure(20), 23.392, 0.006);
approx("dew point 20 °C / 50 % against tables", D.dewPoint(20, 50), 9.3, 0.01);
approx("absolute humidity 20 °C / 50 % against tables", D.absoluteHumidity(20, 50), 8.65, 0.006);

[[-10, 80], [0, 100], [6, 90], [20, 60], [35, 30]].forEach(function (c) {
  var t = c[0], rh = c[1];
  approx("the dew point inverts its own vapour pressure at " + t + " °C / " + rh + " %",
    D.relativeHumidity(D.saturationVapourPressure(D.dewPoint(t, rh)), t), rh, 1e-12);
  approx("saturated air's dew point is its temperature at " + t + " °C",
    D.dewPoint(t, 100), t, 1e-9);
});

// ---- rounding (DAMP-SPEC.md §4) ----------------------------------------

equal("half away from zero, up", D.roundTo(2.5, 0), 3);
equal("half away from zero, down", D.roundTo(-2.5, 0), -3);
equal("20.45 is cleaned before rounding", D.roundTo(20.45, 1), 205);
equal("never negative zero", Object.is(D.roundTo(-0.04, 1), 0), true);

// ---- formatting --------------------------------------------------------

equal("a temperature", D.format.temperature(194), "19.4°C");
equal("a frost takes a true minus", D.format.temperature(-20), "\u22122.0°C");
equal("zero", D.format.temperature(0), "0.0°C");
// A figure is held to its unit, and ≈ to its figure, by a no-break space
// (U+00A0), and g/m³ carries a word joiner (U+2060) after its slash: the
// app writes them so (DAMP-SPEC.md §4) because its iPad room page once
// ended a line on "10.1 g/". Spelled out here, character by character.
equal("grams", D.format.grams(104), "10.4\u00A0g/\u2060m³");
equal("hectopascals", D.format.hectopascals(129), "12.9\u00A0hPa");
var condensing = D.assess(18, 75, 2, 100, 0.6);
equal("a condensing wall reads 100%", condensing.wallHumidityShownPercent, 100);
equal("the wall is approximate", D.format.wallTemperature(condensing), "≈\u00A011.6°C");

// Sentences are written here with plain spaces; the page holds a figure to
// its unit.
function held(sentence) {
  return sentence.replace(/(\d) g\/m³/g, "$1\u00A0g/\u2060m³");
}

// ---- the words ----------------------------------------------------------
// The figures stand above them, so each reason says only how far apart the
// two are.

var evening = D.assess(20, 55, 5, 90, 0.75);
equal("rain-soaked air still dries the room", D.verdictWhy(evening),
  held("It's 90% humid outside, but cold air holds little water: 3.4 g/m³ less than this room. Airing still dries the room."));
equal("open in the cold: short and wide", D.verdictDetails(evening).join(" | "),
  "In cold weather, open wide for 5 to 10 minutes rather than leaving a window on the latch.");
equal("watch, explained", D.wallWhy(evening), "Mould needs about 80%, so keep an eye on it.");
equal("outside air, once warmed", D.indoorsLabel(evening), "Humidity once warmed to 20.0°C");

var damp = D.assess(21, 70, 10, 40, 0.75);
equal("open", D.verdictWhy(damp),
  held("Outside air holds 9.0 g/m³ less water than this room. Airing swaps damp air for drier air."));
equal("not cold enough for short-and-wide", D.verdictDetails(damp).length, 0);
equal("high, explained", D.wallWhy(damp), "Mould can grow if it stays above 80%.");

equal("not needed", D.verdictWhy(D.assess(20, 45, 10, 40, 0.75)),
  "The air in here is dry enough and your coldest wall should be fine. Airing would make the room drier, but it would also let heat out.");
var muggy = D.assess(22, 60, 25, 70, 0.75);
equal("outdoor wetter", D.verdictWhy(muggy),
  held("Outside air holds 4.5 g/m³ more water than this room. Opening up would add moisture."));
equal("outdoor wetter and the room needs drying: say what to do instead",
  D.verdictDetails(muggy).join(" | "),
  "A dehumidifier will dry this room better. Showering or cooking? Run the extractor fan until the steam clears.");
equal("outside air, once cooled", D.indoorsLabel(muggy), "Humidity once cooled to 22.0°C");
equal("air cooled past saturation reads 100%", D.shownAfterAiring(D.assess(20, 55, 30, 80, 0.75)), 100);
equal("little difference", D.verdictWhy(D.assess(20, 52, 12, 78, 0.75)),
  held("Outside air holds only 0.7 g/m³ less water than this room, so airing won't dry it much."));
var same = D.assess(21.5, 48, 21.5, 48, 0.75);
equal("no difference", D.verdictWhy(same), "Outside air holds as much water as this room, so airing won't dry it.");
equal("the same temperature is neither warmed nor cooled", D.indoorsLabel(same), "Humidity at 21.5°C");
equal("condensation, explained", D.wallWhy(condensing), "Water is likely to condense on it.");
equal("low, explained", D.wallWhy(D.assess(20, 45, 10, 40, 0.75)), "Mould needs about 80%.");

// The band is read beside the figures that decide it, so on every screen it
// is Condensing exactly while the wall's figure is at or below the dew
// point's, and High or worse exactly while it is at or below the mould
// figure; and 100% is said only of a condensing wall.
(function () {
  var checked = 0, wrong = [];
  for (var tIn = 10; tIn <= 25; tIn += 0.5) {
    for (var rhIn = 40; rhIn <= 100; rhIn += 1) {
      for (var tOut = -15; tOut <= 25; tOut += 0.5) {
        var a = D.assess(tIn, rhIn, tOut, 80, 0.75);
        checked++;
        var condenses = a.risk === "condensation", risky = condenses || a.risk === "high";
        var good = condenses === (a.wallTemperatureTenths <= a.dewPointInTenths) &&
          risky === (a.wallTemperatureTenths <= a.mouldRiskFromTenths) &&
          condenses === (a.wallHumidityShownPercent === 100);
        if (!good && wrong.length < 3) { wrong.push([tIn, rhIn, tOut, a.risk]); }
      }
    }
  }
  ok("every band agrees with the figures beside it (" + checked + " rooms)",
    checked > 100000 && wrong.length === 0, JSON.stringify(wrong));
})();
var dewAir = D.solveAir(20, 55, null);
equal("a surface typed at the dew point is right at it",
  D.surfaceWhy(dewAir.dewPointTenths, D.atSurface(dewAir, dewAir.dewPointTenths / 10), dewAir.dewPointTenths),
  "A surface at 10.7°C is right at the dew point of 10.7°C, so water condenses on it.");
equal("and one colder is below it", D.surfaceWhy(100, D.atSurface(dewAir, 10), dewAir.dewPointTenths),
  "A surface at 10.0°C is below the dew point of 10.7°C, so water condenses on it.");

equal("headline", D.HEADLINES[evening.verdict], "Open a window");
equal("risk label", D.RISK_LABELS[condensing.risk], "Condensing");
equal("every band has a shape", Object.keys(D.RISK_SHAPES).sort().join(), "condensation,high,low,watch");

// ---- input -------------------------------------------------------------

equal("parse a decimal comma", D.parse("19,5"), 19.5);
equal("parse a unit suffix", D.parse("65%"), 65);
equal("parse a typed degree", D.parse("19 °C"), 19);
equal("parse a true minus", D.parse("\u22124"), -4);
ok("an empty field is not zero", isNaN(D.parse("")));
ok("words are not numbers", isNaN(D.parse("warm")));
ok("humidity above 100 % is refused", !D.validHumidity(101));
ok("humidity of 0 % is refused", !D.validHumidity(0));
ok("41 °C below zero is refused", !D.validTemperature(-41));
ok("60 °C is the top of the range", D.validTemperature(60));

// ---- the wall presets ---------------------------------------------------

equal("three presets", D.WALL_PRESETS.length, 3);
equal("the default is the plan's 0.75", D.WALL_PRESETS.filter(function (p) { return p.isDefault; })[0].f, 0.75);

// ---- the dew point calculator ---------------------------------------------

// Any two give the third, and the three ways round agree with each other.
[[20, 55], [5, 90], [-3, 85], [25, 70], [0.5, 40], [-20, 60], [35, 30]].forEach(function (pair) {
  var t = pair[0], rh = pair[1];
  var fromRH = D.solveAir(t, rh, null);
  approx("dew point " + t + "/" + rh + " is the app's", fromRH.td, D.dewPoint(t, rh));
  equal("absolute humidity " + t + "/" + rh + " is the app's", fromRH.absoluteHumidityTenths,
    D.roundTo(D.absoluteHumidity(t, rh), 1));
  approx("humidity back from the dew point " + t + "/" + rh, D.solveAir(t, null, fromRH.td).rh, rh);
  approx("temperature back from the dew point " + t + "/" + rh, D.solveAir(null, rh, fromRH.td).t, t);
});
equal("the default page reading: dew point", D.format.temperature(D.solveAir(20, 55, null).dewPointTenths), "10.7°C");
equal("the default page reading: vapour pressure", D.format.hectopascals(D.solveAir(20, 55, null).vapourPressureTenths), "12.9\u00A0hPa");
equal("saturated air: the dew point is the air temperature", D.solveAir(20, 100, null).dewPointTenths, 200);
equal("a dew point equal to the air is 100%", D.solveAir(20, null, 20).rhPercent, 100);
equal("a dew point above the air is refused, in the display's words", D.solveAir(10, null, 12).error,
  "the dew point can't be above the air temperature");
equal("air hotter than the range is refused, in the display's words", D.solveAir(null, 5, 40).error,
  "the air would be warmer than 60°C");
// Saturated air is its own dew point at every tenth of the range, ends
// included: the round trip's last digit must not refuse −40.0 or 60.0.
var saturatedRoundTrips = 0;
for (var tdTenths = -400; tdTenths <= 600; tdTenths++) {
  var back = D.solveAir(null, 100, tdTenths / 10);
  if (!back.error && back.tTenths === tdTenths && back.rhPercent === 100) { saturatedRoundTrips++; }
}
equal("100% humidity solves to the dew point at all 1,001 tenths", saturatedRoundTrips, 1001);
equal("a solved 60.0°C is allowed, not a hair over", D.solveAir(null, 99.99, 59.99).tTenths, 600);
ok("a solved 60.2°C is refused", D.solveAir(null, 99, 59.99).error);
equal("surface at the dew point is 100%", D.atSurface(D.solveAir(20, 55, null), D.dewPoint(20, 55)).percent, 100);
equal("surface below the dew point is condensing", D.atSurface(D.solveAir(20, 55, null), 10).risk, "condensation");
equal("surface at the air temperature is the room's humidity", D.atSurface(D.solveAir(20, 55, null), 20).percent, 55);
equal("the wall rule and the surface rule agree", D.atSurface(D.solveAir(20, 55, null), 16.25).percent,
  D.assess(20, 55, 5, 90, 0.75).wallHumidityPercent);

// ---- the pages ----------------------------------------------------------

function read(relative) {
  return fs.readFileSync(path.join(SITE, relative), "utf8");
}

// Every page under /damp/, found rather than listed, so a new damp page is
// held to the price and figure rules below the day it is written.
var DAMP_PAGES = (function () {
  var pages = [];
  var walk = function (dir) {
    fs.readdirSync(path.join(SITE, dir)).sort().forEach(function (name) {
      var rel = dir + "/" + name;
      if (fs.statSync(path.join(SITE, rel)).isDirectory()) { walk(rel); }
      else if (name === "index.html") { pages.push(rel); }
    });
  };
  walk("damp");
  return pages;
})();

// The entities the damp pages write, as the characters a reader gets. The
// no-break space and the word joiner hold a figure together (see the
// formatting tests), so they are compared like any other character, never
// collapsed into a plain space.
function decode(html) {
  return html.replace(/&nbsp;/g, "\u00A0").replace(/&#8288;/g, "\u2060")
    .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

// For text that is never laid out, such as structured data, where those two
// characters have nothing to hold together.
function plain(s) {
  return s.replace(/\u00A0/g, " ").replace(/\u2060/g, "");
}

function text(html) {
  return decode(html.replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    // Inline elements sit inside a sentence: a citation linked mid-sentence
    // reads "under Awaab's Law." with no space before the full stop.
    .replace(/<\/?(?:a|b|i|em|strong|span|sub|sup)\b[^>]*>/g, "")
    .replace(/<[^>]+>/g, " "))
    .replace(/[ \t\r\n\f\v]+/g, " ");
}

function attr(html, id, name) {
  var tag = new RegExp('<[^>]*\\bid="' + id + '"[^>]*>').exec(html);
  if (!tag) { return null; }
  var m = new RegExp('\\b' + name + '="([^"]*)"').exec(tag[0]);
  return m ? m[1] : null;
}

function inner(html, id) {
  var m = new RegExp('id="' + id + '"[^>]*>([\\s\\S]*?)</').exec(html);
  return m ? decode(m[1]).trim() : null;
}

// The whole of an element that holds other elements, such as the details
// block's paragraphs: inner() stops at the first closing tag.
function block(html, tag, id) {
  var m = new RegExp('<' + tag + '[^>]*\\bid="' + id + '"[^>]*>([\\s\\S]*?)</' + tag + '>').exec(html);
  return m ? m[1] : null;
}

// FAQ structured data has to repeat the visible answers word for word, or
// it is markup about a page that does not exist.
function faqMatchesThePage(label, html) {
  var faq = /<script type="application\/ld\+json" data-schema="faq">([\s\S]*?)<\/script>/.exec(html);
  ok(label + " carries FAQ structured data", faq);
  if (!faq) { return; }
  var visible = plain(text(html));
  var data = JSON.parse(faq[1]);
  ok(label + " FAQ has questions", data.mainEntity.length > 0);
  data.mainEntity.forEach(function (q) {
    ok(label + " FAQ question is on the page: " + q.name, visible.indexOf(plain(q.name)) >= 0);
    ok(label + " FAQ answer is on the page: " + q.name, visible.indexOf(plain(q.acceptedAnswer.text)) >= 0, q.acceptedAnswer.text);
  });
}

// The widest thing each sentence can say: every figure at its widest
// reachable width (−40.0°C, 100%, 130.0 g/m³, which is saturated air at
// 60°C) and colder outside, which picks the longer "open" reason.
function widest(verdict, risk) {
  return { verdict: verdict, risk: risk, rhInPercent: 100, rhOutPercent: 100,
    tInTenths: -399, tOutTenths: -400,
    // 129.9 apart, which no two airs reach, whichever way round.
    absoluteHumidityInTenths: 1300, absoluteHumidityOutTenths: verdict === "keepClosed.outdoorWetter" ? 2599 : 1,
    afterAiringPercent: 100, wallTemperatureTenths: -400, wallHumidityPercent: 100,
    dewPointInTenths: -400 };
}
var VERDICTS = Object.keys(D.HEADLINES), RISKS = Object.keys(D.RISK_LABELS);

// A ruler is only a reserve if it is at least as long as everything that
// can be drawn in its place. Characters stand in for width: the ruler and
// the sentence it reserves for are set in the same face at the same size.
// The rulers that share a cell with the live element `id`: the texts of
// every damp-ruler between the cell's opening tag and that element.
function rulers(html, id) {
  var at = html.indexOf('id="' + id + '"');
  if (at < 0) { return []; }
  var open = html.lastIndexOf("damp-text", at);
  var found = [];
  html.slice(open, at).replace(/class="[^"]*\bdamp-ruler\b[^"]*"[^>]*>([^<]+)</g, function (_, t) {
    found.push(decode(t).trim());
  });
  return found;
}

function rulerCovers(label, ruler, sentences) {
  sentences.forEach(function (sentence) {
    ok(label + " ruler covers: " + sentence, ruler.length >= sentence.length,
      ruler.length + " < " + sentence.length);
  });
}

if (fs.existsSync(path.join(SITE, "damp/checker/index.html"))) {
  var checker = read("damp/checker/index.html");
  var checkerText = text(checker);

  // The wall select is the preset table: same presets, same factors.
  var options = [];
  checker.replace(/<option value="([\d.]+)" data-preset="([\w-]+)"([^>]*)>([^<]*)<\/option>/g,
    function (_, f, id, rest, label) {
      options.push({ f: Number(f), id: id, selected: /selected/.test(rest), label: label });
    });
  equal("checker offers every wall preset", options.length, D.WALL_PRESETS.length);
  D.WALL_PRESETS.forEach(function (p) {
    var o = options.filter(function (x) { return x.id === p.id; })[0] || {};
    equal("checker preset " + p.id + " factor", o.f, p.f);
    ok("checker preset " + p.id + " is labelled as the app labels it", (o.label || "").indexOf(p.label) === 0, o.label);
    equal("checker preset " + p.id + " default", !!o.selected, !!p.isDefault);
  });

  // What the page shows before its script runs is what the script shows.
  var a = D.assess(
    D.parse(attr(checker, "in-t", "value")), D.parse(attr(checker, "in-rh", "value")),
    D.parse(attr(checker, "out-t", "value")), D.parse(attr(checker, "out-rh", "value")),
    options.filter(function (o) { return o.selected; })[0].f);
  equal("pre-rendered headline", inner(checker, "window-main"), D.HEADLINES[a.verdict]);
  equal("pre-rendered window why", inner(checker, "window-why"), D.verdictWhy(a));
  equal("pre-rendered window details", text(block(checker, "div", "window-details") || "").trim(),
    D.verdictDetails(a).join(" "));
  equal("pre-rendered risk", inner(checker, "wall-main"), D.RISK_LABELS[a.risk]);
  equal("pre-rendered risk shape", attr(checker, "wall-shape", "data-shape"), D.RISK_SHAPES[a.risk]);
  equal("pre-rendered wall why", inner(checker, "wall-why"), D.wallWhy(a));
  equal("pre-rendered risk colour", attr(checker, "wall-band", "data-band"), a.risk);
  equal("pre-rendered verdict colour", attr(checker, "call", "data-verdict"), a.verdict.split(".")[0]);
  equal("pre-rendered wall temperature", inner(checker, "wall-t"), D.format.temperature(a.wallTemperatureTenths));
  equal("pre-rendered wall humidity", inner(checker, "wall-rh"), D.format.percent(a.wallHumidityShownPercent));
  equal("pre-rendered mould figure", inner(checker, "out-mould"), D.format.temperature(a.mouldRiskFromTenths));
  equal("pre-rendered dew point", inner(checker, "out-dew"), D.format.temperature(a.dewPointInTenths));

  // The two registers: the water on each side, and both airs' humidity at
  // the room's temperature, which is also each one's bar.
  var room = D.format.temperature(a.tInTenths);
  equal("pre-rendered water inside", inner(checker, "out-ah-in"), D.format.grams(a.absoluteHumidityInTenths));
  equal("pre-rendered water outside", inner(checker, "out-ah-out"), D.format.grams(a.absoluteHumidityOutTenths));
  equal("pre-rendered humidity inside", inner(checker, "out-rh-in"), D.format.percent(a.rhInPercent));
  equal("pre-rendered humidity inside, named", inner(checker, "label-rh-in"), "Humidity at " + room);
  equal("pre-rendered outside air, warmed", inner(checker, "out-after"), D.format.percent(D.shownAfterAiring(a)));
  equal("pre-rendered outside air, named", inner(checker, "label-after"), D.indoorsLabel(a));
  equal("pre-rendered bar inside", attr(checker, "meter-in", "style"), "width:" + a.rhInPercent + "%");
  equal("pre-rendered bar outside", attr(checker, "meter-out", "style"), "width:" + D.shownAfterAiring(a) + "%");
  equal("pre-rendered full bar", inner(checker, "full-bar"), room);

  // The rules, as the copy states them.
  ok("copy states the drying threshold", checkerText.indexOf("more than 1.0\u00A0g") >= 0);
  ok("copy states the damp-air line", checkerText.indexOf(D.constants.DAMP_AIR_FROM + "% or more") >= 0);
  ok("copy states the mould line", checkerText.indexOf(D.constants.HIGH_FROM + "% or more") >= 0);
  ok("copy states the early warning", checkerText.indexOf("from " + D.constants.WATCH_FROM + "%") >= 0);

  // Worked figures in the FAQ.
  var rain = D.assess(18, 75, 2, 100, 0.6);
  ok("FAQ: rain-soaked air", checkerText.indexOf("carries " + D.format.grams(rain.absoluteHumidityOutTenths)) >= 0);
  ok("FAQ: the damp bedroom", checkerText.indexOf("holds " + D.format.grams(rain.absoluteHumidityInTenths)) >= 0);
  ok("FAQ: rain warmed to the room", checkerText.indexOf("about " + D.format.percent(rain.afterAiringPercent) + " humid") >= 0);
  var cornerT = D.roundTo(D.dewPointFromVapourPressure(D.vapourPressure(20, 60) / 0.8), 1);
  ok("FAQ: a 60 % room's corner reaches 80 % at this temperature",
    checkerText.indexOf(D.format.temperature(cornerT)) >= 0, D.format.temperature(cornerT));

  // The cells that never change height, and what they have to hold.
  var windowRuler = /<div class="damp-ruler" aria-hidden="true" data-nosnippet><p class="damp-why">([^<]*)<\/p><div class="damp-details">((?:<p>[^<]*<\/p>)+)<\/div><\/div>/.exec(checker);
  ok("checker reserves the window's explanation", windowRuler);
  if (windowRuler) {
    var rulerWhy = decode(windowRuler[1]);
    var rulerDetails = windowRuler[2].replace(/<\/p>$/, "").split("</p>").map(function (p) { return decode(p.replace("<p>", "")); });
    var whys = [], detailRows = [];
    VERDICTS.forEach(function (v) {
      RISKS.forEach(function (r) {
        var w = widest(v, r);
        whys.push(D.verdictWhy(w));
        detailRows.push(D.verdictDetails(w));
      });
    });
    whys.push("Enter temperatures between −40 and 60°C, and humidity above 0 and up to 100%.");
    rulerCovers("window reason", rulerWhy, whys);
    detailRows.forEach(function (rows) {
      ok("window ruler has a line for each detail", rulerDetails.length >= rows.length);
      rows.forEach(function (row, i) { rulerCovers("window detail " + (i + 1), rulerDetails[i] || "", [row]); });
    });
  }
  var wallRuler = /<p class="damp-why damp-ruler" aria-hidden="true" data-nosnippet>([^<]*)<\/p>\s*<p class="damp-why" id="wall-why">/.exec(checker);
  ok("checker reserves the wall's explanation", wallRuler);
  if (wallRuler) {
    rulerCovers("wall", decode(wallRuler[1]), RISKS.map(function (r) { return D.wallWhy(widest("open", r)); }));
  }

  faqMatchesThePage("checker", checker);
}

if (fs.existsSync(path.join(SITE, "damp/dew-point-calculator/index.html"))) {
  var dew = read("damp/dew-point-calculator/index.html");
  var dewText = text(dew);
  // The page opens solving for the dew point from the two values it carries.
  equal("dew point page leaves the dew point blank", attr(dew, "in-td", "value"), null);
  var d = D.solveAir(D.parse(attr(dew, "in-t", "value")), D.parse(attr(dew, "in-rh", "value")), null);
  equal("pre-rendered LCD label", inner(dew, "lcd-label"), "Dew point");
  equal("pre-rendered LCD", inner(dew, "lcd-main"), D.format.temperature(d.dewPointTenths));
  equal("pre-rendered LCD line", inner(dew, "lcd-sub"), "anything colder than " + D.format.temperature(d.dewPointTenths) + " gets wet");
  equal("pre-rendered dew point", inner(dew, "out-td"), D.format.temperature(d.dewPointTenths));
  equal("pre-rendered humidity", inner(dew, "out-rh"), D.format.percent(d.rhPercent));
  equal("pre-rendered absolute humidity", inner(dew, "out-ah"), D.format.grams(d.absoluteHumidityTenths));
  equal("pre-rendered vapour pressure", inner(dew, "out-e"), D.format.hectopascals(d.vapourPressureTenths));
  var glass = D.solveAir(20, 55, null);
  ok("FAQ: the window example", dewText.indexOf("At 20°C and 55% humidity the dew point is " +
    D.format.temperature(glass.dewPointTenths)) >= 0);
  ok("copy states the mould line", dewText.indexOf(D.constants.HIGH_FROM + "% or more") >= 0);

  // The display's second line: every message the script can put there is
  // one of its rulers, word for word, and so is the answer line at the
  // widest dew point there is (Magnus runs to −243.5°C as humidity nears 0).
  var subRulers = rulers(dew, "lcd-sub");
  var script = /<script>\s*\(function \(\) \{[\s\S]*?<\/script>/.exec(dew)[0];
  var messages = [];
  script.replace(/(?:var RANGE = |message = )"([^"]+)"/g, function (_, m) { messages.push(m); });
  ok("dew point page has its messages", messages.length >= 3, messages);
  messages.concat([D.solveAir(10, null, 12).error, D.solveAir(null, 5, 40).error,
    "anything colder than " + D.format.temperature(-2434) + " gets wet"]).forEach(function (m) {
    ok("the display reserves a line for: " + m, subRulers.indexOf(m) >= 0, subRulers);
  });
  equal("the widest dew point is the asymptote's", D.format.temperature(D.solveAir(-40, 1e-12, null).dewPointTenths).length,
    D.format.temperature(-2434).length);

  // The surface line: the prompt and the range message word for word, and
  // the widest reading by length.
  var surfaceRulers = rulers(dew, "surface-why");
  var prompt = /var SURFACE_PROMPT = "([^"]+)"/.exec(script)[1];
  [prompt, "Enter a surface temperature between −40 and 60°C."].forEach(function (m) {
    ok("the surface line reserves for: " + m, surfaceRulers.indexOf(m) >= 0, surfaceRulers);
  });
  equal("the page opens on the surface prompt", inner(dew, "surface-why"), prompt);
  rulerCovers("surface", surfaceRulers.reduce(function (a, b) { return a.length >= b.length ? a : b; }, ""),
    RISKS.map(function (r) { return D.surfaceWhy(-400, { percent: 100, risk: r }, -400); })
      .concat([D.surfaceWhy(-399, { percent: 100, risk: "condensation" }, -398)]));
  faqMatchesThePage("dew point page", dew);
}

if (fs.existsSync(path.join(SITE, "damp/index.html"))) {
  var app = read("damp/index.html");
  // The instrument is the app's example home drawn as the app draws it, so
  // every figure, word, colour band and glyph on it is worked out again here
  // from the readings in its data-* attributes, by the same rules.
  var GLYPHS = {
    low: '<circle cx="12" cy="12" r="7.5"/>',
    watch: '<path d="M12 3.5 21 19.5H3z"/>',
    high: '<rect x="4.5" y="4.5" width="15" height="15" rx="1.5"/>',
    condensation: '<path d="M12 2.6C9.5 6.3 5.6 10.8 5.6 14.6a6.4 6.4 0 0 0 12.8 0c0-3.8-3.9-8.3-6.4-12z"/>'
  };
  var VERDICT_GLYPHS = {
    open: '<path d="M3.5 8.5h10a2.6 2.6 0 1 0-2.6-2.6M3.5 12.5h14.2a2.6 2.6 0 1 1-2.6 2.6M3.5 16.5h7.5"/>',
    notNeeded: '<circle cx="12" cy="12" r="8.6"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>',
    keepClosed: '<circle cx="12" cy="12" r="8.6"/><path d="m9.2 9.2 5.6 5.6m0-5.6-5.6 5.6"/>'
  };
  var outdoors = /<p class="[^"]*\bdamp-outdoors\b[^"]*" data-t-out="([^"]+)" data-rh-out="([^"]+)"><span>([^<]*)<\/span><small>([^<]*)<\/small><\/p>/.exec(app);
  ok("the app's page shows the outdoor reading", outdoors);
  var tOut = outdoors ? Number(outdoors[1]) : 6, rhOut = outdoors ? Number(outdoors[2]) : 92;
  if (outdoors) {
    var o = D.assess(20, 50, tOut, rhOut, 0.75);
    equal("outdoor register", decode(outdoors[3]), D.format.temperature(o.tOutTenths) + " " + D.format.percent(o.rhOutPercent));
    equal("outdoor water", decode(outdoors[4]), D.format.grams(o.absoluteHumidityOutTenths));
  }
  var rooms = [];
  app.replace(/<article class="damp-card damp-room"([^>]*)>([\s\S]*?)<\/article>/g, function (_, attrs, body) {
    function data(name) { return Number(new RegExp('data-' + name + '="([^"]+)"').exec(attrs)[1]); }
    var room = D.assess(data("t-in"), data("rh-in"), tOut, rhOut, data("f"));
    var name = /<strong>([^<]+)<\/strong>/.exec(body)[1];
    var label = "room card " + name + " ";
    rooms.push({ name: name, a: room });
    var register = /<p class="damp-register-main"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/p><p class="damp-register-sub">([^<]*)<\/p>/.exec(body);
    ok(label + "has its register", register);
    if (register) {
      equal(label + "temperature", decode(register[1]), D.format.temperature(room.tInTenths));
      equal(label + "humidity", decode(register[2]), D.format.percent(room.rhInPercent));
      equal(label + "dew point", decode(register[3]), "Dew point " + D.format.temperature(room.dewPointInTenths));
    }
    var risk = /<p class="damp-risk"><b data-band="([^"]+)"><svg class="damp-glyph"[^>]*>([\s\S]*?)<\/svg>([^<]*)<\/b><span>([^<]*)<\/span><\/p>/.exec(body);
    ok(label + "has its risk", risk);
    if (risk) {
      equal(label + "band", risk[1], room.risk);
      equal(label + "band glyph", risk[2], GLYPHS[room.risk]);
      equal(label + "band word", risk[3], D.RISK_LABELS[room.risk]);
      equal(label + "coldest wall", decode(risk[4]), "coldest wall " + D.format.wallTemperature(room));
    }
    var verdict = /<p class="damp-verdict( is-open)?"><svg class="damp-glyph is-line"[^>]*>([\s\S]*?)<\/svg>([^<]*)<\/p>/.exec(body);
    ok(label + "has its verdict", verdict);
    if (verdict) {
      equal(label + "headline", verdict[3], D.HEADLINES[room.verdict]);
      equal(label + "Dew Blue only when it asks you to act", !!verdict[1], room.verdict === "open");
      equal(label + "verdict glyph", verdict[2], VERDICT_GLYPHS[room.verdict.split(".")[0]]);
    }
  });
  // The headline is "Open the window when it helps", so the example must
  // show a room where it helps and a room where it doesn't.
  ok("the app's page shows a room the window would help",
    rooms.some(function (r) { return r.a.verdict === "open"; }), rooms.map(function (r) { return r.a.verdict; }));
  ok("the app's page shows a room it wouldn't",
    rooms.some(function (r) { return r.a.verdict !== "open"; }), rooms.map(function (r) { return r.a.verdict; }));

  // The summary is the app's HomeSummary for the rooms shown.
  var ORDER = ["low", "watch", "high", "condensation"];
  var toOpen = rooms.filter(function (r) { return r.a.verdict === "open"; }).map(function (r) { return r.name; });
  var worst = rooms.map(function (r) { return r.a.risk; }).sort(function (x, y) { return ORDER.indexOf(y) - ORDER.indexOf(x); })[0];
  function list(names) {
    return names.length < 2 ? (names[0] || "") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }
  var summary = /<div class="damp-summary" data-band="([^"]+)">\s*<svg class="damp-glyph"[^>]*>([\s\S]*?)<\/svg>\s*<strong>([^<]*)<\/strong>\s*<span>([^<]*)<\/span>/.exec(app);
  ok("the app's page shows the home summary", summary);
  if (summary) {
    equal("summary band is the worst room's", summary[1], worst);
    equal("summary glyph", summary[2], GLYPHS[worst]);
    equal("summary title", summary[3], toOpen.length === 0 ? "No room needs airing" :
      toOpen.length === 1 ? "Open a window in 1 room" : "Open windows in " + toOpen.length + " rooms");
    equal("summary rooms", summary[4], list(toOpen));
  }

  // The levels section: each level's word, glyph and colour band agree.
  var levels = 0;
  app.replace(/<li><strong data-band="([^"]+)"><svg class="damp-glyph"[^>]*>([\s\S]*?)<\/svg>([^<]*)<\/strong>/g, function (_, band, glyph, word) {
    levels++;
    equal("level " + band + " glyph", glyph, GLYPHS[band]);
    equal("level " + band + " word", word, D.RISK_LABELS[band]);
  });
  equal("the page shows all four levels", levels, 4);
  faqMatchesThePage("app page", app);
}

if (fs.existsSync(path.join(SITE, "damp/ideal-humidity/index.html"))) {
  // The humidity guide. Its table is the highest whole-percent humidity a
  // room can hold before its coldest wall shows High, so the percent above
  // each figure must show High in the checker and the figure itself must not.
  // Every sentence that quotes a figure is rebuilt here from the readings it
  // describes.
  var guide = read("damp/ideal-humidity/index.html");
  var guideText = text(guide);
  var atRisk = function (a) { return a.risk === "high" || a.risk === "condensation"; };
  var ceiling = function (tIn, tOut, f) {
    for (var r = 1; r <= 100; r++) {
      if (atRisk(D.assess(tIn, r, tOut, 80, f))) { return r - 1; }
    }
    return 100;
  };
  var degrees = function (t) { return (t < 0 ? "\u2212" : "") + Math.abs(t) + "°C"; };
  var presetFactors = D.WALL_PRESETS.map(function (p) { return p.f; });

  var tableIn = Number(/<table class="example-table damp-ceilings" data-t-in="([^"]+)">/.exec(guide)[1]);
  var cells = 0, rows = [];
  guide.replace(/<tr data-t-out="([^"]+)"><th scope="row">([^<]*)<\/th>([\s\S]*?)<\/tr>/g, function (_, tOut, label, row) {
    tOut = Number(tOut);
    rows.push(tOut);
    equal("guide row label " + tOut, label, degrees(tOut));
    var factors = [];
    row.replace(/<td data-f="([^"]+)">([^<]*)<\/td>/g, function (_, f, shown) {
      cells++;
      f = Number(f);
      factors.push(f);
      var c = ceiling(tableIn, tOut, f);
      equal("guide ceiling at " + tOut + "°C outside, f " + f, shown, c + "%");
      ok("guide: one percent more shows High at " + tOut + "°C, f " + f,
        atRisk(D.assess(tableIn, c + 1, tOut, 80, f)));
    });
    equal("guide row " + tOut + " has the three wall types in order", factors.join(), presetFactors.join());
  });
  equal("the guide's table has every cell", cells, rows.length * 3);
  ok("the guide's table runs from mild to freezing", rows.length >= 4 && rows[0] >= 10 && rows[rows.length - 1] < 0, rows);

  // "In mild weather, below 60%": at the table's mildest row, 60% keeps
  // every wall type clear.
  presetFactors.forEach(function (f) {
    ok("guide: 60% is clear at " + rows[0] + "°C outside with f " + f, !atRisk(D.assess(tableIn, 60, rows[0], 80, f)));
  });

  // Figures marked as a ceiling quote that ceiling and nothing else.
  guide.replace(/<(span|p) data-claim="ceiling" data-t-in="([^"]+)" data-t-out="([^"]+)" data-f="([^"]+)">([\s\S]*?)<\/\1>/g,
    function (_, tag, tIn, tOut, f, body) {
      var c = ceiling(Number(tIn), Number(tOut), Number(f));
      var quoted = (text(body).match(/\d+%/g) || []);
      ok("guide quotes the ceiling for " + tIn + "°C in, " + tOut + "°C out, f " + f,
        quoted.length > 0 && quoted.every(function (q) { return q === c + "%"; }), quoted.join(" ") + " vs " + c + "%");
    });

  // The worked example: the coldest wall, and the percent either side of
  // the line.
  var c0 = ceiling(20, 0, 0.75);
  var under = D.assess(20, c0, 0, 80, 0.75), over = D.assess(20, c0 + 1, 0, 80, 0.75);
  var worked = "Its coldest wall is about " + D.format.temperature(under.wallTemperatureTenths) + ". Room air at " +
    c0 + "% is " + under.wallHumidityPercent + "% humid against that wall, just under the line. At " +
    (c0 + 1) + "% it reaches " + over.wallHumidityPercent + "%.";
  ok("guide's worked example: " + worked, guideText.indexOf(worked) >= 0);
  equal("the worked example reaches exactly the line", over.wallHumidityPercent, D.constants.HIGH_FROM);

  // The heating turned down: the same water at 17°C.
  var warm = D.assess(20, 55, 0, 80, 0.75);
  var cool = D.assess(17, D.relativeHumidity(D.vapourPressure(20, 55), 17), 0, 80, 0.75);
  var cooler = "its coldest wall is at " + warm.wallHumidityPercent + "%, in the " + D.RISK_LABELS[warm.risk] +
    " band. Turn the room down to 17°C with the same water in the air and it reads " + cool.rhInPercent +
    "%, while the coldest wall reaches " + cool.wallHumidityPercent + "%.";
  ok("guide's heating example: " + cooler, guideText.indexOf(cooler) >= 0);
  var coolerFaq = "A 20°C room at 55% has its coldest wall at " + warm.wallHumidityPercent +
    "% on a freezing day; turned down to 17°C with the same water, the room reads " + cool.rhInPercent +
    "% and the wall " + cool.wallHumidityPercent + "%.";
  ok("guide's heating answer: " + coolerFaq, guideText.indexOf(coolerFaq) >= 0);

  // "Is 60% too high?": the outdoor temperature at which 60% first shows
  // High, found to a tenth of a degree and quoted to the nearest degree.
  var firstHigh = function (f) {
    for (var t10 = 300; t10 >= -400; t10--) {
      if (atRisk(D.assess(20, 60, t10 / 10, 80, f))) { return t10 / 10; }
    }
    return null;
  };
  var typicalAt = firstHigh(0.75), solidAt = firstHigh(0.6);
  var sixty = "60% puts the coldest wall at the mould line once it's about " + Math.round(typicalAt) +
    "°C or colder outside; in a home with solid walls, once it's about " + Math.round(solidAt) + "°C or colder.";
  ok("guide's 60% answer: " + sixty, guideText.indexOf(sixty) >= 0);

  // The first answer repeats the short answer's ceilings.
  var ideal = "at 0°C outside, a room at 20°C stays clear of mould conditions up to about " + ceiling(20, 0, 0.75) +
    "% in a typical home, and up to about " + ceiling(20, 0, 0.6) + "% in an older home with solid walls.";
  ok("guide's first answer: " + ideal, guideText.indexOf(ideal) >= 0);

  faqMatchesThePage("humidity guide", guide);
}

// ---- the sources -----------------------------------------------------------
// Every explanatory damp page ends with a reference list generated by
// tools/damp-sources.js. A list edited by hand, a citation with no entry, an
// entry nothing cites and an "own choice" that no longer matches the engine
// all fail here, because a page that calls itself scientific must not cite
// what it doesn't use or use what it doesn't cite.
{
  var SRC = require("../tools/damp-sources.js");

  SRC.PAGES.forEach(function (relative) {
    var html = read(relative);
    var ids = SRC.idsOf(html);
    ok(relative + " has a sources list", ids && ids.length > 0);
    if (!ids) { return; }
    equal(relative + ": sources list is as generated (run node tools/damp-sources.js)", SRC.apply(html) === html, true);

    var section = /<section class="damp-sources"[\s\S]*?<\/section>/.exec(html);
    ok(relative + ": sources section exists", section);
    var outside = section ? html.replace(section[0], "") : html;
    var cited = {};
    outside.replace(/href="#src-([a-z0-9]+)"/g, function (_, id) { cited[id] = true; });

    Object.keys(cited).forEach(function (id) {
      ok(relative + ": the citation #src-" + id + " has an entry", html.indexOf('id="src-' + id + '"') >= 0);
    });
    ids.filter(function (id) { return id.indexOf("own:") !== 0; }).forEach(function (id) {
      ok(relative + ": " + id + " is cited in the text", cited[id] === true);
    });

    // Our own choices, read back from the engine that decides them.
    var figures = {
      WATCH_FROM: D.constants.WATCH_FROM + "% at the wall",
      DRYING_THRESHOLD_TENTHS: D.format.grams(D.constants.DRYING_THRESHOLD_TENTHS),
      WALL_PRESETS: D.WALL_PRESETS.filter(function (p) { return !p.isDefault; })
        .map(function (p) { return p.f.toFixed(2); }).join(" and "),
      SHORT_AND_WIDE_BELOW_TENTHS: "Below " + D.constants.SHORT_AND_WIDE_BELOW_TENTHS / 10 + "°C outside"
    };
    html.replace(/<div id="own-([a-z0-9]+)" data-constant="([A-Z_]+)"><dt>([^<]*)<\/dt>/g, function (_, id, constant, figure) {
      equal(relative + ": own choice " + id + " says what the engine does", decode(figure), figures[constant]);
    });

    // Mould needs 80% for weeks, not days: the standards judge it over a
    // month (BS EN ISO 13788) or 30 days (ASHRAE 160, 2009 to 2016).
    ok(relative + " never says mould needs 80% for days", !/80%[^.]*for days/.test(text(html)));
  });

  // The app's page sends its readers to the guide's list.
  var appPage = read("damp/index.html");
  ok("app page links to the sources", appPage.indexOf('href="/damp/ideal-humidity/#sources"') >= 0);
  ok("app page never says mould needs 80% for days", !/for days/.test(text(appPage)));

  // The typical wall is BRE IP1/06's minimum.
  var typical = D.WALL_PRESETS.filter(function (p) { return p.isDefault; })[0];
  ok("the typical wall is BRE IP1/06's 0.75", typical.f === 0.75 && SRC.SOURCES.ward2006.use.indexOf("0.75") >= 0);

  // 216.7 is the ideal gas law: 100 × 1000 ÷ 461.5, to the tenth it is quoted.
  equal("216.7 is 100 × 1000 ÷ 461.5", Math.round(100 * 1000 / 461.5 * 10) / 10, D.constants.AH_FACTOR);

  // The dew point page's accuracy claim, against Murphy and Koop's (2005)
  // equation 10 for liquid water (Pa, kelvin), solved for the dew point by
  // bisection so the comparison is of the figures a reader sees.
  var murphyKoop = function (t) {
    var T = t + 273.15;
    return Math.exp(54.842763 - 6763.22 / T - 4.210 * Math.log(T) + 0.000367 * T +
      Math.tanh(0.0415 * (T - 218.8)) * (53.878 - 1331.22 / T - 9.44523 * Math.log(T) + 0.014025 * T)) / 100;
  };
  approx("Murphy and Koop give 611.657 Pa at the triple point", murphyKoop(0.01) * 100, 611.657, 1e-5);
  var worst = function (lo, hi) {
    var rel = 0, dew = 0;
    for (var x = lo * 10; x <= hi * 10; x++) {
      var t = x / 10, e = murphyKoop(t);
      rel = Math.max(rel, Math.abs(D.saturationVapourPressure(t) / e - 1));
      var g = Math.log(e / 6.112), td = 243.5 * g / (17.67 - g);
      dew = Math.max(dew, Math.abs(td - t));
    }
    return { rel: rel, dew: dew };
  };
  var core = worst(-30, 35), whole = worst(-40, 60);
  ok("Bolton is within 0.2% of Murphy and Koop from −30 to 35°C", core.rel < 0.002, core.rel);
  ok("which moves a dew point by less than 0.03°C", core.dew < 0.03, core.dew);
  ok("and the dew point is within 0.2°C from −40 to 60°C", whole.dew < 0.2, whole.dew);
  var accuracy = text(/<li data-claim="accuracy">[\s\S]*?<\/li>/.exec(read("damp/dew-point-calculator/index.html"))[0]);
  ["within 0.2% from −30 to 35°C", "less than 0.03°C", "within 0.2°C of the reference across the calculator's whole range, −40 to 60°C"]
    .forEach(function (claim) { ok("the dew point page says: " + claim, accuracy.indexOf(claim) >= 0); });
  ok("the calculator's whole range is −40 to 60°C",
    D.constants.MIN_TEMPERATURE === -40 && D.constants.MAX_TEMPERATURE === 60);
}

// ---- the price -----------------------------------------------------------
// Ans Damp is free to try for 7 days, then one price, once: £3.99 since the
// owner's decision of 19 December 2026 (it was £1.99). Every place the site
// names it must name this one, so a price change that misses a page fails
// here. The /damp/ share card prints it too, and no test can read an image:
// redraw assets/images/damp-social-card.png whenever this changes.

{
  var DAMP_PRICE = "£3.99";
  var priced = [];
  DAMP_PAGES.forEach(function (relative) { priced.push([relative, read(relative)]); });
  var privacySection = /\n## Ans Damp\n[\s\S]*?(?=\n## )/.exec(read("privacy.md"));
  ok("privacy has an Ans Damp section", privacySection);
  priced.push(["privacy.md, Ans Damp", privacySection ? privacySection[0] : ""]);
  read("support.md").replace(/\s+/g, " ").split(/(?<=[.?!]) /).forEach(function (sentence) {
    if (/Ans Damp/.test(sentence)) { priced.push(["support.md", sentence]); }
  });
  var homeDamp = /<article class="family-member family-damp">[\s\S]*?<\/article>/.exec(read("index.html"));
  if (homeDamp) { priced.push(["the homepage's Damp third", homeDamp[0]]); }
  read("llms.txt").split("\n").forEach(function (line) {
    if (/Ans Damp|anscalc\.com\/damp\//.test(line)) { priced.push(["llms.txt", line]); }
  });
  var named = 0;
  priced.forEach(function (place) {
    (place[1].match(/£\d+(?:\.\d+)?/g) || []).forEach(function (price) {
      named++;
      equal(place[0] + " names Ans Damp's price", price, DAMP_PRICE);
    });
  });
  ok("the app's page, privacy and support all name the price", named >= 9, named);
}

// ---- what stays free ----------------------------------------------------
// The owner's decision of 19 December 2026: Check is free for ever, and the
// home (every room, HomeKit and Shortcuts readings, History and the
// widgets' advice) waits on the trial or the unlock. Until 20 December the
// site said a room's readings stayed free after the trial and that the app
// kept no history; nothing may say either again.

{
  var places = DAMP_PAGES.map(function (relative) { return [relative, read(relative)]; })
    .concat([["privacy.md", read("privacy.md")], ["support.md", read("support.md")], ["llms.txt", read("llms.txt")]]);
  var homeThird = /<article class="family-member family-damp">[\s\S]*?<\/article>/.exec(read("index.html"));
  if (homeThird) { places.push(["the homepage's Damp third", homeThird[0]]); }
  places.forEach(function (place) {
    var claim = /readings? (?:stays? |are |is )?free|keeps no history|has no charts/i.exec(plain(text(place[1])));
    ok(place[0] + " leaves only Check free after the trial", !claim, claim && claim[0]);
  });
  ok("the app's page says Check stays free", /Check stays free/.test(text(read("damp/index.html"))));
  // History keeps every reading for 400 days since build 16, and draws any
  // range from 24 hours to a year since build 17 (the app's UnlockView says
  // "Every reading kept for 400 days").
  ok("privacy says what History keeps", /keeps each room's readings for 400 days/.test(read("privacy.md").replace(/\s+/g, " ")));
  ok("the app page says what History keeps", /History of every reading for 400 days/.test(read("damp/index.html")) &&
    !/a week of each room/.test(read("damp/index.html")));
}

// ---- the HomePod guide --------------------------------------------------
// /damp/homepod/ is the app's own HomePod guide (ShortcutsGuideView), in the
// same order and words, with room to explain. The two links it shares with
// the app are the app's (DampLinks.homePodShortcut and DampLinks.updateHomePod,
// 20 December 2026): change one there and change it here.

{
  var homepod = read("damp/homepod/index.html");
  faqMatchesThePage("HomePod guide", homepod);
  ok("the HomePod guide hands over the app's shortcut",
    homepod.indexOf('href="https://www.icloud.com/shortcuts/71a354b482dd420b96e0e39bb2794d95"') >= 0);
  ok("and sends people to Apple's own update steps",
    homepod.indexOf('href="https://support.apple.com/105005"') >= 0);
  var rungs = homepod.match(/<span class="example-rung-label">Step \d+<\/span>/g) || [];
  equal("the guide has the app's five steps", rungs.length, 5);
  var shortVersion = /<ol class="damp-short-steps">([\s\S]*?)<\/ol>/.exec(homepod);
  equal("and the short version has one line for each", shortVersion ? (shortVersion[1].match(/<li>/g) || []).length : 0, 5);
  // The picture's size attributes are its real size, so the page never
  // jumps when it arrives, and it is described for anyone who can't see it.
  var shot = /<img src="\/(assets\/images\/screenshots\/damp-homepod-shortcut\.png)" width="(\d+)" height="(\d+)"[^>]*\balt="([^"]{40,})"/.exec(homepod);
  ok("the guide shows the finished shortcut, described", shot);
  if (shot) {
    var png = fs.readFileSync(path.join(SITE, shot[1]));
    equal("the picture's width is its own", png.readUInt32BE(16), +shot[2]);
    equal("the picture's height is its own", png.readUInt32BE(20), +shot[3]);
  }
  var card = /^og_image: \/(.+)$/m.exec(homepod);
  ok("the guide has its own share image", card && /homepod/.test(card[1]) && fs.existsSync(path.join(SITE, card[1])), card && card[1]);
  ok("the app's page points to the guide", /href="\/damp\/homepod\/"/.test(read("damp/index.html")));
  ok("support points to the guide", /\]\(\/damp\/homepod\/\)/.test(read("support.md")));

  // Picking the readings again. The shared shortcut's import questions ask
  // for the sensors but not the readings beside them, and the owner's
  // Kitchen shortcut logged Front Bedroom's figures until Current
  // Temperature and Current Relative Humidity were picked again (22 December
  // 2026; inferred from his tests, not confirmed by Apple). A shared copy
  // with questions for the readings did not help, so the original link
  // stays and picking them again is a step of its own, as in the app's
  // guide. The troubleshooting says it again, beside the app's warning.
  var section = function (id) {
    var m = new RegExp('<section[^>]*\\bid="' + id + '"[\\s\\S]*?</section>').exec(homepod);
    return m ? text(m[0]).trim() : "";
  };
  var importing = section("get");
  ok("step 2 says to pick both readings again, always",
    /Current Temperature/.test(importing) && /Current Relative Humidity/.test(importing) && /always/i.test(importing),
    importing.slice(0, 80));
  ok("step 4 repeats steps 2 and 3 for every room", /repeat steps 2 and 3/.test(section("rooms")));
  ok("step 5 says where to check what arrived", /What Shortcuts Sent/.test(section("open")));
  var trouble = section("troubleshooting");
  ok("the guide has a troubleshooting list", trouble.length > 0);
  [["two rooms with one reading", /Two rooms show the same reading\?[^?]*readings again/],
   ["a copied shortcut or changed sensor", /changed a sensor\?[^?]*again/],
   ["a blank reading", /A blank reading\?[^?]*Update the HomePod/],
   ["nothing arriving", /Nothing arrives\?[^?]*switched on/]].forEach(function (line) {
    ok("troubleshooting covers " + line[0], line[1].test(trouble), trouble);
  });

  // Short, because people skim (owner, 22 December 2026: "Make sure it's
  // not too wordy again"). A step that needs more than this is two steps,
  // or a troubleshooting line.
  ["update", "get", "turn-on", "rooms", "open"].forEach(function (id) {
    var words = section(id).split(/\s+/).length;
    ok("step " + id + " stays short (" + words + " words)", words <= 80, words);
  });
  var troubleBlock = /<section[^>]*\bid="troubleshooting"[\s\S]*?<\/section>/.exec(homepod);
  ((troubleBlock && troubleBlock[0].match(/<li>[\s\S]*?<\/li>/g)) || []).forEach(function (li) {
    var words = text(li).trim().split(/\s+/).length;
    ok("a troubleshooting line stays short (" + words + " words)", words <= 25, text(li));
  });
  // Someone here is setting up a HomePod, so nothing turns them to typing a
  // reading in (owner, 22 December 2026: "why are they talking about
  // manually typing in readings while we're setting a home pod up???"). The
  // same holds for the HomePod answers on the app page and in support. A
  // step may still say to type the room's name, and the FAQ to check a high
  // reading against a hygrometer: neither is typing a reading in. The
  // shortcut's own name has "Reading" in it, so it is set aside first, and
  // every heading, paragraph and list item ends a sentence.
  var turnsToTyping = function (label, s) {
    var found = s.replace(/Log A Room Reading/g, "the shortcut").split(/[.?!]/).filter(function (sentence) {
      return /\b(?:typ(?:e|es|ed|ing)|enter(?:s|ed|ing)?|by hand|manual(?:ly)?)\b/i.test(sentence) &&
        /\breadings?\b/i.test(sentence);
    });
    ok(label + " never turns to typing a reading in", s.trim().length > 0 && found.length === 0,
      found.join(" | ") || "(nothing to check)");
  };
  var sentences = function (html) {
    return text(html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<\/(?:h[1-6]|p|li|dt|dd|figcaption|summary)>/g, ".$&"));
  };
  turnsToTyping("the HomePod guide", sentences(homepod));
  ok("the guide still says to type the room's name", /type its name/.test(section("get")));
  var answer = /<h3>Does it work with a HomePod\?<\/h3>\s*<p>([\s\S]*?)<\/p>/.exec(read("damp/index.html"));
  turnsToTyping("the app page's HomePod answer", answer ? sentences(answer[1]) : "");
  var support = read("support.md");
  ["Ans Damp doesn't show my HomePod's readings.", "Two rooms in Ans Damp show the same HomePod reading."].forEach(function (title) {
    var at = support.indexOf("**" + title + "**");
    turnsToTyping("support's \"" + title + "\"", at < 0 ? "" : support.slice(at).split(/\n\s*\n/)[0]);
  });
  ok("support answers two rooms with one reading", /Two rooms in Ans Damp show the same HomePod reading/.test(read("support.md")));
}

// An extractor fan replaces the air it removes with air from outside, so it
// can't dry a room a window can't (Mat, 24 December 2026). It helps only
// while steam is being made, so no page or sentence may offer it as the
// better way to dry a room.
ok("nothing offers an extractor fan as the better way to dry a room",
  [read("assets/js/damp.js")].concat(DAMP_PAGES.map(read)).every(function (s) {
    return !/extractor fan or a dehumidifier/i.test(s) && !/extractor fan[^.]*(?:dry|do) (?:this|the) room better/i.test(s);
  }));

// ---- figures stay whole -------------------------------------------------
// The engine's figures are held together above; this holds the pages' own
// prose to the same rule, so no line on any damp page ends on "5.6" or
// "g/" with the rest of the figure on the next. Structured data is left
// plain: it is never laid out.

DAMP_PAGES.forEach(function (relative) {
  var visible = text(read(relative).replace(/^---\n[\s\S]*?\n---\n/, ""));
  var loose = visible.match(/\d (?:g\b|hPa\b|J\/)|≈ |g\/m³/g);
  ok(relative + ": every figure is held to its unit and every g/m³ to its m³", !loose, loose && loose.join(" · "));
});

// ---- the mark --------------------------------------------------------------
// Ans Damp's mark is the owner's choice of 19 December 2026: the family
// wordmark over a house in outline with one drop inside it. Its geometry is
// the app's (DampMarkGeometry in DampShared, and the brand addendum's "The
// mark"): the house's centre line and wall, the drop's tip, centre and
// radius. They are rebuilt here the way the app builds them, so every Damp
// mark the site draws is checked against the numbers rather than against a
// copy of itself, and a hand-edit to one page fails.

{
  var HOUSE_LINE = [[200, 340], [200, 285], [240, 250], [280, 285], [280, 340]];
  var WALL = 9, DROP_TIP = [240, 286], DROP_CENTRE = [240, 317], DROP_RADIUS = 13;
  // A convex polygon's edges moved outward by `distance` (inward when
  // negative), each corner where its two moved edges meet: a mitre.
  var offset = function (polygon, distance) {
    var n = polygon.length, cx = 0, cy = 0;
    polygon.forEach(function (p) { cx += p[0] / n; cy += p[1] / n; });
    var edges = polygon.map(function (a, i) {
      var b = polygon[(i + 1) % n], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var nx = (b[1] - a[1]) / length, ny = -(b[0] - a[0]) / length;
      if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
      return { x: a[0] + nx * distance, y: a[1] + ny * distance, nx: nx, ny: ny };
    });
    return polygon.map(function (_, i) {
      var p = edges[(i + n - 1) % n], q = edges[i];
      var c1 = p.nx * p.x + p.ny * p.y, c2 = q.nx * q.x + q.ny * q.y;
      var det = p.nx * q.ny - q.nx * p.ny;
      return [(c1 * q.ny - c2 * p.ny) / det, (p.nx * c2 - q.nx * c1) / det];
    });
  };
  var num = function (v) { return (Math.round(v * 1000) / 1000).toFixed(3).replace(/\.?0+$/, ""); };
  var ring = function (points) {
    return "M" + points.map(function (p) { return num(p[0]) + " " + num(p[1]); }).join(" L") + " Z";
  };
  var house = ring(offset(HOUSE_LINE, WALL / 2)) + " " + ring(offset(HOUSE_LINE, -WALL / 2));
  // The drop's sides run from its tip, tangent to its circle; the arc goes
  // the long way round, through the foot.
  var reach = Math.hypot(DROP_TIP[0] - DROP_CENTRE[0], DROP_TIP[1] - DROP_CENTRE[1]);
  var spread = Math.acos(DROP_RADIUS / reach);
  var towardTip = Math.atan2(DROP_TIP[1] - DROP_CENTRE[1], DROP_TIP[0] - DROP_CENTRE[0]);
  var tangent = function (angle) {
    return num(DROP_CENTRE[0] + DROP_RADIUS * Math.cos(angle)) + " " + num(DROP_CENTRE[1] + DROP_RADIUS * Math.sin(angle));
  };
  var drop = "M" + num(DROP_TIP[0]) + " " + num(DROP_TIP[1]) + " L" + tangent(towardTip - spread) +
    " A" + DROP_RADIUS + " " + DROP_RADIUS + " 0 1 0 " + tangent(towardTip + spread) + " Z";
  var device = '<g class="damp-device"><path fill-rule="evenodd" d="' + house + '" /><path class="damp-drop" d="' + drop + '" /></g>';

  equal("the house is the app's, outside then inside", house,
    "M195.5 344.5 L195.5 282.958 L240 244.021 L284.5 282.958 L284.5 344.5 Z M204.5 335.5 L204.5 287.042 L240 255.979 L275.5 287.042 L275.5 335.5 Z");
  equal("the drop is the app's", drop, "M240 286 L228.198 311.548 A13 13 0 1 0 251.802 311.548 Z");

  // The wordmark is the family's, letter for letter: the calculator's.
  var wordmark = /<div class="product-lockup"[\s\S]*?<path fill="currentColor" fill-rule="evenodd" d="([^"]+)"/.exec(read("calculator/index.html"));
  ok("the calculator's page draws the family wordmark", wordmark);

  var marks = [], pages = [];
  var walkMarks = function (dir) {
    fs.readdirSync(path.join(SITE, dir)).forEach(function (name) {
      var rel = dir ? dir + "/" + name : name;
      if (fs.statSync(path.join(SITE, rel)).isDirectory()) {
        if (!/^(\.|_(?!layouts$|includes$)|tests$|tools$|node_modules$)/.test(name)) walkMarks(rel);
      } else if (/\.html$/.test(name)) {
        var html = fs.readFileSync(path.join(SITE, rel), "utf8");
        pages.push([rel, html]);
        (html.match(/<svg[^>]*>(?:(?!<\/svg>)[\s\S])*?class="damp-device"[\s\S]*?<\/svg>/g) || [])
          .forEach(function (svg) { marks.push([rel, svg]); });
      }
    });
  };
  walkMarks("");
  ["damp/index.html", "damp/checker/index.html", "damp/ideal-humidity/index.html"].forEach(function (relative) {
    ok(relative + " draws the Damp mark", marks.some(function (m) { return m[0] === relative; }));
  });
  var homeDampThird = /<article class="family-member family-damp">[\s\S]*?<\/article>/.exec(read("index.html"));
  if (homeDampThird) {
    ok("the homepage's Damp third draws the Damp mark", homeDampThird[0].indexOf(device) >= 0);
  }
  marks.forEach(function (m) {
    var devices = m[1].match(/<g class="damp-device">[\s\S]*?<\/g>/g) || [];
    ok(m[0] + ": one house and drop in the mark", devices.length === 1, devices.length);
    equal(m[0] + ": the house and drop are the app's", devices[0], device);
    ok(m[0] + ": over the family wordmark", wordmark && m[1].indexOf('d="' + wordmark[1] + '"') >= 0);
    ok(m[0] + ": in the 480 × 360 master's space", /<svg viewBox="0 0 480 360"/.test(m[1]));
  });
  var stale = pages.filter(function (page) { return /M228 266\.5 Q240 266\.5/.test(page[1]); });
  ok("no page still draws the old mark's hanging drop", stale.length === 0,
    stale.map(function (page) { return page[0]; }).join(", "));
}

// ---- launch day ----------------------------------------------------------
// Until Ans Damp is on sale its pages are live but unannounced. App Review
// opens /damp/, /privacy and /support from the listing, so those go up at
// submission; the homepage, the family menu, the footer, the sitemap and
// llms.txt leave the Damp pages out until launch day (owner, 17 December
// 2026). One fact decides all five, and it is the App Store switch: blank
// means not on sale. Filling in the switch without the launch commit fails
// here, and so does the launch commit without the switch.

{
  var config = read("_config.yml");
  var setting = function (key) {
    var m = new RegExp("^" + key + ":[ \\t]*(.*)$", "m").exec(config);
    return m ? m[1].replace(/(^|\s)#.*$/, "").trim() : null;
  };
  var unquote = function (v) { return v.replace(/^"(.*)"$|^'(.*)'$/, "$1$2"); };
  var rawUrl = setting("damp_appstore_url"), rawId = setting("damp_appstore_id");
  ok("_config.yml has both Damp switches", rawUrl !== null && rawId !== null);
  [["damp_appstore_url", rawUrl], ["damp_appstore_id", rawId]].forEach(function (pair) {
    ok(pair[0] + " is blank rather than \"\", which Liquid reads as true", !/^(""|'')$/.test(pair[1] || ""), pair[1]);
  });
  var url = unquote(rawUrl || ""), id = unquote(rawId || "");
  var launched = url !== "";
  ok("the Damp URL and id are filled in together", (url === "") === (id === ""),
    "url " + JSON.stringify(url) + ", id " + JSON.stringify(id));
  if (launched) {
    var listing = /^https:\/\/apps\.apple\.com\/app\/(?:[a-z0-9-]+\/)?id(\d+)$/.exec(url);
    ok("the Damp URL is the geo-neutral App Store link", listing, url);
    ok("the Damp id is the number in that link", listing && listing[1] === id, id);
  }

  var when = launched ? "on sale, " : "before launch, ";
  var agrees = function (what, listsDamp) {
    ok(when + what + (launched ? " lists Damp" : " leaves Damp out"), listsDamp === launched,
      listsDamp ? "lists Damp" : "leaves Damp out");
  };
  var nav = function (layout, cls) {
    var m = new RegExp('<nav class="' + cls + '"[\\s\\S]*?</nav>').exec(layout);
    return m ? m[0] : "";
  };
  var layout = read("_layouts/default.html");
  var familyMenu = nav(layout, "site-nav family-nav"), footer = nav(layout, "footer-nav");
  ok("the layout has its family menu and footer", familyMenu && footer);

  agrees("the sitemap", !/^defaults:[\s\S]*?path:[ \t]*"?damp"?[ \t]*\n[ \t]*values:[ \t]*\n[ \t]*sitemap:[ \t]*false/m.test(config));
  agrees("the homepage", /href="\/damp\//.test(read("index.html")));
  agrees("the family menu", /href="\/damp\/"/.test(familyMenu));
  agrees("the footer", /href="\/damp\/"/.test(footer));
  agrees("llms.txt", /https:\/\/anscalc\.com\/damp\//.test(read("llms.txt")));

  if (!launched) {
    ok("before launch, the homepage does not name Ans Damp", !/Ans Damp/.test(read("index.html")));
    // Support is the one exception: App Review opens it, and its damp
    // answer points at the free checker, which is live from submission.
    var linking = [];
    var walk = function (dir) {
      fs.readdirSync(path.join(SITE, dir)).forEach(function (name) {
        var rel = dir ? dir + "/" + name : name;
        if (fs.statSync(path.join(SITE, rel)).isDirectory()) {
          if (!/^(\.|_(?!layouts$|includes$)|damp$|tests$|tools$|node_modules$)/.test(name)) walk(rel);
        } else if (/\.(html|md|txt|xml|json)$/.test(name) && rel !== "support.md" &&
            /(href="|\]\()(https:\/\/anscalc\.com)?\/damp\//.test(fs.readFileSync(path.join(SITE, rel), "utf8"))) {
          linking.push(rel);
        }
      });
    };
    walk("");
    ok("before launch, nothing outside /damp/ links to it but support", linking.length === 0, linking.join(", "));
  }

  // Twelve links side by side crushed the footer's brand column to a word a
  // line, even at 1440px; stacked, the links get the whole width.
  var footerLinks = (footer.match(/<a /g) || []).length;
  if (footerLinks >= 12) {
    var footerRule = /(?:^|\n)\.footer-inner \{([^}]*display:[ \t]*grid[^}]*)\}/.exec(read("assets/css/style.css"));
    ok("with " + footerLinks + " footer links the brand sits above them",
      footerRule && !/grid-template-columns/.test(footerRule[1]), footerRule && footerRule[1].trim());
  }
}

console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
