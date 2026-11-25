import { findAqiLevel } from '../logic/aqi.js';

const NEW_LINE = '\n';

function AdvisoryCard({ advisory, aqi }) {
    const level = findAqiLevel(aqi);
    let actions = [];

    if (advisory !== null) {
        actions = advisory.advice.split(NEW_LINE).filter(function isNotBlank(line) {
            return line.trim() !== '';
        });
    }

    return (
        <section className="border border-border rounded-panel p-[18px] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-medium">Advisory</h2>
                <span className="text-xs text-muted-foreground text-right">{level.name}</span>
            </div>
            {actions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No advisory covers AQI {aqi} yet.</p>
            ) : (
                <ol className="list-decimal pl-5 flex flex-col gap-2 text-[15px] leading-snug">
                    {actions.map(function renderAction(action, index) {
                        return <li key={index}>{action}</li>;
                    })}
                </ol>
            )}
        </section>
    );
}

export default AdvisoryCard;
