import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advancePull, releaseVelocity } from './src/pullPhysics.ts'

const simulate = (pull, velocity, hz = 60) => {
  let motion = { pull, velocity, reached: false }
  const frames = []
  for (let i = 0; i < hz * 2; i++) {
    motion = advancePull(motion, 1 / hz)
    frames.push(motion)
  }
  return frames
}
test('a flick coasts briefly then stops, at different refresh rates', () => {
  const sixty = simulate(30, 240)
  const oneTwenty = simulate(30, 240, 120)
  assert(sixty[0].pull > 30)
  assert(sixty.at(-1).pull > 49 && sixty.at(-1).pull < 51)
  assert.equal(sixty.at(-1).velocity, 0)
  assert(Math.abs(sixty.at(-1).pull - oneTwenty.at(-1).pull) < .1)
})
test('full tension stops the forward motion, recoils and reveals branches', () => {
  const frames = simulate(95, 240)
  const hit = frames.findIndex(frame => frame.reached)
  assert(hit >= 0)
  assert.equal(frames[hit].pull, 100)
  assert(frames[hit].velocity < 0)
  assert(frames.every(frame => frame.pull <= 100 && frame.pull >= 0))
  assert(frames.at(-1).pull < 100 && frames.at(-1).pull > 92)
  assert(frames.at(-1).reached)
  assert.equal(frames.at(-1).velocity, 0)
})
test('pulling back releases branches and cannot pass the beginning', () => {
  assert.equal(advancePull({ pull: 66, velocity: -100, reached: true }, .05).reached, false)
  const end = simulate(2, -300).at(-1)
  assert.equal(end.pull, 0)
  assert.equal(end.velocity, 0)
})
test('releasing while stationary does not coast, except for tension recoil', () => {
  assert.equal(releaseVelocity(50, 200, 150), 0)
  assert(releaseVelocity(100, 0, 150) < 0)
  assert.equal(releaseVelocity(50, 1000, 0), 300)
})
