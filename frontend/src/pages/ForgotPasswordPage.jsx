import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthCard, CodeStep, PasswordChecklist, PasswordField, TextField } from '../components/FormFields.jsx';
import { DetailList, StatusMessage, SuccessMark } from '../components/Feedback.jsx';
import { resetPassword, sendPasswordResetCode, verifyPasswordResetCode } from '../api/auth.js';
import { getErrorMessage } from '../logic/errors.js';
import { arePasswordRulesMet, isValidEmail } from '../logic/validation.js';
import { formatDateTime } from '../logic/dates.js';
import { RESEND_DELAY_SECONDS } from '../constants/options.js';

const RESET_PURPOSE = 'reset_password';
const MAIN_BUTTON = 'h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled';

function ForgotPasswordPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState('email');
    const [email, setEmail] = useState('');
    const [emailError, setEmailError] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [startingCountdown, setStartingCountdown] = useState(RESEND_DELAY_SECONDS);
    const [passwordChangedAt, setPasswordChangedAt] = useState('');

    // Run one request with the loading and error state around it
    const sendRequest = async (request) => {
        setErrorMessage('');
        setIsSubmitting(true);

        try {
            await request();
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    const submitEmail = () => {
        if (!email.trim()) {
            setEmailError('Enter your email address.');
            return;
        }

        if (!isValidEmail(email)) {
            setEmailError('Enter a valid email address, like name@email.com.');
            return;
        }

        setEmailError('');

        return sendRequest(async () => {
            const { data } = await sendPasswordResetCode(email.trim());
            setStartingCountdown(data.resend_available_in);
            setCode('');
            setStep('code');
        });
    };

    const submitCode = () => sendRequest(async () => {
        await verifyPasswordResetCode(email.trim(), code);
        setStep('reset');
    });

    const submitNewPassword = () => {
        if (!arePasswordRulesMet(password, confirmation)) {
            return;
        }

        return sendRequest(async () => {
            const { data } = await resetPassword(email.trim(), code, password, confirmation);
            setPasswordChangedAt(data.password_changed_at);
            setStep('done');
        });
    };

    const goBackToEmail = () => {
        setErrorMessage('');
        setStep('email');
    };

    if (step === 'done') {
        const rows = [
            { name: 'Account', value: email.trim() },
            { name: 'Password changed', value: formatDateTime(passwordChangedAt) },
        ];

        return (
            <AuthCard titleId="updated-title" onSubmit={() => navigate('/login')}>
                <div className="flex flex-col items-center gap-4 text-center">
                    <SuccessMark />
                    <h1 id="updated-title" className="text-[22px] font-semibold">Password updated.</h1>
                </div>
                <DetailList rows={rows} />
                <button type="submit" className={MAIN_BUTTON}>Log in</button>
            </AuthCard>
        );
    }

    if (step === 'reset') {
        return (
            <AuthCard title="Set a new password" titleId="reset-title" onSubmit={submitNewPassword}>
                <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
                <PasswordChecklist password={password} confirmation={confirmation} />
                <PasswordField label="Confirm new password" value={confirmation} onChange={setConfirmation} autoComplete="new-password" />
                {errorMessage && <StatusMessage kind="error">{errorMessage}</StatusMessage>}
                <button type="submit" disabled={!arePasswordRulesMet(password, confirmation) || isSubmitting} className={MAIN_BUTTON}>
                    {isSubmitting ? 'Updating…' : 'Update password'}
                </button>
            </AuthCard>
        );
    }

    if (step === 'code') {
        return (
            <AuthCard title="Check your email" titleId="code-title" onSubmit={submitCode}>
                <CodeStep
                    email={email.trim()}
                    purpose={RESET_PURPOSE}
                    code={code}
                    onCodeChange={setCode}
                    isVerifying={isSubmitting}
                    errorMessage={errorMessage}
                    startingCountdown={startingCountdown}
                    onChangeEmail={goBackToEmail}
                />
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Forgot password" titleId="forgot-title" onSubmit={submitEmail}>
            <p className="-mt-2 text-sm text-muted-foreground">Enter the email you signed up with and we'll send you a 6-digit code.</p>
            <TextField label="Email" type="email" value={email} onChange={setEmail} error={emailError} placeholder="name@email.com" autoComplete="email" />
            {errorMessage && <StatusMessage kind="error">{errorMessage}</StatusMessage>}
            <button type="submit" disabled={isSubmitting} className={MAIN_BUTTON}>
                {isSubmitting ? 'Sending…' : 'Send code'}
            </button>
            <p className="text-[13px] text-center">
                <Link to="/login" className="underline">Back to log in</Link>
            </p>
        </AuthCard>
    );
}

export default ForgotPasswordPage;
