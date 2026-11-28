import { useContext, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthCard from '../components/AuthCard.jsx';
import TextField from '../components/TextField.jsx';
import PasswordField from '../components/PasswordField.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import CodeStep from '../components/CodeStep.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import { DetailList, SuccessMark } from '../components/SuccessDetails.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { register, saveToken, verifyRegistration } from '../api/auth.js';
import { getCities } from '../api/cities.js';
import { getErrorMessage } from '../logic/errors.js';
import { arePasswordRulesMet, isValidEmail } from '../logic/validation.js';
import { pickStartingCity } from '../logic/cities.js';
import { formatDateTime } from '../logic/dates.js';
import { readServerFieldErrors } from '../logic/placeValidation.js';
import { RESEND_DELAY_SECONDS } from '../constants/options.js';

const REGISTER_PURPOSE = 'register';
const SHORTEST_NAME = 2;

function RegisterPage() {
    const { currentUser, setCurrentUser } = useContext(CurrentUserContext);
    const navigate = useNavigate();
    const location = useLocation();

    let arrivedToVerify = '';
    let arrivalNotice = '';

    if (location.state && location.state.verifyEmail) {
        arrivedToVerify = location.state.verifyEmail;
        arrivalNotice = location.state.notice || '';
    }

    const [step, setStep] = useState(arrivedToVerify !== '' ? 'code' : 'form');
    const [name, setName] = useState('');
    const [email, setEmail] = useState(arrivedToVerify);
    const [homeCityId, setHomeCityId] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [cities, setCities] = useState([]);
    const [citiesError, setCitiesError] = useState('');

    const [code, setCode] = useState('');
    const [codeError, setCodeError] = useState(arrivalNotice);
    const [isVerifying, setIsVerifying] = useState(false);
    const [createdUser, setCreatedUser] = useState(null);

    // Load cities for the home city list
    useEffect(function loadCities() {
        getCities()
            .then(function saveCities(loadedCities) {
                setCities(loadedCities);
            })
            .catch(function showError(error) {
                setCitiesError(getErrorMessage(error));
            });
    }, []);

    if (currentUser !== null && step !== 'done') {
        return <Navigate to="/" replace />;
    }

    let chosenHomeCityId = homeCityId;

    if (chosenHomeCityId === '' && cities.length > 0) {
        chosenHomeCityId = String(pickStartingCity(cities, null, null).id);
    }

    const isFormComplete = name.trim().length >= SHORTEST_NAME
        && isValidEmail(email)
        && chosenHomeCityId !== ''
        && arePasswordRulesMet(password, confirmation);

    async function submitAccount() {
        if (!isFormComplete) {
            return;
        }

        setIsSubmitting(true);
        setServerError('');
        setFieldErrors({});

        try {
            await register({
                name: name.trim(),
                email: email.trim(),
                home_city_id: Number(chosenHomeCityId),
                password: password,
                password_confirmation: confirmation,
            });
            setCode('');
            setCodeError('');
            setStep('code');
        } catch (error) {
            setFieldErrors(readServerFieldErrors(error));
            setServerError(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    }

    async function submitCode() {
        setIsVerifying(true);
        setCodeError('');

        try {
            const response = await verifyRegistration(email.trim(), code);
            saveToken(response.data.token, false);
            setCreatedUser(response.data.user);
            setStep('done');
            setCurrentUser(response.data.user);
        } catch (error) {
            setCodeError(getErrorMessage(error));
        } finally {
            setIsVerifying(false);
        }
    }

    function goBackToForm() {
        setStep('form');
        setCode('');
        setCodeError('');
    }

    if (step === 'done' && createdUser !== null) {
        let homeCityName = '';

        if (createdUser.home_city) {
            homeCityName = createdUser.home_city.name;
        }

        return (
            <AuthCard titleId="created-title" onSubmit={function finish() {
                navigate('/');
            }}>
                <div className="flex flex-col items-center gap-4 text-center">
                    <SuccessMark />
                    <h1 id="created-title" className="text-[22px] font-semibold">Account created.</h1>
                </div>
                <DetailList
                    rows={[
                        {
                            name: 'Full name',
                            value: createdUser.name,
                        },
                        {
                            name: 'Email',
                            value: createdUser.email,
                        },
                        {
                            name: 'Home city',
                            value: homeCityName,
                        },
                        {
                            name: 'Created',
                            value: formatDateTime(createdUser.created_at),
                        },
                    ]}
                />
                <button type="submit" className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium">
                    Done
                </button>
            </AuthCard>
        );
    }

    if (step === 'code') {
        return (
            <AuthCard title="Check your email" titleId="code-title" onSubmit={submitCode}>
                <CodeStep
                    email={email.trim()}
                    purpose={REGISTER_PURPOSE}
                    code={code}
                    onCodeChange={setCode}
                    isVerifying={isVerifying}
                    errorMessage={codeError}
                    startingCountdown={arrivedToVerify !== '' ? 0 : RESEND_DELAY_SECONDS}
                    onChangeEmail={goBackToForm}
                />
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Create your account" titleId="register-title" onSubmit={submitAccount}>
            <TextField
                label="Full name"
                value={name}
                onChange={setName}
                error={fieldErrors.name}
                autoComplete="name"
            />
            <TextField
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                error={fieldErrors.email || (email !== '' && !isValidEmail(email) ? 'Enter a valid email address, like name@email.com.' : '')}
                placeholder="name@email.com"
                autoComplete="email"
            />
            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                Home city
                <select
                    value={chosenHomeCityId}
                    onChange={function chooseCity(event) {
                        setHomeCityId(event.target.value);
                    }}
                    disabled={cities.length === 0}
                    className="h-10 px-3 border border-border rounded-control bg-background text-sm font-normal"
                >
                    {cities.length === 0 ? <option value="">Loading cities…</option> : null}
                    {cities.map(function renderOption(city) {
                        return <option key={city.id} value={city.id}>{city.name}</option>;
                    })}
                </select>
                {fieldErrors.home_city_id ? <span className="text-xs font-normal">{fieldErrors.home_city_id}</span> : null}
            </label>
            {citiesError !== '' ? <StatusMessage kind="error">{citiesError}</StatusMessage> : null}
            <PasswordField
                label="Password"
                value={password}
                onChange={setPassword}
                error={fieldErrors.password}
                autoComplete="new-password"
            />
            <PasswordChecklist password={password} confirmation={confirmation} />
            <PasswordField
                label="Confirm password"
                value={confirmation}
                onChange={setConfirmation}
                autoComplete="new-password"
            />
            {serverError !== '' ? <StatusMessage kind="error">{serverError}</StatusMessage> : null}
            <button
                type="submit"
                disabled={!isFormComplete || isSubmitting}
                className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
            >
                {isSubmitting ? 'Creating account…' : 'Create account'}
            </button>
            <p className="text-[13px] text-muted-foreground text-center">
                Already have an account? <Link to="/login" className="text-foreground underline">Log in</Link>
            </p>
        </AuthCard>
    );
}

export default RegisterPage;
