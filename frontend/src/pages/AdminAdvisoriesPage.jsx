import { useState } from 'react';
import { AppLayout } from '../components/Layout.jsx';
import { HistoryPopup, RecordPopup, RecordsTable, RecordsToolbar } from '../components/Records.jsx';
import { InfoPopup, LinkList } from '../components/Feedback.jsx';
import { HistoryIcon } from '../components/Icons.jsx';
import { ADVISORIES_PATH, createRecord, updateRecord } from '../api/admin.js';
import { useAdminList } from '../logic/useAdminList.js';
import { findAqiLevel } from '../logic/aqi.js';
import { formatDate, formatDateTime } from '../logic/dates.js';
import { formatShortName } from '../logic/names.js';
import { AQI_SCALE_MAX } from '../constants/aqiLevels.js';

const HISTORY_ICON_SIZE = 16;
const SHORTEST_TITLE = 3;
const LONGEST_TITLE = 150;
const SHORTEST_ADVICE = 10;
const LONGEST_ADVICE = 1000;
const WHOLE_NUMBER_PATTERN = /^[0-9]+$/;
const EMPTY_ADVISORY = { title: '', aqi_min: '', aqi_max: '', advice: '' };

const ADVISORY_FIELDS = [
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'aqi_min', label: 'AQI from', type: 'number', inputMode: 'numeric' },
    { name: 'aqi_max', label: 'AQI to', type: 'number', inputMode: 'numeric' },
    { name: 'advice', label: 'Advice', type: 'textarea', placeholder: 'One action per line' },
];

// Problems with an advisory before sending it
const findAdvisoryErrors = (values) => {
    const errors = {};
    const title = values.title.trim();
    const advice = values.advice.trim();

    if (title.length < SHORTEST_TITLE) {
        errors.title = 'The title needs at least 3 characters.';
    } else if (title.length > LONGEST_TITLE) {
        errors.title = 'Keep the title under 150 characters.';
    }

    for (const fieldName of ['aqi_min', 'aqi_max']) {
        const text = String(values[fieldName]).trim();

        if (!WHOLE_NUMBER_PATTERN.test(text) || Number(text) > AQI_SCALE_MAX) {
            errors[fieldName] = 'Enter a whole number from 0 to 500.';
        }
    }

    if (!errors.aqi_min && !errors.aqi_max && Number(values.aqi_max) < Number(values.aqi_min)) {
        errors.aqi_max = 'The highest AQI must be the same as or above the lowest AQI.';
    }

    if (advice.length < SHORTEST_ADVICE) {
        errors.advice = 'The advice needs at least 10 characters.';
    } else if (advice.length > LONGEST_ADVICE) {
        errors.advice = 'Keep the advice under 1000 characters.';
    }

    return errors;
};

// Form values for an advisory
const buildAdvisoryValues = (advisory) => (advisory
    ? { title: advisory.title, aqi_min: String(advisory.aqi_min), aqi_max: String(advisory.aqi_max), advice: advisory.advice }
    : EMPTY_ADVISORY);

// Advice of an existing advisory with the new lines added after it, skipping lines it already has
const addAdvice = (existingAdvice, newAdvice) => {
    const existingLines = existingAdvice.split('\n').map((line) => line.trim());
    const addedLines = newAdvice.split('\n').map((line) => line.trim()).filter((line) => line !== '' && !existingLines.includes(line));

    return [existingAdvice.trimEnd(), ...addedLines].join('\n');
};

const COLUMNS = [
    { label: 'Advisory', render: (advisory) => advisory.title },
    { label: 'AQI range', render: ({ aqi_min, aqi_max }) => `${aqi_min}–${aqi_max}` },
    { label: 'Created', render: (advisory) => formatDateTime(advisory.created_at) },
    { label: 'Updated', render: (advisory) => formatDateTime(advisory.updated_at) },
    { label: 'Last change', render: (advisory) => advisory.updater?.name ?? '—' },
];

const getPhoneRow = (advisory) => {
    const changedBy = advisory.updater ? ` by ${formatShortName(advisory.updater.name)}` : '';

    return {
        title: advisory.title,
        tag: findAqiLevel(advisory.aqi_min).name,
        detail: `AQI ${advisory.aqi_min}–${advisory.aqi_max}`,
        updatedLine: `Updated ${formatDate(advisory.updated_at)}${changedBy}`,
    };
};

function AdminAdvisoriesPage() {
    const list = useAdminList(ADVISORIES_PATH, null);
    const [openAdvisory, setOpenAdvisory] = useState(undefined);
    const [historyAdvisory, setHistoryAdvisory] = useState(null);
    const [editingValues, setEditingValues] = useState(null);
    const [coveredRange, setCoveredRange] = useState(null);

    const openPopup = (advisory, values = null) => {
        setEditingValues(values);
        setOpenAdvisory(advisory);
    };

    // The range is already covered: swap the form for a popup that points to that advisory
    const showCoveredRange = (error, values) => {
        const overlapping = error.response?.data?.data?.overlapping_advisories;

        if (!overlapping?.length) {
            return false;
        }

        setCoveredRange({ overlapping, values, advisory: openAdvisory });
        setOpenAdvisory(undefined);
        return true;
    };

    // Back to the form, with what was typed
    const goBackToForm = () => {
        openPopup(coveredRange.advisory, coveredRange.values);
        setCoveredRange(null);
    };

    // Open an advisory that covers the range, with the new advice added at the end
    const openCoveringAdvisory = (advisory) => {
        openPopup(advisory, { ...buildAdvisoryValues(advisory), advice: addAdvice(advisory.advice, coveredRange.values.advice) });
        setCoveredRange(null);
    };

    const saveAdvisory = ({ title, aqi_min, aqi_max, advice }) => {
        const details = { title: title.trim(), aqi_min: Number(aqi_min), aqi_max: Number(aqi_max), advice: advice.trim() };
        return openAdvisory ? updateRecord(ADVISORIES_PATH, openAdvisory.id, details) : createRecord(ADVISORIES_PATH, details);
    };

    // History button next to View, desktop only
    const renderHistoryButton = (advisory) => (
        <button
            type="button"
            onClick={() => setHistoryAdvisory(advisory)}
            aria-label={`History of ${advisory.title}`}
            className="hidden md:flex w-[34px] h-[34px] border border-border rounded-control items-center justify-center"
        >
            <HistoryIcon size={HISTORY_ICON_SIZE} />
        </button>
    );

    return (
        <AppLayout>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <RecordsToolbar title="Advisories" list={list} searchLabel="Search advisories" addLabel="Add advisory" onAdd={() => openPopup(null)} />
                <RecordsTable
                    list={list}
                    basePath={ADVISORIES_PATH}
                    itemName="advisories"
                    getRecordLabel={(advisory) => advisory.title}
                    columns={COLUMNS}
                    getPhoneRow={getPhoneRow}
                    onView={openPopup}
                    renderExtraActions={renderHistoryButton}
                />
            </main>

            {openAdvisory !== undefined && (
                <RecordPopup
                    key={openAdvisory?.id ?? 'new'}
                    recordName="Advisory"
                    record={openAdvisory}
                    fields={ADVISORY_FIELDS}
                    startingValues={buildAdvisoryValues(openAdvisory)}
                    editingValues={editingValues}
                    onSaveError={showCoveredRange}
                    fadeIn={editingValues === null}
                    validate={findAdvisoryErrors}
                    onSave={saveAdvisory}
                    onClose={() => openPopup(undefined)}
                    onChanged={list.refresh}
                />
            )}

            {coveredRange && (
                <InfoPopup
                    title="Range already covered"
                    text={coveredRange.overlapping.length === 1
                        ? 'An existing advisory already covers this AQI range. Select it below to add your advice.'
                        : 'The following advisories already cover this AQI range. Select one below to add your advice.'}
                    cancelLabel="Back"
                    onClose={goBackToForm}
                    fadeIn={false}
                >
                    <LinkList
                        rows={coveredRange.overlapping.map((advisory) => ({
                            key: advisory.id,
                            label: advisory.title,
                            detail: `AQI ${advisory.aqi_min}–${advisory.aqi_max}`,
                            onClick: () => openCoveringAdvisory(advisory),
                        }))}
                    />
                </InfoPopup>
            )}

            {historyAdvisory && <HistoryPopup advisory={historyAdvisory} onClose={() => setHistoryAdvisory(null)} />}
        </AppLayout>
    );
}

export default AdminAdvisoriesPage;
