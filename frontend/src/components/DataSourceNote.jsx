import { formatDateTime } from '../logic/dates.js';
import { DATA_SOURCE_LABELS } from '../constants/options.js';

function DataSourceNote({ reading, isStale }) {
    let sourceLabel = DATA_SOURCE_LABELS[reading.source];

    if (!sourceLabel) {
        sourceLabel = reading.source;
    }

    return (
        <div className="flex flex-col gap-1 text-[13px] text-muted-foreground">
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                <span>Updated {formatDateTime(reading.recorded_at)}</span>
                <span>{sourceLabel}</span>
            </div>
            {isStale ? (
                <p role="status" className="text-foreground">
                    Live data could not be loaded, so this is the last saved reading.
                </p>
            ) : null}
        </div>
    );
}

export default DataSourceNote;
