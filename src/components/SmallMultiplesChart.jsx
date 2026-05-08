import React, { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { CircularLoader, NoticeBox } from '@dhis2/ui'
import { useAnalyticsData } from '../hooks/useAnalyticsData'
import { drawGrid } from '../utils/drawGrid'
import classes from './SmallMultiplesChart.module.css'

export function SmallMultiplesChart({
    vizId,
    rows,
    cols,
    scaleMode,
    otherLinesMode,
    onFacetableDimensionsChange,
}) {
    const svgRef = useRef(null)
    const tooltipRef = useRef(null)
    const containerRef = useRef(null)

    const { periods, series, title, facetableDimensions, loading, error } =
        useAnalyticsData(vizId)

    // Notify parent when facetable dimensions change (so EditPanel can populate Facet-by)
    useEffect(() => {
        if (onFacetableDimensionsChange) {
            onFacetableDimensionsChange(facetableDimensions)
        }
    }, [facetableDimensions]) // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!svgRef.current) return
        drawGrid(svgRef.current, {
            series,
            periods,
            rows,
            cols,
            scaleMode,
            otherLinesMode,
            title,
            tooltipEl: tooltipRef.current,
        })
    }, [series, periods, rows, cols, scaleMode, otherLinesMode, title])

    // Redraw on resize
    useEffect(() => {
        if (!containerRef.current) return
        const ro = new ResizeObserver(() => {
            if (!svgRef.current) return
            drawGrid(svgRef.current, {
                series,
                periods,
                rows,
                cols,
                scaleMode,
                otherLinesMode,
                title,
                tooltipEl: tooltipRef.current,
            })
        })
        ro.observe(containerRef.current)
        return () => ro.disconnect()
    }, [series, periods, rows, cols, scaleMode, otherLinesMode, title])

    if (!vizId) {
        return (
            <div className={classes.placeholder}>
                <NoticeBox title="No visualization selected">
                    Select a line visualization in edit mode to render small multiples.
                </NoticeBox>
            </div>
        )
    }

    if (loading) {
        return (
            <div className={classes.placeholder}>
                <CircularLoader />
            </div>
        )
    }

    if (error) {
        return (
            <div className={classes.placeholder}>
                <NoticeBox error title="Failed to load data">
                    {error.message}
                </NoticeBox>
            </div>
        )
    }

    return (
        <div ref={containerRef} className={classes.container}>
            <svg ref={svgRef} className={classes.svg} />
            <div ref={tooltipRef} className={classes.tooltip} />
        </div>
    )
}

SmallMultiplesChart.propTypes = {
    vizId: PropTypes.string,
    rows: PropTypes.number.isRequired,
    cols: PropTypes.number.isRequired,
    scaleMode: PropTypes.oneOf(['fixed', 'free']).isRequired,
    otherLinesMode: PropTypes.oneOf(['greyed', 'hidden']).isRequired,
    onFacetableDimensionsChange: PropTypes.func,
}
