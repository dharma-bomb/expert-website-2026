import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/** Procedural studio environment map (no HDR download). */
export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  pmrem.dispose()
  return env
}

/** Key / rim / fill rig used everywhere so stills and live scenes match. */
export function addStudioLights(scene: THREE.Scene, opts: { shadows?: boolean; rim?: string } = {}) {
  const key = new THREE.DirectionalLight('#ffffff', opts.shadows ? 2.2 : 1.7)
  key.position.set(3, 5, 4)
  if (opts.shadows) {
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -3
    key.shadow.camera.right = 3
    key.shadow.camera.top = 3
    key.shadow.camera.bottom = -3
    key.shadow.bias = -0.0004
    key.shadow.radius = 6
  }
  const rim = new THREE.DirectionalLight(opts.rim ?? '#3C9DFF', 3.2)
  rim.position.set(-4, 2.5, -3.5)
  const fill = new THREE.HemisphereLight('#bcd6ff', '#05080D', 0.55)
  scene.add(key, rim, fill)
  return { key, rim, fill }
}
