import { useContext, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import CurrentUserContext from '../logic/currentUserContext.js';
import LogoutConfirm from './LogoutConfirm.jsx';
import { AlertIcon, CityIcon, CloudIcon, GuideIcon, MapIcon, PinIcon, UsersIcon, WindIcon } from './Icons.jsx';

const LOGO_ICON_SIZE = 22;
const ADMIN_ROLE = 'admin';
const MENU_WIDTH_VARIABLE = '--side-menu-width';
const OPEN_MENU_WIDTH = '200px';
const CLOSED_MENU_WIDTH = '72px';

const PUBLIC_MENU_ITEMS = [
    {
        label: 'Map',
        path: '/',
        Icon: MapIcon,
        keepsCity: true,
    },
    {
        label: 'Forecast',
        path: '/forecast',
        Icon: CloudIcon,
        keepsCity: true,
    },
    {
        label: 'AQI guide',
        path: '/guide',
        Icon: GuideIcon,
        keepsCity: false,
    },
    {
        label: 'Saved places',
        path: '/saved-places',
        Icon: PinIcon,
        keepsCity: false,
    },
];

const ADMIN_MENU_ITEMS = [
    {
        label: 'Advisories',
        path: '/admin/advisories',
        Icon: AlertIcon,
        keepsCity: false,
    },
    {
        label: 'Cities',
        path: '/admin/cities',
        Icon: CityIcon,
        keepsCity: false,
    },
    {
        label: 'Users',
        path: '/admin/users',
        Icon: UsersIcon,
        keepsCity: false,
    },
];

// Class names for a menu link
function getMenuLinkClass({ isActive }) {
    const sharedClasses = 'flex items-center gap-3 h-11 px-3 rounded-control text-sm font-medium whitespace-nowrap';

    if (isActive) {
        return sharedClasses + ' bg-primary text-primary-foreground';
    }

    return sharedClasses + ' text-foreground hover:bg-muted';
}

// Class names for a phone menu link
function getPhoneLinkClass({ isActive }) {
    const sharedClasses = 'w-10 h-10 rounded-control flex items-center justify-center';

    if (isActive) {
        return sharedClasses + ' bg-primary text-primary-foreground';
    }

    return sharedClasses + ' text-foreground';
}

function SideMenu() {
    const { currentUser } = useContext(CurrentUserContext);
    const location = useLocation();
    const [isOpen, setIsOpen] = useState(false);
    const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);

    // Share the menu width with the pagination bar
    useEffect(function shareMenuWidth() {
        const menuWidth = isOpen ? OPEN_MENU_WIDTH : CLOSED_MENU_WIDTH;
        document.documentElement.style.setProperty(MENU_WIDTH_VARIABLE, menuWidth);
    }, [isOpen]);

    let menuItems = PUBLIC_MENU_ITEMS;

    if (currentUser !== null && currentUser.role === ADMIN_ROLE) {
        menuItems = PUBLIC_MENU_ITEMS.concat(ADMIN_MENU_ITEMS);
    }

    // Link target, keeping the chosen city
    function buildTarget(menuItem) {
        if (menuItem.keepsCity) {
            return menuItem.path + location.search;
        }

        return menuItem.path;
    }

    return (
        <>
            <nav
                aria-label="Main menu"
                className={'hidden md:flex sticky top-0 h-screen shrink-0 flex-col gap-1 px-3 py-4 bg-background border-r border-border overflow-hidden side-menu-width ' + (isOpen ? 'w-[200px]' : 'w-[72px]')}
            >
                <button
                    type="button"
                    onClick={function toggleMenu() {
                        setIsOpen(!isOpen);
                    }}
                    aria-label={isOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={isOpen}
                    className="flex items-center gap-3 h-12 mb-3 text-lg font-semibold"
                >
                    <span className="w-11 h-11 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <WindIcon size={LOGO_ICON_SIZE} />
                    </span>
                    {isOpen ? <span>Airlax</span> : null}
                </button>
                {menuItems.map(function renderMenuItem(menuItem) {
                    const Icon = menuItem.Icon;

                    return (
                        <NavLink
                            key={menuItem.path}
                            to={buildTarget(menuItem)}
                            end
                            aria-label={menuItem.label}
                            title={isOpen ? undefined : menuItem.label}
                            className={getMenuLinkClass}
                        >
                            <Icon />
                            {isOpen ? <span>{menuItem.label}</span> : null}
                        </NavLink>
                    );
                })}
                <div className="flex-1" />
                {currentUser === null ? (
                    <Link
                        to="/login"
                        aria-label="Log in"
                        className="flex items-center gap-3 h-11 px-1.5 text-sm text-muted-foreground whitespace-nowrap"
                    >
                        <span className="w-8 h-8 shrink-0 rounded-full bg-avatar" />
                        {isOpen ? <span>Log in</span> : null}
                    </Link>
                ) : (
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-3 h-11 px-1.5 text-sm whitespace-nowrap" title={currentUser.name}>
                            <span className="w-8 h-8 shrink-0 rounded-full bg-avatar" />
                            {isOpen ? <span className="truncate font-medium">{currentUser.name}</span> : null}
                        </div>
                        <button
                            type="button"
                            onClick={function askToLogOut() {
                                setIsConfirmingLogout(true);
                            }}
                            className="h-9 px-1.5 rounded-control text-sm text-muted-foreground text-left whitespace-nowrap hover:bg-muted"
                        >
                            Log out
                        </button>
                    </div>
                )}
            </nav>

            <header className="md:hidden sticky top-0 z-40 h-14 px-4 bg-background border-b border-border flex items-center justify-between gap-2">
                <Link to="/" className="flex items-center gap-2 font-semibold">
                    <span className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <WindIcon />
                    </span>
                    <span className="sr-only">Airlax home</span>
                </Link>
                <nav aria-label="Main menu" className="flex items-center gap-1">
                    {PUBLIC_MENU_ITEMS.map(function renderPhoneItem(menuItem) {
                        const Icon = menuItem.Icon;

                        return (
                            <NavLink
                                key={menuItem.path}
                                to={buildTarget(menuItem)}
                                end
                                aria-label={menuItem.label}
                                className={getPhoneLinkClass}
                            >
                                <Icon />
                            </NavLink>
                        );
                    })}
                    {currentUser === null ? (
                        <Link to="/login" aria-label="Log in" className="w-10 h-10 flex items-center justify-center">
                            <span className="w-8 h-8 rounded-full bg-avatar" />
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={function askToLogOut() {
                                setIsConfirmingLogout(true);
                            }}
                            aria-label={'Log out ' + currentUser.name}
                            className="w-10 h-10 flex items-center justify-center"
                        >
                            <span className="w-8 h-8 rounded-full bg-avatar" />
                        </button>
                    )}
                </nav>
            </header>

            {isConfirmingLogout ? (
                <LogoutConfirm
                    onClose={function closeConfirm() {
                        setIsConfirmingLogout(false);
                    }}
                />
            ) : null}
        </>
    );
}

export default SideMenu;
