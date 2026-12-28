import * as T from 'three'
import {agents} from './story.js'

const tau = Math.PI * 2
const {sin, cos, PI} = Math

const themes = {
  light: {
    ringFine: '#9aa7a9',
    ringBold: '#156c64',
    ringTick: '#6d7f82',
    coreFill: '#dfe6e4',
    coreEdge: '#1f3638',
    coreInner: '#156c64',
    hoopA: '#4e6367',
    hoopB: '#156c64',
    pedestal: '#7d8e91',
    edgeDark: '#1b272a',
    packetCore: '#ffffff',
    hemiSky: '#ffffff',
    hemiGround: '#d8d2c7',
    keyLight: '#fffdf8',
    fillLight: '#d8e4e6'
  },
  dark: {
    ringFine: '#44575e',
    ringBold: '#52b3a8',
    ringTick: '#5b727a',
    coreFill: '#243138',
    coreEdge: '#9cb4bc',
    coreInner: '#52b3a8',
    hoopA: '#6b858e',
    hoopB: '#52b3a8',
    pedestal: '#5c727a',
    edgeDark: '#e4eef0',
    packetCore: '#141c20',
    hemiSky: '#eef5f7',
    hemiGround: '#1b2429',
    keyLight: '#ffffff',
    fillLight: '#9bb3bd'
  }
}

export function createOrbit(canvas) {
  const renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'high-performance'})
  renderer.outputColorSpace = T.SRGBColorSpace
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80)
  camera.position.z = 30

  const hemi = new T.HemisphereLight('#ffffff', '#d8d2c7', 1.15)
  const key = new T.DirectionalLight('#fffdf8', 1.15)
  key.position.set(7, 11, 14)
  const fill = new T.DirectionalLight('#d8e4e6', 0.45)
  fill.position.set(-9, -4, 8)
  scene.add(hemi, key, fill)

  let width = 1, height = 1, dpr = 1, rx = 3.5, ry = 2.4, radius = 1.4, zoom = 1, tilt = 1, quality = 1
  let isDark = false
  let hovered = -1

  const group = (parent = scene) => { const g = new T.Group(); parent.add(g); return g }
  const stage = group(), core = group(stage), orbitPlane = group(stage), plane = group(orbitPlane)

  function line(parent, geometry, hex, opacity) {
    const mat = new T.LineBasicMaterial({color: hex, transparent: opacity < 1, opacity})
    const l = new T.LineSegments(geometry, mat)
    l.frustumCulled = false
    parent.add(l)
    return l
  }
  function segments(parent, coords, hex, opacity = 1) {
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    return line(parent, geom, hex, opacity)
  }
  function arc(arr, r, y, s, e, n = 160) {
    for (let i = 0; i < n; i++) {
      const a = s + (e - s) * i / n, b = s + (e - s) * (i + 1) / n
      arr.push(cos(a) * r, y, sin(a) * r, cos(b) * r, y, sin(b) * r)
    }
  }

  // Crisp precision orbital dial on the ground plane (zero haze, zero glow).
  const fine = [], bold = [], outer = []
  for (const r of [0.54, 0.78, 1.0, 1.21]) arc(fine, r, 0, 0, tau, 280)
  for (let i = 0; i < 180; i++) {
    const a = tau * i / 180
    const major = i % 15 === 0
    const len = major ? 1.265 : i % 3 === 0 ? 1.242 : 1.226
    outer.push(cos(a) * 1.21, 0, sin(a) * 1.21, cos(a) * len, 0, sin(a) * len)
    if (i % 36 === 0) arc(bold, 1.0, 0, a - 0.08, a + 0.08, 16)
  }
  const planeFine = segments(plane, fine, themes.light.ringFine, 0.55)
  const planeBold = segments(plane, bold, themes.light.ringBold, 0.92)
  const planeOuter = segments(plane, outer, themes.light.ringTick, 0.72)

  // Architectural central core: matte faceted polyhedron + clean meridian rings.
  const hoops = []
  for (let j = 0; j < 3; j++) {
    const g = group(core), ring = [], ticks = []
    arc(ring, 1.04 + j * 0.09, 0, 0, tau, 200)
    for (let i = 0; i < 4; i++) arc(ticks, 1.04 + j * 0.09, 0, i * tau / 4, i * tau / 4 + 0.24, 16)
    const lA = segments(g, ring, j % 2 ? themes.light.hoopB : themes.light.hoopA, 0.65)
    const lB = segments(g, ticks, themes.light.ringBold, 0.95)
    g.rotation.set(0.42 + j * 0.48, 0.15, j * 0.95 - 0.35)
    hoops.push({g, lA, lB, alt: j % 2})
  }

  const coreShellGroup = group(core)
  const shellGeo = new T.IcosahedronGeometry(0.84, 1)
  const coreFillMat = new T.MeshStandardMaterial({
    color: themes.light.coreFill, roughness: 0.78, metalness: 0.04, flatShading: true,
    transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
  })
  const coreMesh = new T.Mesh(shellGeo, coreFillMat)
  const coreWire = line(coreShellGroup, new T.EdgesGeometry(shellGeo, 1), themes.light.coreEdge, 0.58)
  coreShellGroup.add(coreMesh)

  const nucleus = group(core)
  const innerGeo = new T.OctahedronGeometry(0.42, 0)
  const coreInnerMat = new T.MeshStandardMaterial({
    color: themes.light.coreInner, roughness: 0.65, metalness: 0.08, flatShading: true
  })
  const innerMesh = new T.Mesh(innerGeo, coreInnerMat)
  const innerEdge = line(nucleus, new T.EdgesGeometry(innerGeo), themes.light.coreEdge, 0.85)
  nucleus.add(innerMesh)

  // Five distinct solid matte geometric sculptures with crisp crease lines.
  const hitMeshes = []
  const orbs = agents.map((agent, index) => {
    const g = group(stage), shape = group(g), platform = group(g)
    const tint = agent.color
    let geom
    switch (agent.kind) {
      case 'icosa': geom = new T.IcosahedronGeometry(0.46, 0); break
      case 'knot': geom = new T.TorusKnotGeometry(0.27, 0.092, 64, 8, 2, 3); break
      case 'sun': geom = new T.DodecahedronGeometry(0.42, 0); break
      case 'prism': geom = new T.OctahedronGeometry(0.49, 0); break
      case 'layers': geom = new T.BoxGeometry(0.54, 0.54, 0.54); break
    }
    const bodyMat = new T.MeshStandardMaterial({
      color: tint, roughness: 0.66, metalness: 0.06, flatShading: true,
      transparent: true, opacity: 0.96, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
    })
    const body = new T.Mesh(geom, bodyMat)
    body.userData.agentIndex = index
    shape.add(body)

    const crease = line(shape, new T.EdgesGeometry(geom, index === 1 ? 28 : 1), themes.light.edgeDark, 0.62)

    // Distinct architectural detail per team for instant silhouette recognition.
    let detailLine = null
    if (index === 2) {
      const rays = []
      for (let k = 0; k < 12; k++) {
        const a = k * tau / 12
        rays.push(0.44 * cos(a), 0.44 * sin(a), 0, 0.62 * cos(a), 0.62 * sin(a), 0)
      }
      detailLine = segments(shape, rays, tint, 0.95)
    } else if (index === 4) {
      const stack = new T.BoxGeometry(0.68, 0.14, 0.68)
      const stackLine = line(shape, new T.EdgesGeometry(stack), tint, 0.9)
      stackLine.position.y = -0.34
      detailLine = stackLine
      stack.dispose()
    } else if (index === 0 || index === 3) {
      const ringCoords = []
      arc(ringCoords, 0.60, 0, 0, tau, 64)
      detailLine = segments(shape, ringCoords, tint, 0.85)
      detailLine.rotation.x = index === 0 ? 0.6 : -0.6
    }

    // Invisible generous hit sphere for direct 3D pointer picking.
    const hitGeo = new T.SphereGeometry(0.74, 12, 10)
    const hitMesh = new T.Mesh(hitGeo, new T.MeshBasicMaterial({visible: false}))
    hitMesh.userData.agentIndex = index
    g.add(hitMesh)
    hitMeshes.push(hitMesh)

    // Crisp architectural pedestal ring underneath each sculpture.
    const base = [], tick = []
    arc(base, 0.42, 0, 0, tau, 72)
    arc(base, 0.56, 0, 0, tau, 72)
    for (let j = 0; j < 24; j++) {
      const a = j * tau / 24
      tick.push(cos(a) * 0.52, 0, sin(a) * 0.52, cos(a) * 0.60, 0, sin(a) * 0.60)
    }
    const pedBase = segments(platform, base, themes.light.pedestal, 0.6)
    const pedTick = segments(platform, tick, tint, 0.92)
    platform.position.y = -0.56

    // Crisp multi-strand architectural connector + solid 3D geometric pulse bead.
    const path = group(stage), rails = []
    for (const bend of [-0.032, 0, 0.032]) {
      for (let i = 0; i < 48; i++) {
        const x0 = i / 48, x1 = (i + 1) / 48
        rails.push(x0, bend * sin(x0 * PI), 0, x1, bend * sin(x1 * PI), 0)
      }
    }
    const pathLine = segments(path, rails, tint, 0.52)

    const pulseGroup = group(path)
    const beadGeo = new T.OctahedronGeometry(0.055, 0)
    const beadMat = new T.MeshStandardMaterial({color: tint, roughness: 0.45, metalness: 0.08, flatShading: true})
    const bead = new T.Mesh(beadGeo, beadMat)
    const beadRing = line(pulseGroup, new T.EdgesGeometry(beadGeo), themes.light.packetCore, 0.9)
    pulseGroup.add(bead)

    return {
      g, shape, platform, path, pulse: pulseGroup,
      bodyMat, crease, detailLine, pedBase, pedTick, pathLine, beadMat, beadRing,
      scaleCur: 1
    }
  })

  function setTheme(dark) {
    isDark = !!dark
    const pal = themes[isDark ? 'dark' : 'light']
    hemi.color.set(pal.hemiSky)
    hemi.groundColor.set(pal.hemiGround)
    key.color.set(pal.keyLight)
    fill.color.set(pal.fillLight)
    planeFine.material.color.set(pal.ringFine)
    planeBold.material.color.set(pal.ringBold)
    planeOuter.material.color.set(pal.ringTick)
    coreFillMat.color.set(pal.coreFill)
    coreWire.material.color.set(pal.coreEdge)
    coreInnerMat.color.set(pal.coreInner)
    innerEdge.material.color.set(pal.coreEdge)
    hoops.forEach(h => {
      h.lA.material.color.set(h.alt ? pal.hoopB : pal.hoopA)
      h.lB.material.color.set(pal.ringBold)
    })
    orbs.forEach((o, i) => {
      const tint = isDark ? agents[i].darkColor : agents[i].color
      o.bodyMat.color.set(tint)
      o.crease.material.color.set(pal.edgeDark)
      if (o.detailLine) o.detailLine.material.color.set(tint)
      o.pedBase.material.color.set(pal.pedestal)
      o.pedTick.material.color.set(tint)
      o.pathLine.material.color.set(tint)
      o.beadMat.color.set(tint)
      o.beadRing.material.color.set(pal.packetCore)
    })
  }

  const raycaster = new T.Raycaster()
  const pointer = new T.Vector2()
  function hitAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return -1
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(pointer, camera)
    const hits = raycaster.intersectObjects(hitMeshes, false)
    return hits.length ? hits[0].object.userData.agentIndex : -1
  }

  let compact = false
  function resize(w, h) {
    width = Math.max(1, w); height = Math.max(1, h)
    camera.left = -5 * width / height; camera.right = -camera.left
    camera.updateProjectionMatrix()
    compact = width < 550
    rx = 5 * width / height * (compact ? 0.69 : 0.77)
    ry = Math.min(3.15, rx * 1.22)
    radius = Math.min(1.56, rx * 0.34, ry * 0.47)
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (width * height))) * quality
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
  }

  function render(t, angle, progress, phase, selection, labels) {
    const offset = 0.42
    stage.position.y = offset
    stage.scale.setScalar(zoom)
    core.scale.setScalar(radius)
    coreShellGroup.rotation.set(0.22 + sin(t * 0.21) * 0.14, t * 0.16, 0.32)
    nucleus.rotation.set(-t * 0.25, t * 0.34, 0.4)
    hoops.forEach((h, i) => {
      h.g.rotation.y = t * (i % 2 ? -0.16 : 0.12)
      h.g.rotation.z = i * 0.95 - 0.35 + 0.14 * sin(t * 0.42 + i)
    })

    const z = Math.min(ry * tilt, (4.28 - (height < 640 ? 1.30 : 1.08)) / zoom)
    plane.scale.set(rx, rx, rx)
    plane.rotation.set(Math.PI / 2, angle, 0)
    orbitPlane.scale.y = z / rx

    orbs.forEach((o, i) => {
      const a = angle + i * tau / 5 - PI / 2
      const x = cos(a) * rx, y = -sin(a) * z
      const depth = sin(a)
      const active = selection === i
      const isHover = hovered === i
      const dim = selection !== -1 && !active

      const targetBoost = active ? 1.18 : isHover ? 1.10 : dim ? 0.90 : 1.0
      o.scaleCur += (targetBoost - o.scaleCur) * 0.18

      o.bodyMat.opacity = dim ? 0.26 : 0.97
      o.crease.material.opacity = dim ? 0.16 : active || isHover ? 0.88 : 0.56
      if (o.detailLine) o.detailLine.material.opacity = dim ? 0.18 : 0.95
      o.pedBase.material.opacity = dim ? 0.16 : 0.58
      o.pedTick.material.opacity = dim ? 0.18 : 0.94
      o.pathLine.material.opacity = dim ? 0.12 : active || isHover ? 0.95 : 0.48
      o.pulse.visible = !dim

      o.g.position.set(x, y, depth * rx * 0.55)
      const size = (0.78 + 0.07 * depth) * o.scaleCur * radius
      o.g.scale.setScalar(size)
      o.shape.rotation.set(
        0.46 + 0.20 * sin(t * 0.5 + i),
        i === 2 ? 0.42 * sin(t * 0.42) : t * 0.44 + i,
        0.22 + t * 0.08
      )
      o.platform.rotation.set(0.35, t * 0.38 + i, 0)

      o.path.rotation.z = Math.atan2(y, x)
      const dist = Math.hypot(x, y)
      const startR = radius * 0.88
      o.path.position.set(x * startR / dist, y * startR / dist, 0)
      const len = Math.max(0.05, dist - startR - size * 0.58)
      o.path.scale.set(len, Math.min(2.6, len), 1)

      const f = (progress * 3.5 + i * 0.212) % 1
      o.pulse.position.x = phase === 2 ? 0.5 - 0.5 * cos(f * tau) : phase >= 3 ? 1 - f : f
      const beadScale = (active || isHover ? 1.45 : 1.15) / Math.max(0.4, len)
      o.pulse.scale.set(beadScale, beadScale * len / Math.min(2.6, len), beadScale * len)
      o.pulse.rotation.set(t * 1.4 + i, t * 1.1, 0)

      const inset = compact ? 64 : Math.min(width * 0.16, 114)
      const px = width * (0.5 + x * zoom / (camera.right * 2))
      const dx = Math.max(inset - px, Math.min(0, width - inset - px))
      const py = height * (0.5 - (y * zoom + offset) / 10)
      labels[i].style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0)'
      labels[i].style.setProperty('--shift', Math.round(height * size * zoom * 0.072) + 'px')
      labels[i].style.setProperty('--dx', Math.round(dx) + 'px')
    })

    renderer.render(scene, camera)
  }

  return {
    resize, render, setTheme, hitAt,
    setHovered(i) { hovered = i },
    adjustZoom(f) { zoom = T.MathUtils.clamp(zoom * f, 0.83, 1.095) },
    reset() { zoom = 1; tilt = 1 },
    tiltBy(d) { tilt = T.MathUtils.clamp(tilt + d, 0.78, 1.05) },
    tune() { if (quality > 0.68 && dpr > 1) { quality *= 0.82; resize(width, height) } }
  }
}
