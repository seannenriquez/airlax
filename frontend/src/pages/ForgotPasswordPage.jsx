import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthCard from '../components/AuthCard.jsx';
import TextField from '../components/TextField.jsx';
import PasswordField from '../components/PasswordField.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import CodeStep from '../components/CodeStep.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import { DetailList, SuccessMark } from '../components/SuccessDetails.jsx';
import { resetPassword, sendPasswordResetCode, verifyPasswordResetCode } from '../api/auth.js';
import { getErrorMessage } from '../logic/errors.js';
import { arePasswordRulesMet, isValidEmail } from '../logic/validation.js';
import { formatDateTime } from '../logic/dates.js';
import { RESEND_DELAY_SECONDS } from '../constants/options.js';

const RESET_PURPOSE = 'reset_password';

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

    async function submitEmail() {
        setErrorMessage('');

        if (email.trim() === '') {
            setEmailError('Enter your email address.');
            return;
        }

        if (!isValidEmail(email)) {
            setEmailError('Enter a valid email address, like name@email.com.');
            return;
        }

        setEmailError('');
        setIsSubmitting(true);

        try {
            const response = await sendPasswordResetCode(email.trim());
            setStartingCountdown(response.data.resend_available_in);
            setCode('');
            setStep('code');
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    }

    async function submitCode() {
        setErrorMessage('');
        setIsSubmitting(true);

        try {
            await verifyPasswordResetCode(email.trim(), code);
            setStep('reset');
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    }

    async function submitNewPassword() {
        if (!arePasswordRulesMet(password, confirmation)) {
            return;
        }

        setErrorMessage('');
        setIsSubmitting(true);

        try {
            const response = await resetPassword(email.trim(), code, password, confirmation);
            setPasswordChangedAt(response.data.password_changed_at);
            setStep('done');
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    }

    if (step === 'done') {
        return (
            <AuthCard titleId="updated-title" onSubmit={function goToLogin() {
                navigate('/login');
            }}>
                <div className="flex flex-col items-center gap-4 text-center">
                    <SuccessMark />
                    <h1 id="updated-title" className="text-[22px] font-semibold">Password updated.</h1>
                </div>
                <DetailList
                    rows={[
                        {
                            name: 'Account',
                            value: email.trim(),
                        },
                        {
                            name: 'Password changed',
                            value: formatDateTime(passwordChangedAt),
                        },
                    ]}
                />
                <button type="submit" className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium">
                    Log in
                </button>
            </AuthCard>
        );
    }

    if (step === 'reset') {
        const isPasswordReady = arePasswordRulesMet(password, confirmation);

        return (
            <AuthCard title="Set a new password" titleId="reset-title" onSubmit={submitNewPassword}>
                <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
                <PasswordChecklist password={password} confirmation={confirmation} />
                <PasswordField label="Confirm new password" value={confirmation} onChange={setConfirmation} autoComplete="new-password" />
                {errorMessage !== '' ? <StatusMessage kind="error">{errorMessage}</StatusMessage> : null}
                <button
                    type="submit"
                    disabled={!isPasswordReady || isSubmitting}
                    className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
                >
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
                    onChangeEmail={function goBack() {
                        setErrorMessage('');
                        setStep('email');
                    }}
                />
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Forgot password" titleId="forgot-title" onSubmit={submitEmail}>
            <p className="-mt-2 text-sm text-muted-foreground">Enter the email you signed up with and we'll send you a 6-digit code.</p>
            <TextField
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                error={emailError}
                placeholder="name@email.com"
                autoComplete="email"
            />
            {errorMessage !== '' ? <StatusMessage kind="error">{errorMessage}</StatusMessage> : null}
            <button
                type="submit"
                disabled={isSubmitting}
                className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
            >
                {isSubmitting ? 'Sending…' : 'Send code'}
            </button>
            <p className="text-[13px] text-center">
                <Link to="/login" className="underline">Back to log in</Link>
            </p>
        </AuthCard>
    );
}

export default ForgotPasswordPage;
