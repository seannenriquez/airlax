import { Link } from 'react-router-dom';
import { WindIcon } from './Icons.jsx';

const LOGO_ICON_SIZE = 18;

function AuthCard({ title, titleId, onSubmit, children }) {
    function handleSubmit(event) {
        event.preventDefault();
        onSubmit();
    }

    return (
        <main className="min-h-screen bg-muted-subtle px-4 py-10 md:px-6 md:py-16 flex justify-center items-center">
            <form
                onSubmit={handleSubmit}
                noValidate
                aria-labelledby={titleId}
                className="w-full max-w-[400px] bg-background border border-border rounded-panel p-6 md:p-7 flex flex-col gap-4"
            >
                <Link to="/" aria-label="Airlax home" className="flex items-center gap-2.5 text-[17px] font-semibold">
                    <span className="w-[34px] h-[34px] rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <WindIcon size={LOGO_ICON_SIZE} />
                    </span>
                    Airlax
                </Link>
                {title ? <h1 id={titleId} className="text-[22px] font-semibold">{title}</h1> : null}
                {children}
            </form>
        </main>
    );
}

export default AuthCard;
