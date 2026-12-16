import React from 'react'
import { Canvas } from '@react-three/fiber'
import JourneyWorld from './JourneyWorld.jsx'

export default function WorldCanvas({ progress, reducedMotion, lookRef }) {
  return (
    <Canvas
      camera={{ position: [0, 3, 14], fov: 54, near: 0.1, far: 180 }}
      dpr={[1, 1.35]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      fallback={<div className="world-fallback">The city is still here in the story below.</div>}
    >
      <JourneyWorld progress={progress} reducedMotion={reducedMotion} lookRef={lookRef} />
    </Canvas>
  )
}
