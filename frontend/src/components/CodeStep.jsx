import { useEffect, useState } from 'react';
import CodeBoxes from './CodeBoxes.jsx';
import StatusMessage from './StatusMessage.jsx';
import { resendCode } from '../api/auth.js';
import { getErrorMessage } from '../logic/errors.js';
import { CODE_LENGTH } from '../constants/options.js';

const ONE_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const PAD_LENGTH = 2;

// 0:45
function formatCountdown(seconds) {
    const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
    const remainingSeconds = seconds % SECONDS_PER_MINUTE;

    return minutes + ':' + String(remainingSeconds).padStart(PAD_LENGTH, '0');
}

function CodeStep({ email, purpose, code, onCodeChange, isVerifying, errorMessage, startingCountdown, onChangeEmail }) {
    const [secondsLeft, setSecondsLeft] = useState(startingCountdown);
    const [isResending, setIsResending] = useState(false);
    const [resendMessage, setResendMessage] = useState('');
    const [resendError, setResendError] = useState('');

    // Count down to the next resend
    useEffect(function countDown() {
        if (secondsLeft <= 0) {
            return;
        }

        const timer = setTimeout(function tick() {
            setSecondsLeft(secondsLeft - 1);
        }, ONE_SECOND);

        return function stopTimer() {
            clearTimeout(timer);
        };
    }, [secondsLeft]);

    async function sendNewCode() {
        setIsResending(true);
        setResendMessage('');
        setResendError('');

        try {
            const response = await resendCode(email, purpose);
            setResendMessage(response.message);
            setSecondsLeft(response.data.resend_available_in);
        } catch (error) {
            setResendError(getErrorMessage(error));

            if (error.response && error.response.data && error.response.data.data) {
                setSecondsLeft(error.response.data.data.resend_available_in);
            }
        } finally {
            setIsResending(false);
        }
    }

    return (
        <>
            <p className="text-sm leading-normal">
                Enter the 6-digit code we sent to <span className="font-medium break-all">{email}</span>.
            </p>
            <CodeBoxes code={code} onChange={onCodeChange} />
            {errorMessage !== '' ? <StatusMessage kind="error">{errorMessage}</StatusMessage> : null}
            {resendError !== '' ? <StatusMessage kind="error">{resendError}</StatusMessage> : null}
            {resendMessage !== '' ? <StatusMessage kind="info">{resendMessage}</StatusMessage> : null}
            <button
                type="submit"
                disabled={code.length !== CODE_LENGTH || isVerifying}
                className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
            >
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

export default CodeStep;
