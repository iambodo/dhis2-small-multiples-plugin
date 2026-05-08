import { useState, useEffect, useRef, useCallback } from 'react'
import { useDataEngine } from '@dhis2/app-runtime'

const NAMESPACE = 'small-multiples'

export function usePluginConfig(itemKey) {
    const engine = useDataEngine()
    const dsKey = `config-${itemKey}`
    const keyExistsRef = useRef(false)
    const [config, setConfig] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let cancelled = false
        engine
            .query({ data: { resource: `dataStore/${NAMESPACE}/${dsKey}` } })
            .then(({ data }) => {
                if (cancelled) return
                keyExistsRef.current = true
                setConfig(data)
                setLoading(false)
            })
            .catch((err) => {
                if (cancelled) return
                const is404 =
                    err?.details?.httpStatusCode === 404 ||
                    err?.message?.includes('404')
                if (is404) {
                    keyExistsRef.current = false
                    setConfig(null)
                }
                setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const saveConfig = useCallback(
        async (newConfig) => {
            const mutation = keyExistsRef.current
                ? {
                      type: 'update',
                      resource: `dataStore/${NAMESPACE}/${dsKey}`,
                      data: newConfig,
                  }
                : {
                      type: 'create',
                      resource: `dataStore/${NAMESPACE}/${dsKey}`,
                      data: newConfig,
                  }
            await engine.mutate(mutation)
            keyExistsRef.current = true
        },
        [engine, dsKey] // eslint-disable-line react-hooks/exhaustive-deps
    )

    return { config, loading, saveConfig }
}
