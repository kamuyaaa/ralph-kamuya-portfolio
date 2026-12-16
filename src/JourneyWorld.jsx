import React from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

const cameraPositions = [
  [0, 3.1, 14], [0.4, 2.8, 5], [3.8, 3.4, -3], [-3.4, 3.2, -12],
  [2.8, 3.4, -21], [0.5, 4.1, -31], [0, 4.2, -47], [0, 4.6, -53], [0, 7.5, -60], [0, 12.5, -67],
].map((point) => new THREE.Vector3(...point))

const cameraTargets = [
  [0, 1, -3], [0, 1.4, -10], [-1, 1.4, -19], [0, 1.5, -29],
  [0, 1.5, -38], [0, 2, -47], [0, 2.0, -63], [-1.7, 2.4, -63], [0, 8, -73], [0, 15, -81],
].map((point) => new THREE.Vector3(...point))

function CameraRail({ progress, reducedMotion, lookRef }) {
  const { camera } = useThree()
  const smooth = useRef(0)
  const positionCurve = useMemo(() => new THREE.CatmullRomCurve3(cameraPositions), [])
  const targetCurve = useMemo(() => new THREE.CatmullRomCurve3(cameraTargets), [])
  const position = useMemo(() => new THREE.Vector3(), [])
  const target = useMemo(() => new THREE.Vector3(), [])
  const desired = useMemo(() => new THREE.Vector3(), [])
  const desiredTarget = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, delta) => {
    const max = cameraPositions.length - 1
    const normalized = Math.max(0, Math.min(1, progress / max))
    positionCurve.getPointAt(normalized, desired)
    targetCurve.getPointAt(normalized, desiredTarget)

    // The transit chapter deliberately breaks the straight story rail: the
    // camera banks toward the climbing aircraft, gets close, then swings down
    // toward the coast as the TripNest scene comes into view.
    if (!reducedMotion) {
      const approach = THREE.MathUtils.smoothstep(progress, 5.02, 5.62)
      const pass = THREE.MathUtils.smoothstep(progress, 5.62, 5.92)
      const coast = THREE.MathUtils.smoothstep(progress, 5.78, 6.0)
      desired.x += Math.sin(approach * Math.PI) * 1.3 - pass * 0.8
      desired.y += approach * 0.25
      desired.z += approach * 1.6 - pass * 1.2
      desiredTarget.x += approach * 0.8 - coast * 0.5
      desiredTarget.y += approach * 1.1 - coast * 0.6
      desiredTarget.z += approach * 1.0 - coast * 2.5
    }

    const lookStrength = reducedMotion ? 0.03 : 1
    const lookX = (lookRef.current?.x ?? 0) * 1.6 * lookStrength
    const lookY = -(lookRef.current?.y ?? 0) * 0.95 * lookStrength
    desiredTarget.x += lookX
    desiredTarget.y += lookY
    const rate = 1 - Math.exp(-Math.min(delta, 0.05) * (reducedMotion ? 9 : 3.4))
    position.lerp(desired, rate)
    target.lerp(desiredTarget, rate)
    camera.position.copy(position)
    camera.lookAt(target)
    camera.rotation.z += Math.sin(progress * 0.72) * 0.0008
    smooth.current = progress
  })

  return null
}

function Stars({ progress }) {
  const material = useRef()
  useFrame((_, delta) => {
    if (!material.current) return
    const coastStars = 1 - THREE.MathUtils.smoothstep(progress, 5.48, 5.98)
    const spaceStars = THREE.MathUtils.smoothstep(progress, 7.48, 7.98)
    const night = Math.max(coastStars, spaceStars)
    material.current.opacity = THREE.MathUtils.damp(material.current.opacity, 0.8 * night, 2.5, delta)
  })
  const geometry = useMemo(() => {
    const points = []
    let seed = 7841
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let i = 0; i < 900; i += 1) {
      points.push((random() - 0.5) * 92, random() * 34 - 3, -random() * 82 + 15)
    }
    const result = new THREE.BufferGeometry()
    result.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    return result
  }, [])

  return (
    <points geometry={geometry}>
      <pointsMaterial ref={material} color="#c6d8ff" size={0.075} sizeAttenuation transparent opacity={0.8} />
    </points>
  )
}

const buildingSpecs = Array.from({ length: 94 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1
  const lane = Math.floor(i / 2)
  const z = 8 - lane * 1.45
  const x = side * (4.5 + ((lane * 17) % 31) / 10)
  const height = 1.3 + ((lane * 23) % 29) / 10
  const width = 0.62 + ((lane * 11) % 10) / 14
  const palette = ['#17213a', '#1b2944', '#202747', '#142c3c', '#24213f']
  return { x, z, height, width, color: palette[lane % palette.length], seed: i }
})

function City({ progress }) {
  const scene = useRef()
  const lastFade = useRef(-1)
  useFrame(() => {
    if (!scene.current) return
    const fade = THREE.MathUtils.smoothstep(progress, 5.52, 6.0)
    if (Math.abs(fade - lastFade.current) < 0.01) return
    lastFade.current = fade
    scene.current.traverse((object) => {
      if (!object.isMesh) return
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach((material) => {
        material.transparent = true
        material.depthWrite = fade < 0.01
        material.opacity = 1 - fade
      })
    })
  })
  const road = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.72, 13),
    new THREE.Vector3(-0.7, -0.72, 5),
    new THREE.Vector3(0.7, -0.72, -7),
    new THREE.Vector3(-0.5, -0.72, -19),
    new THREE.Vector3(0.6, -0.72, -32),
    new THREE.Vector3(0, -0.72, -47),
    new THREE.Vector3(0, -0.72, -62),
  ]), [])

  return (
    <group ref={scene}>
      <mesh position={[0, -1.35, -24]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[35, 100]} />
        <meshStandardMaterial color="#090f20" roughness={0.96} />
      </mesh>
      <mesh>
        <tubeGeometry args={[road, 220, 0.18, 8, false]} />
        <meshStandardMaterial color="#dfa86b" emissive="#a96438" emissiveIntensity={0.72} roughness={0.42} />
      </mesh>
      {buildingSpecs.map((building) => (
        <group key={building.seed} position={[building.x, -1.05 + building.height / 2, building.z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[building.width, building.height, building.width]} />
            <meshStandardMaterial color={building.color} roughness={0.76} metalness={0.22} />
          </mesh>
          <mesh position={[0, 0.08, building.width / 2 + 0.006]}>
            <planeGeometry args={[building.width * 0.54, building.height * 0.68]} />
            <meshBasicMaterial color={building.seed % 5 === 0 ? '#e3aa68' : '#5dbbb9'} transparent opacity={0.16 + (building.seed % 3) * 0.05} />
          </mesh>
          <mesh position={[0, building.height / 2 + 0.1, 0]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshBasicMaterial color={building.seed % 4 === 0 ? '#f4c991' : '#89cee0'} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -1.05, -23]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[9.6, 0.055, 8, 150, Math.PI * 0.88]} />
        <meshBasicMaterial color="#387f9b" transparent opacity={0.38} />
      </mesh>
    </group>
  )
}

function Ambulance({ progress }) {
  const vehicle = useRef()
  const redLight = useRef()
  const blueLight = useRef()
  const sirenGlow = useRef()
  const route = useMemo(() => new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.6, -0.48, -8),
      new THREE.Vector3(2.45, -0.48, -11),
      new THREE.Vector3(2.2, -0.48, -14),
      new THREE.Vector3(1.7, -0.48, -17),
      new THREE.Vector3(1.2, -0.48, -20),
  ]), [])
  useFrame((state) => {
    if (!vehicle.current) return
    const drive = THREE.MathUtils.smoothstep(progress, 1.9, 2.8)
    const point = route.getPointAt(drive)
    const tangent = route.getTangentAt(drive)
    vehicle.current.position.copy(point)
    vehicle.current.rotation.y = Math.atan2(tangent.x, tangent.z)
    const flash = Math.sin(state.clock.elapsedTime * 13) > 0
    if (redLight.current) redLight.current.intensity = flash ? 5 : 0.25
    if (blueLight.current) blueLight.current.intensity = flash ? 0.25 : 5
    if (sirenGlow.current) sirenGlow.current.intensity = 0.3 + (flash ? 1.8 : 0)
  })
  return (
    <group ref={vehicle}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[0.82, 0.64, 1.62]} />
        <meshStandardMaterial color="#e8e8df" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.68, 0.36]}>
        <boxGeometry args={[0.72, 0.42, 0.65]} />
        <meshStandardMaterial color="#8db5c1" metalness={0.18} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.28, -0.28]}>
        <boxGeometry args={[0.12, 0.4, 0.035]} />
        <meshBasicMaterial color="#bf535b" />
      </mesh>
      <mesh position={[0, 0.28, -0.28]}>
        <boxGeometry args={[0.4, 0.12, 0.04]} />
        <meshBasicMaterial color="#bf535b" />
      </mesh>
      {[-1, 1].map((side) => [-0.48, 0.48].map((z) => (
        <mesh key={`${side}-${z}`} position={[side * 0.43, 0.02, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.1, 12]} />
          <meshStandardMaterial color="#17202c" roughness={0.85} />
        </mesh>
      )))}
      <mesh position={[-0.22, 0.93, 0]}><boxGeometry args={[0.2, 0.1, 0.18]} /><meshBasicMaterial color="#eb535d" /></mesh>
      <mesh position={[0.22, 0.93, 0]}><boxGeometry args={[0.2, 0.1, 0.18]} /><meshBasicMaterial color="#59b7e8" /></mesh>
      <pointLight ref={redLight} position={[-0.25, 1.05, 0]} color="#fa4757" intensity={1} distance={4} />
      <pointLight ref={blueLight} position={[0.25, 1.05, 0]} color="#55b9ff" intensity={1} distance={4} />
      <pointLight ref={sirenGlow} position={[0, 0.85, 0]} color="#b4e6ff" intensity={0.4} distance={7} />
    </group>
  )
}

function Learner({ position, color, teacher = false }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[teacher ? 0.27 : 0.23, teacher ? 0.34 : 0.29, 0.88, 10]} />
        <meshStandardMaterial color={color} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.36, 0.02]} castShadow>
        <sphereGeometry args={[0.26, 16, 16]} />
        <meshStandardMaterial color="#c98f6b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.42, 0.08]}>
        <sphereGeometry args={[0.265, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
        <meshStandardMaterial color="#29212a" roughness={1} />
      </mesh>
      {teacher && (
        <mesh position={[0.46, 0.98, 0.08]} rotation={[0, 0, -0.72]}>
          <cylinderGeometry args={[0.07, 0.085, 0.88, 8]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )}
    </group>
  )
}

function LearningClassroom({ progress }) {
  const boardLine = useRef()
  useFrame((state) => {
    if (boardLine.current) boardLine.current.material.emissiveIntensity = 0.25 + (Math.sin(state.clock.elapsedTime * 1.4) + 1) * 0.12
  })
  const boardPath = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.1, 2.1, -2.04),
    new THREE.Vector3(-0.45, 2.35, -2.03),
    new THREE.Vector3(0.2, 2.08, -2.02),
    new THREE.Vector3(0.95, 2.4, -2.01),
  ]), [])
  const revealed = THREE.MathUtils.smoothstep(progress, 3.05, 3.65)
  return (
    <group position={[-2.9, -0.78, -21]}>
      {/* Open-front classroom: the room is legible from the story camera. */}
      <mesh position={[0, 0.08, -0.15]} receiveShadow>
        <boxGeometry args={[7.4, 0.16, 5.1]} />
        <meshStandardMaterial color="#ba9a73" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.18, -2.65]}>
        <boxGeometry args={[7.4, 4.2, 0.18]} />
        <meshStandardMaterial color="#d7c6a4" roughness={0.94} />
      </mesh>
      {[-3.62, 3.62].map((x) => (
        <mesh key={x} position={[x, 1.8, -0.15]}>
          <boxGeometry args={[0.16, 3.6, 5.1]} />
          <meshStandardMaterial color="#b79670" roughness={0.86} />
        </mesh>
      ))}
      <mesh position={[0, 3.95, -0.15]}>
        <boxGeometry args={[7.4, 0.14, 5.1]} />
        <meshStandardMaterial color="#8b7258" roughness={0.8} />
      </mesh>
      {/* Warm windows along the sides make the late-afternoon light visible. */}
      {[-1.2, 0.2, 1.6].map((z) => (
        <mesh key={z} position={[-3.525, 2.55, z]}>
          <boxGeometry args={[0.035, 1.45, 0.95]} />
          <meshBasicMaterial color="#f1bd79" />
        </mesh>
      ))}
      <mesh position={[0, 2.52, -2.535]}>
        <boxGeometry args={[3.5, 1.78, 0.08]} />
        <meshStandardMaterial color="#665747" roughness={0.78} />
      </mesh>
      <mesh position={[0, 2.52, -2.48]}>
        <boxGeometry args={[3.34, 1.62, 0.035]} />
        <meshStandardMaterial color="#e8e5d8" emissive="#d0a267" emissiveIntensity={0.08} roughness={0.74} />
      </mesh>
      <mesh ref={boardLine} position={[0, 0, 0]}>
        <tubeGeometry args={[boardPath, 48, 0.035, 7, false]} />
        <meshStandardMaterial color="#4c9c9b" emissive="#dcad67" emissiveIntensity={0.3 + revealed * 0.35} />
      </mesh>
      {[-0.95, 0.05, 1].map((x, i) => (
        <mesh key={x} position={[x, 1.7 + (i === 1 ? 0.12 : 0), -2.4]}>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshBasicMaterial color={i === 1 ? '#dfaa62' : '#67a8aa'} />
        </mesh>
      ))}
      {/* Teacher turns toward the board; students face the shared lesson. */}
      <Learner position={[-1.7, 0.12, -1.45]} color="#5e7180" teacher />
      {[
        { x: -1.9, color: '#6d8791' }, { x: 0, color: '#bb8467' }, { x: 1.9, color: '#7b7791' },
      ].map(({ x, color }) => (
        <group key={x} position={[x, 0, 0.72]}>
          <Learner position={[0, 0.26, 0.42]} color={color} />
          <mesh position={[0, 0.82, -0.05]}>
            <boxGeometry args={[1.18, 0.12, 0.76]} />
            <meshStandardMaterial color="#805f48" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.48, -0.05]}>
            <boxGeometry args={[0.09, 0.68, 0.09]} />
            <meshStandardMaterial color="#66513f" />
          </mesh>
        </group>
      ))}
      <pointLight position={[-3.2, 3.2, 0]} color="#ffc77e" intensity={4.5} distance={12} />
    </group>
  )
}

function DistrictBeacon({ position, type, color, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.62, 24, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.46} roughness={0.2} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.9, 0]} rotation={[Math.PI / 2, 0.3, 0]}>
        <torusGeometry args={[1.04, 0.025, 8, 72]} />
        <meshBasicMaterial color={color} transparent opacity={0.78} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.07, 0.42, 1.5, 6]} />
        <meshStandardMaterial color="#293957" emissive={color} emissiveIntensity={0.12} metalness={0.44} roughness={0.5} />
      </mesh>
      {type === 'care' && (
        <group position={[0, 2.9, 0]}>
          <mesh><boxGeometry args={[0.16, 0.78, 0.18]} /><meshBasicMaterial color="#ffe1a8" /></mesh>
          <mesh><boxGeometry args={[0.78, 0.16, 0.18]} /><meshBasicMaterial color="#ffe1a8" /></mesh>
        </group>
      )}
      {type === 'response' && [0, 1, 2].map((i) => (
        <mesh key={i} position={[-1.35 + i * 1.35, 0.05 + (i % 2) * 0.72, 0]}>
          <sphereGeometry args={[0.1, 12, 12]} />
          <meshBasicMaterial color={i === 1 ? '#f4c378' : color} />
        </mesh>
      ))}
      {type === 'learning' && [-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.88, 0.62 + (x > 0 ? 0.62 : 0), 0]}>
          <octahedronGeometry args={[0.34, 0]} />
          <meshStandardMaterial color="#8bc8d4" emissive="#498eaa" emissiveIntensity={0.46} />
        </mesh>
      ))}
      {type === 'opportunity' && [-0.94, 0.94].map((x) => (
        <mesh key={x} position={[x, 0.25, 0]}>
          <boxGeometry args={[0.48, 0.52, 0.48]} />
          <meshStandardMaterial color={x < 0 ? '#e5ad6d' : '#71b8be'} emissive={color} emissiveIntensity={0.18} />
        </mesh>
      ))}
      {type === 'energy' && [-0.76, 0, 0.76].map((x, i) => (
        <group key={x} position={[x, 0.42 + (i === 1 ? 0.4 : 0), 0]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.22, 0.82, 8]} />
            <meshStandardMaterial color="#d7ad78" emissive="#b56d43" emissiveIntensity={0.22} metalness={0.38} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.43, 0]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshBasicMaterial color="#ffd49a" />
          </mesh>
        </group>
      ))}
      {type === 'transit' && [0, 1, 2].map((i) => (
        <mesh key={i} position={[-1.2 + i * 1.2, 0.46 + (i === 1 ? 0.35 : 0), 0]}>
          <dodecahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial color={i === 1 ? '#edc17d' : '#81bec8'} emissive={color} emissiveIntensity={0.22} />
        </mesh>
      ))}
    </group>
  )
}

function ForkLines() {
  const lines = useMemo(() => [
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.05, -49), new THREE.Vector3(-2.1, 0.5, -55), new THREE.Vector3(-6.5, 4.2, -64), new THREE.Vector3(-12, 17, -78)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.05, -49), new THREE.Vector3(2.1, 0.5, -55), new THREE.Vector3(6.5, 4.2, -64), new THREE.Vector3(12, 17, -78)]),
  ], [])
  return (
    <group>
      {lines.map((line, i) => (
        <mesh key={i}>
          <tubeGeometry args={[line, 32, 0.035, 6, false]} />
          <meshBasicMaterial color={i === 0 ? '#77b8d2' : '#8c83cc'} transparent opacity={0.72} />
        </mesh>
      ))}
        <mesh position={[0, 1.25, -50]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshBasicMaterial color="#f0c47f" />
      </mesh>
    </group>
  )
}

function HospitalMonitor({ position }) {
  const screen = useRef()
  const pulse = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0, 0.048),
    new THREE.Vector3(-0.075, 0, 0.048),
    new THREE.Vector3(-0.04, 0.07, 0.048),
    new THREE.Vector3(0, -0.06, 0.048),
    new THREE.Vector3(0.045, 0.1, 0.048),
    new THREE.Vector3(0.08, 0, 0.048),
    new THREE.Vector3(0.14, 0, 0.048),
  ]), [])
  useFrame((state) => {
    if (screen.current) screen.current.material.emissiveIntensity = 0.25 + (Math.sin(state.clock.elapsedTime * 4) + 1) * 0.14
  })
  return (
    <group position={position}>
      <mesh position={[0, 0, -0.025]}>
        <boxGeometry args={[0.38, 0.3, 0.07]} />
        <meshStandardMaterial color="#35424a" roughness={0.6} />
      </mesh>
      <mesh ref={screen} position={[0, 0, 0.015]}>
        <planeGeometry args={[0.31, 0.22]} />
        <meshStandardMaterial color="#28413d" emissive="#55c99f" emissiveIntensity={0.35} />
      </mesh>
      <mesh>
        <tubeGeometry args={[pulse, 28, 0.009, 5, false]} />
        <meshBasicMaterial color="#a9f3c6" />
      </mesh>
    </group>
  )
}

function Hospital({ progress }) {
  const leftDoor = useRef()
  const rightDoor = useRef()
  const lights = useRef()
  useFrame((_, delta) => {
    // The clinic reveals its entrance as the care chapter arrives, then closes
    // as the camera leaves for the response systems chapter.
    const open = THREE.MathUtils.smoothstep(progress, 0.72, 0.98)
      * (1 - THREE.MathUtils.smoothstep(progress, 1.72, 2.02))
    if (leftDoor.current) leftDoor.current.position.x = THREE.MathUtils.damp(leftDoor.current.position.x, -0.48 - open * 0.46, 4, delta)
    if (rightDoor.current) rightDoor.current.position.x = THREE.MathUtils.damp(rightDoor.current.position.x, 0.48 + open * 0.46, 4, delta)
    if (lights.current) lights.current.intensity = 1.1 + open * 1.4
  })
  return (
    <group position={[-3.4, -0.78, -6.7]}>
      {/* A small, legible clinic landmark with a recessed, animated entrance. */}
      {/* Side wings and rear wall leave the front open, so the ward reads when its doors part. */}
      <mesh position={[-1.35, 1.42, 0]} castShadow>
        <boxGeometry args={[1.1, 2.85, 1.55]} />
        <meshStandardMaterial color="#d8d8cb" roughness={0.78} />
      </mesh>
      <mesh position={[1.35, 1.42, 0]} castShadow>
        <boxGeometry args={[1.1, 2.85, 1.55]} />
        <meshStandardMaterial color="#d8d8cb" roughness={0.78} />
      </mesh>
      <mesh position={[0, 2.75, 0]} castShadow>
        <boxGeometry args={[1.75, 0.62, 1.55]} />
        <meshStandardMaterial color="#d8d8cb" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.42, -0.72]}>
        <boxGeometry args={[1.75, 2.85, 0.1]} />
        <meshStandardMaterial color="#a8b6b4" roughness={0.84} />
      </mesh>
      <mesh position={[0, 3.02, 0]} castShadow>
        <boxGeometry args={[4.05, 0.22, 1.72]} />
        <meshStandardMaterial color="#e3b372" roughness={0.58} />
      </mesh>
      <mesh position={[0, 2.9, 0.79]}>
        <boxGeometry args={[0.26, 0.26, 0.035]} />
        <meshBasicMaterial color="#c95f61" />
      </mesh>
      <mesh position={[0, 2.9, 0.82]}>
        <boxGeometry args={[0.08, 0.34, 0.04]} />
        <meshBasicMaterial color="#fff0d8" />
      </mesh>
      <mesh position={[0, 2.9, 0.82]}>
        <boxGeometry args={[0.34, 0.08, 0.04]} />
        <meshBasicMaterial color="#fff0d8" />
      </mesh>
      {[-1.25, 1.25].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.75, 0.795]}>
            <boxGeometry args={[0.72, 0.8, 0.04]} />
            <meshBasicMaterial color="#74a8b0" />
          </mesh>
          <mesh position={[x, 0.42, 0.82]}>
            <boxGeometry args={[0.72, 0.14, 0.32]} />
            <meshStandardMaterial color="#9fa99e" />
          </mesh>
        </group>
      ))}
      {/* Two beds and monitor screens are visible down the short ward. */}
      {[-0.42, 0.42].map((x, i) => (
        <group key={x} position={[x, 0, -0.06 - i * 0.25]}>
          <mesh position={[0, 0.4, -0.1]}>
            <boxGeometry args={[0.62, 0.16, 1.08]} />
            <meshStandardMaterial color="#f0eee6" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.53, -0.48]}>
            <boxGeometry args={[0.48, 0.12, 0.25]} />
            <meshStandardMaterial color="#fff8e8" roughness={0.9} />
          </mesh>
          {i === 0 && <group position={[0, 0.57, 0.12]}>
            <mesh position={[0, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <capsuleGeometry args={[0.15, 0.53, 5, 10]} />
              <meshStandardMaterial color="#8ab7c1" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.17, -0.43]}>
              <sphereGeometry args={[0.15, 16, 14]} />
              <meshStandardMaterial color="#bd896e" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.245, -0.46]}>
              <sphereGeometry args={[0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
              <meshStandardMaterial color="#342932" roughness={1} />
            </mesh>
          </group>}
          {[-0.23, 0.23].map((leg) => (
            <mesh key={leg} position={[leg, 0.19, -0.1]}>
              <boxGeometry args={[0.055, 0.38, 0.07]} />
              <meshStandardMaterial color="#718084" metalness={0.42} roughness={0.55} />
            </mesh>
          ))}
          <HospitalMonitor position={[0, 1.25, -0.7]} />
        </group>
      ))}
      <group ref={leftDoor} position={[-0.48, 0.95, 0.86]}>
        <mesh>
          <boxGeometry args={[0.47, 1.72, 0.08]} />
          <meshStandardMaterial color="#91cbd0" emissive="#42767c" emissiveIntensity={0.18} metalness={0.2} />
        </mesh>
      </group>
      <group ref={rightDoor} position={[0.48, 0.95, 0.86]}>
        <mesh>
          <boxGeometry args={[0.47, 1.72, 0.08]} />
          <meshStandardMaterial color="#91cbd0" emissive="#42767c" emissiveIntensity={0.18} metalness={0.2} />
        </mesh>
      </group>
      <mesh position={[0, -0.02, 1.0]}>
        <boxGeometry args={[1.72, 0.18, 0.72]} />
        <meshStandardMaterial color="#929d9a" />
      </mesh>
      <pointLight ref={lights} position={[0, 2.15, 1.25]} color="#e9ba7a" intensity={1.1} distance={7} />
    </group>
  )
}

function Rocket({ progress }) {
  const rocket = useRef()
  const flame = useRef()
  const normalized = THREE.MathUtils.smoothstep(progress, 6.72, 7.8)
  useFrame((_, delta) => {
    if (!rocket.current) return
    const targetY = 1.2 + normalized * 14
    rocket.current.position.y = THREE.MathUtils.damp(rocket.current.position.y, targetY, 2.8, delta)
    const staging = THREE.MathUtils.smoothstep(progress, 6.72, 7.0)
    // Stage beside the horizon text, then arc diagonally up and right at launch.
    rocket.current.position.x = -3.2 * staging + Math.pow(normalized, 1.15) * 7.2
    rocket.current.rotation.z = -normalized * 0.2
    if (flame.current) flame.current.scale.y = 0.75 + Math.random() * 0.65
  })
  return (
    <group ref={rocket} position={[0, 1.2, -58]}>
      <mesh>
        <cylinderGeometry args={[0.34, 0.43, 2.4, 12]} />
        <meshStandardMaterial color="#d8d7d0" metalness={0.58} roughness={0.34} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <coneGeometry args={[0.34, 0.82, 12]} />
        <meshStandardMaterial color="#e9a76a" metalness={0.28} roughness={0.42} />
      </mesh>
      <mesh position={[0, -0.08, 0.44]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial color="#83c5d5" />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.46, -0.75, 0]} rotation={[0, 0, side * -0.16]}>
          <coneGeometry args={[0.24, 0.84, 4]} />
          <meshStandardMaterial color="#65769a" metalness={0.5} roughness={0.38} />
        </mesh>
      ))}
      <mesh ref={flame} position={[0, -1.46, 0]}>
        <coneGeometry args={[0.2, 0.8, 10]} />
        <meshBasicMaterial color="#f5aa62" />
      </mesh>
      <pointLight position={[0, -1.2, 0]} color="#ffae66" intensity={2.2} distance={4} />
    </group>
  )
}

function KawiEnergyLandscape() {
  return (
    <group position={[2.2, -0.9, -29.5]}>
      {/* A small sand-battery landscape frames the short Kawi website project. */}
      <mesh position={[0, -0.28, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[7.5, 64]} />
        <meshStandardMaterial color="#765c49" roughness={0.95} />
      </mesh>
      {[-1.8, 0, 1.8].map((x, i) => (
        <group key={x} position={[x, 0, -0.6 - Math.abs(i - 1) * 0.25]}>
          <mesh position={[0, 0.75 + (i === 1 ? 0.35 : 0), 0]} castShadow>
            <cylinderGeometry args={[0.48, 0.6, 1.65 + (i === 1 ? 0.7 : 0), 16]} />
            <meshStandardMaterial color={i === 1 ? '#c98a56' : '#a16e4e'} metalness={0.28} roughness={0.58} />
          </mesh>
          <mesh position={[0, 1.62 + (i === 1 ? 0.35 : 0), 0]}>
            <torusGeometry args={[0.54, 0.055, 8, 32]} />
            <meshStandardMaterial color="#f2c17d" emissive="#a86737" emissiveIntensity={0.32} />
          </mesh>
        </group>
      ))}
      {/* Interface panels float like a readable digital layer within the scene. */}
      <group position={[0.15, 2.35, 1.4]} rotation={[0, -0.12, 0]}>
        <mesh>
          <boxGeometry args={[3.2, 2.35, 0.12]} />
          <meshStandardMaterial color="#172336" emissive="#173546" emissiveIntensity={0.25} metalness={0.35} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.068]}>
          <planeGeometry args={[2.94, 2.1]} />
          <meshBasicMaterial color="#c2d1cd" />
        </mesh>
        <mesh position={[0, 0.82, 0.078]}>
          <planeGeometry args={[2.94, 0.46]} />
          <meshBasicMaterial color="#254451" />
        </mesh>
        <mesh position={[-0.78, 0.82, 0.09]}>
          <planeGeometry args={[0.92, 0.12]} />
          <meshBasicMaterial color="#efbd78" />
        </mesh>
        <mesh position={[-0.68, 0.16, 0.09]}>
          <planeGeometry args={[1.18, 0.76]} />
          <meshBasicMaterial color="#cf9a62" />
        </mesh>
        {[-0.53, -0.28, -0.03].map((y, i) => (
          <mesh key={y} position={[0.67, y, 0.09]}>
            <planeGeometry args={[0.92 - i * 0.12, 0.07]} />
            <meshBasicMaterial color={i === 0 ? '#497b78' : '#61777a'} />
          </mesh>
        ))}
      </group>
      <pointLight position={[0, 3.5, 2]} color="#efb874" intensity={5} distance={12} />
    </group>
  )
}

function Palm({ position, lean = 0 }) {
  const tree = useRef()
  useFrame((state) => {
    if (tree.current) tree.current.rotation.z = lean + Math.sin(state.clock.elapsedTime * 0.55 + position[0]) * 0.035
  })
  return (
    <group ref={tree} position={position} rotation={[0, 0, lean]}>
      <mesh position={[0, 1.3, 0]} rotation={[0, 0, -0.08]} castShadow>
        <cylinderGeometry args={[0.13, 0.2, 2.6, 8]} />
        <meshStandardMaterial color="#79634f" roughness={0.92} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos(i * Math.PI * 0.4) * 0.72, 2.58 - Math.abs(Math.sin(i * Math.PI * 0.4)) * 0.22, Math.sin(i * Math.PI * 0.4) * 0.72]} rotation={[0.15, i * Math.PI * 0.4, -0.32]}>
          <coneGeometry args={[0.2, 1.55, 5]} />
          <meshStandardMaterial color="#538774" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function BeachUmbrella({ position, canopy }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.035, 0.045, 1.8, 8]} />
        <meshStandardMaterial color="#80684f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.8, 0]}>
        <coneGeometry args={[0.92, 0.52, 12]} />
        <meshStandardMaterial color={canopy} roughness={0.76} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.2, 0.48]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[0.75, 0.08, 1.4]} />
        <meshStandardMaterial color="#e5d6b6" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.43, -0.05]} rotation={[-0.2, 0, 0]}>
        <boxGeometry args={[0.72, 0.08, 0.58]} />
        <meshStandardMaterial color="#e5d6b6" roughness={0.85} />
      </mesh>
    </group>
  )
}

function BeachScene({ progress }) {
  const coast = useRef()
  const waves = useRef()
  const beach = useRef()
  const lastFade = useRef(-1)
  useFrame((_, delta) => {
    if (!coast.current) return
    const reveal = THREE.MathUtils.smoothstep(progress, 5.46, 5.96)
    const scale = 0.08 + reveal * 0.92
    coast.current.scale.setScalar(THREE.MathUtils.damp(coast.current.scale.x, scale, 2.2, delta))
    coast.current.position.y = THREE.MathUtils.damp(coast.current.position.y, -1.18 + reveal * 0.12, 2.2, delta)
    if (waves.current) waves.current.position.z = -7.8 + Math.sin(_.clock.elapsedTime * 0.32) * 0.24
    const opacity = 1 - THREE.MathUtils.smoothstep(progress, 6.76, 7.02)
    if (beach.current && Math.abs(opacity - lastFade.current) > 0.01) {
      lastFade.current = opacity
      beach.current.traverse((object) => {
        if (!object.isMesh) return
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => {
          material.transparent = true
          material.depthWrite = opacity > 0.99
          material.opacity = opacity
        })
      })
    }
  })
  return (
    <group ref={beach}>
    <group ref={coast} position={[0, -1.18, -52]} scale={0.08}>
      <mesh position={[0, -0.1, 1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[42, 30]} />
        <meshStandardMaterial color="#c99d70" roughness={0.98} />
      </mesh>
      <mesh position={[0, -0.03, -8.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[44, 42]} />
        <meshStandardMaterial color="#256b7c" roughness={0.34} metalness={0.12} />
      </mesh>
      <group ref={waves} position={[0, 0.045, -7.8]}>
        {[-1.8, -5.6, -9.4, -13.2].map((z, i) => {
          const points = [-19, -12, -5, 2, 9, 16, 21].map((x, pointIndex) => new THREE.Vector3(
            x, Math.sin(pointIndex * 0.8 + i * 0.55) * 0.06, z + Math.sin(pointIndex * 0.7 + i) * 0.28,
          ))
          const curve = new THREE.CatmullRomCurve3(points)
          return <mesh key={z}>
            <tubeGeometry args={[curve, 42, 0.035, 6, false]} />
            <meshBasicMaterial color={i % 2 ? '#9de0d2' : '#64b9c2'} transparent opacity={0.48} />
          </mesh>
        })}
      </group>
      <Palm position={[-8, -0.06, -0.8]} lean={-0.12} />
      <Palm position={[8.5, -0.06, 0.8]} lean={0.1} />
      <BeachUmbrella position={[-4.9, -0.04, 1.2]} canopy="#e5a975" />
      <BeachUmbrella position={[4.7, -0.04, -0.1]} canopy="#75bdb3" />
      {/* A low reef breaks the rocket silhouette until its later launch. */}
      <group position={[-0.05, 0.25, -5.5]}>
        {[
          [-0.7, 0.45, 0, 1.05], [0.35, 0.62, -0.35, 1.2], [1.18, 0.36, 0.1, 0.84],
          [-1.35, 0.28, 0.35, 0.72], [0, 0.95, -0.1, 0.68],
        ].map(([x, y, z, size], i) => (
          <mesh key={i} position={[x, y, z]} scale={[size * 1.25, size, size]} castShadow>
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={i % 2 ? '#537d7b' : '#4c706f'} roughness={0.96} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 5.1, -15]}>
        <sphereGeometry args={[1.65, 24, 24]} />
        <meshBasicMaterial color="#f5c78b" />
      </mesh>
      {/* TripNest destination route: glowing waypoints hover above the shoreline. */}
      <mesh position={[0.2, 2.1, -3.6]}>
        <tubeGeometry args={[new THREE.CatmullRomCurve3([new THREE.Vector3(-3, 0, 0), new THREE.Vector3(-1.4, 1.1, -0.3), new THREE.Vector3(0.3, 1.4, 0.2), new THREE.Vector3(2.6, 0.2, 0)]), 32, 0.035, 6, false]} />
        <meshBasicMaterial color="#a8ded4" transparent opacity={0.82} />
      </mesh>
      {[-3, 0.3, 2.8].map((x, i) => (
        <mesh key={x} position={[x, i === 1 ? 3.5 : 1.9, -3.5]}>
          <sphereGeometry args={[0.13, 16, 16]} />
          <meshBasicMaterial color={i === 1 ? '#f6d099' : '#9de1d6'} />
        </mesh>
      ))}
      <pointLight position={[0, 5, -4]} color="#65c4c1" intensity={8} distance={20} />
      <pointLight position={[-5, 4, 4]} color="#f1b579" intensity={5} distance={18} />
    </group>
    </group>
  )
}

function SceneAtmosphere({ progress }) {
  const { scene } = useThree()
  const coastalMix = useRef(0)
  const citySky = useMemo(() => new THREE.Color('#101628'), [])
  const coastSky = useMemo(() => new THREE.Color('#79a9ae'), [])
  const spaceSky = useMemo(() => new THREE.Color('#080b18'), [])
  useFrame((_, delta) => {
    const target = THREE.MathUtils.smoothstep(progress, 5.52, 6.0)
    coastalMix.current = THREE.MathUtils.damp(coastalMix.current, target, 2.4, delta)
    const mix = coastalMix.current
    const spaceMix = THREE.MathUtils.smoothstep(progress, 7.48, 8.0)
    scene.background?.copy(citySky).lerp(coastSky, mix).lerp(spaceSky, spaceMix)
    if (scene.fog) {
      scene.fog.color.copy(citySky).lerp(coastSky, mix).lerp(spaceSky, spaceMix)
      scene.fog.near = THREE.MathUtils.lerp(THREE.MathUtils.lerp(18, 24, mix), 40, spaceMix)
      scene.fog.far = THREE.MathUtils.lerp(THREE.MathUtils.lerp(78, 110, mix), 260, spaceMix)
    }
  })
  return null
}

function AirplaneScene({ progress }) {
  const plane = useRef()
  const airport = useRef()
  const lastOpacity = useRef(-1)
  const runwayLights = Array.from({ length: 18 }, (_, i) => i)
  useFrame((state) => {
    const opacity = 1 - THREE.MathUtils.smoothstep(progress, 5.72, 6.0)
    if (airport.current && Math.abs(opacity - lastOpacity.current) > 0.01) {
      lastOpacity.current = opacity
      airport.current.traverse((object) => {
        if (!object.isMesh) return
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => {
          material.transparent = true
          material.depthWrite = opacity > 0.99
          material.opacity = opacity
        })
      })
    }
    if (!plane.current) return
    const lift = THREE.MathUtils.smoothstep(progress, 5.02, 5.94)
    plane.current.position.set(0, -0.62 + lift * 5.4, -42 - lift * 9.5)
    plane.current.rotation.x = -lift * 0.34
    plane.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.012
  })
  return (
    <group ref={airport}>
      <group position={[0, -1.15, -45]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9, 30]} />
          <meshStandardMaterial color="#323746" roughness={0.92} />
        </mesh>
        {runwayLights.map((i) => (
          <mesh key={i} position={[i % 2 === 0 ? -4.15 : 4.15, 0.08, -13 + Math.floor(i / 2) * 3.1]}>
            <sphereGeometry args={[0.075, 8, 8]} />
            <meshBasicMaterial color="#f0bf79" />
          </mesh>
        ))}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((z) => (
          <mesh key={z} position={[0, 0.03, z]}>
            <boxGeometry args={[0.13, 0.025, 0.72]} />
            <meshBasicMaterial color="#ebe8d9" />
          </mesh>
        ))}
      </group>
      <group ref={plane} position={[0, -0.62, -42]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.43, 4.8, 16]} />
          <meshStandardMaterial color="#d9e0dc" metalness={0.58} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, -2.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.36, 0.62, 16]} />
          <meshStandardMaterial color="#f0c17d" metalness={0.3} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0, 0.1]}>
          <boxGeometry args={[5.5, 0.12, 1.05]} />
          <meshStandardMaterial color="#c6d1d1" metalness={0.48} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.1, 1.8]}>
          <boxGeometry args={[2.1, 0.1, 0.58]} />
          <meshStandardMaterial color="#bcc9c8" metalness={0.45} roughness={0.33} />
        </mesh>
        {[-1.35, -0.85, -0.35, 0.15, 0.65, 1.15].map((z) => (
          <mesh key={z} position={[0.365, 0, z]} rotation={[0, 0, Math.PI / 2]}>
            <sphereGeometry args={[0.07, 10, 10]} />
            <meshBasicMaterial color="#85d1d6" />
          </mesh>
        ))}
        {[-1, 1].map((side) => <mesh key={side} position={[side * 0.35, -0.37, 0.2]} rotation={[0, 0, side * 0.1]}>
          <boxGeometry args={[0.12, 0.6, 0.6]} />
          <meshStandardMaterial color="#828d91" metalness={0.5} />
        </mesh>)}
        <pointLight position={[0, -0.1, -3.3]} color="#f7b65c" intensity={4} distance={9} />
      </group>
    </group>
  )
}

function LaunchField() {
  return (
    <group position={[0, -1.28, -69]}>
      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 32]} />
        <meshStandardMaterial color="#35484a" roughness={0.98} />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.3, 48]} />
        <meshStandardMaterial color="#576466" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.4, 4.56, 48]} />
        <meshBasicMaterial color="#dfa86b" transparent opacity={0.62} />
      </mesh>
      {[-1, 1].map((x) => <mesh key={x} position={[x * 7, 0.15, 2]}>
        <boxGeometry args={[0.22, 0.3, 0.22]} />
        <meshStandardMaterial color="#a98059" emissive="#a86340" emissiveIntensity={0.26} />
      </mesh>)}
      <pointLight position={[0, 3, 1]} color="#dfa86b" intensity={4} distance={15} />
    </group>
  )
}

function Moon({ progress }) {
  const moon = useRef()
  useFrame((_, delta) => {
    if (!moon.current) return
    const reveal = THREE.MathUtils.smoothstep(progress, 7.72, 8.0)
    const scale = THREE.MathUtils.damp(moon.current.scale.x, reveal, 2.5, delta)
    moon.current.scale.setScalar(scale)
  })
  return (
    <group ref={moon} position={[8, 10, -77]} scale={0}>
      <mesh>
        <sphereGeometry args={[3.5, 32, 32]} />
        <meshStandardMaterial color="#55658a" emissive="#212a4b" emissiveIntensity={0.46} roughness={0.93} />
      </mesh>
      <mesh rotation={[0.25, 0, -0.2]}>
        <torusGeometry args={[5.4, 0.035, 6, 120]} />
        <meshBasicMaterial color="#9ca4d2" transparent opacity={0.34} />
      </mesh>
    </group>
  )
}

function WorldLandmarks({ progress }) {
  const markers = [
    { position: [-3.4, -0.78, -6.7], color: '#e5b76d', type: 'care' },
    { position: [2.3, -0.78, -17], color: '#6eb5cf', type: 'response' },
    { position: [-2.1, -0.78, -16], color: '#85bcc7', type: 'learning' },
    { position: [2.3, -0.78, -25], color: '#dfa86b', type: 'energy' },
    { position: [-2, -0.78, -34], color: '#dfa86b', type: 'opportunity' },
    { position: [2, -0.78, -43], color: '#a993df', type: 'transit' },
  ]
  return (
    <group>
      {markers.map((marker) => <DistrictBeacon key={marker.type} {...marker} scale={0.82} />)}
      <Hospital progress={progress} />
      <Ambulance progress={progress} />
      <LearningClassroom progress={progress} />
      <KawiEnergyLandscape />
      <AirplaneScene progress={progress} />
      <BeachScene progress={progress} />
      <LaunchField />
      <Rocket progress={progress} />
      <Moon progress={progress} />
    </group>
  )
}

export default function JourneyWorld({ progress, reducedMotion, lookRef }) {
  return (
    <>
      <color attach="background" args={['#101628']} />
      <fog attach="fog" args={['#101628', 18, 78]} />
      <ambientLight intensity={0.72} color="#b1b4c3" />
      <hemisphereLight args={['#a7b1c8', '#1b1720', 0.78]} />
      <directionalLight position={[-6, 9, 4]} intensity={2.1} color="#f2cf9c" />
      <pointLight position={[-5, 7, -21]} intensity={12} distance={27} color="#e4a866" />
      <pointLight position={[0, 5, -19]} intensity={10} distance={27} color="#4e9fae" />
      <pointLight position={[3, 4, -39]} intensity={11} distance={28} color="#9b6dba" />
      <SceneAtmosphere progress={progress} />
      <Stars progress={progress} />
      <City progress={progress} />
      <WorldLandmarks progress={progress} />
      <CameraRail progress={progress} reducedMotion={reducedMotion} lookRef={lookRef} />
    </>
  )
}
