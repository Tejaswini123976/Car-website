window.NOCTIS_CONFIG = {
  mobileBreakpoint: 768,

  frames: {
    hero: {
      count: 549,
      path: 'assets/frames/hero/frame_',
      mobilePath: 'assets/frames/hero-mobile/frame_',
      ext: '.webp',
      pad: 4,
      preloadFirst: 40
    },
    dismantle: {
      count: 102,
      path: 'assets/frames/dismantle/frame_',
      mobilePath: 'assets/frames/dismantle-mobile/frame_',
      ext: '.webp',
      pad: 4
    }
  },

  scroll: {
    heroHeightVh: 600,
    dismantleHeightVh: 350,
    lerpFactor: 0.15,
    maxDpr: 2
  },

  cursor: {
    lerpFactor: 0.18,
    pressFlashMs: 120
  },

  grain: {
    size: 140,
    fps: 8,
    opacity: 0.035
  },

  heroChapters: [
    { start: 0.00, end: 0.12 },
    { start: 0.22, end: 0.40 },
    { start: 0.50, end: 0.68 },
    { start: 0.80, end: 1.00 }
  ],
  heroFadeToBlackStart: 0.95,
  heroTelemetry: {
    maxSpeedKmh: 118,
    maxDistanceKm: 4.2
  },

  dismantleCallouts: {
    revealStart: 0.70,
    revealStep: 0.055,
    // Coordinates are percentages of the rendered car frame (0..100)
    // Tweak dotX/dotY to move the xenon anchor dot, labelX/labelY to move the callout label
    items: [
      {
        id: 'body',
        label: 'BODY',
        text: 'Carbon composite monocoque',
        dotX: 43,
        dotY: 23,
        labelX: 25,
        labelY: 18,
        align: 'right'
      },
      {
        id: 'battery',
        label: 'BATTERY',
        text: '110 kWh structural pack',
        dotX: 38,
        dotY: 64,
        labelX: 22,
        labelY: 78,
        align: 'right'
      },
      {
        id: 'drive',
        label: 'DRIVE',
        text: 'Dual axial-flux motors, 680 kW',
        dotX: 52,
        dotY: 56,
        labelX: 64,
        labelY: 78,
        align: 'left'
      },
      {
        id: 'light',
        label: 'LIGHT',
        text: 'Single-line LED signature',
        dotX: 77,
        dotY: 52,
        labelX: 80,
        labelY: 32,
        align: 'left'
      }
    ]
  },

  lineup: {
    hoverDebounceMs: 80,
    defaultOpenId: 'gt-e',
    models: [
      {
        id: 'gt-e',
        number: '01',
        name: 'GT-E',
        tagline: 'The grand tourer.',
        image: 'assets/cars/gt-e.webp',
        alt: 'NOCTIS GT-E matte graphite electric grand tourer coupe in studio side profile',
        cropX: '84%',
        cropY: '58%',
        specs: [
          { label: 'RANGE', value: '640 KM' },
          { label: '0–100 KM/H', value: '3.1 S' },
          { label: 'POWER', value: '680 KW' }
        ],
        swatches: [
          { name: 'Matte Graphite', hex: '#2D3035' },
          { name: 'Asphalt', hex: '#14171C' },
          { name: 'Satin Bone', hex: '#EDEAE4' },
          { name: 'Midnight Blue', hex: '#13223C' }
        ]
      },
      {
        id: 's',
        number: '02',
        name: 'S',
        tagline: 'Four doors, no compromise.',
        image: 'assets/cars/s.webp',
        alt: 'NOCTIS S satin bone white four-door electric sport sedan in studio side profile',
        cropX: '84%',
        cropY: '58%',
        specs: [
          { label: 'RANGE', value: '600 KM' },
          { label: '0–100 KM/H', value: '3.6 S' },
          { label: 'POWER', value: '520 KW' }
        ],
        swatches: [
          { name: 'Satin Bone', hex: '#EDEAE4' },
          { name: 'Matte Graphite', hex: '#2D3035' },
          { name: 'Fog Grey', hex: '#8A8F98' },
          { name: 'Asphalt', hex: '#14171C' }
        ]
      },
      {
        id: 'x',
        number: '03',
        name: 'X',
        tagline: 'Higher, never heavier.',
        image: 'assets/cars/x.webp',
        alt: 'NOCTIS X midnight blue electric coupe SUV in studio side profile',
        cropX: '84%',
        cropY: '58%',
        specs: [
          { label: 'RANGE', value: '560 KM' },
          { label: '0–100 KM/H', value: '4.2 S' },
          { label: 'POWER', value: '480 KW' }
        ],
        swatches: [
          { name: 'Midnight Blue', hex: '#13223C' },
          { name: 'Matte Graphite', hex: '#2D3035' },
          { name: 'Asphalt', hex: '#14171C' },
          { name: 'Satin Bone', hex: '#EDEAE4' }
        ]
      },
      {
        id: 'r',
        number: '04',
        name: 'R',
        tagline: 'Built for the track.',
        image: 'assets/cars/r.webp',
        alt: 'NOCTIS R track coupe studio preview',
        cropX: '78%',
        cropY: '53%',
        specs: [
          { label: 'RANGE', value: '420 KM' },
          { label: '0–100 KM/H', value: '2.4 S' },
          { label: 'POWER', value: '900 KW' }
        ],
        swatches: [
          { name: 'Satin Black', hex: '#121418' },
          { name: 'Taillight Red', hex: '#E1251B' },
          { name: 'Matte Graphite', hex: '#2D3035' },
          { name: 'Satin Bone', hex: '#EDEAE4' }
        ]
      },
      {
        id: 'one',
        number: '05',
        name: 'ONE',
        tagline: 'The future, early.',
        image: 'assets/cars/one.webp',
        alt: 'NOCTIS ONE liquid silver concept electric hypercar in studio side profile',
        cropX: '84%',
        cropY: '58%',
        specs: [
          { label: 'CLASS', value: 'CONCEPT' },
          { label: 'POWERTRAIN', value: 'CONCEPT' },
          { label: 'EDITION', value: 'CONCEPT' }
        ],
        swatches: [
          { name: 'Liquid Silver', hex: '#B9C0C8' },
          { name: 'Satin Black', hex: '#121418' },
          { name: 'Xenon White', hex: '#CFE3FF' },
          { name: 'Matte Graphite', hex: '#2D3035' }
        ]
      }
    ]
  }
};
