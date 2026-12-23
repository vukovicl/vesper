import { OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { DEFAULT_CAMERA, TABLES, ZONES } from '../data/tables.ts'
import {
  heroTransitionRef,
  useBookingStore,
} from '../store/useBookingStore.ts'
import type { CameraMode } from '../types/reservation.ts'
import { orbitControlsBridge } from './interactionBridge.ts'

const PAN_LIMITS = {
  minX: -6.8,
  maxX: 6.8,
  minY: 0.0,
  maxY: 2.4,
  minZ: -5.2,
  maxZ: 5.2,
} as const

const POV_ORBIT_DISTANCE = 0.16
const TRANSITION_LAMBDA = 5.0
const SETTLE_EPSILON = 0.002
const PORTRAIT_OVERVIEW_SCALE = 1.32
const PORTRAIT_FOV = 49

interface PhaseLimits {
  minDistance: number
  maxDistance: number
  minPolarAngle: number
  maxPolarAngle: number
  enablePan: boolean
  enableZoom: boolean
  rotateSpeed: number
}

function getPhaseLimits(mode: CameraMode, isPortrait: boolean): PhaseLimits {
  if (mode === 'pov') {
    return {
      minDistance: 0.01,
      maxDistance: 0.4,
      minPolarAngle: 0.6,
      maxPolarAngle: Math.PI / 1.85,
      enablePan: false,
      enableZoom: false,
      rotateSpeed: -0.38,
    }
  }
  if (mode === 'table-focus') {
    return {
      minDistance: 1.8,
      maxDistance: isPortrait ? 20 : 18,
      minPolarAngle: 0.25,
      maxPolarAngle: Math.PI / 2.02,
      enablePan: true,
      enableZoom: true,
      rotateSpeed: 0.62,
    }
  }
  return {
    minDistance: 5.5,
    maxDistance: isPortrait ? 28 : 24,
    minPolarAngle: 0.35,
    maxPolarAngle: Math.PI / 2.25,
    enablePan: true,
    enableZoom: true,
    rotateSpeed: 0.65,
  }
}

function computeOverviewPos(
  basePos: THREE.Vector3,
  target: THREE.Vector3,
  isPortrait: boolean,
  out: THREE.Vector3,
): THREE.Vector3 {
  if (!isPortrait) {
    return out.copy(basePos)
  }
  return out
    .copy(basePos)
    .sub(target)
    .multiplyScalar(PORTRAIT_OVERVIEW_SCALE)
    .add(target)
}

/**
 * Dramatic low cinematic Hero framing beside the tall arched windows,
 * looking diagonally across flickering candles toward the marble Chef's Counter & glowing wine wall.
 */
const HERO_CAMERA = {
  position: new THREE.Vector3(-3.4, 2.05, 5.4),
  target: new THREE.Vector3(1.1, 1.55, -3.4),
}

const OVERVIEW_POS = new THREE.Vector3(...DEFAULT_CAMERA.position)
const OVERVIEW_TARGET = new THREE.Vector3(...DEFAULT_CAMERA.target)

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const {
    activeZone,
    selectedTableId,
    focusedTableId,
    cameraMode,
    is3DActive,
    cameraRequestId,
  } = useBookingStore()

  const isTransitioningRef = useRef(false)
  const initializedRef = useRef(false)
  const goalPosRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA.position))
  const goalTargetRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA.target))
  const scrollPosRef = useRef(new THREE.Vector3())
  const scrollTargetRef = useRef(new THREE.Vector3())
  const overviewScaledPosRef = useRef(new THREE.Vector3())
  const panOffsetRef = useRef(new THREE.Vector3())
  const scratchDirRef = useRef(new THREE.Vector3())
  const lastRequestIdRef = useRef(0)

  // Expose live OrbitControls instance synchronously for 1-gesture Click & Drag activation
  useEffect(() => {
    orbitControlsBridge.current = controlsRef.current
    return () => {
      orbitControlsBridge.current = null
    }
  }, [])

  // Override Three.js OrbitControls inline touch-action: none when in Browse Mode
  // so mobile vertical finger scrolling through Hero -> 3D -> Menus is never blocked.
  useEffect(() => {
    const applyTouchAction = () => {
      const dom = controlsRef.current?.domElement
      if (!dom) return
      dom.style.touchAction = is3DActive ? 'none' : 'pan-y'
      dom.setAttribute('data-interactive-3d', is3DActive ? 'true' : 'false')
    }
    applyTouchAction()
    const rafId = window.requestAnimationFrame(applyTouchAction)
    return () => window.cancelAnimationFrame(rafId)
  }, [is3DActive])

  // Compute destination pose & align phase limits BEFORE flight begins
  useEffect(() => {
    if (!is3DActive) return
    if (cameraRequestId === 0 || cameraRequestId === lastRequestIdRef.current) {
      return
    }
    lastRequestIdRef.current = cameraRequestId

    const targetTableId = selectedTableId ?? focusedTableId

    if (cameraMode === 'pov' && selectedTableId) {
      const table = TABLES.find((t) => t.id === selectedTableId)
      if (table) {
        goalPosRef.current.set(...table.seatPovPos)
        scratchDirRef.current
          .set(...table.seatPovTarget)
          .sub(goalPosRef.current)
          .normalize()
        goalTargetRef.current
          .copy(goalPosRef.current)
          .addScaledVector(scratchDirRef.current, POV_ORBIT_DISTANCE)
        isTransitioningRef.current = true
        return
      }
    }

    if (cameraMode === 'table-focus' && targetTableId) {
      const table = TABLES.find((t) => t.id === targetTableId)
      if (table) {
        goalPosRef.current.set(...table.cameraPos)
        goalTargetRef.current.set(...table.cameraTarget)
        isTransitioningRef.current = true
        return
      }
    }

    // Overview / Zone focus
    const zoneDef = ZONES.find((z) => z.id === activeZone) ?? ZONES[0]
    const isPortraitViewport =
      typeof window !== 'undefined' &&
      (window.innerWidth < window.innerHeight || window.innerWidth < 768)
    goalTargetRef.current.set(...zoneDef.cameraTarget)
    goalPosRef.current.set(...zoneDef.cameraPos)
    if (isPortraitViewport && activeZone === 'all') {
      computeOverviewPos(
        goalPosRef.current,
        goalTargetRef.current,
        true,
        goalPosRef.current,
      )
    }
    isTransitioningRef.current = true
  }, [
    is3DActive,
    activeZone,
    selectedTableId,
    focusedTableId,
    cameraMode,
    cameraRequestId,
  ])

  useFrame((state, rawDelta) => {
    if (typeof document !== 'undefined' && document.hidden) return
    const controls = controlsRef.current
    if (!controls) return
    const activeCamera = state.camera
    const dt = Math.min(rawDelta, 0.05)
    const isPortrait =
      state.size.width < state.size.height || state.size.width < 768

    // Adapt FOV smoothly for portrait/mobile screens so the full 16x12 dining room fits cleanly
    if ('fov' in activeCamera && typeof activeCamera.fov === 'number') {
      const persp = activeCamera as THREE.PerspectiveCamera
      const targetFov = isPortrait ? PORTRAIT_FOV : DEFAULT_CAMERA.fov
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        persp.fov = THREE.MathUtils.damp(persp.fov, targetFov, 6, dt)
        persp.updateProjectionMatrix()
      }
    }

    const activeOverviewPos = computeOverviewPos(
      OVERVIEW_POS,
      OVERVIEW_TARGET,
      isPortrait,
      overviewScaledPosRef.current,
    )

    // Snap camera to initial scroll-accurate pose on very first frame so there is no initial swoop flash
    if (!initializedRef.current) {
      initializedRef.current = true
      const t0 = heroTransitionRef.current
      const e0 = t0 * t0 * (3 - 2 * t0)
      controls.enableDamping = false
      controls.minDistance = 0.01
      controls.maxDistance = 32
      controls.minPolarAngle = 0.15
      controls.maxPolarAngle = Math.PI * 0.72
      activeCamera.position.lerpVectors(
        HERO_CAMERA.position,
        activeOverviewPos,
        e0,
      )
      controls.target.lerpVectors(HERO_CAMERA.target, OVERVIEW_TARGET, e0)
      controls.update()
      return
    }

    // === BROWSE MODE (is3DActive === false): Scroll-driven Hero -> 3/4 Floor Plan crane ===
    if (!is3DActive) {
      const rawT = heroTransitionRef.current
      const eased = rawT * rawT * (3 - 2 * rawT)
      const elapsed = state.clock.getElapsedTime()

      const breathWeight = Math.max(0, 1 - eased * 1.4)
      const bx = Math.sin(elapsed * 0.28) * 0.16 * breathWeight
      const by = Math.sin(elapsed * 0.21) * 0.055 * breathWeight
      const bz = Math.cos(elapsed * 0.24) * 0.12 * breathWeight

      scrollPosRef.current
        .lerpVectors(HERO_CAMERA.position, activeOverviewPos, eased)
        .add(panOffsetRef.current.set(bx, by, bz))
      scrollTargetRef.current.lerpVectors(
        HERO_CAMERA.target,
        OVERVIEW_TARGET,
        eased,
      )

      controls.enableDamping = false
      controls.minDistance = 0.5
      controls.maxDistance = 32
      controls.minPolarAngle = 0.15
      controls.maxPolarAngle = Math.PI * 0.72

      activeCamera.position.set(
        THREE.MathUtils.damp(activeCamera.position.x, scrollPosRef.current.x, 5.5, dt),
        THREE.MathUtils.damp(activeCamera.position.y, scrollPosRef.current.y, 5.5, dt),
        THREE.MathUtils.damp(activeCamera.position.z, scrollPosRef.current.z, 5.5, dt),
      )
      controls.target.set(
        THREE.MathUtils.damp(controls.target.x, scrollTargetRef.current.x, 5.5, dt),
        THREE.MathUtils.damp(controls.target.y, scrollTargetRef.current.y, 5.5, dt),
        THREE.MathUtils.damp(controls.target.z, scrollTargetRef.current.z, 5.5, dt),
      )
      controls.update()
      return
    }

    // === INTERACTIVE 3D MODE (is3DActive === true) ===
    const limits = getPhaseLimits(cameraMode, isPortrait)

    if (isTransitioningRef.current) {
      // Single source of truth during flight: disable OrbitControls' internal damping
      // so it never accumulates residual spherical velocity or snaps on settle.
      controls.enableDamping = false
      controls.enablePan = limits.enablePan
      controls.enableZoom = limits.enableZoom
      controls.rotateSpeed = limits.rotateSpeed

      activeCamera.position.set(
        THREE.MathUtils.damp(
          activeCamera.position.x,
          goalPosRef.current.x,
          TRANSITION_LAMBDA,
          dt,
        ),
        THREE.MathUtils.damp(
          activeCamera.position.y,
          goalPosRef.current.y,
          TRANSITION_LAMBDA,
          dt,
        ),
        THREE.MathUtils.damp(
          activeCamera.position.z,
          goalPosRef.current.z,
          TRANSITION_LAMBDA,
          dt,
        ),
      )
      controls.target.set(
        THREE.MathUtils.damp(
          controls.target.x,
          goalTargetRef.current.x,
          TRANSITION_LAMBDA,
          dt,
        ),
        THREE.MathUtils.damp(
          controls.target.y,
          goalTargetRef.current.y,
          TRANSITION_LAMBDA,
          dt,
        ),
        THREE.MathUtils.damp(
          controls.target.z,
          goalTargetRef.current.z,
          TRANSITION_LAMBDA,
          dt,
        ),
      )

      // Keep bounds aligned with the phase, expanding gracefully only if mid-flight between distant modes
      const currentDist = activeCamera.position.distanceTo(controls.target)
      const currentPolar =
        currentDist > 1e-5
          ? Math.acos(
              THREE.MathUtils.clamp(
                (activeCamera.position.y - controls.target.y) / currentDist,
                -1,
                1,
              ),
            )
          : Math.PI / 2

      controls.minDistance = Math.min(limits.minDistance, currentDist)
      controls.maxDistance = Math.max(limits.maxDistance, currentDist)
      controls.minPolarAngle = Math.min(limits.minPolarAngle, currentPolar)
      controls.maxPolarAngle = Math.max(limits.maxPolarAngle, currentPolar)

      controls.update()

      const posDist = activeCamera.position.distanceTo(goalPosRef.current)
      const targetDist = controls.target.distanceTo(goalTargetRef.current)

      // Asymptotic settle: only finish when both position and target have virtually zero velocity,
      // without any abrupt .copy() snap.
      if (posDist < SETTLE_EPSILON && targetDist < SETTLE_EPSILON) {
        isTransitioningRef.current = false
        controls.minDistance = limits.minDistance
        controls.maxDistance = limits.maxDistance
        controls.minPolarAngle = limits.minPolarAngle
        controls.maxPolarAngle = limits.maxPolarAngle
        controls.enableDamping = true
      }
      return
    }

    // Free interactive OrbitControls state
    controls.enableDamping = true
    controls.minDistance = limits.minDistance
    controls.maxDistance = limits.maxDistance
    controls.minPolarAngle = limits.minPolarAngle
    controls.maxPolarAngle = limits.maxPolarAngle
    controls.enablePan = limits.enablePan
    controls.enableZoom = limits.enableZoom
    controls.rotateSpeed = limits.rotateSpeed

    // Clamp pan target inside restaurant bounds outside POV mode
    if (cameraMode !== 'pov') {
      const clampedX = THREE.MathUtils.clamp(
        controls.target.x,
        PAN_LIMITS.minX,
        PAN_LIMITS.maxX,
      )
      const clampedY = THREE.MathUtils.clamp(
        controls.target.y,
        PAN_LIMITS.minY,
        PAN_LIMITS.maxY,
      )
      const clampedZ = THREE.MathUtils.clamp(
        controls.target.z,
        PAN_LIMITS.minZ,
        PAN_LIMITS.maxZ,
      )

      if (
        clampedX !== controls.target.x ||
        clampedY !== controls.target.y ||
        clampedZ !== controls.target.z
      ) {
        panOffsetRef.current.set(
          clampedX - controls.target.x,
          clampedY - controls.target.y,
          clampedZ - controls.target.z,
        )
        controls.target.set(clampedX, clampedY, clampedZ)
        activeCamera.position.add(panOffsetRef.current)
      }
    }

    controls.update()
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={is3DActive}
      enableDamping
      dampingFactor={0.06}
      screenSpacePanning
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI / 2.25}
      minDistance={5.5}
      maxDistance={24}
      panSpeed={0.65}
      rotateSpeed={0.65}
      zoomSpeed={0.8}
      target={DEFAULT_CAMERA.target}
      onStart={() => {
        isTransitioningRef.current = false
        if (controlsRef.current) {
          controlsRef.current.enableDamping = true
        }
      }}
    />
  )
}
