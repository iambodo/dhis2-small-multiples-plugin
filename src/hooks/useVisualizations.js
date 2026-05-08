import { useDataQuery } from '@dhis2/app-runtime'
import { resolveRelativePeriodCount } from '../utils/periodUtils'

const query = {
    visualizations: {
        resource: 'visualizations',
        params: {
            fields: 'id,displayName,type,columns[dimension,items[id,displayName]],rows[dimension,items[id,displayName]],filters[dimension,items[id,displayName]]',
            paging: false,
        },
    },
}

function countPeriodItems(dimArray) {
    const periodDim = dimArray?.find(d => d.dimension === 'pe')
    if (!periodDim?.items?.length) return 0
    return periodDim.items.reduce(
        (sum, item) => sum + resolveRelativePeriodCount(item.id),
        0
    )
}

/**
 * Filter:
 *   type === 'LINE'
 *   3 <= period count on x-axis (columns+rows) <= 12
 *   AND has multiple series — i.e. (dx items >= 2) OR (ou items >= 2) anywhere in the viz
 */
export function useVisualizations() {
    const { data, loading, error } = useDataQuery(query)

    let visualizations = []

    if (data?.visualizations?.visualizations) {
        const all = data.visualizations.visualizations

        visualizations = all.filter(viz => {
            if (viz.type !== 'LINE') return false

            const seriesDims = [
                ...(viz.columns || []),
                ...(viz.rows || []),
            ]
            const allDims = [
                ...seriesDims,
                ...(viz.filters || []),
            ]

            const periodCount = countPeriodItems(seriesDims)
            if (periodCount < 3 || periodCount > 12) return false

            const dxDim = allDims.find(d => d.dimension === 'dx')
            const ouDim = allDims.find(d => d.dimension === 'ou')

            const dxCount = dxDim?.items?.length ?? 0
            const ouCount = ouDim?.items?.length ?? 0

            // Need multiple series — either multiple data items or multiple org units
            if (dxCount < 2 && ouCount < 2) return false

            return true
        })
    }

    return { visualizations, loading, error }
}
