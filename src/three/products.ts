/**
 * Procedural 3D merchandise models.
 * Every product is built from real geometry (lathe, extrude, rounded boxes) —
 * no external model files, so nothing can fail to load.
 * The same builders power the live scenes and the studio stills in /public/assets.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type ProductType =
  | 'backpack' | 'tshirt' | 'polo' | 'jacket' | 'bottle' | 'mug'
  | 'diary' | 'pen' | 'giftbox' | 'welcomekit' | 'trophy'

export type BrandFinish = 'print' | 'embroidery' | 'dtf' | 'uv' | 'laser' | 'sublimation' | 'foil'

export interface ProductOptions {
  color?: string
  accent?: string
  /** draw a brand mark on the product */
  branded?: boolean
  finish?: BrandFinish
  /** mark colour */
  markColor?: string
  /** gift box lid lift 0..1 */
  lidOpen?: number
  quality?: 'high' | 'low'
}

/* ---------------------------------- textures --------------------------------- */

const texCache = new Map<string, THREE.Texture>()

/** Generic, clearly-placeholder brand mark ("YOUR BRAND"). Never a real company logo. */
export function brandMarkTexture(color = '#ffffff', finish: BrandFinish = 'print', wide = false) {
  const key = `${color}-${finish}-${wide}`
  const hit = texCache.get(key)
  if (hit) return hit
  const w = wide ? 1024 : 512
  const h = 512
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.clearRect(0, 0, w, h)
  const cx = w / 2
  g.fillStyle = color
  g.strokeStyle = color
  // mark: ring + inner diamond
  g.lineWidth = 26
  g.beginPath()
  g.arc(cx, 170, 92, 0, Math.PI * 2)
  g.stroke()
  g.beginPath()
  g.moveTo(cx, 120); g.lineTo(cx + 50, 170); g.lineTo(cx, 220); g.lineTo(cx - 50, 170); g.closePath()
  g.fill()
  g.font = '800 78px Manrope, Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('YOUR', cx, 340)
  g.fillText('BRAND', cx, 422)

  if (finish === 'embroidery') {
    // stitch texture: break fills into thread lines
    g.globalCompositeOperation = 'destination-out'
    g.lineWidth = 2
    for (let y = 0; y < h; y += 6) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 14); g.stroke()
    }
    g.globalCompositeOperation = 'source-over'
  }
  if (finish === 'laser') {
    // frosted, grainy engraving
    const img = g.getImageData(0, 0, w, h)
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3] > 0) img.data[i + 3] = Math.max(0, img.data[i + 3] - Math.random() * 90)
    }
    g.putImageData(img, 0, 0)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  texCache.set(key, t)
  return t
}

/** All-over sublimation wrap pattern. */
function sublimationTexture(a: string, b: string) {
  const key = `sub-${a}-${b}`
  const hit = texCache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 512
  const g = c.getContext('2d')!
  const grd = g.createLinearGradient(0, 0, 1024, 512)
  grd.addColorStop(0, a); grd.addColorStop(1, b)
  g.fillStyle = grd
  g.fillRect(0, 0, 1024, 512)
  g.globalAlpha = 0.18
  g.fillStyle = '#ffffff'
  for (let x = -512; x < 1024; x += 64) {
    g.beginPath(); g.moveTo(x, 512); g.lineTo(x + 512, 0); g.lineTo(x + 540, 0); g.lineTo(x + 28, 512); g.fill()
  }
  g.globalAlpha = 1
  const mark = brandMarkTexture('#ffffff', 'print', false).image as HTMLCanvasElement
  g.drawImage(mark, 384, 64, 256, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  texCache.set(key, t)
  return t
}

/* --------------------------------- materials --------------------------------- */

const fabric = (color: string) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.2) })
const ceramic = (color: string) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 })
const powder = (color: string) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.35, clearcoat: 0.4 })
const metal = (color = '#cfd6de', rough = 0.22) =>
  new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough })
const matte = (color: string, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough })

function markMaterial(opts: ProductOptions, wide = false) {
  const finish = opts.finish ?? 'print'
  const mc = opts.markColor ?? (finish === 'laser' ? '#e9eef5' : '#ffffff')
  const map = brandMarkTexture(mc, finish, wide)
  const m = new THREE.MeshPhysicalMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    roughness: finish === 'uv' || finish === 'dtf' ? 0.15 : finish === 'foil' ? 0.2 : 0.85,
    metalness: finish === 'foil' ? 1 : 0,
    clearcoat: finish === 'uv' ? 1 : 0,
  })
  if (finish === 'foil') m.color = new THREE.Color('#d9dee6')
  return m
}

/* --------------------------------- helpers ---------------------------------- */

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, cast = true) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = cast
  m.receiveShadow = true
  return m
}

function rbox(w: number, h: number, d: number, r: number, seg = 4) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) / 2 - 0.001))
}

/** curved decal wrapping a cylinder of radius r */
function wrapDecal(r: number, h: number, arc: number, mat: THREE.Material, y = 0, rotY = 0) {
  const g = new THREE.CylinderGeometry(r, r, h, 48, 1, true, -arc / 2, arc)
  const m = new THREE.Mesh(g, mat)
  m.position.y = y
  m.rotation.y = rotY
  return m
}

/* ---------------------------------- garments --------------------------------- */

function teeShape(longSleeve: boolean) {
  const s = new THREE.Shape()
  s.moveTo(-0.15, 0.52)
  s.lineTo(-0.42, 0.46)
  if (longSleeve) {
    s.bezierCurveTo(-0.55, 0.38, -0.63, 0.0, -0.7, -0.42)
    s.lineTo(-0.55, -0.47)
    s.bezierCurveTo(-0.5, -0.1, -0.44, 0.1, -0.39, 0.16)
  } else {
    s.bezierCurveTo(-0.52, 0.42, -0.62, 0.3, -0.68, 0.2)
    s.lineTo(-0.53, 0.05)
    s.bezierCurveTo(-0.47, 0.1, -0.42, 0.14, -0.38, 0.16)
  }
  s.bezierCurveTo(-0.38, -0.1, -0.4, -0.35, -0.4, -0.56)
  s.quadraticCurveTo(0, -0.6, 0.4, -0.56)
  s.bezierCurveTo(0.4, -0.35, 0.38, -0.1, 0.38, 0.16)
  if (longSleeve) {
    s.bezierCurveTo(0.44, 0.1, 0.5, -0.1, 0.55, -0.47)
    s.lineTo(0.7, -0.42)
    s.bezierCurveTo(0.63, 0.0, 0.55, 0.38, 0.42, 0.46)
  } else {
    s.bezierCurveTo(0.42, 0.14, 0.47, 0.1, 0.53, 0.05)
    s.lineTo(0.68, 0.2)
    s.bezierCurveTo(0.62, 0.3, 0.52, 0.42, 0.42, 0.46)
  }
  s.lineTo(0.15, 0.52)
  s.quadraticCurveTo(0, 0.36, -0.15, 0.52)
  return s
}

function garment(kind: 'tshirt' | 'polo' | 'jacket', o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? (kind === 'jacket' ? '#1d1e21' : kind === 'polo' ? '#2b2d31' : '#f4f5f7')
  const depth = kind === 'jacket' ? 0.1 : 0.05
  const geo = new THREE.ExtrudeGeometry(teeShape(kind === 'jacket'), {
    depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.035, bevelSegments: 6, curveSegments: 24,
  })
  geo.translate(0, 0, -depth / 2)
  const body = mesh(geo, fabric(color))
  grp.add(body)
  const front = depth / 2 + 0.06 + 0.002
  const accent = o.accent ?? '#E85222'

  // neck rib
  const rib = mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 40, Math.PI), fabric(kind === 'tshirt' ? color : accent))
  rib.rotation.z = Math.PI
  rib.scale.set(1, 0.95, 1)
  rib.position.set(0, 0.52, front - 0.01)
  if (kind !== 'polo') grp.add(rib)

  if (kind === 'polo') {
    const collar = new THREE.Shape()
    collar.moveTo(0, 0.42); collar.lineTo(-0.2, 0.56); collar.lineTo(-0.27, 0.5); collar.lineTo(-0.06, 0.36); collar.closePath()
    const cg = new THREE.ExtrudeGeometry(collar, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 })
    const l = mesh(cg, fabric(color)); l.position.z = front
    const r = l.clone(); r.scale.x = -1
    grp.add(l, r)
    const placket = mesh(rbox(0.07, 0.2, 0.02, 0.008), fabric(color))
    placket.position.set(0, 0.3, front)
    grp.add(placket)
    for (let i = 0; i < 2; i++) {
      const b = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 16), ceramic('#f2f2f2'))
      b.rotation.x = Math.PI / 2
      b.position.set(0, 0.36 - i * 0.09, front + 0.015)
      grp.add(b)
    }
    // tipping on sleeves
    for (const sx of [-1, 1]) {
      const tip = mesh(new THREE.BoxGeometry(0.17, 0.018, 0.012), fabric(accent))
      tip.position.set(sx * 0.6, 0.12, front - 0.03)
      tip.rotation.z = sx * -0.78
      grp.add(tip)
    }
  }

  if (kind === 'jacket') {
    const zip = mesh(new THREE.BoxGeometry(0.018, 1.02, 0.01), metal('#9aa4af', 0.35))
    zip.position.set(0, -0.04, front)
    grp.add(zip)
    const pull = mesh(rbox(0.03, 0.07, 0.012, 0.005), metal('#c3ccd6'))
    pull.position.set(0, 0.38, front + 0.012)
    grp.add(pull)
    for (const sx of [-1, 1]) {
      const pocket = mesh(new THREE.BoxGeometry(0.16, 0.012, 0.008), metal('#7c8792', 0.4))
      pocket.position.set(sx * 0.22, -0.24, front)
      pocket.rotation.z = sx * 0.5
      grp.add(pocket)
      const cuff = mesh(new THREE.BoxGeometry(0.16, 0.045, 0.02), fabric(accent))
      cuff.position.set(sx * 0.625, -0.43, front - 0.04)
      cuff.rotation.z = sx * 0.33
      grp.add(cuff)
    }
    const hem = mesh(new THREE.BoxGeometry(0.8, 0.05, 0.02), fabric(accent))
    hem.position.set(0, -0.545, front - 0.03)
    grp.add(hem)
  }

  if (o.branded) {
    const mat = markMaterial(o)
    const size = kind === 'tshirt' ? 0.32 : 0.15
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat)
    if (kind === 'tshirt') plane.position.set(0, 0.12, front + 0.004)
    else plane.position.set(kind === 'jacket' ? 0.2 : 0.19, 0.24, front + 0.004)
    grp.add(plane)
  }
  return grp
}

/* --------------------------------- drinkware --------------------------------- */

function mug(o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? '#f4f5f7'
  const r = 0.3, h = 0.72, t = 0.025
  const pts = [
    new THREE.Vector2(0, 0.03), new THREE.Vector2(r - t, 0.03), new THREE.Vector2(r - t, h),
    new THREE.Vector2(r - t / 2, h + 0.008), new THREE.Vector2(r, h), new THREE.Vector2(r, 0.03),
    new THREE.Vector2(r - 0.02, 0), new THREE.Vector2(0, 0),
  ]
  const body = mesh(new THREE.LatheGeometry(pts, 72), ceramic(color))
  grp.add(body)
  const inner = mesh(new THREE.CircleGeometry(r - t, 48), ceramic(o.accent ?? color))
  inner.rotation.x = -Math.PI / 2
  inner.position.y = 0.035
  grp.add(inner)
  const handle = mesh(new THREE.TorusGeometry(0.17, 0.035, 16, 40, Math.PI * 1.15), ceramic(color))
  handle.rotation.z = -Math.PI * 0.575
  handle.position.set(r + 0.02, h / 2, 0)
  handle.scale.set(0.9, 1.05, 1.2)
  grp.add(handle)
  if (o.branded) {
    if (o.finish === 'sublimation') {
      const m = new THREE.MeshPhysicalMaterial({ map: sublimationTexture(o.accent ?? '#E85222', '#141416'), roughness: 0.2, clearcoat: 1 })
      grp.add(wrapDecal(r + 0.002, h - 0.12, Math.PI * 1.6, m, h / 2, Math.PI))
    } else {
      grp.add(wrapDecal(r + 0.003, 0.34, 1.15, markMaterial({ ...o, markColor: o.markColor ?? '#141416' }), h / 2, 0))
    }
  }
  return grp
}

function bottle(o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? '#E85222'
  const pts = [
    [0, 0], [0.17, 0], [0.19, 0.015], [0.195, 0.05], [0.195, 0.78], [0.185, 0.84],
    [0.14, 0.9], [0.115, 0.93], [0.115, 0.96], [0, 0.96],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  grp.add(mesh(new THREE.LatheGeometry(pts, 72), powder(color)))
  const ring = mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.03, 48), metal())
  ring.position.y = 0.955
  grp.add(ring)
  const cap = mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.16, 48), matte(o.accent ?? '#101820', 0.5))
  cap.position.y = 1.05
  grp.add(cap)
  const loop = mesh(new THREE.TorusGeometry(0.05, 0.014, 10, 24), matte(o.accent ?? '#101820', 0.5))
  loop.position.set(0, 1.14, 0)
  grp.add(loop)
  if (o.branded) grp.add(wrapDecal(0.198, 0.26, 1.1, markMaterial(o), 0.46, 0))
  return grp
}

/* -------------------------------- stationery --------------------------------- */

function diary(o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? '#101820'
  const W = 0.72, H = 1, T = 0.016
  const cover = new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, sheen: 0.15, sheenColor: new THREE.Color('#8899aa') })
  const front = mesh(rbox(W, H, T, 0.012), cover)
  front.position.z = 0.045
  const back = front.clone(); back.position.z = -0.045
  const spine = mesh(rbox(0.05, H, 0.106, 0.02), cover)
  spine.position.x = -W / 2 + 0.01
  const pages = mesh(new THREE.BoxGeometry(W - 0.035, H - 0.03, 0.074), matte('#f3efe6', 0.95))
  pages.position.x = 0.006
  const band = mesh(new THREE.BoxGeometry(0.028, H + 0.004, 0.11), matte(o.accent ?? '#E85222', 0.6))
  band.position.x = W / 2 - 0.09
  const ribbon = mesh(new THREE.BoxGeometry(0.02, 0.16, 0.003), matte(o.accent ?? '#E85222', 0.4))
  ribbon.position.set(0.1, -H / 2 - 0.07, 0)
  grp.add(front, back, spine, pages, band, ribbon)
  if (o.branded) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), markMaterial({ ...o, finish: o.finish ?? 'foil' }))
    p.position.set(-0.05, 0.12, 0.045 + T / 2 + 0.002)
    grp.add(p)
  }
  return grp
}

function pen(o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? '#101820'
  const body = mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.7, 40), powder(color))
  body.position.y = 0.35
  const grip = mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.14, 40), metal('#c9d1da', 0.15))
  grip.position.y = -0.07
  const tip = mesh(new THREE.ConeGeometry(0.026, 0.07, 40), metal('#e6ebf0', 0.1))
  tip.position.y = -0.175
  tip.rotation.x = Math.PI
  const cap = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 40), metal('#d7dde4', 0.12))
  cap.position.y = 0.725
  const clip = mesh(rbox(0.022, 0.3, 0.014, 0.006), metal('#d7dde4', 0.12))
  clip.position.set(0, 0.58, 0.045)
  grp.add(body, grip, tip, cap, clip)
  if (o.branded) grp.add(wrapDecal(0.0345, 0.16, 1.4, markMaterial({ ...o, markColor: o.markColor ?? '#e9eef5' }, false), 0.3, 0))
  grp.position.y = 0.2
  const outer = new THREE.Group()
  outer.add(grp)
  return outer
}

/* ------------------------------- gifting & awards ---------------------------- */

function giftbox(o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? '#141416'
  const ribbonC = o.accent ?? '#E85222'
  const S = 0.9
  const box = new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#9a9a9a') })
  const base = mesh(rbox(S, 0.46, S, 0.02), box)
  base.position.y = 0.23
  grp.add(base)
  const lid = new THREE.Group()
  lid.add(mesh(rbox(S + 0.03, 0.15, S + 0.03, 0.02), box))
  const rib = new THREE.MeshPhysicalMaterial({ color: ribbonC, roughness: 0.3, sheen: 1, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.3 })
  const r1 = mesh(new THREE.BoxGeometry(0.1, 0.156, S + 0.036), rib)
  const r2 = mesh(new THREE.BoxGeometry(S + 0.036, 0.156, 0.1), rib)
  lid.add(r1, r2)
  for (const sx of [-1, 1]) {
    const loop = mesh(new THREE.TorusGeometry(0.1, 0.03, 12, 32), rib)
    loop.scale.set(1.25, 0.75, 0.6)
    loop.position.set(sx * 0.11, 0.12, 0)
    loop.rotation.set(0, 0, sx * 0.35)
    lid.add(loop)
  }
  const knot = mesh(new THREE.SphereGeometry(0.045, 20, 16), rib)
  knot.position.y = 0.09
  lid.add(knot)
  if (o.branded) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), markMaterial({ ...o, finish: o.finish ?? 'foil' }))
    p.rotation.x = -Math.PI / 2
    p.position.set(0.25, 0.077, 0.25)
    lid.add(p)
  }
  lid.position.y = 0.46 + 0.04 + (o.lidOpen ?? 0) * 0.5
  lid.rotation.z = (o.lidOpen ?? 0) * 0.12
  lid.name = 'lid'
  // vertical ribbon on base
  const b1 = mesh(new THREE.BoxGeometry(0.1, 0.462, S + 0.006), rib)
  const b2 = mesh(new THREE.BoxGeometry(S + 0.006, 0.462, 0.1), rib)
  b1.position.y = b2.position.y = 0.23
  grp.add(lid, b1, b2)
  return grp
}

function trophy(o: ProductOptions) {
  const grp = new THREE.Group()
  const base = mesh(rbox(0.56, 0.16, 0.3, 0.02), new THREE.MeshPhysicalMaterial({ color: '#0b0f15', roughness: 0.2, clearcoat: 1 }))
  base.position.y = 0.08
  grp.add(base)
  const plate = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.004), metal('#c9a86a', 0.25))
  plate.position.set(0, 0.08, 0.152)
  grp.add(plate)
  const s = new THREE.Shape()
  s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.lineTo(0.22, 0.62); s.quadraticCurveTo(0.1, 0.95, -0.2, 1.02); s.closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4 })
  geo.translate(0, 0, -0.05)
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#dcecff', roughness: 0.04, metalness: 0, transmission: o.quality === 'low' ? 0 : 1, thickness: 0.4,
    ior: 1.5, transparent: o.quality === 'low', opacity: o.quality === 'low' ? 0.45 : 1, clearcoat: 1,
    attenuationColor: new THREE.Color('#a9d1ff'), attenuationDistance: 1.2,
  })
  const crystal = mesh(geo, glass)
  crystal.position.y = 0.16
  grp.add(crystal)
  if (o.branded) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), markMaterial({ ...o, finish: 'laser', markColor: '#ffffff' }))
    p.position.set(0, 0.62, 0.072)
    grp.add(p)
  }
  return grp
}

function backpack(o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? '#232428'
  const accent = o.accent ?? '#E85222'
  const fab = fabric(color)
  const body = mesh(rbox(0.72, 1, 0.34, 0.14, 6), fab)
  body.position.y = 0.5
  const pocket = mesh(rbox(0.58, 0.42, 0.12, 0.08, 5), fab)
  pocket.position.set(0, 0.3, 0.19)
  const zipMat = matte('#0a0e14', 0.5)
  const zip = mesh(new THREE.TorusGeometry(0.34, 0.008, 6, 48, Math.PI), zipMat)
  zip.position.set(0, 0.6, 0.171)
  zip.scale.set(1, 0.95, 1)
  const zipP = mesh(new THREE.BoxGeometry(0.5, 0.008, 0.008), zipMat)
  zipP.position.set(0, 0.5, 0.252)
  const pull = mesh(rbox(0.03, 0.08, 0.01, 0.004), metal('#aab4bf'))
  pull.position.set(0.18, 0.47, 0.258)
  const handle = mesh(new THREE.TorusGeometry(0.08, 0.018, 10, 24, Math.PI), fabric(accent))
  handle.position.set(0, 1.0, -0.02)
  const trim = mesh(new THREE.BoxGeometry(0.58, 0.02, 0.005), fabric(accent))
  trim.position.set(0, 0.52, 0.252)
  grp.add(body, pocket, zip, zipP, pull, handle, trim)
  for (const sx of [-1, 1]) {
    const strap = mesh(rbox(0.09, 0.9, 0.05, 0.02), fabric('#0c1118'))
    strap.position.set(sx * 0.22, 0.52, -0.2)
    strap.rotation.z = sx * 0.06
    const bottle = mesh(rbox(0.09, 0.3, 0.2, 0.04), fabric(color))
    bottle.position.set(sx * 0.38, 0.25, 0)
    grp.add(strap, bottle)
  }
  if (o.branded) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), markMaterial(o))
    p.position.set(0, 0.3, 0.252)
    grp.add(p)
  }
  return grp
}

function welcomekit(o: ProductOptions) {
  const grp = new THREE.Group()
  const color = o.color ?? '#18191c'
  const accent = o.accent ?? '#E85222'
  const wall = new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, sheen: 0.4 })
  const W = 1.5, D = 1.05, H = 0.22, t = 0.03
  const floor = mesh(new THREE.BoxGeometry(W, t, D), wall)
  floor.position.y = t / 2
  grp.add(floor)
  const walls: [number, number, number, number, number][] = [
    [W, H, t, 0, D / 2 - t / 2], [W, H, t, 0, -D / 2 + t / 2], [t, H, D, W / 2 - t / 2, 0], [t, H, D, -W / 2 + t / 2, 0],
  ]
  for (const [w, h, d, x, z] of walls) {
    const m = mesh(new THREE.BoxGeometry(w, h, d), wall)
    m.position.set(x, h / 2, z)
    grp.add(m)
  }
  const insert = mesh(new THREE.BoxGeometry(W - 2 * t, 0.06, D - 2 * t), matte('#1a2433', 0.95))
  insert.position.y = 0.06
  grp.add(insert)
  const d = diary({ color: '#101820', accent, branded: o.branded })
  d.scale.setScalar(0.62)
  d.rotation.x = -Math.PI / 2
  d.position.set(-0.36, 0.13, 0.02)
  d.rotation.z = 0.06
  const b = bottle({ color: accent, accent: '#101820', branded: o.branded })
  b.scale.setScalar(0.62)
  b.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + 0.05)
  b.position.set(0.63, 0.22, 0.3)
  const p = pen({ color: '#101820', branded: false })
  p.scale.setScalar(0.85)
  p.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 + 0.1)
  p.position.set(-0.02, 0.13, 0.18)
  const m = mug({ color: '#f4f5f7', accent, branded: o.branded, markColor: '#141416' })
  m.scale.setScalar(0.5)
  m.position.set(0.35, 0.09, -0.2)
  m.rotation.y = -0.6
  grp.add(d, b, p, m)
  // card
  const card = mesh(new THREE.BoxGeometry(0.4, 0.004, 0.26), matte('#f3efe6', 0.9))
  card.position.set(-0.1, 0.095, -0.34)
  card.rotation.y = 0.12
  grp.add(card)
  grp.scale.setScalar(0.75)
  const outer = new THREE.Group()
  outer.add(grp)
  return outer
}

/* ---------------------------------- registry --------------------------------- */

export const builders: Record<ProductType, (o: ProductOptions) => THREE.Group> = {
  backpack,
  tshirt: (o) => garment('tshirt', o),
  polo: (o) => garment('polo', o),
  jacket: (o) => garment('jacket', o),
  bottle,
  mug,
  diary,
  pen,
  giftbox,
  welcomekit,
  trophy,
}

/** Builds a product and centres it on its base so (0,0,0) is the floor contact point. */
export function buildProduct(type: ProductType, opts: ProductOptions = {}) {
  const g = builders[type](opts)
  g.name = type
  const box = new THREE.Box3().setFromObject(g)
  const c = box.getCenter(new THREE.Vector3())
  g.position.x -= c.x
  g.position.z -= c.z
  g.position.y -= box.min.y
  const wrap = new THREE.Group()
  wrap.add(g)
  wrap.userData.height = box.max.y - box.min.y
  return wrap
}

/** Garments stand upright and are centred vertically instead of resting on a floor. */
export const isFlatGarment = (t: ProductType) => t === 'tshirt' || t === 'polo' || t === 'jacket'

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    const mat = m.material as THREE.Material | THREE.Material[] | undefined
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
    else mat?.dispose()
  })
}
