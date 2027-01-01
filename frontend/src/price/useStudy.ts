import {useEffect, useRef, useState} from 'react'
import {InvalidEdit, loadStudy, type Controls, type Study} from './api.ts'

export function useStudy(initial: Study) {
  const [study, setStudy] = useState(initial)
  const [controls, setControls] = useState<Controls>({
    market: initial.observer!.market, prior: initial.prior, stockSignal: false, agentView: false,
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [invalid, setInvalid] = useState(false)
  const flight = useRef<AbortController | null>(null)
  useEffect(() => () => flight.current?.abort(), [])

  // Keep the controls responsive. Only the newest request can replace the last confirmed result.
  async function update(change: Partial<Controls>) {
    flight.current?.abort()
    const request = new AbortController()
    flight.current = request
    const next = {...controls, ...change}
    setControls(next)
    if ('forecast' in change) setInvalid(false)
    setPending(true)
    setError('')
    try {
      const result = await loadStudy(next, request.signal)
      if (request.signal.aborted) return
      setStudy(result)
      // Subsequent edits start from the server's estimates, never a replay of a stroke.
      setControls({...next, forecast: {units: result.forecast.units}})
    } catch (reason) {
      if (request.signal.aborted) return
      if (reason instanceof InvalidEdit) {
        setControls({...next, forecast: {units: study.forecast.units}})
        setInvalid(true)
      } else {
        setError('Update failed. Showing the last confirmed decision.')
      }
    } finally {
      if (!request.signal.aborted) setPending(false)
    }
  }

  const observer = controls.agentView ? null : study.observer
  return {study, controls, observer, pending, error, invalid, update}
}
