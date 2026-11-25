import { Link } from 'react-router-dom';
import AqiScaleBar from './AqiScaleBar.jsx';
import { InfoIcon } from './Icons.jsx';
import { findAqiLevel, getScaleColor } from '../logic/aqi.js';
import { formatTime } from '../logic/dates.js';

const INFO_ICON_SIZE = 16;
const BAR_CHART_HEIGHT = 64;
const BAR_CHART_MAX_AQI = 160;
const SMALLEST_BAR_HEIGHT = 2;

// Height of one bar in pixels
function getBarHeight(aqi) {
    const fraction = Math.min(1, aqi / BAR_CHART_MAX_AQI);

    return Math.max(SMALLEST_BAR_HEIGHT, Math.round(fraction * BAR_CHART_HEIGHT));
}

function StatisticsCard({ cityId, reading, recentReadings }) {
    const level = findAqiLevel(reading.aqi);
    const newestIndex = recentReadings.length - 1;

    return (
        <section className="border border-border rounded-panel p-[18px] flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-medium">Main Statistics</h2>
                <Link to={'/forecast?city=' + cityId} className="text-[13px]">Forecast →</Link>
            </div>

            <div className="flex items-end gap-3.5">
                <div
                    className="text-[64px] leading-[0.95] font-semibold tabular-nums"
                    style={{ color: getScaleColor(reading.aqi) }}
                >
                    {reading.aqi}
                </div>
                <div className="pb-1">
                    <div className="text-base font-medium">{level.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">Main pollutant {reading.dominant_pollutant || 'unknown'}</div>
                </div>
            </div>

            <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">US AQI scale</span>
                    <Link
                        to="/guide"
                        aria-label="What the AQI levels mean"
                        title="What the AQI levels mean"
                        className="w-7 h-7 rounded-item inline-flex items-center justify-center hover:bg-muted"
                    >
                        <InfoIcon size={INFO_ICON_SIZE} />
                    </Link>
                </div>
                <AqiScaleBar aqi={reading.aqi} />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
                <div>
                    <div className="text-xs text-muted-foreground">Temperature</div>
                    <div className="mt-0.5 text-[22px] font-medium tabular-nums">{Math.round(reading.temperature)}°C</div>
                </div>
                <div>
                    <div className="text-xs text-muted-foreground">Humidity</div>
                    <div className="mt-0.5 text-[22px] font-medium tabular-nums">{reading.humidity}%</div>
                </div>
                <div>
                    <div className="text-xs text-muted-foreground">Wind</div>
                    <div className="mt-0.5 text-[22px] font-medium tabular-nums">
                        {Math.round(reading.wind_speed)}
                        <span className="text-xs text-muted-foreground"> km/h</span>
                    </div>
                </div>
            </div>

            <div className="pt-3 border-t border-border">
                <div className="mb-2 text-xs text-muted-foreground">AQI, last 24 hours</div>
                {recentReadings.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No readings in the last 24 hours.</p>
                ) : (
                    <>
                        <div className="flex items-end gap-[3px] h-16">
                            {recentReadings.map(function renderBar(pastReading, index) {
                                const isNewest = index === newestIndex;

                                return (
                                    <div
                                        key={pastReading.recorded_at}
                                        title={formatTime(pastReading.recorded_at) + ': AQI ' + pastReading.aqi}
                                        className={'flex-1 rounded-[2px] ' + (isNewest ? 'bg-primary' : 'bg-avatar')}
                                        style={{ height: getBarHeight(pastReading.aqi) + 'px' }}
                                    />
                                );
                            })}
                        </div>
                        <div className="flex justify-between mt-1.5 text-[11px] text-muted-foreground">
                            <span>24 h ago</span>
                            <span>12 h ago</span>
                            <span>Now</span>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}

export default StatisticsCard;
