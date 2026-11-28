function EmptyState({ message }) {
    return (
        <div role="status" className="flex-1 min-h-[40vh] px-4 py-10 flex items-center justify-center text-center">
            <p className="max-w-[340px] text-sm text-muted-foreground leading-normal">{message}</p>
        </div>
    );
}

export default EmptyState;
