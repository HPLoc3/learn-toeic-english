/* Decorative effects for the still-image scene player. */
(function () {
  "use strict";

  const svgNS = "http://www.w3.org/2000/svg";
  let serial = 0;

  const treeBreeze = [
    [0, 240], [1, 200], [2, 220], [3, 280], [4, 720], [3, 280], [2, 220], [1, 200],
    [0, 240], [5, 200], [6, 220], [7, 280], [8, 720], [7, 280], [6, 220], [5, 200]
  ];
  const mountainsTimeline = [
    [0, 550], [1, 550], [2, 550], [3, 550], [4, 550],
    [5, 550], [6, 550], [7, 550], [8, 550]
  ];
  const roadBreeze = [
    [4, 120], [5, 215], [6, 240], [7, 310], [8, 650],
    [7, 310], [6, 240], [5, 215], [4, 205],
    [3, 215], [2, 240], [1, 310], [0, 650],
    [1, 310], [2, 240], [3, 215], [4, 155]
  ];

  const sprites = new Map([
    ["nam-pour", [{
      src: "assets/img/l01/motion/nam-pour-sheet.webp",
      x: 810, y: 421, width: 340, height: 334, frames: 9,
      timeline: [
        [0, 400],
        [1, 130], [2, 130], [3, 130], [4, 130], [5, 130], [6, 130], [7, 130],
        [8, 650],
        [7, 130], [6, 130], [5, 130], [4, 130], [3, 130], [2, 130], [1, 130],
        [0, 1130]
      ]
    }]],
    ["nam-wipe", [{
      src: "assets/img/l01/motion/nam-wipe-sheet.webp",
      x: 736, y: 580, width: 608, height: 304, frames: 9, restFrame: 4, duration: 1.5
    }]],
    ["mai-look", [{
      src: "assets/img/l01/motion/mai-look-paper-sheet.webp",
      x: 264, y: 424, width: 496, height: 366, frames: 7,
      // Each step is [frame, milliseconds].
      timeline: [
        [0, 1000],
        [1, 230], [2, 195], [3, 190], [4, 215], [5, 270],
        [6, 1300],
        [5, 270], [4, 215], [3, 190], [2, 195], [1, 230]
      ]
    }, {
      src: "assets/img/l01/motion/mai-look-eyes-sheet.webp",
      x: 336, y: 246, width: 152, height: 60, frames: 3,
      timeline: [
        [0, 3150], [1, 60], [2, 110], [1, 60],
        [0, 4480], [1, 60], [2, 110], [1, 60],
        [0, 170], [1, 60], [2, 110], [1, 60],
        [0, 2670], [1, 60], [2, 110], [1, 60]
      ]
    }]],
    ["mai-type", [{
      src: "assets/img/l01/motion/mai-type-sheet.webp",
      x: 349, y: 654, width: 519, height: 195, frames: 9,
      timeline: [
        [0, 520],
        [1, 62], [2, 49], [3, 93], [2, 55], [1, 68],
        [7, 54], [5, 53], [6, 106], [5, 60], [4, 77], [0, 235],
        [1, 61], [2, 80], [8, 62], [7, 57], [5, 54], [6, 87],
        [5, 61], [4, 81], [0, 1085]
      ]
    }]],
    ["hanh-wear", [{
      src: "assets/img/l01/motion/hanh-wear-sheet.webp",
      x: 914, y: 229, width: 132, height: 43, frames: 7,
      timeline: [
        [0, 3310],
        [1, 46], [2, 42], [3, 38], [4, 34], [5, 30],
        [6, 95],
        [5, 39], [4, 45], [3, 49], [2, 55], [1, 57],
        [0, 360]
      ]
    }]],
    ["hanh-point", [{
      src: "assets/img/l01/motion/hanh-point-sheet.webp",
      x: 688, y: 430, width: 482, height: 360, frames: 9,
      timeline: [
        [0, 740],
        [1, 130], [2, 130], [3, 130], [4, 130], [5, 130], [6, 130], [7, 130],
        [8, 490],
        [7, 130], [6, 130], [5, 130], [4, 130], [3, 130], [2, 130], [1, 130],
        [0, 950]
      ]
    }]],
    ["duo-cafe", [{
      src: "assets/img/l01/motion/duo-cafe-sheet.webp",
      x: 315, y: 535, width: 535, height: 164, frames: 9,
      timeline: [
        [0, 400],
        [1, 135], [2, 135], [3, 135], [4, 135], [5, 135], [6, 135], [7, 135],
        [8, 600],
        [7, 135], [6, 135], [5, 135], [4, 135], [3, 135], [2, 135], [1, 135],
        [0, 1110]
      ]
    }]],
    ["duo-shake", [{
      src: "assets/img/l02/motion/duo-shake-sheet.webp",
      x: 492, y: 549, width: 510, height: 209, frames: 9,
      timeline: [
        [4, 180], [3, 60], [2, 44], [1, 47], [0, 86],
        [1, 49], [2, 35], [3, 31], [4, 32], [5, 31], [6, 35], [7, 49], [8, 86],
        [7, 49], [6, 38], [5, 35], [4, 35], [3, 38], [2, 52], [1, 78],
        [2, 50], [3, 37], [4, 35], [5, 37], [6, 50], [7, 84],
        [6, 51], [5, 63], [4, 1250]
      ]
    }]],
    ["duo-meeting", [{
      src: "assets/img/l02/motion/duo-meeting-writing-sheet.webp",
      x: 501, y: 436, width: 289, height: 196, frames: 9,
      timeline: [
        [0, 570], [1, 115], [2, 120], [3, 105], [2, 90], [3, 110],
        [4, 120], [5, 135], [4, 190], [5, 110], [6, 165], [7, 120],
        [5, 125], [7, 115], [6, 190], [7, 115], [8, 120], [1, 125],
        [0, 1240]
      ]
    }]],
    ["trio-line", [{
      src: "assets/img/l02/motion/trio-line-phone-sheet.webp",
      x: 165, y: 332, width: 309, height: 236, frames: 9,
      timeline: [
        [0, 550],
        [1, 105], [2, 90], [3, 80], [4, 80], [5, 80], [6, 90], [7, 110],
        [8, 500],
        [7, 110], [6, 90], [5, 80], [4, 80], [3, 80], [2, 90], [1, 105],
        [0, 1880]
      ]
    }, {
      src: "assets/img/l02/motion/trio-line-eyes-sheet.webp",
      x: 639, y: 264, width: 67, height: 38, frames: 3,
      timeline: [[0, 2930], [1, 85], [2, 125], [1, 100], [0, 960]]
    }]],
    ["nam-serve", [{
      src: "assets/img/l02/motion/nam-serve-sheet.webp",
      x: 438, y: 453, width: 640, height: 335, frames: 9,
      timeline: [
        [0, 300],
        [1, 135], [2, 135], [3, 135], [4, 135], [5, 135], [6, 135], [7, 135],
        [8, 660],
        [7, 135], [6, 135], [5, 135], [4, 135], [3, 135], [2, 135], [1, 135],
        [0, 1150]
      ]
    }]],
    ["duo-flowers", [{
      src: "assets/img/l02/motion/duo-flowers-hand-sheet.webp",
      x: 383, y: 489, width: 379, height: 310, frames: 9,
      timeline: [
        [0, 700],
        [1, 135], [2, 135], [3, 135], [4, 135], [5, 135], [6, 135], [7, 135],
        [8, 520],
        [7, 135], [6, 135], [5, 135], [4, 135], [3, 135], [2, 135], [1, 135],
        [0, 890]
      ]
    }]],
    ["duo-walk", [{
      src: "assets/img/l02/motion/duo-walk-barista-eyes-sheet.webp",
      x: 650, y: 192, width: 87, height: 50, frames: 3, syncStart: true,
      timeline: [
        [0, 1300], [1, 55], [2, 95], [1, 65], [0, 2685]
      ]
    }, {
      src: "assets/img/l02/motion/duo-walk-girl-eyes-sheet.webp",
      x: 848, y: 235, width: 93, height: 50, frames: 3, syncStart: true,
      timeline: [
        [0, 2750], [1, 55], [2, 95], [1, 65], [0, 1235]
      ]
    }]],
    ["obj-lamp", [{
      src: "assets/img/l03/motion/obj-lamp-sheet.webp",
      x: 675, y: 0, width: 250, height: 298, frames: 9,
      // Start at the vertical pose and spend longer at each turnaround.
      timeline: [
        [4, 100], [5, 206], [6, 231], [7, 311], [8, 804], [7, 311], [6, 231], [5, 206],
        [4, 200], [3, 206], [2, 231], [1, 311], [0, 804], [1, 311], [2, 231], [3, 206], [4, 100]
      ]
    }]],
    ["scn-boat", [{
      src: "assets/img/l04/motion/scn-boat-sheet.webp",
      x: 424, y: 264, width: 768, height: 440, frames: 9,
      timeline: [
        [4, 270], [5, 250], [6, 280], [7, 350], [8, 650], [7, 350], [6, 280], [5, 250],
        [4, 260], [3, 250], [2, 280], [1, 350], [0, 650], [1, 350], [2, 280], [3, 250]
      ]
    }]],
    ["scn-bridge", [{
      src: "assets/img/l04/motion/scn-bridge-water-sheet.webp",
      x: 212, y: 496, width: 1388, height: 404, frames: 9, restFrame: 4, duration: 5.2
    }]],
    ["scn-trees", [{
      src: "assets/img/l04/motion/scn-trees-left-sheet.webp",
      x: 0, y: 0, width: 784, height: 476, frames: 9, timeline: treeBreeze
    }, {
      src: "assets/img/l04/motion/scn-trees-right-sheet.webp",
      x: 816, y: 0, width: 784, height: 476, frames: 9, timeline: treeBreeze
    }]],
    ["scn-mountains", [{
      src: "assets/img/l04/motion/scn-mountains-water-sheet.webp",
      x: 0, y: 624, width: 1520, height: 276, frames: 9,
      timeline: mountainsTimeline
    }, {
      src: "assets/img/l04/motion/scn-mountains-clouds-sheet.webp",
      x: 554, y: 204, width: 626, height: 87, frames: 9,
      timeline: mountainsTimeline
    }]],
    ["scn-road", [{
      src: "assets/img/l04/motion/scn-road-bush-sheet.webp",
      x: 0, y: 388, width: 560, height: 448, frames: 9, timeline: roadBreeze
    }, {
      src: "assets/img/l04/motion/scn-road-grass-sheet.webp",
      x: 1088, y: 632, width: 512, height: 268, frames: 9, timeline: roadBreeze
    }]],
    ["scn-harbor", [{
      src: "assets/img/l04/motion/scn-harbor-water-sheet.webp",
      x: 0, y: 788, width: 1600, height: 112, frames: 9, restFrame: 0, duration: 5.2
    }]]
  ]);

  // Coordinates are in pixels of the 1600 × 900 artwork.
  const effects = new Map([
    ["nam-pour", pour],
    ["nam-wipe", scene(
      shine(635, 748, 55, 12, 11),
      glow(757, 158, 140, 125, 0, -1)
    )],
    ["mai-look", scene(
      glow(956, 428, 210, 101, 0, -1)
    )],
    ["mai-type", scene(
      glint(963, 626, 5, 92, 17)
    )],
    ["hanh-wear", scene(
      glow(275, 283, 142, 156, 0, -1)
    )],
    ["hanh-point", scene(
      glint(1348, 337, 25, 19, -32), glint(1410, 357, 22, 17, 0, -1.7)
    )],
    ["duo-cafe", scene(
      glow(760, 152, 123, 109, 0, -1)
    )],

    ["duo-shake", scene(
      glow(769, 365, 138, 116),
      glow(1471, 132, 109, 108, 0, -1)
    )],
    ["duo-meeting", scene(
      glow(800, 172, 148, 111)
    )],
    ["trio-line", scene(
      glow(900, 146, 137, 111), glow(700, 183, 82, 49, 0, -2)
    )],
    ["nam-serve", scene(
      glow(790, 351, 93, 108, 0, -2.7)
    )],
    ["duo-flowers", scene(
      glow(1429, 320, 104, 109)
    )],
    ["duo-walk", scene(
      glow(454, 481, 58, 75)
    )],

    ["obj-table", scene(
      shine(803, 418, 172, 32, 0, -1), glint(455, 425, 57, 10, 18, -1.6),
      glint(1108, 415, 63, 10, -21, -2.7)
    )],
    ["obj-boxes", scene(
      shine(652, 111, 65, 22), shine(650, 291, 65, 22, 0, -2),
      glint(797, 340, 236, 6, 0, -1.2)
    )],
    ["obj-bike", scene(
      glint(854, 339, 142, 9, -7), glint(1049, 188, 20, 11, -56, -2),
      glint(1099, 522, 79, 8, 68, -3)
    )],
    ["obj-cars", scene(
      glint(229, 518, 39, 22, -5), glint(619, 516, 39, 21, -5, -.9),
      glint(991, 516, 39, 21, -5, -1.8), glint(1379, 518, 39, 21, -5, -2.7)
    )],
    ["obj-lamp", scene(
      shine(626, 552, 91, 32, 0, -1)
    )],
    ["obj-books", scene(
      glint(238, 432, 13, 181), glint(630, 431, 18, 149, 0, -2),
      shine(554, 704, 317, 10, 0, -1)
    )],

    ["scn-boat", scene(
      glow(265, 319, 136, 16)
    )],
    ["scn-bridge", scene(
      glow(810, 210, 216, 42)
    )]
  ]);

  function light(kind, x, y, rx, ry, angle, delay, color) {
    return `<g transform="rotate(${angle} ${x} ${y})">
      <ellipse class="${kind}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"
        fill="url(#LIGHT-${color})" style="animation-delay:${delay}s"/>
    </g>`;
  }

  function glint(x, y, rx, ry, angle = 0, delay = 0) {
    return light("glint", x, y, rx, ry, angle, delay, "white");
  }

  function glow(x, y, rx, ry, angle = 0, delay = 0) {
    return light("glow", x, y, rx, ry, angle, delay, "gold");
  }

  function shine(x, y, rx, ry, angle = 0, delay = 0) {
    // flat and narrow so a still frame never reads as a stain
    return light("shine", x, y, rx, ry / 2, angle, delay, "white");
  }

  function waves(...spots) {
    return spots.map(([x, y, w], i) => `<path class="wave" d="M${x} ${y} q${w / 4} -7 ${w / 2} 0 t${w / 2} 0"
      fill="none" stroke="#fffdf7" stroke-width="5" stroke-linecap="round" style="animation-delay:${-0.8 * i}s"/>`).join("");
  }

  function steam(x, y) {
    return `<g transform="translate(${x} ${y})" fill="none" stroke="url(#LIGHT-vapor)" stroke-linecap="round">
      <path class="vapor" d="M-13 -3 C-24 -23 4 -30 -10 -51 S-13 -68 -5 -75" stroke-width="12"/>
      <path class="vapor" d="M15 -4 C25 -22 7 -26 17 -42 S24 -54 20 -62"
        stroke-width="10" style="animation-delay:-1.8s"/>
    </g>`;
  }

  function sweep({ frames, restFrame, duration }) {
    const last = frames - 1;
    const stops = [[0, 0], [100, 0]];
    // Switch at the half-frame positions of a cosine sweep. This holds the
    // turnaround frames longer and stays discrete even at fractional scales.
    for (let frame = 1; frame <= last; frame++) {
      const at = Math.acos(1 - 2 * (frame - 0.5) / last) * 50 / Math.PI;
      stops.push([at, frame], [100 - at, frame - 1]);
    }
    const delay = Math.acos(1 - 2 * restFrame / last) * duration / (2 * Math.PI);
    return { stops, duration, delay };
  }

  function timedFrames(timeline) {
    const total = timeline.reduce((sum, [, ms]) => sum + ms, 0);
    let elapsed = 0;
    const stops = timeline.map(([frame, ms]) => {
      const at = elapsed / total * 100;
      elapsed += ms;
      return [at, frame];
    });
    stops.push([100, timeline[0][0]]);
    return { stops, duration: total / 1000, delay: 0 };
  }

  function sprite(config, id) {
    const { x, y, width, height, frames, timeline, syncStart } = config;
    const { stops, duration, delay } = timeline ? timedFrames(timeline) : sweep(config);
    const keyframes = stops.map(([at, frame]) =>
      `${at}% { transform:translateY(${-frame * height}px); }`).join("\n");
    const sheet = `:where(#${id}-sheet)`;
    const animation = `animation:${id}-sweep ${duration}s step-end ${-delay}s infinite;`;
    // Synchronized sheets share a start time even if their images load separately.
    const ready = syncStart
      ? `${sheet}[data-ready] { visibility:visible; }
        ${sheet} { ${animation} }`
      : `${sheet}[data-ready] { visibility:visible;
          ${animation} }`;
    return `
      <style>
        ${sheet} { visibility:hidden; }
        ${ready}
        @keyframes ${id}-sweep { ${keyframes} }
      </style>
      <svg class="sprite" x="${x}" y="${y}" width="${width}" height="${height}" overflow="hidden">
        <image id="${id}-sheet" width="${width}" height="${height * frames}"/>
      </svg>`;
  }

  function scene(...parts) {
    return id => `
      <style>
        .scene-fx { position:absolute; inset:0; width:100%; height:100%;
          transform-origin:0 0; pointer-events:none; }
        .scene-fx .glint { animation:scene-fx-glint 3.6s ease-in-out infinite; }
        .scene-fx .glow { animation:scene-fx-glow 5.6s ease-in-out infinite; }
        .scene-fx .shine { animation:scene-fx-shine 4.8s ease-in-out infinite; }
        .scene-fx .wave { animation:scene-fx-wave 4s ease-in-out infinite; }
        .scene-fx .vapor { animation:scene-fx-vapor 3.7s ease-in-out infinite; }
        .scene-fx:not([data-running]) * { animation-play-state:paused; }
        @media (prefers-reduced-motion:reduce) { .scene-fx { display:none; } }
        @keyframes scene-fx-glint {
          0%, 100% { opacity:.06; } 44% { opacity:.95; }
        }
        @keyframes scene-fx-glow {
          0%, 100% { opacity:.12; } 49% { opacity:.76; }
        }
        @keyframes scene-fx-shine {
          0% { transform:translateX(-46px); opacity:0; }
          49% { opacity:.55; }
          100% { transform:translateX(46px); opacity:0; }
        }
        @keyframes scene-fx-wave {
          0% { transform:translateX(-22px); opacity:0; }
          50% { opacity:.9; }
          100% { transform:translateX(22px); opacity:0; }
        }
        @keyframes scene-fx-vapor {
          0% { transform:translateY(0); opacity:0; }
          29% { opacity:.94; } 65% { opacity:.64; }
          100% { transform:translate(12px,-40px); opacity:0; }
        }
      </style>
      <defs>
        <radialGradient id="${id}-white">
          <stop stop-color="#fffdf7"/><stop offset=".5" stop-color="#fffdf7" stop-opacity=".59"/>
          <stop offset="1" stop-color="#fffdf7" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${id}-gold">
          <stop stop-color="#ffdb81"/><stop offset=".56" stop-color="#ffe6a8" stop-opacity=".64"/>
          <stop offset="1" stop-color="#ffe6a8" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${id}-vapor" x2="0%" y2="100%">
          <stop stop-color="#fff" stop-opacity="0"/><stop offset=".39" stop-color="#fffdf7"/>
          <stop offset=".7" stop-color="#fffdf7" stop-opacity=".8"/>
          <stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${parts.join("\n").replaceAll("url(#LIGHT-", "url(#" + id + "-")}`;
  }

  // Coordinates are in the original 1600 × 900 artwork.
  function pour(id) {
    return `
      <style>
        .scene-fx { position:absolute; inset:0; width:100%; height:100%;
          transform-origin:0 0; pointer-events:none; }
        .scene-fx .ripple { transform-origin:999.52px 740.25px;
          animation:scene-fx-ripple 1.45s ease-out infinite; }
        .scene-fx .lamp { animation:scene-fx-lamp 5.8s ease-in-out infinite; }
        .scene-fx:not([data-running]) * { animation-play-state:paused; }
        @media (prefers-reduced-motion:reduce) { .scene-fx { display:none; } }
        @keyframes scene-fx-ripple {
          0% { transform:scale(.18); opacity:0; }
          18% { opacity:.95; }
          100% { transform:scale(1); opacity:0; }
        }
        @keyframes scene-fx-lamp {
          0%, 100% { opacity:.12; }
          50% { opacity:.5; }
        }
      </style>
      <defs>
        <clipPath id="${id}-coffee"><ellipse cx="993.6" cy="740.61" rx="44.48" ry="6.48"/></clipPath>
        <radialGradient id="${id}-light">
          <stop stop-color="#ffdd82"/>
          <stop offset=".45" stop-color="#ffe6a7" stop-opacity=".66"/>
          <stop offset="1" stop-color="#ffe6a7" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse class="lamp" cx="1316" cy="166" rx="54" ry="87" fill="url(#${id}-light)"/>
      <g clip-path="url(#${id}-coffee)" fill="none" stroke="#fff3df" stroke-width="2.4">
        <ellipse class="ripple" cx="999.52" cy="740.25" rx="28" ry="5.8"/>
        <ellipse class="ripple" cx="999.52" cy="740.25" rx="23" ry="4.4" style="animation-delay:-.72s"/>
      </g>`;
  }

  function imageName(url) {
    return (url.match(/\/([a-z0-9-]+)-(?:800|1600)\.webp$/) || [])[1];
  }

  function keepLabelInStage(stage, ring) {
    const label = ring.querySelector("span");
    const ringStyle = window.getComputedStyle(ring);
    const border = parseFloat(ringStyle.borderLeftWidth);
    const extraRadius = ringStyle.boxSizing === "border-box" ? 0 : border;
    const inset = 8;
    let stageWidth, stageHeight, labelWidth, labelHeight;

    function position() {
      if (ring.hidden || stage.hidden || !stageWidth || !labelWidth) return;
      const x = parseFloat(ring.style.left) * stageWidth / 100;
      const y = parseFloat(ring.style.top) * stageHeight / 100;
      const radius = parseFloat(ring.style.width) * stageWidth / 200 + extraRadius;
      const below = y + radius;
      const above = y - radius - labelHeight;
      const top = below + labelHeight + inset <= stageHeight ? below : above;
      const left = Math.min(Math.max(x - labelWidth / 2, inset), stageWidth - labelWidth - inset);
      const clampedTop = Math.min(Math.max(top, inset), stageHeight - labelHeight - inset);
      // The ring's percentage styles track the image. Only the label moves
      // independently, using cached sizes so camera updates need no layout reads.
      label.style.left = "calc(50% + " + (left + labelWidth / 2 - x) + "px)";
      label.style.top = "calc(50% + " + (clampedTop - y) + "px)";
    }

    const sizes = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.target === stage) {
          stageWidth = entry.contentRect.width;
          stageHeight = entry.contentRect.height;
        } else {
          labelWidth = entry.borderBoxSize[0].inlineSize;
          labelHeight = entry.borderBoxSize[0].blockSize;
        }
      }
      position();
    });
    sizes.observe(stage);
    sizes.observe(label, { box: "border-box" });

    const geometry = new MutationObserver(position);
    geometry.observe(ring, { attributeFilter: ["style", "hidden"] });
    return () => {
      geometry.disconnect();
      sizes.disconnect();
    };
  }

  function attach(host, api, def) {
    const stage = host.querySelector(".bss-img").parentElement;
    const ring = stage.querySelector(".bss-ring");
    const releaseLabel = keepLabelInStage(stage, ring);
    const destroy = api.destroy;
    api.destroy = function () {
      releaseLabel();
      return destroy.call(this);
    };
    attachEffects(host, api, def);
  }

  function attachEffects(host, api, def) {
    const hasEffects = name => effects.has(name) || sprites.has(name);
    if (!def.scenes.some(scene => hasEffects(scene.img)) && !hasEffects(def.outro.img)) return;

    const doc = host.ownerDocument;
    const img = host.querySelector(".bss-img");
    const stage = img.parentElement;
    const ring = stage.querySelector(".bss-ring");
    const toggle = host.querySelector('[data-a="toggle"]');
    const panel = host.closest("[role=tabpanel]");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let overlay, name, failed = false, inView = false, destroyed = false;
    let releaseSprites = [];

    function syncTransform() {
      if (overlay) overlay.style.transform = img.style.transform;
    }

    const transformObserver = new MutationObserver(syncTransform);

    function removeOverlay() {
      transformObserver.disconnect();
      for (const release of releaseSprites) release();
      releaseSprites = [];
      overlay?.remove();
      overlay = null;
    }

    function update() {
      if (destroyed) return;
      const next = imageName(img.src);
      if (next !== name) {
        removeOverlay();
        name = next;
        failed = false;
      }

      const sceneSprites = sprites.get(name) || [];
      if (!hasEffects(name) || reduced.matches || failed || stage.hidden ||
          !img.complete || !img.naturalWidth || imageName(img.currentSrc) !== name) {
        removeOverlay();
        return;
      }
      if (!overlay) {
        const id = "scene-fx-" + ++serial;
        overlay = doc.createElementNS(svgNS, "svg");
        overlay.setAttribute("class", "scene-fx");
        overlay.setAttribute("viewBox", "0 0 1600 900");
        overlay.setAttribute("preserveAspectRatio", "xMidYMid slice");
        overlay.setAttribute("aria-hidden", "true");
        const draw = effects.get(name) || scene();
        overlay.innerHTML = sceneSprites.map((config, i) => sprite(config, `${id}-${i}`)).join("") + draw(id);
        releaseSprites = sceneSprites.map(({ src }, i) => {
          const sheet = overlay.querySelector(`#${id}-${i}-sheet`);
          const ready = () => sheet.setAttribute("data-ready", "");
          sheet.addEventListener("load", ready, { once: true });
          sheet.setAttribute("href", src);
          return () => sheet.removeEventListener("load", ready);
        });
        syncTransform();
        stage.insertBefore(overlay, ring);
        transformObserver.observe(img, { attributeFilter: ["style"] });
      }

      // The player only changes this label when its playback flag changes,
      // including at the end and when the lesson pauses it for Cam or a tab switch.
      const playing = !toggle.hidden && toggle.textContent === "Tạm dừng";
      overlay.toggleAttribute("data-running", playing && inView && !panel?.hidden &&
        !doc.hidden && !window.BS?.coach?.isOpen());
    }

    function onLoad() {
      failed = false;
      update();
    }

    function onError() {
      // Reconcile the requested name before marking it failed so retries
      // remain clear of effects until a new source actually loads.
      name = imageName(img.src);
      failed = true;
      update();
    }

    function onClose(event) {
      if (event.target.id === "cam-panel") update();
    }

    const stateObserver = new MutationObserver(update);
    stateObserver.observe(img, { attributeFilter: ["src", "srcset"] });
    stateObserver.observe(stage, { attributeFilter: ["hidden"] });
    if (panel) stateObserver.observe(panel, { attributeFilter: ["hidden"] });
    stateObserver.observe(toggle, { childList: true, attributeFilter: ["hidden"] });
    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    intersection.observe(stage);
    img.addEventListener("load", onLoad);
    img.addEventListener("error", onError);
    reduced.addEventListener("change", update);
    doc.addEventListener("visibilitychange", update);
    doc.addEventListener("bs:cam-open", update);
    doc.addEventListener("close", onClose, true);

    // The player also calls destroy() when the same host is mounted again.
    const destroy = api.destroy;
    api.destroy = function () {
      destroyed = true;
      stateObserver.disconnect();
      intersection.disconnect();
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
      reduced.removeEventListener("change", update);
      doc.removeEventListener("visibilitychange", update);
      doc.removeEventListener("bs:cam-open", update);
      doc.removeEventListener("close", onClose, true);
      removeOverlay();
      return destroy.call(this);
    };
    update();
  }

  // Khung tranh dung le (khong qua trinh phat): chay chuyen dong cua mot canh trong box co anh nen.
  function preview(box, name) {
    const configs = sprites.get(name);
    if (!configs || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
    const id = "scene-fx-" + ++serial;
    const overlay = box.ownerDocument.createElementNS(svgNS, "svg");
    overlay.setAttribute("class", "scene-fx");
    overlay.setAttribute("viewBox", "0 0 1600 900");
    overlay.setAttribute("preserveAspectRatio", "xMidYMid slice");
    overlay.setAttribute("aria-hidden", "true");
    overlay.setAttribute("data-running", "");
    overlay.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    overlay.innerHTML = configs.map((config, i) => sprite(config, `${id}-${i}`)).join("");
    configs.forEach(({ src }, i) => {
      const sheet = overlay.querySelector(`#${id}-${i}-sheet`);
      sheet.addEventListener("load", () => sheet.setAttribute("data-ready", ""), { once: true });
      sheet.setAttribute("href", src);
    });
    box.appendChild(overlay);
    return () => overlay.remove();
  }

  function spriteFiles(name) {
    return (sprites.get(name) || []).map(({ src }) => src);
  }

  window.BSSceneFX = { attach, preview, spriteFiles };
})();
