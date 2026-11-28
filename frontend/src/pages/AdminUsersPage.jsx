import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import AdminToolbar from '../components/AdminToolbar.jsx';
import AdminRecords from '../components/AdminRecords.jsx';
import RecordPopup from '../components/RecordPopup.jsx';
import AddUserPopup from '../components/AddUserPopup.jsx';
import { USERS_PATH, updateRecord } from '../api/admin.js';
import { getCities } from '../api/cities.js';
import { useAdminList } from '../logic/useAdminList.js';
import { formatDate, formatDateTime } from '../logic/dates.js';
import { isValidEmail } from '../logic/validation.js';
import { ROLE_FILTER_OPTIONS, ROLE_OPTIONS } from '../constants/options.js';

const SHORTEST_NAME = 2;
const NO_CITY = '';

// Problems with a user before sending them
function findUserErrors(values) {
    const errors = {};

    if (values.name.trim().length < SHORTEST_NAME) {
        errors.name = 'The name needs at least 2 characters.';
    }

    if (!isValidEmail(values.email)) {
        errors.email = 'Enter a valid email address, like name@email.com.';
    }

    return errors;
}

// Form values for a user
function buildUserValues(user) {
    return {
        name: user.name,
        email: user.email,
        role: user.role,
        home_city_id: user.home_city_id === null ? NO_CITY : String(user.home_city_id),
    };
}

// Viewer or Admin
function roleLabel(role) {
    for (const option of ROLE_OPTIONS) {
        if (option.value === role) {
            return option.label;
        }
    }

    return role;
}

function AdminUsersPage() {
    const list = useAdminList(USERS_PATH, 'role');
    const [openUser, setOpenUser] = useState(null);
    const [isAddingUser, setIsAddingUser] = useState(false);
    const [cities, setCities] = useState([]);

    // Load cities for the home city list
    useEffect(function loadCities() {
        getCities()
            .then(function saveCities(loadedCities) {
                setCities(loadedCities);
            })
            .catch(function ignoreError() {
                setCities([]);
            });
    }, []);

    const cityOptions = [
        {
            value: NO_CITY,
            label: 'No home city',
        },
    ].concat(cities.map(function toOption(city) {
        return {
            value: String(city.id),
            label: city.name,
        };
    }));

    const userFields = [
        {
            name: 'name',
            label: 'Full name',
            type: 'text',
        },
        {
            name: 'email',
            label: 'Email',
            type: 'email',
        },
        {
            name: 'role',
            label: 'Role',
            type: 'select',
            options: ROLE_OPTIONS,
        },
        {
            name: 'home_city_id',
            label: 'Home city',
            type: 'select',
            options: cityOptions,
        },
    ];

    async function saveUser(values) {
        return updateRecord(USERS_PATH, openUser.id, {
            name: values.name.trim(),
            email: values.email.trim(),
            role: values.role,
            home_city_id: values.home_city_id === NO_CITY ? null : Number(values.home_city_id),
        });
    }

    const columns = [
        {
            label: 'Name',
            render: function renderName(user) {
                return user.name;
            },
        },
        {
            label: 'Email',
            render: function renderEmail(user) {
                return user.email;
            },
        },
        {
            label: 'Role',
            render: function renderRole(user) {
                return <span className="px-1.5 py-px rounded-tag bg-muted text-xs">{roleLabel(user.role)}</span>;
            },
        },
        {
            label: 'Verified',
            render: function renderVerified(user) {
                return user.email_verified_at ? 'Yes' : 'No';
            },
        },
        {
            label: 'Created',
            render: function renderCreated(user) {
                return formatDateTime(user.created_at);
            },
        },
    ];

    return (
        <AdminLayout>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <AdminToolbar
                    title="Users"
                    list={list}
                    searchLabel="Search users"
                    addLabel="Add user"
                    onAdd={function addUser() {
                        setIsAddingUser(true);
                    }}
                    filterLabel="Role"
                    filterOptions={ROLE_FILTER_OPTIONS}
                />
                <AdminRecords
                    list={list}
                    basePath={USERS_PATH}
                    itemName="users"
                    getRecordLabel={function label(user) {
                        return user.name;
                    }}
                    columns={columns}
                    getPhoneRow={function phoneRow(user) {
                        return {
                            title: user.name,
                            tag: roleLabel(user.role),
                            detail: user.email,
                            updatedLine: 'Created ' + formatDate(user.created_at),
                        };
                    }}
                    onView={setOpenUser}
                />
            </main>

            {openUser !== null ? (
                <RecordPopup
                    recordName="User"
                    record={openUser}
                    fields={userFields}
                    startingValues={buildUserValues(openUser)}
                    validate={findUserErrors}
                    onSave={saveUser}
                    onClose={function closeUser() {
                        setOpenUser(null);
                    }}
                    onChanged={list.refresh}
                />
            ) : null}

            {isAddingUser ? (
                <AddUserPopup
                    onClose={function closeAddUser() {
                        setIsAddingUser(false);
                    }}
                    onChanged={list.refresh}
                />
            ) : null}
        </AdminLayout>
    );
}

export default AdminUsersPage;
