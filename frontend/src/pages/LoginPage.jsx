import { useContext, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AuthCard from '../components/AuthCard.jsx';
import TextField from '../components/TextField.jsx';
import PasswordField from '../components/PasswordField.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { login, saveToken } from '../api/auth.js';
import { getErrorMessage } from '../logic/errors.js';
import { isValidEmail } from '../logic/validation.js';
import { getSafeRedirect } from '../logic/redirects.js';

const NOT_VERIFIED_STATUS = 403;

function LoginPage() {
    const { currentUser, setCurrentUser } = useContext(CurrentUserContext);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const redirectPath = getSafeRedirect(searchParams);

    if (currentUser !== null) {
        return <Navigate to={redirectPath} replace />;
    }

    // Check the fields before sending
    function findFieldErrors() {
        const errors = {};

        if (email.trim() === '') {
            errors.email = 'Enter your email address.';
        } else if (!isValidEmail(email)) {
            errors.email = 'Enter a valid email address, like name@email.com.';
        }

        if (password === '') {
            errors.password = 'Enter your password.';
        }

        return errors;
    }

    async function submitLogin() {
        const errors = findFieldErrors();
        setFieldErrors(errors);
        setServerError('');

        if (Object.keys(errors).length > 0) {
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await login(email.trim(), password, remember);
            saveToken(response.data.token, remember);
            setCurrentUser(response.data.user);
            navigate(redirectPath, { replace: true });
        } catch (error) {
            const needsVerification = error.response && error.response.status === NOT_VERIFIED_STATUS;

            if (needsVerification) {
                navigate('/register', {
                    state: {
                        verifyEmail: email.trim(),
                        notice: getErrorMessage(error),
                    },
                });
                return;
            }

            setServerError(getErrorMessage(error));
            setIsSubmitting(false);
        }
    }

    return (
        <AuthCard title="Log in" titleId="login-title" onSubmit={submitLogin}>
            <TextField
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                error={fieldErrors.email}
                placeholder="name@email.com"
                autoComplete="email"
            />
            <PasswordField
                label="Password"
                value={password}
                onChange={setPassword}
                error={fieldErrors.password}
                autoComplete="current-password"
            />
            <div className="flex items-center justify-between text-[13px]">
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={remember}
                        onChange={function toggleRemember(event) {
                            setRemember(event.target.checked);
                        }}
                        className="w-4 h-4 accent-primary"
                    />
                    Remember me
                </label>
                <Link to="/forgot-password" className="underline">Forgot password?</Link>
            </div>
            {serverError !== '' ? <StatusMessage kind="error">{serverError}</StatusMessage> : null}
            <button
                type="submit"
                disabled={isSubmitting}
                className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
            >
                {isSubmitting ? 'Logging in…' : 'Log in'}
            </button>
            <p className="text-[13px] text-muted-foreground text-center">
                No account yet? <Link to="/register" className="text-foreground underline">Create one, it's free</Link>
            </p>
        </AuthCard>
    );
}

export default LoginPage;
