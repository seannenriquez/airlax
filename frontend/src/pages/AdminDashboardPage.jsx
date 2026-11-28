import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import { SkeletonCountCards } from '../components/Skeleton.jsx';
import { getAdminSummary } from '../api/admin.js';
import { getErrorMessage } from '../logic/errors.js';

const DASHBOARD_CARD_COUNT = 5;

function AdminDashboardPage() {
    const [summaryResult, setSummaryResult] = useState(null);

    // Load the counts
    useEffect(function loadSummary() {
        getAdminSummary()
            .then(function saveSummary(summary) {
                setSummaryResult({
                    summary: summary,
                    errorMessage: '',
                });
            })
            .catch(function showError(error) {
                setSummaryResult({
                    summary: null,
                    errorMessage: getErrorMessage(error),
                });
            });
    }, []);

    let cards = [];

    if (summaryResult !== null && summaryResult.summary !== null) {
        const summary = summaryResult.summary;

        cards = [
            {
                label: 'Active cities',
                value: summary.active_cities,
                path: '/admin/cities',
            },
            {
                label: 'Advisories',
                value: summary.advisories,
                path: '/admin/advisories',
            },
            {
                label: 'Users',
                value: summary.users,
                path: '/admin/users',
            },
            {
                label: 'Admins',
                value: summary.admins,
                path: '/admin/users',
            },
            {
                label: 'Saved places',
                value: summary.saved_places,
                path: null,
            },
        ];
    }

    return (
        <AdminLayout>
            <main className="px-4 py-5 md:px-10 md:py-8 flex flex-col gap-5">
                <h1 className="sr-only md:not-sr-only text-[28px] font-semibold">Dashboard</h1>
                {summaryResult === null ? <SkeletonCountCards label="Loading counts" cardCount={DASHBOARD_CARD_COUNT} /> : null}
                {summaryResult !== null && summaryResult.errorMessage !== '' ? (
                    <StatusMessage kind="error">{summaryResult.errorMessage}</StatusMessage>
                ) : null}
                {cards.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        {cards.map(function renderCard(card) {
                            const content = (
                                <>
                                    <div className="text-[13px] text-muted-foreground">{card.label}</div>
                                    <div className="mt-1 text-[28px] font-semibold tabular-nums">{card.value}</div>
                                </>
                            );

                            if (card.path === null) {
                                return <div key={card.label} className="border border-border rounded-panel p-4">{content}</div>;
                            }

                            return (
                                <Link key={card.label} to={card.path} className="border border-border rounded-panel p-4 hover:bg-muted-subtle">
                                    {content}
                                </Link>
                            );
                        })}
                    </div>
                ) : null}
            </main>
        </AdminLayout>
    );
}

export default AdminDashboardPage;
