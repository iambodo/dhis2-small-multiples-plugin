import React, { useState, useEffect, useCallback } from 'react'
import PropTypes from 'prop-types'
import { EditPanel } from './components/EditPanel'
import { SmallMultiplesChart } from './components/SmallMultiplesChart'
import { useDatastoreNamespace } from './hooks/useDatastoreNamespace'
import { usePluginConfig } from './hooks/usePluginConfig'
import classes from './Plugin.module.css'

// Dev-mode fallback values — only used when the plugin is run standalone via `yarn start`
const DEFAULT_VIZ_ID = ''
const DEFAULT_ROWS = 2
const DEFAULT_COLS = 2
const DEFAULT_SCALE_MODE = 'fixed'
const DEFAULT_OTHER_LINES_MODE = 'greyed'

function Plugin({ dashboardItemId, dashboardMode }) {
    const noContext = dashboardMode == null
    const editMode = dashboardMode === 'edit' || noContext

    const [selectedVizId, setSelectedVizId] = useState(noContext ? DEFAULT_VIZ_ID : '')
    const [facetDimension, setFacetDimension] = useState('')
    const [rows, setRows] = useState(DEFAULT_ROWS)
    const [cols, setCols] = useState(DEFAULT_COLS)
    const [scaleMode, setScaleMode] = useState(DEFAULT_SCALE_MODE)
    const [otherLinesMode, setOtherLinesMode] = useState(DEFAULT_OTHER_LINES_MODE)
    const [facetableDimensions, setFacetableDimensions] = useState([])

    useDatastoreNamespace('small-multiples')

    const { config, loading: configLoading, saveConfig } = usePluginConfig(
        dashboardItemId ?? 'dev'
    )

    // Apply loaded config once
    useEffect(() => {
        if (configLoading || !config) return
        if (config.selectedVizId) setSelectedVizId(config.selectedVizId)
        if (config.facetDimension) setFacetDimension(config.facetDimension)
        if (config.rows != null) setRows(config.rows)
        if (config.cols != null) setCols(config.cols)
        if (config.scaleMode) setScaleMode(config.scaleMode)
        if (config.otherLinesMode) setOtherLinesMode(config.otherLinesMode)
    }, [configLoading]) // eslint-disable-line react-hooks/exhaustive-deps

    // Auto-set facetDimension to first available when viz loads, if not already set
    const handleFacetableDimensionsChange = useCallback((dims) => {
        setFacetableDimensions(dims)
        if (dims.length > 0 && !dims.some(d => d.dimension === facetDimension)) {
            const first = dims[0].dimension
            setFacetDimension(first)
            persistConfig({ facetDimension: first })
        }
    }, [facetDimension]) // eslint-disable-line react-hooks/exhaustive-deps

    function persistConfig(overrides) {
        const next = {
            selectedVizId,
            facetDimension,
            rows,
            cols,
            scaleMode,
            otherLinesMode,
            ...overrides,
        }
        // Don't persist in dev mode (no real dashboardItemId)
        if (!noContext) {
            saveConfig(next).catch(err => console.error('[saveConfig]', err))
        }
    }

    function handleVizChange(vizId) {
        setSelectedVizId(vizId)
        setFacetDimension('') // reset, will be re-set when dims load
        persistConfig({ selectedVizId: vizId, facetDimension: '' })
    }

    function handleFacetDimensionChange(d) {
        setFacetDimension(d)
        persistConfig({ facetDimension: d })
    }

    function handleRowsChange(n) {
        setRows(n)
        persistConfig({ rows: n })
    }

    function handleColsChange(n) {
        setCols(n)
        persistConfig({ cols: n })
    }

    function handleScaleModeChange(m) {
        setScaleMode(m)
        persistConfig({ scaleMode: m })
    }

    function handleOtherLinesModeChange(m) {
        setOtherLinesMode(m)
        persistConfig({ otherLinesMode: m })
    }

    return (
        <div className={classes.plugin}>
            {editMode && (
                <EditPanel
                    selectedVizId={selectedVizId}
                    facetDimension={facetDimension}
                    rows={rows}
                    cols={cols}
                    scaleMode={scaleMode}
                    otherLinesMode={otherLinesMode}
                    facetableDimensions={facetableDimensions}
                    onVizChange={handleVizChange}
                    onFacetDimensionChange={handleFacetDimensionChange}
                    onRowsChange={handleRowsChange}
                    onColsChange={handleColsChange}
                    onScaleModeChange={handleScaleModeChange}
                    onOtherLinesModeChange={handleOtherLinesModeChange}
                />
            )}
            <SmallMultiplesChart
                vizId={selectedVizId}
                rows={rows}
                cols={cols}
                scaleMode={scaleMode}
                otherLinesMode={otherLinesMode}
                onFacetableDimensionsChange={handleFacetableDimensionsChange}
            />
        </div>
    )
}

Plugin.propTypes = {
    dashboardItemId: PropTypes.string,
    dashboardMode: PropTypes.oneOf(['view', 'edit', 'print']),
}

export default Plugin
