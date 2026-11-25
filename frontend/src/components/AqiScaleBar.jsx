import { AQI_LEVELS } from '../constants/aqiLevels.js';
import { getScalePosition } from '../logic/aqi.js';

const PERCENT = 100;

function AqiScaleBar({ aqi, showNumbers = true }) {
    const hasMarker = aqi !== undefined && aqi !== null;
    let markerLeft = '0%';

    if (hasMarker) {
        markerLeft = (getScalePosition(aqi) * PERCENT).toFixed(1) + '%';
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
            <div className="aqi-scale-gradient h-2.5 rounded-tag" />
            {showNumbers ? (
                <div className="grid grid-cols-6 mt-1 text-[11px] text-muted-foreground tabular-nums">
                    {AQI_LEVELS.map(function renderLabel(level) {
                        return <span key={level.name}>{level.scaleLabel}</span>;
                    })}
                </div>
            ) : null}
        </div>
    );
}

export default AqiScaleBar;
