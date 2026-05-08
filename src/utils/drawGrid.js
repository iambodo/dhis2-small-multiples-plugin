import * as d3 from 'd3'

const PALETTE = d3.schemeTableau10
const GREY = '#d0d0d0'
const FOCUS_STROKE_WIDTH = 2
const OTHER_STROKE_WIDTH = 1
const POINT_RADIUS = 3

/**
 * Render a small-multiples grid into svgEl.
 *
 * @param {SVGSVGElement} svgEl
 * @param {object} opts
 * @param {Array} opts.series — [{ id, name, points: [{period, value}] }]
 * @param {Array} opts.periods — [{ id, label }]
 * @param {number} opts.rows
 * @param {number} opts.cols
 * @param {'fixed'|'free'} opts.scaleMode
 * @param {'greyed'|'hidden'} opts.otherLinesMode
 * @param {string} opts.title
 * @param {HTMLDivElement} [opts.tooltipEl] — absolute-positioned div for hover tooltip
 */
export function drawGrid(svgEl, opts) {
    const {
        series = [],
        periods = [],
        rows = 2,
        cols = 2,
        scaleMode = 'fixed',
        otherLinesMode = 'greyed',
        title = '',
        tooltipEl = null,
    } = opts

    const svg = d3.select(svgEl)
    svg.selectAll('*').remove()

    if (!series.length || !periods.length) return

    const width = svgEl.clientWidth || 600
    const height = svgEl.clientHeight || 400

    svg.attr('viewBox', `0 0 ${width} ${height}`)

    const titleH = title ? 24 : 0
    const outerMargin = { top: titleH + 8, right: 8, bottom: 8, left: 8 }
    const panelMargin = { top: 18, right: 8, bottom: 22, left: 36 }

    if (title) {
        svg.append('text')
            .attr('x', width / 2)
            .attr('y', 16)
            .attr('text-anchor', 'middle')
            .attr('font-size', 13)
            .attr('font-weight', 600)
            .attr('fill', '#1f2937')
            .text(title)
    }

    const gridW = width - outerMargin.left - outerMargin.right
    const gridH = height - outerMargin.top - outerMargin.bottom

    const cellW = gridW / cols
    const cellH = gridH / rows

    const innerW = cellW - panelMargin.left - panelMargin.right
    const innerH = cellH - panelMargin.top - panelMargin.bottom

    if (innerW <= 10 || innerH <= 10) return // too small

    const xScale = d3.scalePoint()
        .domain(periods.map(p => p.id))
        .range([0, innerW])
        .padding(0.5)

    const allValues = series.flatMap(s => s.points.map(p => p.value)).filter(v => v != null)
    const globalMax = allValues.length ? d3.max(allValues) : 1
    const globalMin = allValues.length ? Math.min(0, d3.min(allValues)) : 0

    // One panel per series, in row-major order (truncate if more than rows*cols)
    const panels = series.slice(0, rows * cols)

    panels.forEach((focusSeries, idx) => {
        const r = Math.floor(idx / cols)
        const c = idx % cols
        const cellX = outerMargin.left + c * cellW
        const cellY = outerMargin.top + r * cellH

        const g = svg.append('g')
            .attr('transform', `translate(${cellX + panelMargin.left}, ${cellY + panelMargin.top})`)

        // y-scale: per-panel for free, global for fixed.
        // When 'free' + greyed lines visible, expand the panel domain to also fit the
        // greyed lines so they don't render outside the panel box.
        let yScale
        if (scaleMode === 'free') {
            const seriesForDomain = otherLinesMode === 'greyed' ? series : [focusSeries]
            const panelVals = seriesForDomain
                .flatMap(s => s.points.map(p => p.value))
                .filter(v => v != null)
            const panelMax = panelVals.length ? d3.max(panelVals) : 1
            const panelMin = panelVals.length ? Math.min(0, d3.min(panelVals)) : 0
            yScale = d3.scaleLinear().domain([panelMin, panelMax]).nice().range([innerH, 0])
        } else {
            yScale = d3.scaleLinear().domain([globalMin, globalMax]).nice().range([innerH, 0])
        }

        // Frame
        g.append('rect')
            .attr('width', innerW)
            .attr('height', innerH)
            .attr('fill', '#fafafa')
            .attr('stroke', '#e5e7eb')

        // Panel title
        g.append('text')
            .attr('x', 0)
            .attr('y', -4)
            .attr('font-size', 11)
            .attr('font-weight', 600)
            .attr('fill', '#374151')
            .text(focusSeries.name)

        // Axes
        // Gridlines render in every panel. Y-axis tick labels show in every panel when
        // 'free' (each panel has its own domain) but only on the first column when 'fixed'
        // (since all panels share the same domain).
        const showYLabels = scaleMode === 'free' || c === 0
        const showXAxis = r === rows - 1 || idx >= panels.length - cols

        const yAxis = d3.axisLeft(yScale).ticks(4).tickSize(-innerW)
        const yAxisG = g.append('g').call(yAxis)
        yAxisG.select('.domain').remove()
        yAxisG.selectAll('line').attr('stroke', '#f0f0f0')
        if (showYLabels) {
            yAxisG.selectAll('text').attr('font-size', 9).attr('fill', '#6b7280')
        } else {
            yAxisG.selectAll('text').remove()
        }

        const everyN = Math.max(1, Math.ceil(periods.length / Math.max(2, Math.floor(innerW / 50))))
        const xAxis = d3.axisBottom(xScale)
            .tickValues(periods.filter((_, i) => i % everyN === 0).map(p => p.id))
            .tickFormat(id => periods.find(p => p.id === id)?.label ?? id)
            .tickSize(-innerH)
        const xAxisG = g.append('g').attr('transform', `translate(0, ${innerH})`).call(xAxis)
        xAxisG.select('.domain').attr('stroke', '#d1d5db')
        xAxisG.selectAll('line').attr('stroke', '#f0f0f0')
        if (showXAxis) {
            xAxisG.selectAll('text').attr('font-size', 9).attr('fill', '#6b7280')
        } else {
            xAxisG.selectAll('text').remove()
        }

        // Other series (greyed) — drawn first
        if (otherLinesMode === 'greyed') {
            series.forEach(s => {
                if (s.id === focusSeries.id) return
                drawLine(g, s, xScale, yScale, GREY, OTHER_STROKE_WIDTH, false, null)
            })
        }

        // Focus series
        const focusColor = PALETTE[idx % PALETTE.length]
        drawLine(g, focusSeries, xScale, yScale, focusColor, FOCUS_STROKE_WIDTH, true, tooltipEl)
    })
}

function drawLine(g, s, xScale, yScale, color, width, withPoints, tooltipEl) {
    const linePoints = s.points.filter(p => p.value != null)
    if (linePoints.length < 2 && !withPoints) return

    const lineGen = d3.line()
        .defined(p => p.value != null)
        .x(p => xScale(p.period))
        .y(p => yScale(p.value))

    if (linePoints.length >= 2) {
        g.append('path')
            .datum(s.points)
            .attr('fill', 'none')
            .attr('stroke', color)
            .attr('stroke-width', width)
            .attr('d', lineGen)
    }

    if (withPoints) {
        const pts = g.selectAll(`.pt-${s.id}`)
            .data(linePoints)
            .enter()
            .append('circle')
            .attr('cx', p => xScale(p.period))
            .attr('cy', p => yScale(p.value))
            .attr('r', POINT_RADIUS)
            .attr('fill', color)
            .style('cursor', tooltipEl ? 'pointer' : 'default')

        if (tooltipEl) {
            pts.on('mouseenter', function (event, p) {
                tooltipEl.style.display = 'block'
                tooltipEl.innerHTML =
                    `<strong>${escapeHtml(s.name)}</strong><br/>` +
                    `${escapeHtml(formatPeriodLabel(p.period))}: ${formatValue(p.value)}`
            })
            .on('mousemove', function (event) {
                const parent = tooltipEl.offsetParent || document.body
                const rect = parent.getBoundingClientRect()
                tooltipEl.style.left = (event.clientX - rect.left + 10) + 'px'
                tooltipEl.style.top = (event.clientY - rect.top + 10) + 'px'
            })
            .on('mouseleave', function () {
                tooltipEl.style.display = 'none'
            })
        }
    }
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]))
}

function formatPeriodLabel(id) {
    return id // tooltip uses raw id; chart axis uses formatted via periodUtils
}

function formatValue(v) {
    if (v == null) return '—'
    if (Number.isInteger(v)) return String(v)
    return v.toFixed(2)
}
