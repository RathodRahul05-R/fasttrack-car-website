/**
 * FASTTRACKSCAR CARE - Configuration File
 * All section heights, chapter ranges, frame counts, paths, and callouts
 */

const CONFIG = {
  // Frame sequences
  frames: {
    hero: {
      count: 596,
      desktopPath: 'assets/frames/hero/frame_{index}.webp',
      mobilePath: 'assets/frames/hero-mobile/frame_{index}.webp',
      wrapperHeight: '600vh',
      mobileWrapperHeight: '250vh',
      initialPreloadCount: 40
    },
    dismantle: {
      count: 199,
      desktopPath: 'assets/frames/dismantle/frame_{index}.webp',
      mobilePath: 'assets/frames/dismantle-mobile/frame_{index}.webp',
      wrapperHeight: '350vh',
      mobileWrapperHeight: '180vh'
    }
  },

  // Hero Scrollytelling Chapters & HUD Telemetry
  hero: {
    fadeToBlackStart: 0.97, // Canvas smoothly transitions to solid black only at the very end of hero
    hud: {
      maxSpeed: 118,      // km/h
      maxDistance: 4.2    // km
    },
    chapters: [
      {
        id: 'c1',
        index: '01/04',
        range: [0.00, 0.14],
        title: 'FASTTRACKSCAR CARE',
        subtitle: 'The city is asleep.',
        hint: 'SCROLL TO WAKE IT'
      },
      {
        id: 'c2',
        index: '02/04',
        range: [0.22, 0.40],
        title: "It doesn't need the city's light.",
        subtitle: ''
      },
      {
        id: 'c3',
        index: '03/04',
        range: [0.50, 0.68],
        title: 'It brings its own.',
        subtitle: ''
      },
      {
        id: 'c4',
        index: '04/04',
        range: [0.80, 1.00],
        title: 'OUR LEGACY',
        subtitle: '25+ Years of Transforming Cars'
      }
    ]
  },

  // Statement Section
  statement: {
    label: '02 — ENGINEERING',
    text: 'Every part was designed to disappear into one line of light.'
  },

  // Dismantle Callouts (x, y in percentage of stage canvas, active after 70% progress)
  dismantle: {
    title: 'Look closer.',
    calloutStartProgress: 0.70,
    callouts: [
      {
        id: 'body',
        label: 'BODY',
        text: 'Carbon composite monocoque',
        dotX: 48,
        dotY: 28,
        lineAngle: -35,
        targetProgress: 0.73
      },
      {
        id: 'drive',
        label: 'DRIVE',
        text: 'Dual axial-flux motors, 680 kW',
        dotX: 63,
        dotY: 53,
        lineAngle: 35,
        targetProgress: 0.80
      },
      {
        id: 'battery',
        label: 'BATTERY',
        text: '110 kWh structural pack',
        dotX: 38,
        dotY: 65,
        lineAngle: 145,
        targetProgress: 0.87
      },
      {
        id: 'light',
        label: 'LIGHT',
        text: 'Single-line LED signature',
        dotX: 74,
        dotY: 64,
        lineAngle: -25,
        targetProgress: 0.94
      }
    ]
  },

  // Lineup Section
  lineup: {
    label: '03 — THE LINEUP',
    heading: 'Five ways to drive the night.',
    hoverDebounceMs: 80,
    cars: [
      {
        id: 'gt-e',
        num: '01',
        name: 'GT-E',
        fullName: '01 GT-E',
        tagline: 'The grand tourer.',
        specs: {
          range: '640 KM',
          acceleration: '3.1 S',
          power: '680 KW'
        },
        image: 'assets/cars/gt-e.webp',
        alt: 'FASTTRACKS GT-E matte graphite electric grand tourer coupe',
        colors: ['#1A1C20', '#2E3238', '#EDEAE4', '#07080A'],
        defaultColorIndex: 0
      },
      {
        id: 's',
        num: '02',
        name: 'S',
        fullName: '02 S',
        tagline: 'Four doors, no compromise.',
        specs: {
          range: '600 KM',
          acceleration: '3.6 S',
          power: '520 KW'
        },
        image: 'assets/cars/s.webp',
        alt: 'FASTTRACKS S satin bone white electric sport sedan',
        colors: ['#EDEAE4', '#1A1C20', '#353A42', '#22262C'],
        defaultColorIndex: 0
      },
      {
        id: 'x',
        num: '03',
        name: 'X',
        fullName: '03 X',
        tagline: 'Higher, never heavier.',
        specs: {
          range: '560 KM',
          acceleration: '4.2 S',
          power: '480 KW'
        },
        image: 'assets/cars/x.webp',
        alt: 'FASTTRACKS X midnight blue luxury electric coupe SUV',
        colors: ['#0E1B2E', '#1A1C20', '#EDEAE4', '#15253A'],
        defaultColorIndex: 0
      },
      {
        id: 'r',
        num: '04',
        name: 'R',
        fullName: '04 R',
        tagline: 'Built for the track.',
        specs: {
          range: '420 KM',
          acceleration: '2.4 S',
          power: '900 KW'
        },
        image: 'assets/cars/r.webp',
        alt: 'FASTTRACKS R satin black electric track coupe with rear wing',
        colors: ['#0A0B0D', '#1A1C20', '#E1251B', '#3E424B'],
        defaultColorIndex: 0
      },
      {
        id: 'one',
        num: '05',
        name: 'ONE',
        fullName: '05 ONE',
        tagline: 'The future, early.',
        specs: {
          range: 'CONCEPT',
          acceleration: '< 2.0 S',
          power: 'QUAD-MOTOR'
        },
        image: 'assets/cars/one.webp',
        alt: 'FASTTRACKS ONE liquid silver electric concept hypercar',
        colors: ['#D1D5DB', '#1A1C20', '#07080A', '#6B7280'],
        defaultColorIndex: 0
      }
    ]
  },

  // Reserve Section
  reserve: {
    heading: 'Drive the night.',
    subtext: 'Built to order in limited allocations. Deliveries commence late 2026.',
    cta: 'RESERVE YOUR NOCTIS'
  },

  // Animation constants
  motion: {
    canvasLerp: 0.15,
    cursorLerp: 0.18,
    mobileBreakpoint: 768
  }
};

