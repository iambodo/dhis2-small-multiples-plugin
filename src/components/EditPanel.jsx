import React from 'react'
import PropTypes from 'prop-types'
import {
    SingleSelectField,
    SingleSelectOption,
    Input,
    Switch,
    CircularLoader,
    NoticeBox,
} from '@dhis2/ui'
import { useVisualizations } from '../hooks/useVisualizations'
import classes from './EditPanel.module.css'

export function EditPanel({
    selectedVizId,
    facetDimension,
    rows,
    cols,
    scaleMode,
    otherLinesMode,
    facetableDimensions,
    onVizChange,
    onFacetDimensionChange,
    onRowsChange,
    onColsChange,
    onScaleModeChange,
    onOtherLinesModeChange,
}) {
    const { visualizations, loading, error } = useVisualizations()

    return (
        <div className={classes.panel}>
            <div className={classes.row}>
                <div className={classes.field}>
                    {loading && <CircularLoader small />}
                    {error && (
                        <NoticeBox error title="Failed to load visualizations">
                            {error.message}
                        </NoticeBox>
                    )}
                    {!loading && !error && (
                        <SingleSelectField
                            label="Visualization"
                            selected={selectedVizId || ''}
                            onChange={({ selected }) => onVizChange(selected)}
                            dense
                            filterable
                            noMatchText="No matching line visualizations"
                        >
                            {visualizations.map(v => (
                                <SingleSelectOption
                                    key={v.id}
                                    value={v.id}
                                    label={v.displayName}
                                />
                            ))}
                        </SingleSelectField>
                    )}
                </div>

                <div className={classes.field}>
                    <SingleSelectField
                        label="Facet by"
                        selected={facetDimension || ''}
                        onChange={({ selected }) => onFacetDimensionChange(selected)}
                        dense
                        disabled={!facetableDimensions || facetableDimensions.length === 0}
                    >
                        {(facetableDimensions || []).map(d => (
                            <SingleSelectOption
                                key={d.dimension}
                                value={d.dimension}
                                label={`${d.label} (${d.items.length})`}
                            />
                        ))}
                    </SingleSelectField>
                </div>
            </div>

            <div className={classes.row}>
                <div className={classes.fieldNarrow}>
                    <Input
                        label="Rows"
                        type="number"
                        min="1"
                        max="6"
                        value={String(rows)}
                        onChange={({ value }) => {
                            const n = parseInt(value, 10)
                            if (!isNaN(n)) onRowsChange(Math.max(1, Math.min(6, n)))
                        }}
                        dense
                    />
                </div>
                <div className={classes.fieldNarrow}>
                    <Input
                        label="Cols"
                        type="number"
                        min="1"
                        max="6"
                        value={String(cols)}
                        onChange={({ value }) => {
                            const n = parseInt(value, 10)
                            if (!isNaN(n)) onColsChange(Math.max(1, Math.min(6, n)))
                        }}
                        dense
                    />
                </div>

                <div className={classes.fieldSwitch}>
                    <Switch
                        label="Free scales"
                        checked={scaleMode === 'free'}
                        onChange={({ checked }) =>
                            onScaleModeChange(checked ? 'free' : 'fixed')
                        }
                        dense
                    />
                </div>

                <div className={classes.field}>
                    <SingleSelectField
                        label="Other lines"
                        selected={otherLinesMode}
                        onChange={({ selected }) => onOtherLinesModeChange(selected)}
                        dense
                    >
                        <SingleSelectOption value="greyed" label="Greyed out" />
                        <SingleSelectOption value="hidden" label="Hidden" />
                    </SingleSelectField>
                </div>
            </div>
        </div>
    )
}

EditPanel.propTypes = {
    selectedVizId: PropTypes.string,
    facetDimension: PropTypes.string,
    rows: PropTypes.number.isRequired,
    cols: PropTypes.number.isRequired,
    scaleMode: PropTypes.oneOf(['fixed', 'free']).isRequired,
    otherLinesMode: PropTypes.oneOf(['greyed', 'hidden']).isRequired,
    facetableDimensions: PropTypes.array,
    onVizChange: PropTypes.func.isRequired,
    onFacetDimensionChange: PropTypes.func.isRequired,
    onRowsChange: PropTypes.func.isRequired,
    onColsChange: PropTypes.func.isRequired,
    onScaleModeChange: PropTypes.func.isRequired,
    onOtherLinesModeChange: PropTypes.func.isRequired,
}
