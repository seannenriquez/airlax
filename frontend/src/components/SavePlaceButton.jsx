import { useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CurrentUserContext from '../logic/currentUserContext.js';
import SavePlacePopup from './SavePlacePopup.jsx';
import { BookmarkIcon } from './Icons.jsx';
import { getSavedCityIds } from '../api/savedPlaces.js';

const BOOKMARK_ICON_SIZE = 16;
const BUTTON_CLASSES = 'inline-flex items-center gap-1.5 h-10 px-3.5 border border-border rounded-control text-sm font-medium whitespace-nowrap';

function SavePlaceButton({ city }) {
    const { currentUser } = useContext(CurrentUserContext);
    const location = useLocation();
    const [savedCityIds, setSavedCityIds] = useState([]);
    const [isPopupOpen, setIsPopupOpen] = useState(false);

    const currentUserId = currentUser === null ? null : currentUser.id;

    // Load the cities I saved
    useEffect(function loadSavedCities() {
        if (currentUserId === null) {
            return;
        }

        getSavedCityIds()
            .then(function saveIds(cityIds) {
                setSavedCityIds(cityIds);
            })
            .catch(function ignoreError() {
                setSavedCityIds([]);
            });
    }, [currentUserId]);

    if (currentUser === null) {
        const returnPath = location.pathname + location.search;

        return (
            <Link to={'/login?redirect=' + encodeURIComponent(returnPath)} className={BUTTON_CLASSES + ' bg-background'}>
                <BookmarkIcon size={BOOKMARK_ICON_SIZE} />
                Save place
            </Link>
        );
    }

    const isSaved = city !== null && savedCityIds.includes(city.id);

    return (
        <>
            {isSaved ? (
                <Link to="/saved-places" className={BUTTON_CLASSES + ' bg-muted'}>
                    <BookmarkIcon size={BOOKMARK_ICON_SIZE} filled />
                    Saved
                </Link>
            ) : (
                <button
                    type="button"
                    onClick={function openPopup() {
                        setIsPopupOpen(true);
                    }}
                    disabled={city === null}
                    className={BUTTON_CLASSES + ' bg-background'}
                >
                    <BookmarkIcon size={BOOKMARK_ICON_SIZE} />
                    Save place
                </button>
            )}
            {isPopupOpen ? (
                <SavePlacePopup
                    city={city}
                    onClose={function closePopup() {
                        setIsPopupOpen(false);
                    }}
                    onSaved={function rememberCity(cityId) {
                        setSavedCityIds(savedCityIds.concat([cityId]));
                    }}
                />
            ) : null}
        </>
    );
}

export default SavePlaceButton;
