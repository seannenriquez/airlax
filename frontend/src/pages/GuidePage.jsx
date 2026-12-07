import { AppLayout } from '../components/Layout.jsx';
import { ScaleBar } from '../components/AirQuality.jsx';
import { AQI_LEVELS } from '../constants/aqiLevels.js';

function GuidePage() {
    return (
        <AppLayout>
            <main className="px-4 py-5 md:px-10 md:py-8 flex flex-col gap-5">
                <h1 className="text-[22px] md:text-[28px] font-semibold">AQI guide</h1>

                <section className="border border-border rounded-panel p-4 md:p-5" aria-label="US AQI scale">
                    <ScaleBar levels={AQI_LEVELS} gradientClassName="aqi-scale-gradient" showNumbers={false} />
                    <div className="grid grid-cols-3 gap-x-2 gap-y-3 mt-3 text-xs md:grid-cols-6 md:gap-y-0 md:mt-2">
                        {AQI_LEVELS.map(({ name, rangeLabel }) => (
                            <div key={name}>
                                <div className="font-medium">{name}</div>
                                <div className="text-muted-foreground tabular-nums">{rangeLabel}</div>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="border border-border rounded-panel overflow-x-auto">
                    <table className="data-table w-full min-w-[640px] border-collapse">
                        <thead>
                            <tr>
                                <th className="pl-5 md:w-[90px]">AQI</th>
                                <th className="md:w-[230px]">Level</th>
                                <th>What it means</th>
                                <th className="md:w-[260px]">Mask</th>
                            </tr>
                        </thead>
                        <tbody>
                            {AQI_LEVELS.map(({ name, rangeLabel, meaning, maskNeeded, guideMask }) => (
                                <tr key={name}>
                                    <td className="pl-5 tabular-nums text-muted-foreground whitespace-nowrap">{rangeLabel}</td>
                                    <td>
                                        <span className="inline-block px-2 py-0.5 rounded-tag bg-muted text-xs font-medium">{name}</span>
                                    </td>
                                    <td className="leading-normal">{meaning}</td>
                                    <td className={maskNeeded ? 'font-semibold' : ''}>{guideMask}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            </main>
        </AppLayout>
    );
}

export default GuidePage;
