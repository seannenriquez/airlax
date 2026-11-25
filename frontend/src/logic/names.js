// Luna, E.
export function formatShortName(fullName) {
    const nameParts = fullName.trim().split(' ');

    if (nameParts.length < 2) {
        return fullName;
    }

    const lastName = nameParts[nameParts.length - 1];
    const firstInitial = nameParts[0].charAt(0);

    return lastName + ', ' + firstInitial + '.';
}
