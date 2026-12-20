import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

export function useFetch(path) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    api
      .get(path, controller.signal)
      .then((result) => {
        setData(result)
        setError(null)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })

    return () => controller.abort()
  }, [path, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return { data, error, setData, reload }
}
