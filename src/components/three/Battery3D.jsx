import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Rotate3d, Zap } from 'lucide-react'
import { usePreferences } from '../../hooks/usePreferences'

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

function BatteryFallbackSVG({ soc = 78.4, isCharging = true }) {
  const filledRows = Math.round((soc / 100) * 4)
  return (
    <div className="relative flex h-full w-full items-center justify-center p-4">
      <svg viewBox="0 0 420 260" className="h-full max-h-[280px] w-full" aria-label={`3D stylized EV battery pack at ${soc}% charge`}>
        <defs>
          <linearGradient id="trayGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#091426" />
          </linearGradient>
          <linearGradient id="cellGlow" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#22d3ee" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#14b8a6" stopOpacity="1" />
          </linearGradient>
        </defs>
        {/* Base isometric chassis */}
        <polygon points="210,232 390,145 210,58 30,145" fill="url(#trayGrad)" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2" />
        <polygon points="30,145 210,232 210,248 30,161" fill="#071122" stroke="#1e3a5f" strokeWidth="1" />
        <polygon points="390,145 210,232 210,248 390,161" fill="#0b1a33" stroke="#1e3a5f" strokeWidth="1" />
        {/* Cells grid */}
        {Array.from({ length: 4 }).map((_, r) =>
          Array.from({ length: 4 }).map((__, c) => {
            const x = 210 + (c - r) * 32
            const y = 96 + (c + r) * 16.5
            const active = r < filledRows
            return (
              <g key={`${r}-${c}`}>
                <ellipse cx={x} cy={y + 18} rx="14" ry="7.5" fill="#091529" stroke="#334155" strokeWidth="0.8" />
                <rect
                  x={x - 14}
                  y={active ? y - 14 : y}
                  width="28"
                  height={active ? 32 : 18}
                  rx="4"
                  fill={active ? 'url(#cellGlow)' : '#1e293b'}
                  opacity={active ? 0.92 : 0.7}
                />
                <ellipse
                  cx={x}
                  cy={active ? y - 14 : y}
                  rx="14"
                  ry="7"
                  fill={active ? '#67e8f9' : '#334155'}
                />
                <ellipse cx={x} cy={active ? y - 14 : y} rx="5" ry="2.5" fill="#e2e8f0" opacity="0.85" />
              </g>
            )
          })
        )}
        {/* Energy bus line */}
        {isCharging && (
          <path
            d="M 70 165 L 210 232 L 350 165"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.5"
            strokeDasharray="10 8"
            className="animate-dash-flow"
          />
        )}
      </svg>
    </div>
  )
}

export function Battery3D({ soc = 78.4, tempC = 31.4, isCharging = true, height = 310 }) {
  const containerRef = useRef(null)
  const { preferences } = usePreferences()
  const [webglReady, setWebglReady] = useState(() => isWebGLAvailable())
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (!webglReady) return
    const container = containerRef.current
    if (!container) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      setWebglReady(false)
      return
    }

    const width = container.clientWidth || 500
    const viewHeight = container.clientHeight || height

    renderer.setSize(width, viewHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.18
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, width / viewHeight, 0.1, 100)
    camera.position.set(6.4, 4.4, 6.8)
    camera.lookAt(0, 0.15, 0)

    // Lighting rig
    const ambient = new THREE.AmbientLight(0x88b4e8, 0.9)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.55)
    keyLight.position.set(6, 9, 5)
    scene.add(keyLight)

    const cyanRim = new THREE.PointLight(0x06b6d4, 18, 22)
    cyanRim.position.set(-5, 3.2, -3.5)
    scene.add(cyanRim)

    const blueRim = new THREE.PointLight(0x3b82f6, 14, 20)
    blueRim.position.set(5.5, 1.8, 4.5)
    scene.add(blueRim)

    const tealUnder = new THREE.PointLight(0x14b8a6, 8, 12)
    tealUnder.position.set(0, -2.5, 0)
    scene.add(tealUnder)

    const packGroup = new THREE.Group()
    scene.add(packGroup)

    // Base chassis tray
    const trayGeo = new THREE.BoxGeometry(4.8, 0.34, 3.6)
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0x0b172c,
      metalness: 0.78,
      roughness: 0.28,
    })
    const tray = new THREE.Mesh(trayGeo, trayMat)
    tray.position.y = -0.78
    packGroup.add(tray)

    // Outer frame rim strips
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x162b4d,
      metalness: 0.85,
      roughness: 0.22,
    })
    const longRailGeo = new THREE.BoxGeometry(4.92, 0.62, 0.16)
    const shortRailGeo = new THREE.BoxGeometry(0.16, 0.62, 3.68)

    const frontRail = new THREE.Mesh(longRailGeo, railMat)
    frontRail.position.set(0, -0.5, 1.8)
    const backRail = new THREE.Mesh(longRailGeo, railMat)
    backRail.position.set(0, -0.5, -1.8)
    const leftRail = new THREE.Mesh(shortRailGeo, railMat)
    leftRail.position.set(-2.4, -0.5, 0)
    const rightRail = new THREE.Mesh(shortRailGeo, railMat)
    rightRail.position.set(2.4, -0.5, 0)
    packGroup.add(frontRail, backRail, leftRail, rightRail)

    // Glowing chassis edge strip
    const stripGeo = new THREE.BoxGeometry(4.96, 0.05, 3.72)
    const stripColor = tempC > 36 ? 0xf59e0b : 0x06b6d4
    const stripMat = new THREE.MeshStandardMaterial({
      color: stripColor,
      emissive: stripColor,
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0.65,
    })
    const strip = new THREE.Mesh(stripGeo, stripMat)
    strip.position.y = -0.62
    packGroup.add(strip)

    // 4 x 4 cylindrical cell array
    const cellShellGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.3, 24)
    const cellCapGeo = new THREE.CylinderGeometry(0.13, 0.15, 0.1, 20)
    const ringGeo = new THREE.TorusGeometry(0.335, 0.028, 10, 28)

    const cellBodyMat = new THREE.MeshStandardMaterial({
      color: 0x0f2544,
      metalness: 0.68,
      roughness: 0.3,
    })
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.18,
    })

    const glowRatio = Math.max(0.08, Math.min(1, soc / 100))
    const chargeCells = Math.round(glowRatio * 16)
    const glowingMeshes = []

    let idx = 0
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        const x = (c - 1.5) * 1.05
        const z = (r - 1.5) * 0.78

        const cellGroup = new THREE.Group()
        cellGroup.position.set(x, 0.04, z)

        const shell = new THREE.Mesh(cellShellGeo, cellBodyMat)
        cellGroup.add(shell)

        // Energy fill sleeve
        const active = idx < chargeCells
        const levelColor = active
          ? tempC > 35 && r === 2
            ? 0xfbbf24
            : idx % 2 === 0
              ? 0x06b6d4
              : 0x14b8a6
          : 0x1e293b
        const sleeveHeight = active ? 1.05 * Math.max(0.45, glowRatio) : 0.3
        const sleeveGeo = new THREE.CylinderGeometry(0.326, 0.326, sleeveHeight, 24)
        const sleeveMat = new THREE.MeshStandardMaterial({
          color: levelColor,
          emissive: levelColor,
          emissiveIntensity: active ? 0.95 : 0.12,
          transparent: true,
          opacity: active ? 0.85 : 0.45,
          roughness: 0.25,
          metalness: 0.2,
        })
        const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat)
        sleeve.position.y = -0.64 + sleeveHeight / 2
        cellGroup.add(sleeve)
        if (active) glowingMeshes.push(sleeveMat)

        const cap = new THREE.Mesh(cellCapGeo, capMat)
        cap.position.y = 0.7
        cellGroup.add(cap)

        const ringMat = new THREE.MeshStandardMaterial({
          color: active ? 0x67e8f9 : 0x334155,
          emissive: active ? 0x22d3ee : 0x000000,
          emissiveIntensity: active ? 1.4 : 0,
        })
        const ring = new THREE.Mesh(ringGeo, ringMat)
        ring.rotation.x = Math.PI / 2
        ring.position.y = 0.65
        cellGroup.add(ring)

        packGroup.add(cellGroup)
        idx += 1
      }
    }

    // Copper/cyan metallic busbars across rows
    const busMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      metalness: 0.88,
      roughness: 0.22,
      emissive: 0x0891b2,
      emissiveIntensity: 0.35,
    })
    for (let r = 0; r < 4; r += 1) {
      const z = (r - 1.5) * 0.78
      const barGeo = new THREE.BoxGeometry(3.5, 0.045, 0.11)
      const bar = new THREE.Mesh(barGeo, busMat)
      bar.position.set(0, 0.77, z)
      packGroup.add(bar)
    }

    // Main HV collector bus along right side
    const collectorGeo = new THREE.BoxGeometry(0.16, 0.08, 2.75)
    const collectorMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: isCharging ? 1.6 : 0.4,
      metalness: 0.6,
      roughness: 0.2,
    })
    const collector = new THREE.Mesh(collectorGeo, collectorMat)
    collector.position.set(2.02, 0.75, 0)
    packGroup.add(collector)

    // Floating holographic glass cover plate (exploded aesthetic)
    const glassGeo = new THREE.BoxGeometry(4.78, 0.05, 3.58)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.13,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.2,
    })
    const glassCover = new THREE.Mesh(glassGeo, glassMat)
    glassCover.position.y = 1.28
    packGroup.add(glassCover)

    // Subtle wireframe outline on glass cover
    const edges = new THREE.EdgesGeometry(glassGeo)
    const edgeLine = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.42 })
    )
    edgeLine.position.y = 1.28
    packGroup.add(edgeLine)

    // Animated energy flow particles along perimeter
    const particleCount = 48
    const pPositions = new Float32Array(particleCount * 3)
    const pOffsets = new Float32Array(particleCount)
    for (let i = 0; i < particleCount; i += 1) {
      pOffsets[i] = i / particleCount
      pPositions[i * 3] = 2.02
      pPositions[i * 3 + 1] = 0.88
      pPositions[i * 3 + 2] = -1.3 + (i / particleCount) * 2.6
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3))
    const particleMat = new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.11,
      transparent: true,
      opacity: isCharging ? 0.9 : 0.25,
      blending: THREE.AdditiveBlending,
    })
    const particles = new THREE.Points(particleGeo, particleMat)
    packGroup.add(particles)

    // Subtle base grid ring
    const baseRingGeo = new THREE.RingGeometry(3.2, 3.24, 64)
    const baseRingMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat)
    baseRing.rotation.x = -Math.PI / 2
    baseRing.position.y = -1.05
    scene.add(baseRing)

    // Pointer orbit interaction
    let dragging = false
    let prevX = 0
    let prevY = 0
    let targetRotY = -0.35
    let targetRotX = 0.08
    let currentRotY = -0.35
    let currentRotX = 0.08

    const onPointerDown = (e) => {
      dragging = true
      setIsDragging(true)
      prevX = e.clientX
      prevY = e.clientY
    }
    const onPointerMove = (e) => {
      if (!dragging) return
      const dx = e.clientX - prevX
      const dy = e.clientY - prevY
      prevX = e.clientX
      prevY = e.clientY
      targetRotY += dx * 0.008
      targetRotX = Math.max(-0.35, Math.min(0.45, targetRotX + dy * 0.006))
    }
    const onPointerUp = () => {
      dragging = false
      setIsDragging(false)
    }

    const dom = renderer.domElement
    dom.style.cursor = 'grab'
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth
      const h = container.clientHeight || height
      if (w > 0 && h > 0) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    resizeObserver.observe(container)

    let rafId = 0
    const clock = new THREE.Clock()
    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()

      if (preferences.appearance.animations) {
        if (!dragging) targetRotY += 0.0022
        packGroup.position.y = Math.sin(t * 1.1) * 0.08
        glassCover.position.y = 1.28 + Math.sin(t * 1.1 + 0.8) * 0.06
        edgeLine.position.y = glassCover.position.y

        if (isCharging) {
          const pulse = 0.78 + Math.sin(t * 3.0) * 0.28
          glowingMeshes.forEach((m) => {
            m.emissiveIntensity = pulse
          })
          const posArr = particleGeo.attributes.position.array
          for (let i = 0; i < particleCount; i += 1) {
            const p = (pOffsets[i] + t * 0.35) % 1
            const side = i % 2 === 0 ? 1 : -1
            posArr[i * 3] = side === 1 ? 2.02 : -2.02
            posArr[i * 3 + 1] = 0.85 + Math.sin(p * Math.PI) * 0.14
            posArr[i * 3 + 2] = side * (-1.35 + p * 2.7)
          }
          particleGeo.attributes.position.needsUpdate = true
        }
      }

      currentRotY += (targetRotY - currentRotY) * 0.08
      currentRotX += (targetRotX - currentRotX) * 0.08
      packGroup.rotation.y = currentRotY
      packGroup.rotation.x = currentRotX

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose()
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
      renderer.dispose()
    }
  }, [soc, tempC, isCharging, height, preferences.appearance.animations])

  return (
    <div className="relative w-full overflow-hidden rounded-xl" style={{ height }}>
      {webglReady ? (
        <div
          ref={containerRef}
          className="h-full w-full"
          style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
          aria-label={`Interactive 3D EV battery pack visualization at ${soc}% state of charge`}
        />
      ) : (
        <BatteryFallbackSVG soc={soc} isCharging={isCharging} />
      )}
      <div className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full border border-slate-700/70 bg-slate-950/75 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-md">
        <Rotate3d className="h-3.5 w-3.5 text-cyan-400" />
        <span>Drag to rotate</span>
      </div>
      {isCharging && (
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/12 px-2.5 py-1 text-[11px] font-medium text-cyan-200 backdrop-blur-md">
          <Zap className="h-3 w-3 animate-subtle-pulse text-cyan-300" />
          <span>Energy Flow Active (Sample)</span>
        </div>
      )}
    </div>
  )
}
