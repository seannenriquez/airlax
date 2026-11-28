function Popup({ onClose, children, labelledBy }) {
    function handleBackdropClick(event) {
        if (event.target === event.currentTarget) {
            onClose();
        }
    }

    return (
        <div
            className="popup-fade fixed inset-0 z-[2000] bg-overlay flex items-center justify-center p-4"
            onClick={handleBackdropClick}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                className="w-full max-w-[420px] max-h-full overflow-y-auto bg-background rounded-panel p-5 flex flex-col gap-3.5"
            >
                {children}
            </div>
        </div>
    );
}

export default Popup;
