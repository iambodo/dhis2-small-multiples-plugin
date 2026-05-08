import { useEffect, useState } from 'react'
import { useDataEngine } from '@dhis2/app-runtime'
import { formatPeriodId } from '../utils/periodUtils'

const VIZ_FIELDS = [
    'id',
    'displayName',
    'rangeAxisMinValue',
    'rangeAxisMaxValue',
    'columns[dimension,items[id,displayName]]',
    'rows[dimension,items[id,displayName]]',
    'filters[dimension,items[id,displayName]]',
].join(',')

const EMPTY = {
    periods: [],
    series: [],
    title: '',
    subtitle: '',
    facetableDimensions: [],
    loading: false,
    error: null,
}

/**
 * Inspect viz config and decide which dimensions are "facetable":
 *  - any dimension (other than pe) with >= 2 items
 * Returns array of { dimension, items: [{id, displayName}], label }
 */
function findFacetableDimensions(visualization) {
    const all = [
        ...(visualization.columns || []),
        ...(visualization.rows || []),
        ...(visualization.filters || []),
    ]
    return all
        .filter(d => d.dimension !== 'pe' && (d.items?.length ?? 0) >= 2)
        .map(d => ({
            dimension: d.dimension,
            items: d.items || [],
            label: dimensionLabel(d.dimension),
        }))
}

function dimensionLabel(dim) {
    if (dim === 'dx') return 'Data'
    if (dim === 'ou') return 'Organisation unit'
    return dim
}

/**
 * Fetch analytics for a multi-series LINE visualization.
 * Returns periods (resolved), series (one per item of the series dimension),
 * and facetableDimensions for the EditPanel "facet by" dropdown.
 */
export function useAnalyticsData(vizId) {
    const engine = useDataEngine()
    const [result, setResult] = useState(EMPTY)

    useEffect(() => {
        if (!vizId) {
            setResult(EMPTY)
            return
        }

        let cancelled = false
        setResult(r => ({ ...r, loading: true, error: null }))

        engine.query({
            visualization: {
                resource: `visualizations/${vizId}`,
                params: { fields: VIZ_FIELDS },
            },
        })
        .then(({ visualization }) => {
            if (cancelled) return

            const allDims = [
                ...(visualization.columns || []),
                ...(visualization.rows || []),
                ...(visualization.filters || []),
            ]
            const seriesDims = [
                ...(visualization.columns || []),
                ...(visualization.rows || []),
            ]

            const peDim = seriesDims.find(d => d.dimension === 'pe')
            const dxDim = allDims.find(d => d.dimension === 'dx')
            const ouDim = allDims.find(d => d.dimension === 'ou')

            if (!peDim) {
                setResult({ ...EMPTY, error: new Error('Visualization missing period dimension') })
                return
            }

            const periodIds = peDim.items?.map(i => i.id) || []
            const dxItems = dxDim?.items || []
            const ouItems = ouDim?.items || []

            const facetable = findFacetableDimensions(visualization)

            // Build analytics URL: include dx + pe + ou as full dimensions
            // (so we get values for every series). Periods first as dimension.
            const dimParts = []
            if (dxItems.length > 0) {
                dimParts.push(`dimension=dx:${dxItems.map(i => i.id).join(';')}`)
            }
            dimParts.push(`dimension=pe:${periodIds.join(';')}`)
            if (ouItems.length > 0) {
                dimParts.push(`dimension=ou:${ouItems.map(i => i.id).join(';')}`)
            }
            const url = `analytics?${dimParts.join('&')}&skipMeta=false`

            return engine.query({
                analytics: { resource: url },
            }).then(({ analytics }) => {
                if (cancelled) return

                const headers = analytics.headers || []
                const rows = analytics.rows || []
                const metaData = analytics.metaData || {}

                const peIdx = headers.findIndex(h => h.name === 'pe')
                const dxIdx = headers.findIndex(h => h.name === 'dx')
                const ouIdx = headers.findIndex(h => h.name === 'ou')
                const valIdx = headers.findIndex(h => h.name === 'value')

                if (peIdx === -1 || valIdx === -1) {
                    setResult({ ...EMPTY, error: new Error('Unexpected analytics response shape') })
                    return
                }

                const resolvedPeriodIds = metaData.dimensions?.pe?.length
                    ? metaData.dimensions.pe
                    : periodIds

                const periods = resolvedPeriodIds.map(id => ({
                    id,
                    label: formatPeriodId(id),
                }))

                // Decide series dimension: prefer multi-item over single-item.
                // dx > 1 series wins; else ou > 1; else single fallback.
                const seriesDimension =
                    dxItems.length >= 2 ? 'dx' :
                    ouItems.length >= 2 ? 'ou' :
                    'dx'

                const seriesItems =
                    seriesDimension === 'dx' ? dxItems : ouItems
                const seriesIdx =
                    seriesDimension === 'dx' ? dxIdx : ouIdx

                // Build value lookup keyed by [seriesId][periodId]
                const valueLookup = {}
                rows.forEach(row => {
                    const sid = seriesIdx >= 0 ? row[seriesIdx] : (seriesItems[0]?.id ?? '_')
                    const pid = row[peIdx]
                    const v = parseFloat(row[valIdx])
                    if (!valueLookup[sid]) valueLookup[sid] = {}
                    valueLookup[sid][pid] = isNaN(v) ? null : v
                })

                const series = seriesItems.map(item => ({
                    id: item.id,
                    name: metaData.items?.[item.id]?.name || item.displayName || item.id,
                    dimension: seriesDimension,
                    points: resolvedPeriodIds.map(pid => ({
                        period: pid,
                        value: valueLookup[item.id]?.[pid] ?? null,
                    })),
                }))

                // Subtitle: the non-series dimension's first item name
                let subtitle = ''
                if (seriesDimension === 'dx' && ouItems[0]) {
                    subtitle = metaData.items?.[ouItems[0].id]?.name || ouItems[0].displayName || ''
                } else if (seriesDimension === 'ou' && dxItems[0]) {
                    subtitle = metaData.items?.[dxItems[0].id]?.name || dxItems[0].displayName || ''
                }

                setResult({
                    periods,
                    series,
                    title: visualization.displayName || '',
                    subtitle,
                    facetableDimensions: facetable,
                    loading: false,
                    error: null,
                })
            })
        })
        .catch(err => {
            if (cancelled) return
            console.error('[useAnalyticsData] error:', err)
            setResult({ ...EMPTY, error: err })
        })

        return () => { cancelled = true }
    }, [vizId]) // eslint-disable-line react-hooks/exhaustive-deps

    return result
}
