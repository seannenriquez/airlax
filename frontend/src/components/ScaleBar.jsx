import { getScalePosition } from '../logic/scales.js';

const PERCENT = 100;

function ScaleBar({ levels, value, gradientClassName, showNumbers = true }) {
    const hasMarker = value !== undefined && value !== null;
    let markerLeft = '0%';

    if (hasMarker) {
        markerLeft = (getScalePosition(levels, value) * PERCENT).toFixed(1) + '%';
    }

    return (
        <div className={hasMarker ? 'relative pt-3.5' : 'relative'}>
            {hasMarker ? (
                <div
                    className="absolute top-0 -translate-x-1/2 text-[11px] leading-none"
                    style={{ left: markerLeft }}
                    aria-hidden="true"
                >
                    ▼
                </div>
            ) : null}
            <div className={gradientClassName + ' h-2.5 rounded-tag'} />
            {showNumbers ? (
                <div className="grid mt-1 text-[11px] text-muted-foreground tabular-nums" style={{ gridTemplateColumns: 'repeat(' + levels.length + ', minmax(0, 1fr))' }}>
                    {levels.map(function renderLabel(level) {
                        return <span key={level.name}>{level.scaleLabel}</span>;
                    })}
                </div>
            ) : null}
        </div>
    );
}

export default ScaleBar;
