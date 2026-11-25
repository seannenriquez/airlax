const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PAD_LENGTH = 2;
const MONTH_OFFSET = 1;

// Add a leading zero
function padNumber(number) {
    return String(number).padStart(PAD_LENGTH, '0');
}

// 16:05
export function formatTime(dateText) {
    const date = new Date(dateText);

    return padNumber(date.getHours()) + ':' + padNumber(date.getMinutes());
}

// 25/11/2026
export function formatDate(dateText) {
    const date = new Date(dateText);

    return padNumber(date.getDate()) + '/' + padNumber(date.getMonth() + MONTH_OFFSET) + '/' + date.getFullYear();
}

// 16:05 25/11/2026
export function formatDateTime(dateText) {
    return formatTime(dateText) + ' ' + formatDate(dateText);
}

// Tomorrow, Fri, Sat
export function formatDayName(dayText, dayIndex) {
    if (dayIndex === 0) {
        return 'Tomorrow';
    }

    const date = new Date(dayText + 'T00:00:00');

    return DAY_NAMES[date.getDay()];
}
