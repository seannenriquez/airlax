import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../components/Layout.jsx';
import { SkeletonCountCards, StatusMessage } from '../components/Feedback.jsx';
import { getAdminSummary } from '../api/admin.js';
import { getErrorMessage } from '../logic/errors.js';

const DASHBOARD_CARD_COUNT = 5;

// The count cards, with where each one goes
const buildCards = (summary) => [
    { label: 'Active cities', value: summary.active_cities, path: '/admin/cities' },
    { label: 'Advisories', value: summary.advisories, path: '/admin/advisories' },
    { label: 'Users', value: summary.users, path: '/admin/users' },
    { label: 'Admins', value: summary.admins, path: '/admin/users' },
    { label: 'Saved places', value: summary.saved_places, path: null },
];

function AdminDashboardPage() {
    const [summaryResult, setSummaryResult] = useState(null);

    // Load the counts
    useEffect(() => {
        getAdminSummary()
            .then((summary) => setSummaryResult({ summary, errorMessage: '' }))
            .catch((error) => setSummaryResult({ summary: null, errorMessage: getErrorMessage(error) }));
    }, []);

    const cards = summaryResult?.summary ? buildCards(summaryResult.summary) : [];

    return (
        <AdminLayout>
            <main className="px-4 py-5 md:px-10 md:py-8 flex flex-col gap-5">
                <h1 className="sr-only md:not-sr-only text-[28px] font-semibold">Dashboard</h1>
                {!summaryResult && <SkeletonCountCards label="Loading counts" cardCount={DASHBOARD_CARD_COUNT} />}
                {summaryResult?.errorMessage && <StatusMessage kind="error">{summaryResult.errorMessage}</StatusMessage>}
                {cards.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        {cards.map(({ label, value, path }) => {
                            const content = (
                                <>
                                    <div className="text-[13px] text-muted-foreground">{label}</div>
                                    <div className="mt-1 text-[28px] font-semibold tabular-nums">{value}</div>
                                </>
                            );

                            return path
                                ? <Link key={label} to={path} className="border border-border rounded-panel p-4 hover:bg-muted-subtle">{content}</Link>
                                : <div key={label} className="border border-border rounded-panel p-4">{content}</div>;
                        })}
                    </div>
                )}
            </main>
        </AdminLayout>
    );
}

export default AdminDashboardPage;
