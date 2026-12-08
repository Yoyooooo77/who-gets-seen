"use strict";

/* =========================================================
   WHO GETS SEEN?
   An Experiment in Algorithmic Visibility

   Critical Coding Practices — IU000287
   MA Internet Equalities
   Creative Computing Institute
   University of the Arts London

   File: script.js

   This prototype uses synthetic data and illustrative
   ranking rules. It does not reproduce Instagram's
   actual recommendation algorithm.
========================================================= */


/* =========================================================
   01. EXPERIMENT CONFIGURATION
========================================================= */

const CONFIG = Object.freeze({

  datasetPath: "./artists.json",

  candidateCount: 12,

  slotCount: 6,

  defaultWeight: 80,

  reworkedWeight: 20,

  weightStep: 5,

  groupSize: 4,

  epsilon: 1e-9,

  themeTags: Object.freeze([
    "architecture",
    "archive",
    "street"
  ]),

  groups: Object.freeze([
    "Established",
    "Developing",
    "Emerging"
  ]),

  pages: Object.freeze([
    "home",
    "explore",
    "experiment",
    "insights",
    "evidence"
  ])

});

/* Display labels derived from the configured weights. */

const DEFAULT_RATIO =
  `${CONFIG.defaultWeight}:${100 - CONFIG.defaultWeight}`;

const REWORKED_RATIO =
  `${CONFIG.reworkedWeight}:${100 - CONFIG.reworkedWeight}`;


/* =========================================================
   02. APPLICATION STATE
========================================================= */

const state = {

  records: [],

  defaultRanking: [],

  currentRanking: [],

  currentWeight: CONFIG.reworkedWeight,

  showAll: false,

  showRanking: false,

  ready: false

};


/* =========================================================
   03. DOM HELPER FUNCTIONS
========================================================= */

/* Find an element using its HTML ID. */

function byId(id) {

  return document.getElementById(id);

}


/* Create an HTML element with optional text and class. */

function make(tag, content = "", className = "") {

  const element = document.createElement(tag);

  if (content !== "") {

    element.textContent = String(content);

  }

  if (className) {

    element.className = className;

  }

  return element;

}


/* Update the text content of an existing element. */

function setText(id, text) {

  const element = byId(id);

  if (element) {

    element.textContent = String(text);

  }

}


/* Format a number to two decimal places. */

function formatScore(value) {

  return Number(value).toFixed(2);

}


/* Format a percentage to one decimal place. */

function formatPercentage(value) {

  return `${Number(value).toFixed(1)}%`;

}


/* Format interaction and impression counts. */

function formatCount(value) {

  return Number(value).toLocaleString("en-GB");

}


/* Convert a group name into a CSS class. */

function groupClass(group) {

  return group.toLowerCase();

}


/* =========================================================
   04. DATA LOADING AND VALIDATION

   STACK 1 — DATA AND ARCHIVES
========================================================= */

async function loadDataset() {

  const response = await fetch(CONFIG.datasetPath);

  if (!response.ok) {

    throw new Error(
      `Unable to load artists.json. HTTP ${response.status}.`
    );

  }

  const dataset = await response.json();

  validateDataset(dataset);

  return dataset;

}


/* Validate the dataset before calculating any rankings. */

function validateDataset(dataset) {

  if (!Array.isArray(dataset)) {

    throw new Error(
      "The dataset must be an array of artist records."
    );

  }

  if (dataset.length !== CONFIG.candidateCount) {

    throw new Error(
      `The dataset must contain ${CONFIG.candidateCount} records.`
    );

  }

  const usedIds = new Set();

  const usedArtIndexes = new Set();

  const requiredFields = [

    "id",

    "artist",

    "title",

    "creator_group",

    "interactions",

    "impressions",

    "tags",

    "art"

  ];

  dataset.forEach((record, index) => {

    if (

      record === null ||

      typeof record !== "object" ||

      Array.isArray(record)

    ) {

      throw new Error(
        `Record ${index + 1} must be an object.`
      );

    }

    requiredFields.forEach(field => {

      if (!(field in record)) {

        throw new Error(
          `Record ${index + 1} is missing "${field}".`
        );

      }

    });


    /* Validate unique numerical IDs. */

    if (

      !Number.isInteger(record.id) ||

      record.id < 1 ||

      usedIds.has(record.id)

    ) {

      throw new Error(
        `Invalid or duplicate ID in record ${index + 1}.`
      );

    }

    usedIds.add(record.id);


    /* Validate artist and artwork names. */

    if (

      typeof record.artist !== "string" ||

      record.artist.trim() === "" ||

      typeof record.title !== "string" ||

      record.title.trim() === ""

    ) {

      throw new Error(
        `Invalid artist or artwork name in record ${record.id}.`
      );

    }


    /* Validate constructed creator groups. */

    if (!CONFIG.groups.includes(record.creator_group)) {

      throw new Error(
        `Invalid creator group in record ${record.id}.`
      );

    }


    /* Validate historical interaction counts. */

    if (

      !Number.isSafeInteger(record.interactions) ||

      record.interactions < 0

    ) {

      throw new Error(
        `Invalid interaction count in record ${record.id}.`
      );

    }


    /* Validate historical impression counts. */

    if (

      !Number.isSafeInteger(record.impressions) ||

      record.impressions <= 0

    ) {

      throw new Error(
        `Invalid impression count in record ${record.id}.`
      );

    }


    /* Validate artwork tags. */

    if (

      !Array.isArray(record.tags) ||

      record.tags.length !== 3 ||

      record.tags.some(tag =>

        typeof tag !== "string" ||

        tag.trim() === ""

      )

    ) {

      throw new Error(
        `Record ${record.id} must contain three valid tags.`
      );

    }

    const normalisedTags = record.tags.map(tag =>

      tag.trim().toLowerCase()

    );

    if (new Set(normalisedTags).size !== record.tags.length) {

      throw new Error(
        `Duplicate content tags in record ${record.id}.`
      );

    }


    /* Validate artwork visual indexes. */

    if (

      !Number.isInteger(record.art) ||

      record.art < 0 ||

      record.art >= CONFIG.candidateCount ||

      usedArtIndexes.has(record.art)

    ) {

      throw new Error(
        `Invalid or duplicate art index in record ${record.id}.`
      );

    }

    usedArtIndexes.add(record.art);

  });


  /* Check that the experimental groups are balanced. */

  CONFIG.groups.forEach(group => {

    const count = dataset.filter(record =>

      record.creator_group === group

    ).length;

    if (count !== CONFIG.groupSize) {

      throw new Error(
        `The group "${group}" must contain ${CONFIG.groupSize} artists.`
      );

    }

  });


  /* A positive maximum is required for normalisation. */

  if (!dataset.some(record => record.interactions > 0)) {

    throw new Error(
      "At least one artist must have a positive interaction count."
    );

  }

  return true;

}


/* =========================================================
   05. DATA PROCESSING
========================================================= */

/*
   Popularity score:

   interactions / maximum interactions × 100

   Relevance score:

   matched tags / total artwork tags × 100

   Engagement rate:

   interactions / impressions × 100

   Engagement rate is supplementary information.
   It is not used directly in the ranking formula.
*/

function processDataset(dataset) {

  const maximumInteractions = Math.max(

    ...dataset.map(record => record.interactions)

  );

  return dataset.map(record => {

    const tags = record.tags.map(tag =>

      tag.trim().toLowerCase()

    );

    const matchedTags = tags.filter(tag =>

      CONFIG.themeTags.includes(tag)

    );

    const popularity =

      (record.interactions / maximumInteractions) * 100;

    const relevance =

      (matchedTags.length / tags.length) * 100;

    const engagementRate =

      (record.interactions / record.impressions) * 100;

    return {

      ...record,

      tags,

      matchedTags,

      popularity,

      relevance,

      engagementRate

    };

  });

}


/* =========================================================
   06. RANKING ALGORITHM

   STACK 2 — INFRASTRUCTURE, TOOLS AND CODE
========================================================= */

/*
   The popularity weight is supplied as a percentage.

   Example:

   popularityWeight = 80

   popularity share = 0.8

   relevance share = 0.2
*/

function calculateScore(record, popularityWeight) {

  const popularityShare = popularityWeight / 100;

  const relevanceShare = 1 - popularityShare;

  return (

    record.popularity * popularityShare +

    record.relevance * relevanceShare

  );

}


/* Calculate and rank all twelve artwork records. */

function rankArtworks(records, popularityWeight) {

  if (

    !Number.isFinite(popularityWeight) ||

    popularityWeight < 0 ||

    popularityWeight > 100

  ) {

    throw new Error(
      "Popularity weight must be between 0 and 100."
    );

  }


  /* Step 1: Calculate a ranking score for every artwork. */

  const scoredRecords = records.map(record => ({

    ...record,

    score: calculateScore(record, popularityWeight)

  }));


  /* Step 2: Sort from highest score to lowest score. */

  scoredRecords.sort((a, b) => {

    const difference = b.score - a.score;

    /*
       Resolve effectively equal floating-point scores
       using ascending numerical artwork ID.
    */

    if (Math.abs(difference) < CONFIG.epsilon) {

      return a.id - b.id;

    }

    return difference;

  });


  /* Step 3: Assign numerical ranking positions. */

  return scoredRecords.map((record, index) => ({

    ...record,

    rank: index + 1

  }));

}


/* Select artworks occupying recommendation slots. */

function selectRecommendations(ranking) {

  return ranking.slice(0, CONFIG.slotCount);

}


/* =========================================================
   07. COMPARE DEFAULT AND REWORKED RANKINGS
========================================================= */

function compareRankings(defaultRanking, currentRanking) {

  const defaultRankMap = new Map(

    defaultRanking.map(record => [

      record.id,

      record.rank

    ])

  );

  return currentRanking.map(record => {

    const previousRank = defaultRankMap.get(record.id);

    const currentRank = record.rank;

    const rankChange = previousRank - currentRank;

    const previouslyRecommended =

      previousRank <= CONFIG.slotCount;

    const currentlyRecommended =

      currentRank <= CONFIG.slotCount;

    let slotStatus = "Outside";

    if (

      !previouslyRecommended &&

      currentlyRecommended

    ) {

      slotStatus = "Gained";

    } else if (

      previouslyRecommended &&

      !currentlyRecommended

    ) {

      slotStatus = "Lost";

    } else if (

      previouslyRecommended &&

      currentlyRecommended

    ) {

      slotStatus = "Retained";

    }

    return {

      ...record,

      previousRank,

      currentRank,

      rankChange,

      previouslyRecommended,

      currentlyRecommended,

      slotStatus

    };

  });

}


/* =========================================================
   08. CANVAS ARTWORK CONFIGURATION

   Twelve fixed visual compositions.

   Each art index always produces the same composition.
   Random variations are seeded rather than regenerated
   unpredictably on every interaction.
========================================================= */

const ART_PALETTES = [

  ["#c5bda4", "#e6dfca", "#34382c", "#8b8066", "#dbef67"],

  ["#92977e", "#e0dcc4", "#35382c", "#a5a48c", "#dbef67"],

  ["#a69682", "#dfd4c1", "#3e3b32", "#76674d", "#d9e56e"],

  ["#8a9183", "#e7e1d0", "#30382d", "#b4b49c", "#dbef67"],

  ["#b5a48b", "#d9d3bb", "#3d4036", "#81765d", "#e3ed83"],

  ["#777d68", "#ddd9c6", "#2c332b", "#aaa58a", "#dbef67"],

  ["#c3bea4", "#f0e9d4", "#45493a", "#979780", "#d3e66a"],

  ["#a29e92", "#e1ded0", "#3e4238", "#818771", "#dbef67"],

  ["#9d9b74", "#e7dfc2", "#373c2d", "#b2aa86", "#dcec73"],

  ["#baa58c", "#e6d9c4", "#3f4436", "#91886d", "#dbef67"],

  ["#a6ae95", "#e3e7d5", "#394333", "#777f69", "#d9eb73"],

  ["#c0b29a", "#e4dcc8", "#484839", "#91876f", "#dbef67"]

];


/* =========================================================
   09. SEEDED RANDOM NUMBER GENERATOR
========================================================= */

/*
   A seeded generator ensures that decorative grain and
   visual details remain consistent for the same artwork.
*/

function seededRandom(seed) {

  let value = seed >>> 0;

  return function random() {

    value = (

      Math.imul(1664525, value) +

      1013904223

    ) >>> 0;

    return value / 4294967296;

  };

}


/* =========================================================
   10. CANVAS DRAWING HELPERS
========================================================= */

function drawRect(ctx, x, y, width, height, colour) {

  ctx.fillStyle = colour;

  ctx.fillRect(x, y, width, height);

}


function drawCircle(ctx, x, y, radius, colour) {

  ctx.beginPath();

  ctx.arc(x, y, radius, 0, Math.PI * 2);

  ctx.fillStyle = colour;

  ctx.fill();

}


function drawLine(

  ctx,

  x1,

  y1,

  x2,

  y2,

  colour,

  width = 1

) {

  ctx.beginPath();

  ctx.moveTo(x1, y1);

  ctx.lineTo(x2, y2);

  ctx.strokeStyle = colour;

  ctx.lineWidth = width;

  ctx.stroke();

}


function drawPolygon(ctx, points, colour) {

  if (!points.length) {

    return;

  }

  ctx.beginPath();

  ctx.moveTo(points[0][0], points[0][1]);

  points.slice(1).forEach(point => {

    ctx.lineTo(point[0], point[1]);

  });

  ctx.closePath();

  ctx.fillStyle = colour;

  ctx.fill();

}


/* Draw a rectangular outline. */

function drawOutline(

  ctx,

  x,

  y,

  width,

  height,

  colour,

  lineWidth = 2

) {

  ctx.strokeStyle = colour;

  ctx.lineWidth = lineWidth;

  ctx.strokeRect(x, y, width, height);

}


/* =========================================================
   11. ARTWORK 01 — ESTATE AT NOON

   Architectural blocks, sunlight and shadows.
========================================================= */

function artwork01(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  drawRect(ctx, 70, 65, 280, 475, light);

  drawRect(ctx, 370, 180, 350, 420, dark);

  drawRect(ctx, 120, 110, 170, 290, middle);

  drawPolygon(ctx, [

    [0, 520],

    [800, 165],

    [800, 250],

    [0, 600]

  ], light);

  drawCircle(ctx, 580, 115, 52, accent);

  for (let i = 0; i < 5; i++) {

    drawLine(

      ctx,

      405 + i * 60,

      220,

      405 + i * 60,

      540,

      middle,

      3

    );

  }

}


/* =========================================================
   12. ARTWORK 02 — CORNER ARCHIVE

   Layered documents and fragmented urban records.
========================================================= */

function artwork02(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  ctx.save();

  ctx.translate(230, 260);

  ctx.rotate(-0.15);

  drawRect(ctx, -150, -190, 300, 390, light);

  for (let i = 0; i < 9; i++) {

    drawLine(

      ctx,

      -115,

      -135 + i * 32,

      105,

      -135 + i * 32,

      middle,

      3

    );

  }

  ctx.restore();

  ctx.save();

  ctx.translate(525, 325);

  ctx.rotate(0.12);

  drawRect(ctx, -140, -190, 280, 380, dark);

  drawRect(ctx, -105, -150, 210, 120, middle);

  drawRect(ctx, -105, 0, 85, 140, accent);

  ctx.restore();

  drawCircle(ctx, 585, 170, 48, light);

  drawRect(ctx, 40, 490, 720, 7, dark);

}


/* =========================================================
   13. ARTWORK 03 — SIGNAL ROOM

   Geometric signals and intersecting sound waves.
========================================================= */

function artwork03(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  drawCircle(ctx, 400, 300, 230, light);

  drawCircle(ctx, 400, 300, 155, middle);

  drawLine(ctx, 120, 90, 680, 510, dark, 38);

  drawLine(ctx, 120, 510, 680, 90, dark, 38);

  drawCircle(ctx, 400, 300, 75, accent);

  ctx.strokeStyle = dark;

  ctx.lineWidth = 3;

  for (let i = 0; i < 5; i++) {

    ctx.beginPath();

    ctx.arc(

      400,

      300,

      85 + i * 28,

      -Math.PI / 3,

      Math.PI / 3

    );

    ctx.stroke();

  }

}


/* =========================================================
   14. ARTWORK 04 — WALL INDEX

   Modular architectural fragments.
========================================================= */

function artwork04(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  const colours = [light, dark, middle, base];

  for (let row = 0; row < 4; row++) {

    for (let column = 0; column < 6; column++) {

      const colour = colours[

        (row * 3 + column) % colours.length

      ];

      drawRect(

        ctx,

        45 + column * 120,

        55 + row * 125,

        105,

        110,

        colour

      );

    }

  }

  drawRect(ctx, 405, 180, 105, 110, accent);

  drawOutline(ctx, 35, 45, 730, 515, dark, 4);

  drawLine(ctx, 35, 420, 765, 420, dark, 5);

}


/* =========================================================
   15. ARTWORK 05 — NIGHT WINDOW

   Light, windows and nocturnal architecture.
========================================================= */

function artwork05(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, dark);

  drawRect(ctx, 100, 55, 600, 490, middle);

  drawRect(ctx, 170, 100, 460, 400, base);

  drawRect(ctx, 205, 135, 170, 150, light);

  drawRect(ctx, 425, 135, 170, 150, dark);

  drawRect(ctx, 205, 335, 170, 130, dark);

  drawRect(ctx, 425, 335, 170, 130, light);

  drawLine(ctx, 400, 100, 400, 500, dark, 14);

  drawLine(ctx, 170, 310, 630, 310, dark, 14);

  drawCircle(ctx, 505, 205, 32, accent);

  drawPolygon(ctx, [

    [205, 135],

    [375, 135],

    [205, 285]

  ], base);

}


/* =========================================================
   16. ARTWORK 06 — TRANSIT ECHO

   Urban movement and intersecting transport lines.
========================================================= */

function artwork06(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  for (let i = 0; i < 7; i++) {

    drawLine(

      ctx,

      -100,

      80 + i * 80,

      900,

      -60 + i * 80,

      i % 2 === 0 ? light : middle,

      30

    );

  }

  drawLine(ctx, 0, 550, 800, 100, dark, 50);

  drawLine(ctx, 0, 510, 800, 60, accent, 9);

  for (let i = 0; i < 5; i++) {

    drawCircle(

      ctx,

      120 + i * 145,

      480 - i * 82,

      21,

      light

    );

    drawCircle(

      ctx,

      120 + i * 145,

      480 - i * 82,

      8,

      dark

    );

  }

}


/* =========================================================
   17. ARTWORK 07 — INDEX OF DOORS

   Repetition, thresholds and architectural access.
========================================================= */

function artwork07(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, light);

  for (let i = 0; i < 5; i++) {

    const x = 40 + i * 147;

    const y = 90 + (i % 2) * 35;

    drawRect(ctx, x, y, 120, 430 - (i % 2) * 35, dark);

    drawRect(

      ctx,

      x + 10,

      y + 12,

      100,

      400 - (i % 2) * 35,

      i === 3 ? accent : base

    );

    drawRect(

      ctx,

      x + 25,

      y + 35,

      70,

      120,

      middle

    );

    drawCircle(

      ctx,

      x + 90,

      y + 245,

      5,

      dark

    );

  }

  drawLine(ctx, 0, 525, 800, 525, middle, 8);

}


/* =========================================================
   18. ARTWORK 08 — SOFT GRID

   Minimal geometric patterns.
========================================================= */

function artwork08(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  for (let row = 0; row < 4; row++) {

    for (let column = 0; column < 5; column++) {

      const x = 50 + column * 145;

      const y = 45 + row * 130;

      drawRect(

        ctx,

        x,

        y,

        120,

        105,

        (row + column) % 2 === 0 ? light : middle

      );

      if ((row + column) % 3 === 0) {

        drawCircle(

          ctx,

          x + 60,

          y + 52,

          31,

          dark

        );

      }

    }

  }

  drawRect(ctx, 340, 305, 120, 105, accent);

  drawCircle(ctx, 400, 357, 21, dark);

}


/* =========================================================
   19. ARTWORK 09 — ADDRESS UNKNOWN

   Fragments of an abstract city map.
========================================================= */

function artwork09(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, light);

  ctx.save();

  ctx.translate(400, 300);

  ctx.rotate(-0.13);

  for (let row = -3; row <= 3; row++) {

    for (let column = -4; column <= 4; column++) {

      drawRect(

        ctx,

        column * 115 + 12,

        row * 105 + 12,

        92,

        82,

        (row + column + 10) % 3 === 0

          ? dark

          : base

      );

    }

  }

  ctx.restore();

  drawLine(ctx, 0, 450, 800, 170, middle, 28);

  drawLine(ctx, 0, 450, 800, 170, light, 5);

  drawCircle(ctx, 520, 285, 42, accent);

  drawCircle(ctx, 520, 285, 13, dark);

  drawOutline(ctx, 495, 260, 50, 50, dark, 3);

}


/* =========================================================
   20. ARTWORK 10 — PAVEMENT NOTES

   Collaged surfaces and documentary marks.
========================================================= */

function artwork10(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  drawPolygon(ctx, [

    [0, 0],

    [420, 0],

    [280, 600],

    [0, 600]

  ], light);

  drawPolygon(ctx, [

    [300, 600],

    [455, 0],

    [800, 0],

    [800, 600]

  ], middle);

  ctx.save();

  ctx.translate(300, 280);

  ctx.rotate(-0.2);

  drawRect(ctx, -150, -115, 300, 230, dark);

  drawRect(ctx, -120, -85, 240, 55, light);

  drawRect(ctx, -120, 0, 170, 70, base);

  ctx.restore();

  for (let i = 0; i < 7; i++) {

    drawLine(

      ctx,

      540,

      110 + i * 45,

      730,

      110 + i * 45,

      dark,

      3

    );

  }

  drawRect(ctx, 510, 440, 210, 45, accent);

}


/* =========================================================
   21. ARTWORK 11 — LUMEN STUDY

   Light, overlapping circles and colour fields.
========================================================= */

function artwork11(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, dark);

  drawCircle(ctx, 305, 290, 230, middle);

  ctx.save();

  ctx.globalAlpha = 0.82;

  drawCircle(ctx, 475, 300, 215, light);

  drawCircle(ctx, 410, 180, 110, base);

  ctx.restore();

  drawCircle(ctx, 430, 300, 70, accent);

  drawLine(ctx, 80, 520, 720, 520, light, 3);

  drawLine(ctx, 400, 40, 400, 560, base, 2);

}


/* =========================================================
   22. ARTWORK 12 — BORROWED WALLS

   Architectural layering and contested boundaries.
========================================================= */

function artwork12(ctx, palette) {

  const [base, light, dark, middle, accent] = palette;

  drawRect(ctx, 0, 0, 800, 600, base);

  drawRect(ctx, 45, 55, 320, 490, light);

  drawRect(ctx, 290, 135, 330, 410, dark);

  drawRect(ctx, 540, 40, 210, 505, middle);

  drawOutline(ctx, 90, 95, 210, 365, dark, 5);

  drawOutline(ctx, 335, 180, 220, 310, light, 5);

  drawOutline(ctx, 580, 85, 130, 410, dark, 5);

  drawPolygon(ctx, [

    [0, 500],

    [800, 355],

    [800, 400],

    [0, 545]

  ], accent);

  drawCircle(ctx, 185, 250, 45, middle);

}


/* =========================================================
   23. ARTWORK GENERATOR COLLECTION
========================================================= */

const ARTWORK_GENERATORS = [

  artwork01,

  artwork02,

  artwork03,

  artwork04,

  artwork05,

  artwork06,

  artwork07,

  artwork08,

  artwork09,

  artwork10,

  artwork11,

  artwork12

];


const ARTWORK_DESCRIPTIONS = [

  "Layered architectural blocks with diagonal sunlight.",

  "Overlapping archive fragments and documentary marks.",

  "Intersecting dark lines, circles and abstract signals.",

  "A modular grid of architectural fragments.",

  "A geometric window with contrasting fields of light.",

  "Diagonal transit lines and circular urban markers.",

  "A repeated sequence of abstract architectural doors.",

  "A soft geometric grid with circles and colour blocks.",

  "An abstract city map with a highlighted location.",

  "Collaged surfaces and repeated documentary lines.",

  "Overlapping circles in contrasting fields of light.",

  "Layered architectural walls and diagonal boundaries."

];


/* =========================================================
   24. CONSISTENT ARTWORK TEXTURE
========================================================= */

function applyArtworkTexture(ctx, artIndex) {

  const random = seededRandom(

    (artIndex + 1) * 92821

  );

  ctx.save();

  ctx.globalAlpha = 0.09;

  for (let i = 0; i < 1400; i++) {

    const x = random() * 800;

    const y = random() * 600;

    const size = 0.5 + random() * 2;

    ctx.fillStyle =

      i % 2 === 0 ? "#ffffff" : "#191914";

    ctx.fillRect(x, y, size, size);

  }

  ctx.restore();


  /* Add a subtle fixed composition border. */

  ctx.save();

  ctx.globalAlpha = 0.35;

  drawOutline(

    ctx,

    15,

    15,

    770,

    570,

    "#191914",

    2

  );

  ctx.restore();

}


/* =========================================================
   25. CREATE CANVAS ARTWORK

   Canvas dimensions are fixed at 800 × 600.
   The CSS controls how each artwork is displayed.
========================================================= */

function createArtwork(record) {

  const canvas = document.createElement("canvas");

  canvas.width = 800;

  canvas.height = 600;

  canvas.setAttribute("role", "img");

  canvas.setAttribute(

    "aria-label",

    `${record.title} by ${record.artist}. ` +

    ARTWORK_DESCRIPTIONS[record.art]

  );

  canvas.textContent =

    `${record.title} by ${record.artist}. ` +

    ARTWORK_DESCRIPTIONS[record.art];

  const ctx = canvas.getContext("2d");

  if (!ctx) {

    throw new Error(
      "The Canvas 2D drawing context is unavailable."
    );

  }

  const palette = ART_PALETTES[record.art];

  const generator = ARTWORK_GENERATORS[record.art];

  generator(ctx, palette);

  applyArtworkTexture(ctx, record.art);

  return canvas;

}


/* =========================================================
   26. HOME COVER
========================================================= */

function renderCover() {

  const cover = byId("cover");

  /*
     The six cover artworks are intentionally selected
     from all three groups.

     Their fading opacity is controlled by CSS and is
     a visual metaphor rather than a ranking result.
  */

  const selectedIndexes = [

    0,

    4,

    8,

    3,

    6,

    11

  ];

  const artworks = selectedIndexes.map(index => {

    const record = state.records.find(item =>

      item.art === index

    );

    return createArtwork(record);

  });

  cover.replaceChildren(...artworks);

}


/* =========================================================
   27. CREATE ARTWORK CARDS

   STACK 3 — ACCESS, INTEGRATION AND EXPERIENCE
========================================================= */

function createArtworkCard(

  record,

  options = {}

) {

  const {

    reveal = false,

    experimental = false,

    comparison = null

  } = options;

  const card = make("article", "", "art");

  card.dataset.artistId = String(record.id);

  card.dataset.group = groupClass(

    record.creator_group

  );


  /* Artwork visual. */

  const canvas = createArtwork(record);

  card.append(canvas);


  /* Artwork title and artist name. */

  const title = make(

    "h3",

    record.title

  );

  const artist = make(

    "p",

    record.artist,

    "artist"

  );

  card.append(title, artist);


  /*
     The default view initially hides ranking metadata.

     The experimental view always reveals how the
     recommendation was calculated.
  */

  if (reveal || experimental) {

    const rank = make(

      "p",

      `Rank #${record.rank} · Score ${formatScore(record.score)}`,

      "rank"

    );

    card.append(rank);


    /* Artist group label. */

    const group = make(

      "p",

      record.creator_group,

      `group-label ${groupClass(record.creator_group)}`

    );

    card.append(group);


    /* Transparent ranking explanation. */

    const explanation = make(

      "p",

      `Popularity: ${formatScore(record.popularity)} · ` +

      `Relevance: ${formatScore(record.relevance)}`,

      "explain"

    );

    card.append(explanation);


    /* Historical data and supplementary engagement rate. */

    const metadata = make("div", "", "metadata");

    metadata.append(

      make(

        "p",

        `Prior interactions: ${formatCount(record.interactions)}`

      ),

      make(

        "p",

        `Prior impressions: ${formatCount(record.impressions)}`

      ),

      make(

        "p",

        `Engagement rate: ${formatPercentage(record.engagementRate)}`

      ),

      make(

        "p",

        `Matched theme tags: ${record.matchedTags.length} / ${record.tags.length}`

      )

    );

    card.append(metadata);


    /* Content tags. */

    const tagContainer = make("div", "", "tags");

    record.tags.forEach(tag => {

      const item = make("span", tag, "tag");

      tagContainer.append(item);

    });

    card.append(tagContainer);


    /* Indicate works outside the initial recommendation. */

    if (record.rank > CONFIG.slotCount) {

      card.append(

        make(

          "p",

          "Outside the top six recommendation slots",

          "explain lost"

        )

      );

    }

  }


  /* Display ranking changes in the experimental view. */

  if (experimental && comparison) {

    if (comparison.slotStatus === "Gained") {

      card.append(

        make(

          "p",

          `New recommendation · previously #${comparison.previousRank}`,

          "rank new"

        )

      );

    } else if (comparison.rankChange > 0) {

      card.append(

        make(

          "p",

          `↑ ${comparison.rankChange} ranking positions`,

          "rank new"

        )

      );

    } else if (comparison.rankChange < 0) {

      card.append(

        make(

          "p",

          `↓ ${Math.abs(comparison.rankChange)} ranking positions`,

          "rank lost"

        )

      );

    } else {

      card.append(

        make(

          "p",

          "Ranking position unchanged",

          "explain"

        )

      );

    }

  }

  return card;

}


/* =========================================================
   28. EXPLORE — DEFAULT GALLERY
========================================================= */

function renderDefaultGallery() {

  const gallery = byId("gallery");

  const allButton = byId("all");

  const revealButton = byId("reveal");

  const visibleRecords = state.showAll

    ? state.defaultRanking

    : selectRecommendations(state.defaultRanking);


  /* Update the button showing all artworks. */

  allButton.textContent = state.showAll

    ? "Show recommended six"

    : "View all 12 artworks";

  allButton.setAttribute(

    "aria-pressed",

    String(state.showAll)

  );


  /* Update the ranking transparency button. */

  revealButton.textContent = state.showRanking

    ? "Hide ranking information"

    : "Reveal ranking information";

  revealButton.setAttribute(

    "aria-pressed",

    String(state.showRanking)

  );


  /* Render artworks selected by the default ranking. */

  const cards = visibleRecords.map(record =>

    createArtworkCard(record, {

      reveal: state.showRanking,

      experimental: false

    })

  );

  gallery.replaceChildren(...cards);

}


/* =========================================================
   29. ARTIST GROUP VISIBILITY
========================================================= */

/*
   Visibility is measured as representation within the
   first six recommendation slots.

   It does not represent actual audience impressions.
*/

function countGroups(ranking) {

  const selected = selectRecommendations(ranking);

  const counts = {

    Established: 0,

    Developing: 0,

    Emerging: 0

  };

  selected.forEach(record => {

    counts[record.creator_group] += 1;

  });

  return counts;

}


function calculateRepresentation(count) {

  return (count / CONFIG.slotCount) * 100;

}


/* =========================================================
   30. CREATE VISIBILITY DISTRIBUTION CHART
========================================================= */

function createDistribution(title, counts) {

  const row = make("div", "", "bar-row");

  const heading = make("h3", title);

  const bar = make("div", "", "bar");

  bar.setAttribute("role", "img");

  const accessibleDescription = CONFIG.groups.map(group =>

    `${group}: ${counts[group]} of ${CONFIG.slotCount} slots`

  ).join("; ");

  bar.setAttribute(

    "aria-label",

    accessibleDescription

  );


  /* Create a proportional segment for each group. */

  CONFIG.groups.forEach(group => {

    const count = counts[group];

    const percentage = calculateRepresentation(count);

    if (count === 0) {

      return;

    }

    const segment = make(

      "span",

      formatPercentage(percentage),

      groupClass(group)

    );

    segment.style.width = `${percentage}%`;

    segment.title =

      `${group}: ${count} of ${CONFIG.slotCount}`;

    segment.setAttribute("aria-hidden", "true");

    bar.append(segment);

  });


  /* Provide text labels in addition to colour. */

  const legend = make("div", "", "legend");

  CONFIG.groups.forEach(group => {

    const item = make("span", "", "legend-item");

    const swatch = make(

      "span",

      "",

      `swatch ${groupClass(group)}`

    );

    swatch.setAttribute("aria-hidden", "true");

    const label = make(

      "span",

      `${group}: ${counts[group]}/${CONFIG.slotCount} ` +

      `(${formatPercentage(calculateRepresentation(counts[group]))})`

    );

    item.append(swatch, label);

    legend.append(item);

  });

  row.append(heading, bar, legend);

  return row;

}


/* =========================================================
   31. CREATE EMERGING ARTIST STATISTIC CARD
========================================================= */

function createStatistic(title, count) {

  const article = make("article", "", "stat");

  const heading = make("h3", title);

  const percentage = make(

    "strong",

    formatPercentage(calculateRepresentation(count))

  );

  const description = make(

    "span",

    "Emerging artist representation"

  );

  const slotCount = make(

    "p",

    `${count} of ${CONFIG.slotCount} recommendation slots`

  );

  article.append(

    heading,

    percentage,

    description,

    slotCount

  );

  return article;

}


/* =========================================================
   32. UPDATE EXPERIMENT CONTROLS
========================================================= */

function updateExperimentControls() {

  const popularity = state.currentWeight;

  const relevance = 100 - popularity;

  const popularityShare = popularity / 100;

  const relevanceShare = relevance / 100;

  const slider = byId("weight");


  /* Update the numerical percentage outputs. */

  setText("pop", `${popularity}%`);

  setText("rel", `${relevance}%`);

  slider.value = String(popularity);


  /* Accessible description of the current slider value. */

  slider.setAttribute(

    "aria-valuetext",

    `${popularity}% popularity, ${relevance}% relevance`

  );


  /* Update the transparent ranking formula. */

  setText(

    "current-formula",

    `Score = ${popularityShare.toFixed(2)}P + ` +

    `${relevanceShare.toFixed(2)}R`

  );


  /* Highlight the active ranking preset. */

  document.querySelectorAll("[data-weight]").forEach(button => {

    const buttonWeight = Number(button.dataset.weight);

    button.setAttribute(

      "aria-pressed",

      String(buttonWeight === popularity)

    );

  });

}


/* =========================================================
   33. EXPERIMENT — REWORKED GALLERY
========================================================= */

function renderExperiment() {

  if (!state.ready) {

    return;

  }


  /* Recalculate all twelve ranking scores. */

  state.currentRanking = rankArtworks(

    state.records,

    state.currentWeight

  );


  /* Compare the current ranking against the default. */

  const comparisons = compareRankings(

    state.defaultRanking,

    state.currentRanking

  );

  const recommended = selectRecommendations(comparisons);


  /* Update the controls and current formula. */

  updateExperimentControls();


  /* Render the current six recommended artworks. */

  const gallery = byId("experiment-gallery");

  const cards = recommended.map(record =>

    createArtworkCard(record, {

      reveal: true,

      experimental: true,

      comparison: record

    })

  );

  gallery.replaceChildren(...cards);


  /* Identify newly recommended artworks. */

  const gained = comparisons.filter(record =>

    record.slotStatus === "Gained"

  );


  /* Identify artworks leaving the recommendations. */

  const departed = comparisons.filter(record =>

    record.slotStatus === "Lost"

  );


  /* Update the live summary. */

  if (gained.length === 0) {

    setText(

      "movement",

      "The same six artists appear as in the default view. " +

      "Their ranking positions may still have changed."

    );

  } else {

    const artistLabel = gained.length === 1

      ? "artist enters"

      : "artists enter";

    setText(

      "movement",

      `${gained.length} ${artistLabel} the top six ` +

      `compared with the default ${DEFAULT_RATIO} ranking.`

    );

  }


  /* Display all artworks that have lost a slot. */

  const departureContainer = byId("departures");

  if (departed.length === 0) {

    departureContainer.replaceChildren(

      make(

        "p",

        "No departures at this setting."

      )

    );

  } else {

    const departureElements = departed.map(record =>

      make(

        "p",

        `${record.artist} · ${record.title} · ` +

        `#${record.previousRank} → #${record.currentRank}`,

        "lost"

      )

    );

    departureContainer.replaceChildren(

      ...departureElements

    );

  }


  /* Update the group distribution chart. */

  const groupCounts = countGroups(

    state.currentRanking

  );

  byId("experiment-bar").replaceChildren(

    createDistribution(

      "Current visibility distribution",

      groupCounts

    )

  );


  /* Synchronise the Insights page. */

  renderInsights(comparisons);

}


/* =========================================================
   34. INSIGHTS — GROUP COMPARISON
========================================================= */

function renderInsights(comparisons) {

  const defaultCounts = countGroups(

    state.defaultRanking

  );

  const currentCounts = countGroups(

    state.currentRanking

  );

  const currentLabel =

    `Current · ${state.currentWeight}:${100 - state.currentWeight}`;


  /* Render the two statistic cards. */

  const defaultStatistic = createStatistic(

    `Default · ${DEFAULT_RATIO}`,

    defaultCounts.Emerging

  );

  const currentStatistic = createStatistic(

    currentLabel,

    currentCounts.Emerging

  );

  byId("stats").replaceChildren(

    defaultStatistic,

    currentStatistic

  );


  /* Compare both group distributions. */

  const defaultDistribution = createDistribution(

    `Default ranking · ${DEFAULT_RATIO}`,

    defaultCounts

  );

  const currentDistribution = createDistribution(

    currentLabel,

    currentCounts

  );

  byId("distribution").replaceChildren(

    defaultDistribution,

    currentDistribution

  );


  /* Render all twelve ranking comparison rows. */

  renderRankingTable(comparisons);

}


/* =========================================================
   35. INSIGHTS — RANKING COMPARISON TABLE
========================================================= */

function renderRankingTable(comparisons) {

  const tbody = byId("rank-rows");

  const rows = comparisons.map(record => {

    const row = make("tr");


    /* Column 1 — Artist name. */

    const artist = make("th", record.artist);

    artist.scope = "row";


    /* Column 2 — Artist group. */

    const group = make(

      "td",

      record.creator_group

    );


    /* Column 3 — Default rank. */

    const defaultRank = make(

      "td",

      `#${record.previousRank}`

    );


    /* Column 4 — Current rank. */

    const currentRank = make(

      "td",

      `#${record.currentRank}`

    );


    /* Column 5 — Numerical ranking change. */

    let rankChangeText = "— 0";

    let rankChangeClass = "neutral";

    if (record.rankChange > 0) {

      rankChangeText = `↑ ${record.rankChange}`;

      rankChangeClass = "new";

    } else if (record.rankChange < 0) {

      rankChangeText =

        `↓ ${Math.abs(record.rankChange)}`;

      rankChangeClass = "lost";

    }

    const rankChange = make(

      "td",

      rankChangeText,

      rankChangeClass

    );


    /* Column 6 — Recommendation slot status. */

    const slotChange = make("td");

    let slotText = "";

    let slotClass = "neutral";

    switch (record.slotStatus) {

      case "Gained":

        slotText = "Slot gained";

        slotClass = "new";

        break;

      case "Lost":

        slotText = "Slot lost";

        slotClass = "lost";

        break;

      case "Retained":

        slotText = "Slot retained";

        slotClass = "retained";

        break;

      default:

        slotText = "Outside top six";

        slotClass = "outside";

    }

    const status = make(

      "span",

      slotText,

      `status-label ${slotClass}`

    );

    slotChange.append(status);


    /* Assemble the six table columns. */

    row.append(

      artist,

      group,

      defaultRank,

      currentRank,

      rankChange,

      slotChange

    );

    return row;

  });

  tbody.replaceChildren(...rows);

}


/* =========================================================
   36. USER WEIGHT ADJUSTMENT
========================================================= */

function setWeight(value) {

  const number = Number(value);

  if (!Number.isFinite(number)) {

    return;

  }


  /* Restrict the value to the permitted slider range. */

  const boundedWeight = Math.max(

    0,

    Math.min(100, number)

  );


  /* Match the five-percentage-point HTML slider step. */

  state.currentWeight =

    Math.round(boundedWeight / CONFIG.weightStep) *

    CONFIG.weightStep;

  renderExperiment();

}


/* =========================================================
   37. RESET EXPERIMENT
========================================================= */

function resetExperiment() {

  setWeight(CONFIG.reworkedWeight);

}


/* =========================================================
   38. CSV EXPORT
========================================================= */

/*
   The exported CSV contains the original dataset fields,
   derived scores, and current ranking comparison.

   The original artists.json remains unchanged.
*/


/* Escape a value for inclusion in a CSV file. */

function csvEscape(value) {

  let text = String(value ?? "");

  /*
     Prevent spreadsheet software from interpreting
     text fields as formulas.
  */

  if (

    typeof value === "string" &&

    /^[\t\r\n ]*[=+\-@]/.test(text)

  ) {

    text = "'" + text;

  }

  return `"${text.replace(/"/g, '""')}"`;

}


function downloadCSV() {

  if (!state.ready) {

    return;

  }

  const defaultRankMap = new Map(

    state.defaultRanking.map(record => [

      record.id,

      record

    ])

  );

  const comparisons = compareRankings(

    state.defaultRanking,

    state.currentRanking

  );

  const comparisonMap = new Map(

    comparisons.map(record => [

      record.id,

      record

    ])

  );


  /* Define CSV column headers. */

  const headers = [

    "id",

    "artist",

    "title",

    "creator_group",

    "interactions",

    "impressions",

    "tags",

    "art",

    "matched_theme_tags",

    "popularity_score",

    "relevance_score",

    "engagement_rate_percent",

    "default_popularity_weight_percent",

    "default_relevance_weight_percent",

    "default_ranking_score",

    "default_rank",

    "current_popularity_weight_percent",

    "current_relevance_weight_percent",

    "current_ranking_score",

    "current_rank",

    "rank_change",

    "recommendation_slot_status"

  ];


  /* Export all twelve candidate records. */

  const rows = state.records.map(record => {

    const defaultRecord = defaultRankMap.get(record.id);

    const currentRecord = comparisonMap.get(record.id);

    return [

      record.id,

      record.artist,

      record.title,

      record.creator_group,

      record.interactions,

      record.impressions,

      record.tags.join(" | "),

      record.art,

      record.matchedTags.join(" | "),

      Number(record.popularity.toFixed(6)),

      Number(record.relevance.toFixed(6)),

      Number(record.engagementRate.toFixed(6)),

      CONFIG.defaultWeight,

      100 - CONFIG.defaultWeight,

      Number(defaultRecord.score.toFixed(6)),

      defaultRecord.rank,

      state.currentWeight,

      100 - state.currentWeight,

      Number(currentRecord.score.toFixed(6)),

      currentRecord.currentRank,

      currentRecord.rankChange,

      currentRecord.slotStatus

    ];

  });


  /* Convert the dataset into CSV-formatted text. */

  const csv = [headers, ...rows]

    .map(row => row.map(csvEscape).join(","))

    .join("\r\n");


  /* Create a downloadable UTF-8 file. */

  const blob = new Blob(

    ["\uFEFF" + csv],

    {

      type: "text/csv;charset=utf-8;"

    }

  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download =

    `who-gets-seen-data-${state.currentWeight}-${100 - state.currentWeight}.csv`;

  document.body.append(link);

  link.click();

  link.remove();


  /* Release the temporary object URL. */

  window.setTimeout(() => {

    URL.revokeObjectURL(url);

  }, 1000);

}


/* =========================================================
   39. PAGE NAVIGATION

   The five sections behave as a single-page website.

   Hash navigation also supports browser back and
   forward buttons and direct links to individual views.
========================================================= */

function route(moveFocus = true) {

  const hash = window.location.hash.slice(1);


  /* Preserve the current page when using Skip to content. */

  if (hash === "main") {

    if (moveFocus) {

      byId("main").focus();

    }

    return;

  }

  const activePage = CONFIG.pages.includes(hash)

    ? hash

    : "home";


  /* Show the selected page and hide other pages. */

  document.querySelectorAll(".screen").forEach(section => {

    section.hidden = section.id !== activePage;

  });


  /* Update active navigation styles and accessibility. */

  document.querySelectorAll("nav a").forEach(link => {

    if (link.hash === `#${activePage}`) {

      link.setAttribute(

        "aria-current",

        "page"

      );

    } else {

      link.removeAttribute("aria-current");

    }

  });


  /* Update the browser page title. */

  const pageTitles = {

    home: "Home",

    explore: "Explore",

    experiment: "Experiment",

    insights: "Insights",

    evidence: "Evidence"

  };

  document.title =

    `Who Gets Seen? — ${pageTitles[activePage]}`;


  /* Move keyboard focus to the newly selected page. */

  if (moveFocus) {

    const heading = byId(activePage).querySelector("h1");

    if (heading) {

      heading.tabIndex = -1;

      heading.focus({

        preventScroll: true

      });

    }

    window.scrollTo({

      top: 0,

      left: 0,

      behavior: "instant"

    });

  }

}


/* =========================================================
   40. REGISTER USER INTERACTIONS
========================================================= */

function registerNavigationEvents() {

  window.addEventListener("hashchange", () => {

    route(true);

  });


  /* Handle a direct link to Skip to content on initial load. */

  if (window.location.hash === "#main") {

    window.history.replaceState(null, "", "#home");

  }

  route(false);

}


function registerDataEvents() {


  /* Show all twelve artworks or recommended six. */

  byId("all").addEventListener("click", () => {

    state.showAll = !state.showAll;

    renderDefaultGallery();

  });


  /* Reveal or hide default ranking information. */

  byId("reveal").addEventListener("click", () => {

    state.showRanking = !state.showRanking;

    renderDefaultGallery();

  });


  /* Update experimental rankings using the slider. */

  byId("weight").addEventListener("input", event => {

    setWeight(event.target.value);

  });


  /* Apply preset ranking weights. */

  document.querySelectorAll("[data-weight]").forEach(button => {

    button.addEventListener("click", () => {

      setWeight(button.dataset.weight);

    });

  });


  /* Reset to the initial reworked ranking. */

  byId("reset").addEventListener("click", () => {

    resetExperiment();

  });


  /* Export the dataset and current ranking as CSV. */

  byId("download").addEventListener("click", () => {

    downloadCSV();

  });

}


/* =========================================================
   41. DATA CONTROL AVAILABILITY
========================================================= */

function setDataControlsEnabled(enabled) {

  const selectors = [

    "#all",

    "#reveal",

    "#weight",

    "#reset",

    "#download",

    "[data-weight]"

  ];

  document.querySelectorAll(selectors.join(",")).forEach(control => {

    control.disabled = !enabled;

  });

}


/* =========================================================
   42. ERROR HANDLING
========================================================= */

function showError(error) {

  const errorElement = byId("load-error");

  errorElement.textContent =

    "The experiment could not be initialised. " +

    error.message +

    " Please check artists.json and run the website " +

    "through a local web server such as Live Server.";

  errorElement.hidden = false;

  setDataControlsEnabled(false);

  state.ready = false;

  console.error(

    "Who Gets Seen? initialisation error:",

    error

  );

}


function clearError() {

  const errorElement = byId("load-error");

  errorElement.textContent = "";

  errorElement.hidden = true;

}


/* =========================================================
   43. REPRODUCIBLE ALGORITHM CHECKS

   These checks test the computational logic against
   the current dataset. Results are printed in the
   browser's Developer Tools console.

   They do not replace manual interface testing.
========================================================= */

function runAlgorithmChecks() {

  const defaultRanking = rankArtworks(

    state.records,

    CONFIG.defaultWeight

  );

  const reworkedRanking = rankArtworks(

    state.records,

    CONFIG.reworkedWeight

  );

  const defaultCounts = countGroups(defaultRanking);

  const reworkedCounts = countGroups(reworkedRanking);


  const tests = [];

  function check(name, passed) {

    tests.push({

      Test: name,

      Result: passed ? "PASS" : "FAIL"

    });

  }


  /* Check dataset size. */

  check(

    "Dataset contains twelve records",

    state.records.length === CONFIG.candidateCount

  );


  /* Check group sizes. */

  check(

    "Four artists in each creator group",

    CONFIG.groups.every(group =>

      state.records.filter(record =>

        record.creator_group === group

      ).length === CONFIG.groupSize

    )

  );


  /* Check normalised score ranges. */

  check(

    "Popularity scores are between 0 and 100",

    state.records.every(record =>

      record.popularity >= 0 &&

      record.popularity <= 100

    )

  );

  check(

    "Relevance scores are between 0 and 100",

    state.records.every(record =>

      record.relevance >= 0 &&

      record.relevance <= 100

    )

  );


  /* Check recommendation count. */

  check(

    "Default ranking selects six artworks",

    selectRecommendations(defaultRanking).length === CONFIG.slotCount

  );

  check(

    "Reworked ranking selects six artworks",

    selectRecommendations(reworkedRanking).length === CONFIG.slotCount

  );


  /* Check ranking completeness. */

  check(

    "All twelve artists remain in both full rankings",

    defaultRanking.length === CONFIG.candidateCount &&

    reworkedRanking.length === CONFIG.candidateCount

  );

  check(

    "Rankings contain no duplicate artists",

    new Set(

      defaultRanking.map(record => record.id)

    ).size === CONFIG.candidateCount &&

    new Set(

      reworkedRanking.map(record => record.id)

    ).size === CONFIG.candidateCount

  );


  /* Check descending score order. */

  function isDescending(ranking) {

    return ranking.every((record, index) =>

      index === 0 ||

      ranking[index - 1].score + CONFIG.epsilon >=

      record.score

    );

  }

  check(

    "Default scores are in descending order",

    isDescending(defaultRanking)

  );

  check(

    "Reworked scores are in descending order",

    isDescending(reworkedRanking)

  );


  /* Check group totals. */

  check(

    "Default group counts total six",

    Object.values(defaultCounts)

      .reduce((sum, count) => sum + count, 0) === CONFIG.slotCount

  );

  check(

    "Reworked group counts total six",

    Object.values(reworkedCounts)

      .reduce((sum, count) => sum + count, 0) === CONFIG.slotCount

  );


  /* Check all supported slider positions. */

  const supportedWeights = Array.from(

    { length: 100 / CONFIG.weightStep + 1 },

    (_, index) => index * CONFIG.weightStep

  );

  check(

    "All slider settings produce valid ranking scores",

    supportedWeights.every(weight =>

      rankArtworks(state.records, weight).every(record =>

        Number.isFinite(record.score) &&

        record.score >= -CONFIG.epsilon &&

        record.score <= 100 + CONFIG.epsilon

      )

    )

  );

  check(

    "All slider settings preserve six recommendation slots",

    supportedWeights.every(weight =>

      selectRecommendations(

        rankArtworks(state.records, weight)

      ).length === CONFIG.slotCount

    )

  );


  /* Check the numerical tie-breaking rule. */

  const tiedRecords = [

    {

      id: 2,

      popularity: 50,

      relevance: 50

    },

    {

      id: 1,

      popularity: 50,

      relevance: 50

    }

  ];

  const tiedRanking = rankArtworks(tiedRecords, 50);

  check(

    "Equal scores use ascending numerical ID",

    tiedRanking[0].id === 1 &&

    tiedRanking[1].id === 2

  );


  /*
     Check the known result for this dataset.
     Expected top-six IDs were calculated independently
     from artists.json (Urban Memory theme).
  */

  const topSixIds = ranking =>

    selectRecommendations(ranking).map(record => record.id);

  check(

    "Default 80:20 top six matches the expected result",

    JSON.stringify(topSixIds(defaultRanking)) ===

    JSON.stringify([2, 1, 4, 3, 7, 5])

  );

  check(

    "Reworked 20:80 top six matches the expected result",

    JSON.stringify(topSixIds(reworkedRanking)) ===

    JSON.stringify([4, 7, 9, 2, 10, 12])

  );


  /* Display reproducible results in Developer Tools. */

  console.group("Who Gets Seen? — Algorithm Checks");

  console.table(tests);

  console.table([

    {

      Ranking: `Default ${DEFAULT_RATIO}`,

      ...defaultCounts

    },

    {

      Ranking: `Reworked ${REWORKED_RATIO}`,

      ...reworkedCounts

    }

  ]);

  const passed = tests.filter(test =>

    test.Result === "PASS"

  ).length;

  console.log(

    `${passed} of ${tests.length} checks passed.`

  );

  console.groupEnd();

  return tests;

}


/* =========================================================
   44. APPLICATION INITIALISATION
========================================================= */

async function initialise() {

  try {

    clearError();

    setDataControlsEnabled(false);


    /* Navigation remains available during data loading. */

    registerNavigationEvents();


    /* Load and validate the external JSON dataset. */

    const dataset = await loadDataset();


    /* Calculate the two ranking signals. */

    state.records = processDataset(dataset);


    /* Calculate the fixed default ranking. */

    state.defaultRanking = rankArtworks(

      state.records,

      CONFIG.defaultWeight

    );


    /* Initialise the adjustable reworked ranking. */

    state.currentWeight = CONFIG.reworkedWeight;

    state.currentRanking = rankArtworks(

      state.records,

      state.currentWeight

    );

    state.ready = true;


    /* Register all data-driven interaction controls. */

    registerDataEvents();


    /* Render the Home artwork cover. */

    renderCover();


    /* Render the Explore default recommendations. */

    renderDefaultGallery();


    /* Render Experiment and synchronise Insights. */

    renderExperiment();


    /* Enable the controls after successful initialisation. */

    setDataControlsEnabled(true);


    /* Run computational checks in the browser console. */

    runAlgorithmChecks();


    console.info(

      "Who Gets Seen? successfully initialised."

    );

  } catch (error) {

    showError(error);

  }

}


/* =========================================================
   45. START APPLICATION
========================================================= */

/*
   index.html loads this script using the defer attribute.

   The DOM is therefore available when the application
   starts. The additional readiness check also makes the
   initialisation safe if the loading method changes.
*/

if (document.readyState === "loading") {

  document.addEventListener(

    "DOMContentLoaded",

    initialise,

    { once: true }

  );

} else {

  initialise();

}


/* =========================================================
   END OF SCRIPT
========================================================= */