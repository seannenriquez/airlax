// Loading, error and empty messages
function StatusMessage({ kind, children }) {
    if (kind === 'error') {
        return (
            <div role="alert" className="border border-border rounded-control px-4 py-3 text-sm">
                {children}
            </div>
        );
    }

    return (
        <div role="status" className="px-1 py-3 text-sm text-muted-foreground">
            {children}
        </div>
    );
}

export default StatusMessage;
