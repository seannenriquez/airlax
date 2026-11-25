import Popup from './Popup.jsx';
import StatusMessage from './StatusMessage.jsx';

function ConfirmPopup({ title, text, confirmLabel, workingLabel, isWorking, errorMessage, onConfirm, onClose }) {
    return (
        <Popup onClose={onClose} labelledBy="confirm-title">
            <h2 id="confirm-title" className="text-[17px] font-semibold break-words">{title}</h2>
            {text ? <p className="text-sm text-muted-foreground">{text}</p> : null}
            {errorMessage ? <StatusMessage kind="error">{errorMessage}</StatusMessage> : null}
            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={onConfirm}
                    disabled={isWorking}
                    className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
                >
                    {isWorking ? workingLabel : confirmLabel}
                </button>
            </div>
        </Popup>
    );
}

export default ConfirmPopup;
