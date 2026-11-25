import { useState } from 'react';
import Popup from './Popup.jsx';
import TextField from './TextField.jsx';
import PasswordField from './PasswordField.jsx';
import PasswordChecklist from './PasswordChecklist.jsx';
import StatusMessage from './StatusMessage.jsx';
import { DetailList, SuccessMark } from './SuccessDetails.jsx';
import { USERS_PATH, createRecord } from '../api/admin.js';
import { getErrorMessage } from '../logic/errors.js';
import { arePasswordRulesMet, isValidEmail } from '../logic/validation.js';
import { readServerFieldErrors } from '../logic/placeValidation.js';
import { formatDateTime } from '../logic/dates.js';
import { ROLE_OPTIONS } from '../constants/options.js';

const SHORTEST_NAME = 2;
const VIEWER_ROLE = 'viewer';

function AddUserPopup({ onClose, onChanged }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState(VIEWER_ROLE);
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [createdUser, setCreatedUser] = useState(null);
    const [resultMessage, setResultMessage] = useState('');

    const isReady = name.trim().length >= SHORTEST_NAME
        && isValidEmail(email)
        && arePasswordRulesMet(password, confirmation);

    async function createUser(event) {
        event.preventDefault();

        if (!isReady) {
            return;
        }

        setIsSaving(true);
        setFieldErrors({});
        setServerError('');

        try {
            const response = await createRecord(USERS_PATH, {
                name: name.trim(),
                email: email.trim(),
                role: role,
                password: password,
                password_confirmation: confirmation,
            });
            setCreatedUser(response.data);
            setResultMessage(response.message);
            onChanged();
        } catch (error) {
            setFieldErrors(readServerFieldErrors(error));
            setServerError(getErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    }

    if (createdUser !== null) {
        return (
            <Popup onClose={onClose} labelledBy="user-created-title">
                <SuccessMark />
                <h2 id="user-created-title" className="text-[17px] font-semibold">{resultMessage}</h2>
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
                            name: 'Role',
                            value: createdUser.role === VIEWER_ROLE ? 'Viewer' : 'Admin',
                        },
                        {
                            name: 'Created',
                            value: formatDateTime(createdUser.created_at),
                        },
                    ]}
                />
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-[38px] px-[18px] rounded-control bg-primary text-primary-foreground text-sm font-medium"
                    >
                        Done
                    </button>
                </div>
            </Popup>
        );
    }

    return (
        <Popup onClose={onClose} labelledBy="add-user-title">
            <form onSubmit={createUser} noValidate className="flex flex-col gap-3.5">
                <h2 id="add-user-title" className="text-[17px] font-semibold">Add user</h2>
                <TextField label="Full name" value={name} onChange={setName} error={fieldErrors.name} autoComplete="off" />
                <TextField
                    label="Email"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    error={fieldErrors.email || (email !== '' && !isValidEmail(email) ? 'Enter a valid email address, like name@email.com.' : '')}
                    placeholder="name@email.com"
                    autoComplete="off"
                />
                <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                    Role
                    <select
                        value={role}
                        onChange={function chooseRole(event) {
                            setRole(event.target.value);
                        }}
                        className="h-10 px-3 border border-border rounded-control bg-background text-sm font-normal"
                    >
                        {ROLE_OPTIONS.map(function renderOption(option) {
                            return <option key={option.value} value={option.value}>{option.label}</option>;
                        })}
                    </select>
                </label>
                <PasswordField label="Password" value={password} onChange={setPassword} error={fieldErrors.password} autoComplete="new-password" />
                <PasswordChecklist password={password} confirmation={confirmation} />
                <PasswordField label="Confirm password" value={confirmation} onChange={setConfirmation} autoComplete="new-password" />
                {serverError !== '' && Object.keys(fieldErrors).length === 0 ? (
                    <StatusMessage kind="error">{serverError}</StatusMessage>
                ) : null}
                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={!isReady || isSaving}
                        className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
                    >
                        {isSaving ? 'Creating…' : 'Create user'}
                    </button>
                </div>
            </form>
        </Popup>
    );
}

export default AddUserPopup;
