import { Link } from 'react-router-dom';

function ComingSoonPage({ title }) {
    return (
        <main className="min-h-screen bg-muted-subtle flex items-center justify-center px-4">
            <div className="w-full max-w-[440px] bg-background border border-border rounded-panel p-8 flex flex-col gap-6">
                <h1 className="text-[28px] font-semibold">{title}</h1>
                <Link
                    to="/"
                    className="h-10 rounded-control bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center"
                >
                    Go to the map
                </Link>
            </div>
        </main>
    );
}

export default ComingSoonPage;
