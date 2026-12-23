import { OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { DEFAULT_CAMERA, TABLES, ZONES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'

const PAN_LIMITS = {
  minX: -6.5,
  maxX: 6.5,
  minY: 0.0,
  maxY: 2.2,
  minZ: -5.0,
  maxZ: 5.0,
} as const

const POV_ORBIT_DISTANCE = 0.16

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const {
    activeZone,
    selectedTableId,
    focusedTableId,
    cameraMode,
    cameraRequestId,
  } = useBookingStore()

  const isTransitioningRef = useRef(false)
  const goalPosRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA.position))
  const goalTargetRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA.target))
  const panOffsetRef = useRef(new THREE.Vector3())
  const scratchDirRef = useRef(new THREE.Vector3())
  const lastRequestIdRef = useRef(0)

  // Compute destination camera pose whenever zone, selected/focused table, or camera mode changes
  useEffect(() => {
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
        // Place OrbitControls target 0.16 units ahead of eye so dragging rotates head naturally in place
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
    goalPosRef.current.set(...zoneDef.cameraPos)
    goalTargetRef.current.set(...zoneDef.cameraTarget)
    isTransitioningRef.current = true
  }, [activeZone, selectedTableId, focusedTableId, cameraMode, cameraRequestId])

  useFrame((state, delta) => {
    const controls = controlsRef.current
    if (!controls) return
    const activeCamera = state.camera
    const dt = Math.min(delta, 0.1)

    if (isTransitioningRef.current) {
      // Relax distance clamps while flying so transitions between overview, closeup, and POV never snap
      controls.minDistance = 0.01
      controls.maxDistance = 30
      controls.minPolarAngle = 0.15
      controls.maxPolarAngle = Math.PI * 0.72

      const lambda = cameraMode === 'pov' ? 4.8 : 4.2
      activeCamera.position.set(
        THREE.MathUtils.damp(activeCamera.position.x, goalPosRef.current.x, lambda, dt),
        THREE.MathUtils.damp(activeCamera.position.y, goalPosRef.current.y, lambda, dt),
        THREE.MathUtils.damp(activeCamera.position.z, goalPosRef.current.z, lambda, dt),
      )
      controls.target.set(
        THREE.MathUtils.damp(controls.target.x, goalTargetRef.current.x, lambda, dt),
        THREE.MathUtils.damp(controls.target.y, goalTargetRef.current.y, lambda, dt),
        THREE.MathUtils.damp(controls.target.z, goalTargetRef.current.z, lambda, dt),
      )

      const posDist = activeCamera.position.distanceTo(goalPosRef.current)
      const targetDist = controls.target.distanceTo(goalTargetRef.current)
      const settleThreshold = cameraMode === 'pov' ? 0.015 : 0.04

      if (posDist < settleThreshold && targetDist < settleThreshold) {
        activeCamera.position.copy(goalPosRef.current)
        controls.target.copy(goalTargetRef.current)
        isTransitioningRef.current = false
      }
    } else if (cameraMode === 'pov') {
      // Seated head-look constraints: subtle left/right & up/down from the guest's chair
      controls.minDistance = 0.01
      controls.maxDistance = 0.25
      controls.minPolarAngle = Math.PI * 0.34
      controls.maxPolarAngle = Math.PI * 0.64
      controls.enablePan = false
      controls.enableZoom = false
      controls.rotateSpeed = -0.38
    } else if (cameraMode === 'table-focus') {
      controls.minDistance = 2.4
      controls.maxDistance = 18
      controls.minPolarAngle = 0.3
      controls.maxPolarAngle = Math.PI / 2.2
      controls.enablePan = true
      controls.enableZoom = true
      controls.rotateSpeed = 0.62
    } else {
      controls.minDistance = 6
      controls.maxDistance = 22
      controls.minPolarAngle = 0.35
      controls.maxPolarAngle = Math.PI / 2.25
      controls.enablePan = true
      controls.enableZoom = true
      controls.rotateSpeed = 0.65
    }

    // Clamp pan target inside restaurant bounds outside POV mode
    if (cameraMode !== 'pov' && !isTransitioningRef.current) {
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
        // Release automatic camera animation immediately when user grabs the scene manually
        isTransitioningRef.current = false
      }}
    />
  )
}
