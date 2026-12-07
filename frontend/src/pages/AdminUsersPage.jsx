import { useEffect, useState } from 'react';
import { AdminLayout } from '../components/Layout.jsx';
import { AddUserPopup, RecordPopup, RecordsTable, RecordsToolbar } from '../components/Records.jsx';
import { USERS_PATH, updateRecord } from '../api/admin.js';
import { getCities } from '../api/cities.js';
import { useAdminList } from '../logic/useAdminList.js';
import { formatDate, formatDateTime } from '../logic/dates.js';
import { isValidEmail } from '../logic/validation.js';
import { ROLE_FILTER_OPTIONS, ROLE_OPTIONS } from '../constants/options.js';

const SHORTEST_NAME = 2;
const NO_CITY = '';

// Problems with a user before sending them
const findUserErrors = ({ name, email }) => {
    const errors = {};

    if (name.trim().length < SHORTEST_NAME) {
        errors.name = 'The name needs at least 2 characters.';
    }

    if (!isValidEmail(email)) {
        errors.email = 'Enter a valid email address, like name@email.com.';
    }

    return errors;
};

// Form values for a user
const buildUserValues = ({ name, email, role, home_city_id }) => ({ name, email, role, home_city_id: home_city_id === null ? NO_CITY : String(home_city_id) });

// Viewer or Admin
const roleLabel = (role) => ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role;

const COLUMNS = [
    { label: 'Name', render: (user) => user.name },
    { label: 'Email', render: (user) => user.email },
    { label: 'Role', render: (user) => <span className="px-1.5 py-px rounded-tag bg-muted text-xs">{roleLabel(user.role)}</span> },
    { label: 'Verified', render: (user) => (user.email_verified_at ? 'Yes' : 'No') },
    { label: 'Created', render: (user) => formatDateTime(user.created_at) },
];

const getPhoneRow = (user) => ({ title: user.name, tag: roleLabel(user.role), detail: user.email, updatedLine: `Created ${formatDate(user.created_at)}` });

function AdminUsersPage() {
    const list = useAdminList(USERS_PATH, 'role');
    const [openUser, setOpenUser] = useState(null);
    const [isAddingUser, setIsAddingUser] = useState(false);
    const [cities, setCities] = useState([]);

    // Load cities for the home city list
    useEffect(() => {
        getCities()
            .then((loadedCities) => setCities(loadedCities))
            .catch(() => setCities([]));
    }, []);

    const cityOptions = [
        { value: NO_CITY, label: 'No home city' },
        ...cities.map((city) => ({ value: String(city.id), label: city.name })),
    ];

    const userFields = [
        { name: 'name', label: 'Full name', type: 'text' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'role', label: 'Role', type: 'select', options: ROLE_OPTIONS },
        { name: 'home_city_id', label: 'Home city', type: 'select', options: cityOptions },
    ];

    const saveUser = ({ name, email, role, home_city_id }) => updateRecord(USERS_PATH, openUser.id, {
        name: name.trim(),
        email: email.trim(),
        role,
        home_city_id: home_city_id === NO_CITY ? null : Number(home_city_id),
    });

    return (
        <AdminLayout>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <RecordsToolbar
                    title="Users"
                    list={list}
                    searchLabel="Search users"
                    addLabel="Add user"
                    onAdd={() => setIsAddingUser(true)}
                    filterLabel="Role"
                    filterOptions={ROLE_FILTER_OPTIONS}
                />
                <RecordsTable
                    list={list}
                    basePath={USERS_PATH}
                    itemName="users"
                    getRecordLabel={(user) => user.name}
                    columns={COLUMNS}
                    getPhoneRow={getPhoneRow}
                    onView={setOpenUser}
                />
            </main>

            {openUser && (
                <RecordPopup
                    recordName="User"
                    record={openUser}
                    fields={userFields}
                    startingValues={buildUserValues(openUser)}
                    validate={findUserErrors}
                    onSave={saveUser}
                    onClose={() => setOpenUser(null)}
                    onChanged={list.refresh}
                />
            )}

            {isAddingUser && <AddUserPopup onClose={() => setIsAddingUser(false)} onChanged={list.refresh} />}
        </AdminLayout>
    );
}

export default AdminUsersPage;
