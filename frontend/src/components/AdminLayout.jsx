import { useContext, useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import CurrentUserContext from '../logic/currentUserContext.js';
import LogoutConfirm from './LogoutConfirm.jsx';
import { AlertIcon, ChevronLeftIcon, ChevronRightIcon, CityIcon, LogoutIcon, MapIcon, MenuIcon, UsersIcon, WindIcon } from './Icons.jsx';

const LOGO_ICON_SIZE = 18;
const MENU_WIDTH_VARIABLE = '--side-menu-width';
const OPEN_MENU_WIDTH = '232px';
const CLOSED_MENU_WIDTH = '64px';

const ADMIN_MENU_ITEMS = [
    {
        label: 'Dashboard',
        path: '/admin',
        Icon: MapIcon,
    },
    {
        label: 'Cities',
        path: '/admin/cities',
        Icon: CityIcon,
    },
    {
        label: 'Advisories',
        path: '/admin/advisories',
        Icon: AlertIcon,
    },
    {
        label: 'Users',
        path: '/admin/users',
        Icon: UsersIcon,
    },
];

// Class names for a menu link
function getMenuLinkClass({ isActive }) {
    const sharedClasses = 'flex items-center gap-3 h-10 px-2.5 rounded-control text-sm font-medium whitespace-nowrap';

    if (isActive) {
        return sharedClasses + ' bg-primary text-primary-foreground';
    }

    return sharedClasses + ' text-foreground hover:bg-muted';
}

function AdminLayout({ children }) {
    const { currentUser } = useContext(CurrentUserContext);
    const [isOpen, setIsOpen] = useState(true);
    const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState(false);
    const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);

    // Share the menu width with the pagination bar
    useEffect(function shareMenuWidth() {
        const menuWidth = isOpen ? OPEN_MENU_WIDTH : CLOSED_MENU_WIDTH;
        document.documentElement.style.setProperty(MENU_WIDTH_VARIABLE, menuWidth);
    }, [isOpen]);

    if (currentUser === null) {
        return null;
    }

    const menuLinks = ADMIN_MENU_ITEMS.map(function renderMenuItem(menuItem) {
        const Icon = menuItem.Icon;

        return (
            <NavLink
                key={menuItem.path}
                to={menuItem.path}
                end
                aria-label={menuItem.label}
                title={isOpen ? undefined : menuItem.label}
                onClick={function closePhoneMenu() {
                    setIsPhoneMenuOpen(false);
                }}
                className={getMenuLinkClass}
            >
                <Icon />
                <span className={isOpen ? '' : 'md:hidden'}>{menuItem.label}</span>
            </NavLink>
        );
    });

    const accountBlock = (
        <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 px-1" title={currentUser.name}>
                <span className="w-8 h-8 shrink-0 rounded-full bg-avatar" />
                <span className={'min-w-0 ' + (isOpen ? '' : 'md:hidden')}>
                    <span className="block text-sm font-medium truncate">{currentUser.name}</span>
                    <span className="block text-xs text-muted-foreground">Admin</span>
                </span>
            </div>
            <button
                type="button"
                onClick={function askToLogOut() {
                    setIsConfirmingLogout(true);
                }}
                aria-label="Log out"
                className="h-9 rounded-control bg-muted text-sm font-medium text-foreground whitespace-nowrap flex items-center justify-center"
            >
                <span className={isOpen ? '' : 'md:hidden'}>Log out</span>
                <span className={isOpen ? 'hidden' : 'hidden md:inline'}><LogoutIcon size={LOGO_ICON_SIZE} /></span>
            </button>
        </div>
    );

    return (
        <div className="min-h-screen md:flex">
            <nav
                aria-label="Admin menu"
                className={'hidden md:flex sticky top-0 h-screen shrink-0 flex-col gap-1 p-3 bg-background border-r border-border overflow-hidden side-menu-width ' + (isOpen ? 'w-[232px]' : 'w-16')}
            >
                <div className="flex items-center justify-between gap-2 h-11 mb-3">
                    <Link to="/" aria-label="Airlax map" className="flex items-center gap-2.5 font-semibold">
                        <span className="w-[34px] h-[34px] shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                            <WindIcon size={LOGO_ICON_SIZE} />
                        </span>
                        {isOpen ? <span>Airlax</span> : null}
                    </Link>
                    {isOpen ? (
                        <button
                            type="button"
                            onClick={function closeMenu() {
                                setIsOpen(false);
                            }}
                            aria-label="Collapse menu"
                            className="w-8 h-8 rounded-control text-muted-foreground flex items-center justify-center hover:bg-muted"
                        >
                            <ChevronLeftIcon size={LOGO_ICON_SIZE} />
                        </button>
                    ) : null}
                </div>
                {isOpen ? null : (
                    <button
                        type="button"
                        onClick={function openMenu() {
                            setIsOpen(true);
                        }}
                        aria-label="Expand menu"
                        className="h-10 rounded-control text-muted-foreground flex items-center justify-center hover:bg-muted"
                    >
                        <ChevronRightIcon size={LOGO_ICON_SIZE} />
                    </button>
                )}
                {menuLinks}
                <div className="flex-1" />
                {accountBlock}
            </nav>

            <header className="md:hidden sticky top-0 z-40 h-14 px-4 bg-background border-b border-border flex items-center gap-3">
                <button
                    type="button"
                    onClick={function togglePhoneMenu() {
                        setIsPhoneMenuOpen(!isPhoneMenuOpen);
                    }}
                    aria-label={isPhoneMenuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={isPhoneMenuOpen}
                    className="w-10 h-10 -ml-2 rounded-control flex items-center justify-center"
                >
                    <MenuIcon />
                </button>
                <span className="font-semibold">Airlax</span>
            </header>
            {isPhoneMenuOpen ? (
                <nav aria-label="Admin menu" className="md:hidden sticky top-14 z-30 bg-background border-b border-border p-3 flex flex-col gap-1">
                    {menuLinks}
                    <div className="pt-3 mt-2 border-t border-border">{accountBlock}</div>
                </nav>
            ) : null}

            <div className="flex-1 min-w-0">
                {children}
            </div>

            {isConfirmingLogout ? (
                <LogoutConfirm
                    onClose={function closeConfirm() {
                        setIsConfirmingLogout(false);
                    }}
                />
            ) : null}
        </div>
    );
}

export default AdminLayout;
