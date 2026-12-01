/**
 * Studio-still renderer. Run via `npm run render:assets` (playwright drives this page).
 * Produces the temporary product imagery in /public/assets from the same 3D models the site uses.
 */
import * as THREE from 'three'
import { buildProduct, isFlatGarment, type ProductOptions, type ProductType } from '../../src/three/products'
import { addStudioLights, studioEnvironment } from '../../src/three/studio'
import { scenes } from './scenes'

declare global {
  interface Window { __renderScene: (id: string) => Promise<string>; __sceneIds: string[]; __ready: boolean }
}

function backdrop(_tint: string) {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 512
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(256, 230, 20, 256, 260, 420)
  grd.addColorStop(0, '#ffffff')
  grd.addColorStop(0.6, '#f6f6f7')
  grd.addColorStop(1, '#ebebed')
  g.fillStyle = grd
  g.fillRect(0, 0, 512, 512)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.VSMShadowMap
renderer.setPixelRatio(1)
document.body.appendChild(renderer.domElement)
const env = studioEnvironment(renderer)

window.__sceneIds = scenes.map((s) => s.id)

window.__renderScene = async (id: string) => {
  const spec = scenes.find((s) => s.id === id)
  if (!spec) throw new Error('no scene ' + id)
  await document.fonts.ready
  renderer.setSize(spec.w, spec.h)
  const scene = new THREE.Scene()
  scene.background = backdrop(spec.tint ?? '#16335c')
  scene.environment = env
  scene.environmentIntensity = 0.7
  addStudioLights(scene, { shadows: true, rim: '#ffc9a8' })
  scene.add(new THREE.HemisphereLight('#ffffff', '#e8e2de', 0.8))
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.2 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const root = new THREE.Group()
  for (const it of spec.items) {
    const p = buildProduct(it.type as ProductType, it.opts as ProductOptions)
    if (isFlatGarment(it.type as ProductType) && !it.lay) {
      p.rotation.x = it.rx ?? 0
    }
    if (it.lay) {
      // garments laid flat / folded on the floor
      p.rotation.x = -Math.PI / 2
      p.position.y = 0.09
    }
    p.position.x += it.x ?? 0
    p.position.z += it.z ?? 0
    p.position.y += it.y ?? 0
    p.rotation.y += it.ry ?? 0
    if (it.rz) p.rotation.z = it.rz
    p.scale.setScalar(it.s ?? 1)
    root.add(p)
  }
  scene.add(root)

  const box = new THREE.Box3().setFromObject(root)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const cam = new THREE.PerspectiveCamera(spec.fov ?? 30, spec.w / spec.h, 0.1, 100)
  const elev = spec.elev ?? 0.28
  const radius = Math.max(size.y, Math.max(size.x, size.z * 0.7) / (spec.w / spec.h)) * (spec.zoom ?? 1)
  const dist = radius / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) * 1.25 + size.z * 0.5
  const az = spec.az ?? 0
  cam.position.set(center.x + Math.sin(az) * dist, center.y + dist * elev, center.z + Math.cos(az) * dist)
  cam.lookAt(center.x, center.y + (spec.lookY ?? 0), center.z)
  renderer.render(scene, cam)
  const url = renderer.domElement.toDataURL('image/png')
  scene.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
  })
  return url
}
window.__ready = true
