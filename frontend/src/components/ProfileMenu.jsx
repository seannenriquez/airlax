import { useEffect, useRef, useState } from 'react';
import LogoutConfirm from './LogoutConfirm.jsx';
import { LogoutIcon } from './Icons.jsx';
import { getInitials } from '../logic/names.js';

const LOGOUT_ICON_SIZE = 16;

// Popover positions
const POPOVER_PLACES = {
    right: 'left-full bottom-0 ml-3',
    below: 'top-full right-0 mt-2',
};

function ProfileMenu({ user, opensTowards, showName, subtitle }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
    const menuRef = useRef(null);

    // Close when clicking outside or pressing Escape
    useEffect(function watchOutsideClicks() {
        if (!isOpen) {
            return;
        }

        function closeOnOutsideClick(event) {
            if (menuRef.current !== null && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }

        function closeOnEscape(event) {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        }

        document.addEventListener('mousedown', closeOnOutsideClick);
        document.addEventListener('keydown', closeOnEscape);

        return function stopWatching() {
            document.removeEventListener('mousedown', closeOnOutsideClick);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [isOpen]);

    return (
        <div ref={menuRef} className="relative">
            <button
                type="button"
                onClick={function toggleMenu() {
                    setIsOpen(!isOpen);
                }}
                aria-label={'Account menu for ' + user.name}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className="flex items-center gap-3 text-left"
            >
                <span className="w-8 h-8 shrink-0 rounded-full bg-avatar text-foreground text-xs font-semibold flex items-center justify-center">
                    {getInitials(user.name)}
                </span>
                {showName ? (
                    <span className="min-w-0">
                        <span className="block text-sm font-medium truncate">{user.name}</span>
                        {subtitle ? <span className="block text-xs text-muted-foreground">{subtitle}</span> : null}
                    </span>
                ) : null}
            </button>

            {isOpen ? (
                <div role="menu" className={'absolute z-[1500] w-40 p-1 bg-background border border-border rounded-control ' + POPOVER_PLACES[opensTowards]}>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={function askToLogOut() {
                            setIsOpen(false);
                            setIsConfirmingLogout(true);
                        }}
                        className="w-full h-9 px-2.5 rounded-item text-sm font-medium text-foreground flex items-center gap-2 hover:bg-muted"
                    >
                        <LogoutIcon size={LOGOUT_ICON_SIZE} />
                        Log out
                    </button>
                </div>
            ) : null}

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

export default ProfileMenu;
