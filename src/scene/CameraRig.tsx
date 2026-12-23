import { OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { DEFAULT_CAMERA, ZONES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'

const PAN_LIMITS = {
  minX: -6.5,
  maxX: 6.5,
  minY: 0.0,
  maxY: 2.2,
  minZ: -5.0,
  maxZ: 5.0,
} as const

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { activeZone, cameraRequestId } = useBookingStore()

  const isTransitioningRef = useRef(false)
  const goalPosRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA.position))
  const goalTargetRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA.target))
  const panOffsetRef = useRef(new THREE.Vector3())
  const lastRequestIdRef = useRef(0)

  // Smoothly frame the chosen zone when requested via ZoneNav
  useEffect(() => {
    if (cameraRequestId === 0 || cameraRequestId === lastRequestIdRef.current) {
      return
    }
    lastRequestIdRef.current = cameraRequestId

    const zoneDef = ZONES.find((z) => z.id === activeZone) ?? ZONES[0]
    goalPosRef.current.set(...zoneDef.cameraPos)
    goalTargetRef.current.set(...zoneDef.cameraTarget)
    isTransitioningRef.current = true
  }, [activeZone, cameraRequestId])

  useFrame((state, delta) => {
    const controls = controlsRef.current
    if (!controls) return
    const activeCamera = state.camera

    if (isTransitioningRef.current) {
      const alpha = 1 - Math.exp(-4.5 * Math.min(delta, 0.1))
      activeCamera.position.lerp(goalPosRef.current, alpha)
      controls.target.lerp(goalTargetRef.current, alpha)

      if (
        activeCamera.position.distanceTo(goalPosRef.current) < 0.04 &&
        controls.target.distanceTo(goalTargetRef.current) < 0.04
      ) {
        activeCamera.position.copy(goalPosRef.current)
        controls.target.copy(goalTargetRef.current)
        isTransitioningRef.current = false
      }
    }

    // Clamp pan target inside restaurant bounds while preserving camera offset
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

    controls.update()
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI / 2.25}
      minDistance={6}
      maxDistance={22}
      panSpeed={0.65}
      rotateSpeed={0.65}
      zoomSpeed={0.8}
      target={DEFAULT_CAMERA.target}
      onStart={() => {
        // Yield control immediately whenever the guest drags or zooms manually
        isTransitioningRef.current = false
      }}
    />
  )
}
