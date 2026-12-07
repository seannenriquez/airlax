import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckIcon, EyeIcon, EyeOffIcon, WindIcon } from './Icons.jsx';
import { StatusMessage } from './Feedback.jsx';
import { resendCode } from '../api/auth.js';
import { getErrorMessage } from '../logic/errors.js';
import { checkPasswordRules } from '../logic/validation.js';
import { CODE_LENGTH } from '../constants/options.js';

const LOGO_ICON_SIZE = 18;
const EYE_ICON_SIZE = 18;
const CHECK_ICON_SIZE = 14;
const ONE_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const NOT_A_DIGIT = /[^0-9]/g;

// White card in the middle of the page for the account screens
export function AuthCard({ title, titleId, onSubmit, children }) {
    const submit = (event) => {
        event.preventDefault();
        onSubmit();
    };

    return (
        <main className="min-h-screen bg-muted-subtle px-4 py-10 md:px-6 md:py-16 flex justify-center items-center">
            <form onSubmit={submit} noValidate aria-labelledby={titleId} className="w-full max-w-[400px] bg-background border border-border rounded-panel p-6 md:p-7 flex flex-col gap-4">
                <Link to="/" aria-label="Airlax home" className="flex items-center gap-2.5 text-[17px] font-semibold">
                    <span className="w-[34px] h-[34px] rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <WindIcon size={LOGO_ICON_SIZE} />
                    </span>
                    Airlax
                </Link>
                {title && <h1 id={titleId} className="text-[22px] font-semibold">{title}</h1>}
                {children}
            </form>
        </main>
    );
}

// Label, input and error message
export function TextField({ label, value, onChange, error, type = 'text', readOnly = false, ...inputProps }) {
    const borderClass = error ? 'border-foreground' : 'border-border';
    const backgroundClass = readOnly ? 'bg-muted-subtle' : 'bg-background';

    return (
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            {label}
            <input
                type={type}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                readOnly={readOnly}
                aria-invalid={Boolean(error)}
                className={`h-10 w-full px-3 border rounded-control text-sm font-normal ${borderClass} ${backgroundClass}`}
                {...inputProps}
            />
            {error && <span className="text-xs font-normal">{error}</span>}
        </label>
    );
}

// Password input with a show/hide eye
export function PasswordField({ label, value, onChange, error, autoComplete }) {
    const [isVisible, setIsVisible] = useState(false);
    const borderClass = error ? 'border-foreground' : 'border-border';

    return (
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            {label}
            <span className="relative">
                <input
                    type={isVisible ? 'text' : 'password'}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    autoComplete={autoComplete}
                    aria-invalid={Boolean(error)}
                    className={`h-10 w-full pl-3 pr-11 border rounded-control bg-background text-sm font-normal ${borderClass}`}
                />
                <button
                    type="button"
                    onClick={() => setIsVisible(!isVisible)}
                    aria-label={isVisible ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1 w-8 h-8 rounded-item text-muted-foreground flex items-center justify-center hover:bg-muted"
                >
                    {isVisible ? <EyeOffIcon size={EYE_ICON_SIZE} /> : <EyeIcon size={EYE_ICON_SIZE} />}
                </button>
            </span>
            {error && <span className="text-xs font-normal">{error}</span>}
        </label>
    );
}

// Live list of password rules, a dash when not met and a check when met
export function PasswordChecklist({ password, confirmation }) {
    return (
        <ul className="flex flex-col gap-1 text-xs" aria-label="Password rules">
            {checkPasswordRules(password, confirmation).map((rule) => (
                <li key={rule.label} className={`flex items-center gap-2 ${rule.isMet ? 'text-foreground' : 'text-muted-foreground'}`}>
                    <span className="w-3.5 flex justify-center" aria-hidden="true">
                        {rule.isMet ? <CheckIcon size={CHECK_ICON_SIZE} /> : '–'}
                    </span>
                    {rule.label}
                    <span className="sr-only">{rule.isMet ? '(done)' : '(not yet)'}</span>
                </li>
            ))}
        </ul>
    );
}

// Six boxes that fill as you type into one hidden input
function CodeBoxes({ code, onChange }) {
    const inputRef = useRef(null);
    const positions = [...Array(CODE_LENGTH).keys()];

    return (
        <div className="relative grid grid-cols-6 gap-2" onClick={() => inputRef.current.focus()}>
            {positions.map((position) => (
                <div
                    key={position}
                    className={`h-[52px] border rounded-control flex items-center justify-center text-[22px] font-semibold tabular-nums ${position === code.length ? 'border-primary' : 'border-border'}`}
                >
                    {code.charAt(position)}
                </div>
            ))}
            <input
                ref={inputRef}
                value={code}
                onChange={(event) => onChange(event.target.value.replace(NOT_A_DIGIT, '').slice(0, CODE_LENGTH))}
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

// 0:45
const formatCountdown = (seconds) => `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, '0')}`;

// The "Check your email" step with boxes, Verify and Resend
export function CodeStep({ email, purpose, code, onCodeChange, isVerifying, errorMessage, startingCountdown, onChangeEmail }) {
    const [secondsLeft, setSecondsLeft] = useState(startingCountdown);
    const [isResending, setIsResending] = useState(false);
    const [resendMessage, setResendMessage] = useState('');
    const [resendError, setResendError] = useState('');

    // Count down to the next resend
    useEffect(() => {
        if (secondsLeft <= 0) {
            return;
        }

        const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), ONE_SECOND);
        return () => clearTimeout(timer);
    }, [secondsLeft]);

    const sendNewCode = async () => {
        setIsResending(true);
        setResendMessage('');
        setResendError('');

        try {
            const response = await resendCode(email, purpose);
            setResendMessage(response.message);
            setSecondsLeft(response.data.resend_available_in);
        } catch (error) {
            setResendError(getErrorMessage(error));
            const secondsToWait = error.response?.data?.data?.resend_available_in;

            if (secondsToWait) {
                setSecondsLeft(secondsToWait);
            }
        } finally {
            setIsResending(false);
        }
    };

    return (
        <>
            <p className="text-sm leading-normal">
                Enter the 6-digit code we sent to <span className="font-medium break-all">{email}</span>.
            </p>
            <CodeBoxes code={code} onChange={onCodeChange} />
            {errorMessage && <StatusMessage kind="error">{errorMessage}</StatusMessage>}
            {resendError && <StatusMessage kind="error">{resendError}</StatusMessage>}
            {resendMessage && <StatusMessage kind="info">{resendMessage}</StatusMessage>}
            <button type="submit" disabled={code.length !== CODE_LENGTH || isVerifying} className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled">
                {isVerifying ? 'Checking…' : 'Verify'}
            </button>
            <div className="flex items-center justify-between text-[13px]">
                {secondsLeft > 0 ? (
                    <span className="text-muted-foreground tabular-nums">Resend code in {formatCountdown(secondsLeft)}</span>
                ) : (
                    <button type="button" onClick={sendNewCode} disabled={isResending} className="underline disabled:text-disabled">
                        {isResending ? 'Sending…' : 'Resend code'}
                    </button>
                )}
                <button type="button" onClick={onChangeEmail} className="underline">Change email</button>
            </div>
        </>
    );
}
