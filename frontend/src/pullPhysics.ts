export type Motion = { pull: number; velocity: number; reached: boolean }

// Pull is a percentage of available thread. Velocity is percentage per second.
const drag = 12
export const clampPull = (pull: number) => Math.min(100, Math.max(0, pull))

export function releaseVelocity(pull: number, velocity: number, idleMs: number) {
  const speed = idleMs > 100 ? 0 : Math.max(-300, Math.min(300, velocity))
  // Even a slow pull releases a little tension at the junction.
  return pull === 100 ? Math.min(-55, -Math.max(0, speed) * .28) : speed
}

export function advancePull(motion: Motion, seconds: number): Motion {
  // Integrate exponential drag, making coast distance independent of refresh rate.
  const decay = Math.exp(-drag * seconds)
  let velocity = motion.velocity * decay
  let pull = motion.pull + motion.velocity * (1 - decay) / drag
  let reached = motion.reached

  if (pull >= 100 && motion.velocity > 0) {
    pull = 100
    velocity = -Math.max(55, velocity * .28)
    reached = true
  } else if (pull <= 0) {
    pull = 0
    velocity = 0
  }

  return { pull: clampPull(pull), velocity: Math.abs(velocity) < .6 ? 0 : velocity,
    reached: reached && pull >= 65 }
}
