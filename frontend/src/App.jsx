import { Routes, Route } from 'react-router-dom';

function PlaceholderPage() {
    return (
        <main className="min-h-screen bg-muted-subtle flex items-center justify-center p-4">
            <h1 className="text-[28px] font-semibold">Airlax</h1>
        </main>
    );
}

function App() {
    return (
        <Routes>
            <Route path="*" element={<PlaceholderPage />} />
        </Routes>
    );
}

export default App;
