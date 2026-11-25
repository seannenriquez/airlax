import { useRef } from 'react';
import { CODE_LENGTH } from '../constants/options.js';

const NOT_A_DIGIT = /[^0-9]/g;

function CodeBoxes({ code, onChange }) {
    const inputRef = useRef(null);
    const boxes = [];

    for (let position = 0; position < CODE_LENGTH; position++) {
        const digit = code.charAt(position);
        const isNextEmpty = position === code.length;
        let borderClass = 'border-border';

        if (isNextEmpty) {
            borderClass = 'border-primary';
        }

        boxes.push(
            <div
                key={position}
                className={'h-[52px] border rounded-control flex items-center justify-center text-[22px] font-semibold tabular-nums ' + borderClass}
            >
                {digit}
            </div>,
        );
    }

    function updateCode(event) {
        const digitsOnly = event.target.value.replace(NOT_A_DIGIT, '').slice(0, CODE_LENGTH);
        onChange(digitsOnly);
    }

    return (
        <div
            className="relative grid grid-cols-6 gap-2"
            onClick={function focusInput() {
                inputRef.current.focus();
            }}
        >
            {boxes}
            <input
                ref={inputRef}
                value={code}
                onChange={updateCode}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={CODE_LENGTH}
                aria-label="Verification code"
                autoFocus
                className="absolute inset-0 w-full h-full opacity-0"
            />
        </div>
    );
}

export default CodeBoxes;
