const HOME_PATH = '/';

// Safe page to go back to after logging in
export function getSafeRedirect(searchParams) {
    const redirect = searchParams.get('redirect');

    if (redirect === null) {
        return HOME_PATH;
    }

    const isInsideAirlax = redirect.startsWith('/') && !redirect.startsWith('//');

    if (!isInsideAirlax) {
        return HOME_PATH;
    }

    return redirect;
}
