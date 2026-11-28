import { Link } from 'react-router-dom';
import ScaleBar from './ScaleBar.jsx';
import HistoryChart from './HistoryChart.jsx';
import { InfoIcon } from './Icons.jsx';
import { findAqiLevel, findTemperatureLevel, getAqiColor, getTemperatureColor } from '../logic/aqi.js';
import { AQI_LEVELS } from '../constants/aqiLevels.js';
import { TEMPERATURE_LEVELS } from '../constants/temperatureLevels.js';

const INFO_ICON_SIZE = 16;

// One small number with its label
function SmallStat({ label, value, unit }) {
    return (
        <div>
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="mt-0.5 text-[22px] font-medium tabular-nums">
                {value}
                {unit ? <span className="text-xs text-muted-foreground"> {unit}</span> : null}
            </div>
        </div>
    );
}

function StatisticsCard({ cityId, reading, recentReadings, layer }) {
    const isTemperature = layer === 'temperature';

    let bigNumberText = String(reading.aqi);
    let bigNumberColor = getAqiColor(reading.aqi);
    let bigLabel = findAqiLevel(reading.aqi).name;
    let bigDetail = 'Main pollutant ' + (reading.dominant_pollutant || 'unknown');
    let scaleTitle = 'US AQI scale';
    let scaleLevels = AQI_LEVELS;
    let scaleValue = reading.aqi;
    let scaleGradient = 'aqi-scale-gradient';
    let chartTitle = 'AQI, last 24 hours';

    if (isTemperature) {
        bigNumberText = Math.round(reading.temperature) + '°C';
        bigNumberColor = getTemperatureColor(reading.temperature);
        bigLabel = findTemperatureLevel(reading.temperature).name;
        bigDetail = 'Humidity ' + reading.humidity + '%';
        scaleTitle = 'Temperature scale';
        scaleLevels = TEMPERATURE_LEVELS;
        scaleValue = reading.temperature;
        scaleGradient = 'temperature-scale-gradient';
        chartTitle = 'Temperature, last 24 hours';
    }

    return (
        <section className="border border-border rounded-panel p-[18px] flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-medium">Main Statistics</h2>
                <Link to={'/forecast?city=' + cityId} className="text-[13px]">Forecast →</Link>
            </div>

            <div className="flex items-end gap-3.5">
                <div className="text-[64px] leading-[0.95] font-semibold tabular-nums" style={{ color: bigNumberColor }}>
                    {bigNumberText}
                </div>
                <div className="pb-1">
                    <div className="text-base font-medium">{bigLabel}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{bigDetail}</div>
                </div>
            </div>

            <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between min-h-7">
                    <span className="text-xs text-muted-foreground">{scaleTitle}</span>
                    {isTemperature ? null : (
                        <Link
                            to="/guide"
                            aria-label="What the AQI levels mean"
                            title="What the AQI levels mean"
                            className="w-7 h-7 rounded-item inline-flex items-center justify-center hover:bg-muted"
                        >
                            <InfoIcon size={INFO_ICON_SIZE} />
                        </Link>
                    )}
                </div>
                <ScaleBar levels={scaleLevels} value={scaleValue} gradientClassName={scaleGradient} />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
                {isTemperature ? (
                    <>
                        <SmallStat label="AQI" value={reading.aqi} />
                        <SmallStat label="Rain chance" value={(reading.rain_chance === null ? '–' : reading.rain_chance) + '%'} />
                        <SmallStat label="Wind" value={Math.round(reading.wind_speed)} unit="km/h" />
                    </>
                ) : (
                    <>
                        <SmallStat label="Temperature" value={Math.round(reading.temperature) + '°C'} />
                        <SmallStat label="Humidity" value={reading.humidity + '%'} />
                        <SmallStat label="Wind" value={Math.round(reading.wind_speed)} unit="km/h" />
                    </>
                )}
            </div>

            <HistoryChart readings={recentReadings} isTemperature={isTemperature} title={chartTitle} />
        </section>
    );
}

export default StatisticsCard;
