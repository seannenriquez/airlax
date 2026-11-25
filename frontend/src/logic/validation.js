const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_PATTERN = /[A-Z]/;
const NUMBER_PATTERN = /[0-9]/;
const SYMBOL_PATTERN = /[^A-Za-z0-9]/;
const SHORTEST_PASSWORD = 8;

// Does this look like an email address
export function isValidEmail(email) {
    return EMAIL_PATTERN.test(email.trim());
}

// Password rules, each met or not
export function checkPasswordRules(password, confirmation) {
    return [
        {
            label: '8 or more characters',
            isMet: password.length >= SHORTEST_PASSWORD,
        },
        {
            label: 'One uppercase letter',
            isMet: UPPERCASE_PATTERN.test(password),
        },
        {
            label: 'One number',
            isMet: NUMBER_PATTERN.test(password),
        },
        {
            label: 'One symbol',
            isMet: SYMBOL_PATTERN.test(password),
        },
        {
            label: 'Passwords match',
            isMet: password !== '' && password === confirmation,
        },
    ];
}

// Are all password rules met
export function arePasswordRulesMet(password, confirmation) {
    const rules = checkPasswordRules(password, confirmation);

    for (const rule of rules) {
        if (!rule.isMet) {
            return false;
        }
    }

    return true;
}
