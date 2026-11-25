function TextField({ label, value, onChange, error, type = 'text', placeholder, readOnly = false, autoComplete, inputMode, min, max }) {
    let borderClass = 'border-border';

    if (error) {
        borderClass = 'border-foreground';
    }

    return (
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            {label}
            <input
                type={type}
                value={value}
                onChange={function updateValue(event) {
                    onChange(event.target.value);
                }}
                placeholder={placeholder}
                readOnly={readOnly}
                autoComplete={autoComplete}
                inputMode={inputMode}
                min={min}
                max={max}
                aria-invalid={error ? true : false}
                className={'h-10 w-full px-3 border rounded-control text-sm font-normal ' + borderClass + (readOnly ? ' bg-muted-subtle' : ' bg-background')}
            />
            {error ? <span className="text-xs font-normal">{error}</span> : null}
        </label>
    );
}

export default TextField;
