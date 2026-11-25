import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from './Icons.jsx';

const EYE_ICON_SIZE = 18;

function PasswordField({ label, value, onChange, error, autoComplete }) {
    const [isVisible, setIsVisible] = useState(false);

    let borderClass = 'border-border';

    if (error) {
        borderClass = 'border-foreground';
    }

    return (
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            {label}
            <span className="relative">
                <input
                    type={isVisible ? 'text' : 'password'}
                    value={value}
                    onChange={function updateValue(event) {
                        onChange(event.target.value);
                    }}
                    autoComplete={autoComplete}
                    aria-invalid={error ? true : false}
                    className={'h-10 w-full pl-3 pr-11 border rounded-control bg-background text-sm font-normal ' + borderClass}
                />
                <button
                    type="button"
                    onClick={function toggleVisible() {
                        setIsVisible(!isVisible);
                    }}
                    aria-label={isVisible ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1 w-8 h-8 rounded-item text-muted-foreground flex items-center justify-center hover:bg-muted"
                >
                    {isVisible ? <EyeOffIcon size={EYE_ICON_SIZE} /> : <EyeIcon size={EYE_ICON_SIZE} />}
                </button>
            </span>
            {error ? <span className="text-xs font-normal">{error}</span> : null}
        </label>
    );
}

export default PasswordField;
