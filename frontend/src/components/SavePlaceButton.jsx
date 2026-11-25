import { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CurrentUserContext from '../logic/currentUserContext.js';
import { BookmarkIcon } from './Icons.jsx';

const BOOKMARK_ICON_SIZE = 16;

function SavePlaceButton() {
    const { currentUser } = useContext(CurrentUserContext);
    const location = useLocation();

    let destination = '/saved-places';

    if (currentUser === null) {
        const returnPath = location.pathname + location.search;
        destination = '/login?redirect=' + encodeURIComponent(returnPath);
    }

    return (
        <Link
            to={destination}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 border border-border rounded-control bg-background text-sm font-medium whitespace-nowrap"
        >
            <BookmarkIcon size={BOOKMARK_ICON_SIZE} />
            Save place
        </Link>
    );
}

export default SavePlaceButton;
