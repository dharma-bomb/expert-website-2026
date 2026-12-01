/* Scene specs for studio stills. Output file = public/assets/<id>.webp */
export interface Item { type: string; opts?: Record<string, unknown>; x?: number; y?: number; z?: number; ry?: number; rx?: number; rz?: number; s?: number; lay?: boolean }
export interface SceneSpec { id: string; w: number; h: number; items: Item[]; tint?: string; rim?: string; elev?: number; zoom?: number; az?: number; fov?: number; lookY?: number }

const P = (id: string, items: Item[], extra: Partial<SceneSpec> = {}): SceneSpec => ({ id, w: 1000, h: 1250, items, ...extra })

const products: SceneSpec[] = [
  P('products/backpack', [{ type: 'backpack', opts: { branded: true }, ry: -0.5 }]),
  P('products/tshirt', [{ type: 'tshirt', opts: { branded: true, color: '#f4f5f7', markColor: '#E85222' }, ry: -0.25 }], { elev: 0.12 }),
  P('products/polo', [{ type: 'polo', opts: { branded: true, finish: 'embroidery' }, ry: -0.3 }], { elev: 0.12 }),
  P('products/jacket', [{ type: 'jacket', opts: { branded: true, finish: 'embroidery' }, ry: -0.3 }], { elev: 0.12, tint: '#1d3e6e' }),
  P('products/bottle', [{ type: 'bottle', opts: { branded: true } , ry: -0.3 }, { type: 'bottle', opts: { color: '#e9edf2', accent: '#101820', branded: true, markColor: '#E85222' }, x: 0.55, z: -0.35, ry: -0.2 }], { elev: 0.22 }),
  P('products/mug', [{ type: 'mug', opts: { branded: true, accent: '#E85222' }, ry: -0.9 }, { type: 'mug', opts: { color: '#101820', accent: '#E85222', branded: true, markColor: '#ffffff' }, x: 0.7, z: -0.5, ry: -1.2 }], { elev: 0.3 }),
  P('products/diary', [{ type: 'diary', opts: { branded: true }, ry: -0.35, rx: 0 }, { type: 'pen', opts: { branded: true }, x: 0.48, z: 0.25, rz: -Math.PI / 2, y: 0.04, ry: 0.4 }], { elev: 0.2, zoom: 0.72 }),
  P('products/pen', [
    { type: 'pen', opts: { branded: true, color: '#101820' }, rz: -Math.PI / 2, y: 0.04, ry: 0.35 },
    { type: 'pen', opts: { branded: true, color: '#E85222' }, rz: -Math.PI / 2, y: 0.04, z: 0.18, ry: 0.35 },
    { type: 'pen', opts: { branded: true, color: '#c9d1da' }, rz: -Math.PI / 2, y: 0.04, z: 0.36, ry: 0.35 },
  ], { elev: 0.75, w: 1000, h: 1250, zoom: 0.8 }),
  P('products/giftbox', [{ type: 'giftbox', opts: { branded: true }, ry: 0.6 }], { elev: 0.45 }),
  P('products/welcomekit', [{ type: 'welcomekit', opts: { branded: true }, ry: 0.15 }], { elev: 0.95, zoom: 0.62 }),
  P('products/trophy', [{ type: 'trophy', opts: { branded: true }, ry: -0.35 }], { elev: 0.15, tint: '#1f4a86' }),
]

/* customization: blank vs branded pairs */
const methods: [string, Item, Partial<SceneSpec>][] = [
  ['screen-printing', { type: 'tshirt', opts: { color: '#101820', finish: 'print', markColor: '#ffffff' }, ry: -0.15 }, { elev: 0.1 }],
  ['embroidery', { type: 'polo', opts: { color: '#f4f5f7', accent: '#E85222', finish: 'embroidery', markColor: '#E85222' }, ry: -0.2 }, { elev: 0.1, zoom: 0.55, lookY: 0.22 }],
  ['dtf-printing', { type: 'jacket', opts: { color: '#2a3442', finish: 'dtf', markColor: '#F08A5D' }, ry: -0.2 }, { elev: 0.1, zoom: 0.6, lookY: 0.2 }],
  ['uv-printing', { type: 'bottle', opts: { color: '#e9edf2', accent: '#101820', finish: 'uv', markColor: '#E85222' }, ry: -0.1 }, { elev: 0.1, zoom: 0.8 }],
  ['laser-engraving', { type: 'trophy', opts: { finish: 'laser' }, ry: -0.2 }, { elev: 0.12, zoom: 0.85 }],
  ['sublimation', { type: 'mug', opts: { color: '#ffffff', accent: '#E85222', finish: 'sublimation' }, ry: -0.7 }, { elev: 0.2 }],
]
const custom: SceneSpec[] = methods.flatMap(([id, item, extra]) => [
  { id: `customization/${id}-blank`, w: 1200, h: 900, items: [{ ...item, opts: { ...item.opts, branded: false } }], ...extra },
  { id: `customization/${id}-branded`, w: 1200, h: 900, items: [{ ...item, opts: { ...item.opts, branded: true } }], ...extra },
])

/* industries: the same welcome-kit system in each sector's typical brand colourway */
const industry = (id: string, color: string, accent: string, tint: string, extra: Item[] = []): SceneSpec => ({
  id: `industries/${id}`, w: 900, h: 1200, tint, rim: accent, elev: 0.6, zoom: 0.9,
  items: [
    { type: 'giftbox', opts: { color, accent, branded: true }, x: -0.35, z: -0.3, ry: 0.5, s: 0.9 },
    { type: 'bottle', opts: { color: accent, accent: color, branded: true }, x: 0.55, z: -0.1, ry: -0.3 },
    { type: 'mug', opts: { color: '#f4f5f7', accent, branded: true, markColor: color }, x: 0.2, z: 0.45, ry: -0.8, s: 0.8 },
    ...extra,
  ],
})
const industries: SceneSpec[] = [
  industry('it-technology', '#18191c', '#E85222', '#16335c'),
  industry('automotive', '#15171b', '#c8102e', '#3a1219'),
  industry('manufacturing', '#1f2329', '#f28c28', '#3d2814'),
  industry('infrastructure', '#2b2f36', '#f2b705', '#3b3214'),
  industry('healthcare', '#eef3f6', '#1aa6a6', '#12384a'),
  industry('education', '#1d4b3a', '#e9d8a6', '#1a3a30'),
  industry('fmcg', '#f4f5f7', '#e23d6f', '#3d1626'),
  industry('corporate', '#0b0f15', '#c9d1da', '#232b36'),
]

/* portfolio: illustrative concept compositions (clearly labelled on the site) */
const portfolio: SceneSpec[] = [
  { id: 'portfolio/gifting-collection', w: 1600, h: 1000, elev: 0.5, zoom: 0.85, items: [
    { type: 'giftbox', opts: { branded: true }, x: -0.9, ry: 0.5 },
    { type: 'giftbox', opts: { branded: true, color: '#101820', accent: '#c9d1da' }, x: 0.15, z: -0.5, ry: 0.2, s: 0.8 },
    { type: 'diary', opts: { branded: true }, x: 0.95, z: 0.1, ry: -0.4, s: 0.9 },
    { type: 'pen', opts: { branded: true }, x: 0.4, z: 0.6, rz: -Math.PI / 2, y: 0.03, ry: 0.5 },
  ] },
  { id: 'portfolio/welcome-kit', w: 1000, h: 1250, elev: 1.1, zoom: 0.62, items: [{ type: 'welcomekit', opts: { branded: true, accent: '#F08A5D' }, ry: -0.1 }] },
  { id: 'portfolio/apparel', w: 1000, h: 1250, elev: 0.12, zoom: 0.95, items: [
    { type: 'jacket', opts: { branded: true, finish: 'embroidery' }, x: -0.45, z: -0.5, ry: 0.15 },
    { type: 'polo', opts: { branded: true, finish: 'embroidery', color: '#f4f5f7', markColor: '#E85222' }, x: 0.35, z: 0.1, ry: -0.2 },
  ] },
  { id: 'portfolio/event-merchandise', w: 1000, h: 1000, elev: 0.35, items: [
    { type: 'tshirt', opts: { branded: true, color: '#E85222' }, x: -0.35, z: -0.4, ry: 0.15 },
    { type: 'bottle', opts: { branded: true, color: '#101820', accent: '#E85222' }, x: 0.45, z: 0.15, ry: -0.3 },
    { type: 'backpack', opts: { branded: true }, x: 0.95, z: -0.55, ry: -0.6, s: 0.9 },
  ] },
  { id: 'portfolio/promotional-products', w: 1000, h: 1250, elev: 0.4, items: [
    { type: 'mug', opts: { branded: true, finish: 'sublimation', accent: '#E85222' }, x: -0.4, ry: -0.7 },
    { type: 'bottle', opts: { branded: true, color: '#e9edf2', accent: '#101820', markColor: '#E85222' }, x: 0.35, z: -0.3, ry: -0.2 },
    { type: 'pen', opts: { branded: true, color: '#E85222' }, x: 0, z: 0.5, rz: -Math.PI / 2, y: 0.03, ry: 0.3 },
  ] },
  { id: 'portfolio/awards', w: 1600, h: 1000, elev: 0.15, zoom: 0.9, tint: '#1f4a86', items: [
    { type: 'trophy', opts: { branded: true }, x: -0.7, ry: 0.3 },
    { type: 'trophy', opts: { branded: true }, x: 0, z: -0.3, s: 1.2 },
    { type: 'trophy', opts: { branded: true }, x: 0.7, ry: -0.3 },
  ] },
]

const og: SceneSpec[] = [
  { id: 'backgrounds/og-scene', w: 1200, h: 630, elev: 0.35, zoom: 1.0, az: 0.2, items: [
    { type: 'giftbox', opts: { branded: true }, x: 0.9, ry: 0.5 },
    { type: 'bottle', opts: { branded: true }, x: 1.75, z: 0.2, ry: -0.3 },
    { type: 'mug', opts: { branded: true, accent: '#E85222' }, x: 0.2, z: 0.5, ry: -0.9, s: 0.8 },
  ] },
]

export const scenes: SceneSpec[] = [...products, ...custom, ...industries, ...portfolio, ...og]
