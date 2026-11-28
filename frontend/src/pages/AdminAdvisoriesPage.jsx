import { useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import AdminToolbar from '../components/AdminToolbar.jsx';
import AdminRecords from '../components/AdminRecords.jsx';
import RecordPopup from '../components/RecordPopup.jsx';
import HistoryPopup from '../components/HistoryPopup.jsx';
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

const ADVISORY_FIELDS = [
    {
        name: 'title',
        label: 'Title',
        type: 'text',
    },
    {
        name: 'aqi_min',
        label: 'AQI from',
        type: 'number',
        inputMode: 'numeric',
    },
    {
        name: 'aqi_max',
        label: 'AQI to',
        type: 'number',
        inputMode: 'numeric',
    },
    {
        name: 'advice',
        label: 'Advice',
        type: 'textarea',
        placeholder: 'One action per line',
    },
];

// Problems with an advisory before sending it
function findAdvisoryErrors(values) {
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
}

// Form values for an advisory
function buildAdvisoryValues(advisory) {
    if (advisory === null) {
        return {
            title: '',
            aqi_min: '',
            aqi_max: '',
            advice: '',
        };
    }

    return {
        title: advisory.title,
        aqi_min: String(advisory.aqi_min),
        aqi_max: String(advisory.aqi_max),
        advice: advisory.advice,
    };
}

function AdminAdvisoriesPage() {
    const list = useAdminList(ADVISORIES_PATH, null);
    const [openAdvisory, setOpenAdvisory] = useState(undefined);
    const [historyAdvisory, setHistoryAdvisory] = useState(null);

    async function saveAdvisory(values) {
        const details = {
            title: values.title.trim(),
            aqi_min: Number(values.aqi_min),
            aqi_max: Number(values.aqi_max),
            advice: values.advice.trim(),
        };

        if (openAdvisory === null) {
            return createRecord(ADVISORIES_PATH, details);
        }

        return updateRecord(ADVISORIES_PATH, openAdvisory.id, details);
    }

    const columns = [
        {
            label: 'Advisory',
            render: function renderTitle(advisory) {
                return advisory.title;
            },
        },
        {
            label: 'AQI range',
            render: function renderRange(advisory) {
                return advisory.aqi_min + '–' + advisory.aqi_max;
            },
        },
        {
            label: 'Created',
            render: function renderCreated(advisory) {
                return formatDateTime(advisory.created_at);
            },
        },
        {
            label: 'Updated',
            render: function renderUpdated(advisory) {
                return formatDateTime(advisory.updated_at);
            },
        },
        {
            label: 'Last change',
            render: function renderLastChange(advisory) {
                return advisory.updater ? advisory.updater.name : '—';
            },
        },
    ];

    return (
        <AdminLayout>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <AdminToolbar
                    title="Advisories"
                    list={list}
                    searchLabel="Search advisories"
                    addLabel="Add advisory"
                    onAdd={function addAdvisory() {
                        setOpenAdvisory(null);
                    }}
                />
                <AdminRecords
                    list={list}
                    basePath={ADVISORIES_PATH}
                    itemName="advisories"
                    getRecordLabel={function label(advisory) {
                        return advisory.title;
                    }}
                    columns={columns}
                    getPhoneRow={function phoneRow(advisory) {
                        let updatedLine = 'Updated ' + formatDate(advisory.updated_at);

                        if (advisory.updater) {
                            updatedLine = updatedLine + ' by ' + formatShortName(advisory.updater.name);
                        }

                        return {
                            title: advisory.title,
                            tag: findAqiLevel(advisory.aqi_min).name,
                            detail: 'AQI ' + advisory.aqi_min + '–' + advisory.aqi_max,
                            updatedLine: updatedLine,
                        };
                    }}
                    onView={setOpenAdvisory}
                    renderExtraActions={function historyButton(advisory) {
                        return (
                            <button
                                type="button"
                                onClick={function openHistory() {
                                    setHistoryAdvisory(advisory);
                                }}
                                aria-label={'History of ' + advisory.title}
                                className="hidden md:flex w-[34px] h-[34px] border border-border rounded-control items-center justify-center"
                            >
                                <HistoryIcon size={HISTORY_ICON_SIZE} />
                            </button>
                        );
                    }}
                />
            </main>

            {openAdvisory !== undefined ? (
                <RecordPopup
                    recordName="Advisory"
                    record={openAdvisory}
                    fields={ADVISORY_FIELDS}
                    startingValues={buildAdvisoryValues(openAdvisory)}
                    validate={findAdvisoryErrors}
                    onSave={saveAdvisory}
                    onClose={function closeAdvisory() {
                        setOpenAdvisory(undefined);
                    }}
                    onChanged={list.refresh}
                />
            ) : null}

            {historyAdvisory !== null ? (
                <HistoryPopup
                    advisory={historyAdvisory}
                    onClose={function closeHistory() {
                        setHistoryAdvisory(null);
                    }}
                />
            ) : null}
        </AdminLayout>
    );
}

export default AdminAdvisoriesPage;
