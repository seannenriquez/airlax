import { startTransition, useContext, useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import CurrentUserContext from '../logic/currentUserContext.js';
import { ConfirmPopup, SkeletonPanel } from './Feedback.jsx';
import { AlertIcon, ChevronLeftIcon, ChevronRightIcon, CityIcon, CloudIcon, GuideIcon, LogoutIcon, MapIcon, MenuIcon, PinIcon, UsersIcon, WindIcon } from './Icons.jsx';
import { clearSavedToken, getCurrentUser, hasSavedToken, logout } from '../api/auth.js';
import { getErrorMessage } from '../logic/errors.js';
import { getInitials } from '../logic/names.js';

const ADMIN_ROLE = 'admin';
const MENU_WIDTH_VARIABLE = '--side-menu-width';
const LOGO_ICON_SIZE = 22;
const SMALL_LOGO_ICON_SIZE = 18;
const LOGOUT_ICON_SIZE = 16;

const PUBLIC_MENU_ITEMS = [
    { label: 'Map', path: '/', Icon: MapIcon, keepsPlace: true },
    { label: 'Forecast', path: '/forecast', Icon: CloudIcon, keepsPlace: true },
    { label: 'AQI guide', path: '/guide', Icon: GuideIcon },
    { label: 'Saved places', path: '/saved-places', Icon: PinIcon },
];

const ADMIN_LINKS_IN_PUBLIC_MENU = [
    { label: 'Advisories', path: '/admin/advisories', Icon: AlertIcon },
    { label: 'Cities', path: '/admin/cities', Icon: CityIcon },
    { label: 'Users', path: '/admin/users', Icon: UsersIcon },
];

const ADMIN_MENU_ITEMS = [
    { label: 'Dashboard', path: '/admin', Icon: MapIcon },
    { label: 'Cities', path: '/admin/cities', Icon: CityIcon },
    { label: 'Advisories', path: '/admin/advisories', Icon: AlertIcon },
    { label: 'Users', path: '/admin/users', Icon: UsersIcon },
];

// Popover positions for the profile menu
const POPOVER_PLACES = {
    right: 'left-full bottom-0 ml-3',
    below: 'top-full right-0 mt-2',
};

// Black background for the active menu link
const activeLinkClass = (baseClasses) => ({ isActive }) => `${baseClasses} ${isActive ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`;

// Tell the pagination bar how wide the side menu is
const useShareMenuWidth = (width) => {
    useEffect(() => {
        document.documentElement.style.setProperty(MENU_WIDTH_VARIABLE, width);
    }, [width]);
};

// Loads the logged in user once and shares it with every page
export function CurrentUserProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [isCheckingUser, setIsCheckingUser] = useState(hasSavedToken());

    useEffect(() => {
        if (!hasSavedToken()) {
            return;
        }

        getCurrentUser()
            .then((user) => setCurrentUser(user))
            .catch(() => {
                clearSavedToken();
                setCurrentUser(null);
            })
            .finally(() => setIsCheckingUser(false));
    }, []);

    return (
        <CurrentUserContext.Provider value={{ currentUser, isCheckingUser, setCurrentUser }}>
            {children}
        </CurrentUserContext.Provider>
    );
}

// Ask before logging out
function LogoutConfirm({ onClose }) {
    const { setCurrentUser } = useContext(CurrentUserContext);
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const confirmLogout = async () => {
        setIsLoggingOut(true);
        setErrorMessage('');

        try {
            await logout();
            clearSavedToken();
            onClose();
            navigate('/');
            startTransition(() => setCurrentUser(null));
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
            setIsLoggingOut(false);
        }
    };

    return (
        <ConfirmPopup
            title="Log out?"
            confirmLabel="Log out"
            workingLabel="Logging out…"
            isWorking={isLoggingOut}
            errorMessage={errorMessage}
            onConfirm={confirmLogout}
            onClose={onClose}
        />
    );
}

// Grey circle with initials that opens a Log out popover
function ProfileMenu({ user, opensTowards, showName, subtitle }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
    const menuRef = useRef(null);

    // Close when clicking outside or pressing Escape
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const closeOnOutsideClick = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', closeOnOutsideClick);
        document.addEventListener('keydown', closeOnEscape);

        return () => {
            document.removeEventListener('mousedown', closeOnOutsideClick);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [isOpen]);

    return (
        <div ref={menuRef} className="relative">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-label={`Account menu for ${user.name}`}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className="flex items-center gap-3 text-left"
            >
                <span className="w-8 h-8 shrink-0 rounded-full bg-avatar text-foreground text-xs font-semibold flex items-center justify-center">
                    {getInitials(user.name)}
                </span>
                {showName && (
                    <span className="min-w-0">
                        <span className="block text-sm font-medium truncate">{user.name}</span>
                        {subtitle && <span className="block text-xs text-muted-foreground">{subtitle}</span>}
                    </span>
                )}
            </button>

            {isOpen && (
                <div role="menu" className={`absolute z-[1500] w-40 p-1 bg-background border border-border rounded-control ${POPOVER_PLACES[opensTowards]}`}>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setIsOpen(false);
                            setIsConfirmingLogout(true);
                        }}
                        className="w-full h-9 px-2.5 rounded-item text-sm font-medium text-foreground flex items-center gap-2 hover:bg-muted"
                    >
                        <LogoutIcon size={LOGOUT_ICON_SIZE} />
                        Log out
                    </button>
                </div>
            )}

            {isConfirmingLogout && <LogoutConfirm onClose={() => setIsConfirmingLogout(false)} />}
        </div>
    );
}

// Side menu on desktop, top bar on phones
function SideMenu() {
    const { currentUser } = useContext(CurrentUserContext);
    const location = useLocation();
    const [isOpen, setIsOpen] = useState(false);

    useShareMenuWidth(isOpen ? '200px' : '72px');

    const isAdmin = currentUser?.role === ADMIN_ROLE;
    const menuItems = isAdmin ? [...PUBLIC_MENU_ITEMS, ...ADMIN_LINKS_IN_PUBLIC_MENU] : PUBLIC_MENU_ITEMS;

    // Map and Forecast keep the chosen city or place
    const linkTarget = (menuItem) => (menuItem.keepsPlace ? menuItem.path + location.search : menuItem.path);

    return (
        <>
            <nav aria-label="Main menu" className={`hidden md:flex sticky top-0 z-30 h-screen shrink-0 flex-col gap-1 px-3 py-4 bg-background border-r border-border side-menu-width ${isOpen ? 'w-[200px]' : 'w-[72px]'}`}>
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    aria-label={isOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={isOpen}
                    className="flex items-center gap-3 h-12 mb-3 text-lg font-semibold"
                >
                    <span className="w-11 h-11 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <WindIcon size={LOGO_ICON_SIZE} />
                    </span>
                    {isOpen && <span className="truncate min-w-0">Airlax</span>}
                </button>
                {menuItems.map(({ label, path, Icon, keepsPlace }) => (
                    <NavLink
                        key={path}
                        to={linkTarget({ path, keepsPlace })}
                        end
                        aria-label={label}
                        title={isOpen ? undefined : label}
                        className={activeLinkClass('flex items-center gap-3 h-11 px-3 rounded-control text-sm font-medium whitespace-nowrap')}
                    >
                        <Icon />
                        {isOpen && <span className="truncate min-w-0">{label}</span>}
                    </NavLink>
                ))}
                <div className="flex-1" />
                {currentUser ? (
                    <div className="px-1.5 py-1.5">
                        <ProfileMenu user={currentUser} opensTowards="right" showName={isOpen} />
                    </div>
                ) : (
                    <Link to="/login" aria-label="Log in" className="flex items-center gap-3 h-11 px-1.5 text-sm text-muted-foreground whitespace-nowrap">
                        <span className="w-8 h-8 shrink-0 rounded-full bg-avatar" />
                        {isOpen && <span className="truncate min-w-0">Log in</span>}
                    </Link>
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
                    {PUBLIC_MENU_ITEMS.map(({ label, path, Icon, keepsPlace }) => (
                        <NavLink key={path} to={linkTarget({ path, keepsPlace })} end aria-label={label} className={activeLinkClass('w-10 h-10 rounded-control flex items-center justify-center')}>
                            <Icon />
                        </NavLink>
                    ))}
                    {currentUser ? (
                        <div className="w-10 h-10 flex items-center justify-center">
                            <ProfileMenu user={currentUser} opensTowards="below" showName={false} />
                        </div>
                    ) : (
                        <Link to="/login" aria-label="Log in" className="w-10 h-10 flex items-center justify-center">
                            <span className="w-8 h-8 rounded-full bg-avatar" />
                        </Link>
                    )}
                </nav>
            </header>
        </>
    );
}

// Page frame for the public pages
export function AppLayout({ children }) {
    return (
        <div className="min-h-screen md:flex">
            <SideMenu />
            <div className="flex-1 min-w-0">{children}</div>
        </div>
    );
}

// Keeps logged-out people and viewers out of admin pages
export function AdminRoute({ children }) {
    const { currentUser, isCheckingUser } = useContext(CurrentUserContext);
    const location = useLocation();

    if (isCheckingUser) {
        return (
            <main className="p-6 max-w-3xl">
                <SkeletonPanel label="Checking your account" lineCount={4} />
            </main>
        );
    }

    if (!currentUser) {
        return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
    }

    if (currentUser.role !== ADMIN_ROLE) {
        return <Navigate to="/" replace />;
    }

    return children;
}

// Page frame for the admin pages, with a collapsible sidebar
export function AdminLayout({ children }) {
    const { currentUser } = useContext(CurrentUserContext);
    const [isOpen, setIsOpen] = useState(true);
    const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState(false);

    useShareMenuWidth(isOpen ? '232px' : '64px');

    if (!currentUser) {
        return null;
    }

    const menuLinks = ADMIN_MENU_ITEMS.map(({ label, path, Icon }) => (
        <NavLink
            key={path}
            to={path}
            end
            aria-label={label}
            title={isOpen ? undefined : label}
            onClick={() => setIsPhoneMenuOpen(false)}
            className={activeLinkClass('flex items-center gap-3 h-10 px-2.5 rounded-control text-sm font-medium whitespace-nowrap')}
        >
            <Icon />
            <span className={`truncate min-w-0 ${isOpen ? '' : 'md:hidden'}`}>{label}</span>
        </NavLink>
    ));

    const accountBlock = (
        <div className="px-1">
            <ProfileMenu user={currentUser} opensTowards={isPhoneMenuOpen ? 'below' : 'right'} showName={isOpen || isPhoneMenuOpen} subtitle="Admin" />
        </div>
    );

    return (
        <div className="min-h-screen md:flex">
            <nav aria-label="Admin menu" className={`hidden md:flex sticky top-0 z-30 h-screen shrink-0 flex-col gap-1 p-3 bg-background border-r border-border side-menu-width ${isOpen ? 'w-[232px]' : 'w-16'}`}>
                <div className="flex items-center justify-between gap-2 h-11 mb-3">
                    <Link to="/" aria-label="Airlax map" className="flex items-center gap-2.5 font-semibold">
                        <span className="w-[34px] h-[34px] shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                            <WindIcon size={SMALL_LOGO_ICON_SIZE} />
                        </span>
                        {isOpen && <span>Airlax</span>}
                    </Link>
                    {isOpen && (
                        <button type="button" onClick={() => setIsOpen(false)} aria-label="Collapse menu" className="w-8 h-8 rounded-control text-muted-foreground flex items-center justify-center hover:bg-muted">
                            <ChevronLeftIcon size={SMALL_LOGO_ICON_SIZE} />
                        </button>
                    )}
                </div>
                {!isOpen && (
                    <button type="button" onClick={() => setIsOpen(true)} aria-label="Expand menu" className="h-10 rounded-control text-muted-foreground flex items-center justify-center hover:bg-muted">
                        <ChevronRightIcon size={SMALL_LOGO_ICON_SIZE} />
                    </button>
                )}
                {menuLinks}
                <div className="flex-1" />
                {accountBlock}
            </nav>

            <header className="md:hidden sticky top-0 z-40 h-14 px-4 bg-background border-b border-border flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => setIsPhoneMenuOpen(!isPhoneMenuOpen)}
                    aria-label={isPhoneMenuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={isPhoneMenuOpen}
                    className="w-10 h-10 -ml-2 rounded-control flex items-center justify-center"
                >
                    <MenuIcon />
                </button>
                <span className="font-semibold">Airlax</span>
            </header>
            {isPhoneMenuOpen && (
                <nav aria-label="Admin menu" className="md:hidden sticky top-14 z-30 bg-background border-b border-border p-3 flex flex-col gap-1">
                    {menuLinks}
                    <div className="pt-3 mt-2 border-t border-border">{accountBlock}</div>
                </nav>
            )}

            <div className="flex-1 min-w-0">{children}</div>
        </div>
    );
}
