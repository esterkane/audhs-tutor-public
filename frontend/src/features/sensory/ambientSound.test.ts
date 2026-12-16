import { describe, expect, it } from 'vitest'
import { ambientSound, birdLoop } from './ambientSound'

const RATE = 16_000

describe('ambient sound', () => {
  it('reads the stored choice and keeps older values as brown noise', () => {
    expect(['off', 'birds', 'brown_noise', 'brown'].map(ambientSound)).toEqual([null, 'birds', 'brown_noise', 'brown_noise'])
  })

  it('makes a soft, repeatable bird loop with quiet gaps and no click at the seam', () => {
    const [left, right] = birdLoop(RATE)
    expect(left).toHaveLength(RATE * 48)
    expect(birdLoop(RATE)[0]).toEqual(left)
    const peak = (from: number, to: number) => {
      let top = 0
      for (let i = from; i < to; i++) top = Math.max(top, Math.abs(left[i]), Math.abs(right[i]))
      return top
    }
    expect(peak(0, left.length)).toBeCloseTo(0.45, 5)
    const slices = Array.from({ length: 480 }, (_, i) => peak((i * RATE) / 10, ((i + 1) * RATE) / 10))
    const quiet = slices.filter((top) => top < 0.01).length / slices.length
    expect(quiet).toBeGreaterThan(0.35)
    expect(quiet).toBeLessThan(0.85)
    expect(Math.abs(left[0] - left[left.length - 1])).toBeLessThan(0.02)
    expect(slices.slice(0, 120).some((top) => top > 0.05)).toBe(true) // heard soon after Play
  })
})
