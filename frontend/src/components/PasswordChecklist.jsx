import { CheckIcon } from './Icons.jsx';
import { checkPasswordRules } from '../logic/validation.js';

const CHECK_ICON_SIZE = 14;

function PasswordChecklist({ password, confirmation }) {
    const rules = checkPasswordRules(password, confirmation);

    return (
        <ul className="flex flex-col gap-1 text-xs" aria-label="Password rules">
            {rules.map(function renderRule(rule) {
                return (
                    <li key={rule.label} className={'flex items-center gap-2 ' + (rule.isMet ? 'text-foreground' : 'text-muted-foreground')}>
                        <span className="w-3.5 flex justify-center" aria-hidden="true">
                            {rule.isMet ? <CheckIcon size={CHECK_ICON_SIZE} /> : '–'}
                        </span>
                        {rule.label}
                        <span className="sr-only">{rule.isMet ? '(done)' : '(not yet)'}</span>
                    </li>
                );
            })}
        </ul>
    );
}

export default PasswordChecklist;
