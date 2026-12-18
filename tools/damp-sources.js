/*
  The sources behind the damp pages, written once.

  Each damp page that explains the maths ends with a Sources section. Its
  list is generated from the entries below, so a citation reads the same on
  every page, and tests/damp.test.js fails if a page's list has been edited
  by hand, if the text cites something the list doesn't hold, or if the list
  holds something the text never cites.

      node tools/damp-sources.js          rewrite every page's list
      node tools/damp-sources.js --check  exit 1 if any page is out of date

  A page asks for its list with a marker, naming entries in the order it
  wants them within each group:

      <!-- damp-sources: bolton1980 iso13788 own:watch70 -->
      …generated…
      <!-- /damp-sources -->

  The app has the same bibliography in DAMP-SPEC.md, with the same citation
  forms and links: §15 holds what the app cites and §16 what only the site
  cites, so the two sections together are this file. Change both at once.
  Every link was fetched on 17 and 18 December 2026. Fetch them again
  before relying on them.

  The "own" entries are Ans Damp's own choices. They change the advice and
  come from no standard, so they are listed as ours rather than passed off
  as anyone else's. Each names the engine constant that decides it, and the
  test reads that constant back.
*/
"use strict";

var fs = require("fs");
var path = require("path");

var ROOT = path.resolve(__dirname, "..");

var PAGES = [
  "damp/ideal-humidity/index.html",
  "damp/checker/index.html",
  "damp/dew-point-calculator/index.html"
];

var GROUPS = [
  ["physics", "The physics"],
  ["standards", "Building standards"],
  ["mould", "Mould research"],
  ["health", "Health, warmth and airing"],
  ["homes", "Homes and the law"]
];

// cite: the form the text uses, and the label the list shows.
// ref: the full reference, as HTML. links: [href, text] pairs.
// use: what the pages rest on it for.
var SOURCES = {
  bolton1980: {
    group: "physics",
    cite: "Bolton (1980)",
    ref: "Bolton, D. (1980). The computation of equivalent potential temperature. <i>Monthly Weather Review</i> 108, 1046–1053.",
    links: [["https://doi.org/10.1175/1520-0493(1980)108%3C1046:TCOEPT%3E2.0.CO;2", "doi:10.1175/1520-0493(1980)108&lt;1046:TCOEPT&gt;2.0.CO;2"]],
    use: "The saturation vapour pressure over water, its equation 10: e<sub>s</sub> = 6.112·exp(17.67T ÷ (T + 243.5)). The dew point is its exact inverse."
  },
  murphykoop2005: {
    group: "physics",
    cite: "Murphy and Koop (2005)",
    ref: "Murphy, D. M. and Koop, T. (2005). Review of the vapour pressures of ice and supercooled water for atmospheric applications. <i>Quarterly Journal of the Royal Meteorological Society</i> 131, 1539–1565.",
    links: [["https://doi.org/10.1256/qj.04.94", "doi:10.1256/qj.04.94"]],
    use: "The reference formula for liquid water, down to well below freezing, that Bolton's formula is checked against."
  },
  idealgas: {
    group: "physics",
    cite: "The ideal gas law",
    ref: "The ideal gas law for water vapour: AH = e ÷ (R<sub>v</sub>T), with R<sub>v</sub> = 461.5&nbsp;J/&#8288;(kg·K), the gas constant divided by the molar mass of water. Textbook physics; no paper is cited for it.",
    links: [],
    use: "Absolute humidity. For e in hPa and AH in g/&#8288;m³ it becomes 216.7·e ÷ (T + 273.15), with T in °C."
  },
  iso13788: {
    group: "standards",
    cite: "BS EN ISO 13788",
    ref: "ISO 13788:2012, published in the UK as BS EN ISO 13788. <i>Hygrothermal performance of building components and building elements — Internal surface temperature to avoid critical surface humidity and interstitial condensation — Calculation methods.</i> Reviewed and confirmed by ISO in 2023.",
    links: [["https://www.iso.org/standard/51615.html", "iso.org"]],
    use: "The temperature factor f = (T<sub>wall</sub> − T<sub>out</sub>) ÷ (T<sub>in</sub> − T<sub>out</sub>) that places the coldest wall, and 80% humidity at a surface, as a monthly mean, as the line for mould growth."
  },
  ward2006: {
    group: "standards",
    cite: "BRE IP1/06",
    ref: "Ward, T. I. (2006). <i>Assessing the effects of thermal bridging at junctions and around openings.</i> BRE Information Paper IP1/06.",
    links: [["https://bregroup.com/store/bookshop/assessing-the-effects-of-thermal-bridging-at-junctions-and-around-openings-downloadable-version", "bregroup.com"]],
    use: "A temperature factor of at least 0.75 at junctions in homes (0.50 in offices and shops), as cited by the Building Regulations' Approved Documents L. The typical home's wall."
  },
  ashrae160: {
    group: "standards",
    cite: "ASHRAE 160",
    ref: "ANSI/ASHRAE Standard 160-2016. <i>Criteria for moisture-control design analysis in buildings.</i> ASHRAE.",
    links: [["https://webstore.ansi.org/standards/ashrae/ansiashrae1602016", "webstore.ansi.org"]],
    use: "The American design standard. Its 2016 edition replaced its simple 80% rule with a mould index that predicts the risk."
  },
  glass2017: {
    group: "standards",
    cite: "Glass et al. (2017)",
    ref: "Glass, S. V., Gatland, S. D., Ueno, K. and Schumacher, C. J. (2017). Analysis of improved criteria for mold growth in ASHRAE Standard 160 by comparison with field observations. In <i>Advances in Hygrothermal Performance of Building Envelopes</i>, ASTM STP 1599, 1–27.",
    links: [["https://research.fs.usda.gov/download/treesearch/55524.pdf", "research.fs.usda.gov"]],
    use: "ASHRAE 160's mould rule from 2009: the air against a surface averaging under 80% over 30 days, a criterion it took from the International Energy Agency's Annex 14."
  },
  hukka1999: {
    group: "mould",
    cite: "Hukka and Viitanen (1999)",
    ref: "Hukka, A. and Viitanen, H. A. (1999). A mathematical model of mould growth on wooden material. <i>Wood Science and Technology</i> 33, 475–485.",
    links: [["https://doi.org/10.1007/s002260050131", "doi:10.1007/s002260050131"]],
    use: "The Finnish model of how fast mould grows on wood at a given humidity and temperature, built from laboratory tests."
  },
  ojanen2010: {
    group: "mould",
    cite: "Ojanen et al. (2010)",
    ref: "Ojanen, T., Viitanen, H., Peuhkuri, R., Lähdesmäki, K., Vinha, J. and Salminen, K. (2010). Mold growth modeling of building structures using sensitivity classes of materials. <i>Proceedings of Buildings XI</i>, ASHRAE.",
    links: [["https://web.ornl.gov/sci/buildings/conf-archive/2010%20B11%20papers/104_Ojanen.pdf", "web.ornl.gov"]],
    use: "The Finnish mould model extended to other building materials: mould needs at least 80% on wood and other sensitive materials, and 85% on more resistant ones."
  },
  arundel1986: {
    group: "health",
    cite: "Arundel et al. (1986)",
    ref: "Arundel, A. V., Sterling, E. M., Biggin, J. H. and Sterling, T. D. (1986). Indirect health effects of relative humidity in indoor environments. <i>Environmental Health Perspectives</i> 65, 351–361.",
    links: [["https://doi.org/10.1289/ehp.8665351", "doi:10.1289/ehp.8665351"]],
    use: "The review behind the usual 40 to 60%: most of humidity's effects on health are smallest in that range."
  },
  who2009: {
    group: "health",
    cite: "WHO (2009)",
    ref: "World Health Organization (2009). <i>WHO guidelines for indoor air quality: dampness and mould.</i> WHO Regional Office for Europe.",
    links: [["https://www.who.int/publications/i/item/9789289041683", "who.int"]],
    use: "Damp and mould raise the risk of respiratory symptoms, respiratory infections and worse asthma. No safe humidity figure can be set, so damp should be prevented, and put right when it occurs."
  },
  ukgov2023: {
    group: "health",
    cite: "UK government guidance (2023)",
    ref: "Ministry of Housing, Communities and Local Government, Department of Health and Social Care and UK Health Security Agency (2023, updated 1 April 2026). <i>Understanding and addressing the health risks of damp and mould in the home.</i>",
    links: [["https://www.gov.uk/government/publications/damp-and-mould-understanding-and-addressing-the-health-risks-for-rented-housing-providers", "gov.uk"]],
    use: "Damp and mould affect the airways and lungs, and children, older people and people with health conditions are most at risk."
  },
  who2018: {
    group: "health",
    cite: "WHO (2018)",
    ref: "World Health Organization (2018). <i>WHO Housing and health guidelines.</i>",
    links: [["https://www.ncbi.nlm.nih.gov/books/NBK535294/", "ncbi.nlm.nih.gov"]],
    use: "Homes should be warm enough to protect health from the cold, and 18°C is proposed as a safe indoor temperature in cold weather."
  },
  uba2024: {
    group: "health",
    cite: "German Environment Agency (2024)",
    ref: "Umweltbundesamt (2024). <i>Wie lüfte ich richtig? Tipps und Tricks zur Schimmelvermeidung.</i> Updated 13 December 2024, in German.",
    links: [["https://www.umweltbundesamt.de/themen/gesundheit/umwelteinfluesse-auf-den-menschen/schimmel/wie-luefte-ich-richtig-tipps-tricks-zur", "umweltbundesamt.de"]],
    use: "40 to 60% indoors. In winter, air two or three times a day for about five minutes per room with the windows wide open; a window left tilted for long costs heat and chills the wall beside it."
  },
  cse2025: {
    group: "health",
    cite: "Centre for Sustainable Energy (2025)",
    ref: "Centre for Sustainable Energy (2025). <i>Condensation, damp and mould.</i> Reviewed December 2025. The NHS's page on damp and mould now sends readers here.",
    links: [["https://www.cse.org.uk/advice/condensation-damp-and-mould/", "cse.org.uk"]],
    use: "UK advice: keep humidity between 40 and 60%, catch steam where it starts, move furniture away from walls, and set a dehumidifier below 60%."
  },
  est2026: {
    group: "homes",
    cite: "Energy Saving Trust (2026)",
    ref: "Energy Saving Trust (2026). <i>Solid wall insulation</i> and <i>Cavity wall insulation.</i> Both updated 24 November 2026.",
    links: [["https://energysavingtrust.org.uk/advice/solid-wall-insulation/", "Solid walls"], ["https://energysavingtrust.org.uk/advice/cavity-wall-insulation/", "Cavity walls"]],
    use: "Homes built before 1920 are more likely to have solid walls, homes built after the 1920s cavity walls, and most built from the 1990s on have insulated walls."
  },
  awaab2025: {
    group: "homes",
    cite: "Awaab's Law guidance (2025)",
    ref: "Ministry of Housing, Communities and Local Government (2025, updated 30 November 2026). <i>Awaab’s Law: Guidance for tenants in social housing.</i>",
    links: [["https://www.gov.uk/government/publications/awaabs-law-guidance-for-tenants-in-social-housing/awaabs-law-guidance-for-tenants-in-social-housing", "gov.uk"]],
    use: "The deadlines council and housing association landlords in England must meet to investigate and fix serious hazards, damp and mould among them."
  }
};

// Ans Damp's own choices. `constant` names what decides each in
// assets/js/damp.js; tests/damp.test.js checks the figure against it.
var OWN = {
  watch70: {
    constant: "WATCH_FROM",
    figure: "70% at the wall",
    text: "Where Watch begins: an early warning, ten points below the 80% line."
  },
  drying1: {
    constant: "DRYING_THRESHOLD_TENTHS",
    figure: "1.0&nbsp;g/&#8288;m³",
    text: "How much less water the outside air must hold before the advice is to open a window. Less than that and airing costs heat for little drying."
  },
  walls: {
    constant: "WALL_PRESETS",
    figure: "0.85 and 0.60",
    text: "The newer and older wall factors: round estimates either side of BRE's 0.75 for the coldest spot of a better wall and of a worse one."
  },
  short10: {
    constant: "SHORT_AND_WIDE_BELOW_TENTHS",
    figure: "Below 10°C outside",
    text: "When the checker adds the line about opening wide rather than on the latch: roughly the heating season, when a window on the latch costs the most heat."
  }
};

var MARKER = /<!-- damp-sources: ([^>]*?) -->[\s\S]*?<!-- \/damp-sources -->/;

function parseIds(list) {
  return list.trim().split(/\s+/).filter(Boolean);
}

function entry(id) {
  var s = SOURCES[id];
  if (!s) { throw new Error("damp-sources: no source called " + id); }
  var links = s.links.map(function (l) { return ' <a href="' + l[0] + '">' + l[1] + "</a>"; }).join("");
  return '      <div id="src-' + id + '"><dt>' + s.cite + "</dt><dd>" + s.ref + links +
    '<span class="damp-source-use">' + s.use + "</span></dd></div>";
}

function ownEntry(id) {
  var o = OWN[id];
  if (!o) { throw new Error("damp-sources: no own choice called " + id); }
  return '      <div id="own-' + id + '" data-constant="' + o.constant + '"><dt>' + o.figure +
    "</dt><dd>" + o.text + "</dd></div>";
}

// The generated block, markers included, for a list of ids.
function render(ids) {
  var lines = ["<!-- damp-sources: " + ids.join(" ") + " -->"];
  GROUPS.forEach(function (g) {
    var inGroup = ids.filter(function (id) { return SOURCES[id] && SOURCES[id].group === g[0]; });
    if (!inGroup.length) { return; }
    lines.push("    <h3>" + g[1] + "</h3>");
    lines.push("    <dl>");
    inGroup.forEach(function (id) { lines.push(entry(id)); });
    lines.push("    </dl>");
  });
  var own = ids.filter(function (id) { return id.indexOf("own:") === 0; })
    .map(function (id) { return id.slice(4); });
  if (own.length) {
    lines.push("    <h3>Our own choices</h3>");
    lines.push('    <p class="damp-sources-own">These change the advice and come from no standard, so they are ours.</p>');
    lines.push("    <dl>");
    own.forEach(function (id) { lines.push(ownEntry(id)); });
    lines.push("    </dl>");
  }
  ids.forEach(function (id) {
    if (id.indexOf("own:") !== 0 && !SOURCES[id]) { throw new Error("damp-sources: no source called " + id); }
  });
  lines.push("    <!-- /damp-sources -->");
  return lines.join("\n");
}

function idsOf(html) {
  var m = MARKER.exec(html);
  return m ? parseIds(m[1]) : null;
}

// The page with its block regenerated, or null if it has no marker.
function apply(html) {
  var ids = idsOf(html);
  if (!ids) { return null; }
  return html.replace(MARKER, function () { return render(ids); });
}

module.exports = {
  PAGES: PAGES,
  SOURCES: SOURCES,
  OWN: OWN,
  render: render,
  apply: apply,
  idsOf: idsOf
};

if (require.main === module) {
  var check = process.argv.indexOf("--check") !== -1;
  var stale = [];
  PAGES.forEach(function (relative) {
    var file = path.join(ROOT, relative);
    var html = fs.readFileSync(file, "utf8");
    var next = apply(html);
    if (next === null) { throw new Error(relative + " has no damp-sources marker"); }
    if (next !== html) {
      stale.push(relative);
      if (!check) { fs.writeFileSync(file, next); }
    }
  });
  if (check && stale.length) {
    console.error("Out of date: " + stale.join(", ") + "\nRun node tools/damp-sources.js");
    process.exit(1);
  }
  console.log(check ? "Sources up to date." : (stale.length ? "Rewrote " + stale.join(", ") : "Nothing to change."));
}
