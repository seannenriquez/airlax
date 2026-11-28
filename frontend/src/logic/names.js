// EL for Edgar Luna
export function getInitials(fullName) {
    const nameParts = fullName.trim().split(' ');
    const firstInitial = nameParts[0].charAt(0);

    if (nameParts.length < 2) {
        return firstInitial.toUpperCase();
    }

    const lastInitial = nameParts[nameParts.length - 1].charAt(0);

    return (firstInitial + lastInitial).toUpperCase();
}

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
