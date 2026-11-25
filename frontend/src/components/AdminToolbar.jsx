import { useState } from 'react';
import { ChevronLeftIcon, FilterIcon, PlusIcon, SearchIcon, TrashIcon } from './Icons.jsx';

const ICON_SIZE = 18;
const SEARCH_ICON_SIZE = 16;

function AdminToolbar({ title, list, searchLabel, addLabel, onAdd, filterLabel, filterOptions }) {
    const [isPhoneSearchOpen, setIsPhoneSearchOpen] = useState(false);
    const [isPhoneFilterOpen, setIsPhoneFilterOpen] = useState(false);
    const hasFilter = Boolean(filterOptions);

    if (list.isShowingDeleted) {
        return (
            <div className="px-4 pt-4 md:p-0 flex items-center gap-2">
                <button
                    type="button"
                    onClick={function goBack() {
                        list.showDeleted(false);
                    }}
                    aria-label={'Back to ' + title.toLowerCase()}
                    className="w-10 h-10 border border-border rounded-control flex items-center justify-center"
                >
                    <ChevronLeftIcon size={ICON_SIZE} />
                </button>
                <h1 className="text-[22px] md:text-[28px] font-semibold">Recently deleted</h1>
            </div>
        );
    }

    const searchBox = (
        <div className="relative w-full md:w-[280px]">
            <label>
                <span className="sr-only">{searchLabel}</span>
                <input
                    type="search"
                    value={list.searchText}
                    onChange={function updateSearch(event) {
                        list.updateSearch(event.target.value);
                    }}
                    placeholder={searchLabel}
                    className="w-full h-10 pl-9 pr-3 border border-border rounded-control bg-background text-sm"
                />
            </label>
            <span className="absolute left-3 top-3 text-muted-foreground pointer-events-none">
                <SearchIcon size={SEARCH_ICON_SIZE} />
            </span>
        </div>
    );

    const filterSelect = hasFilter ? (
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <span className="md:sr-only">{filterLabel}</span>
            <select
                value={list.filter}
                onChange={function chooseFilter(event) {
                    list.updateFilter(event.target.value);
                }}
                aria-label={filterLabel}
                className="h-10 px-3 border border-border rounded-control bg-background text-sm text-foreground"
            >
                {filterOptions.map(function renderOption(option) {
                    return <option key={option.value} value={option.value}>{option.label}</option>;
                })}
            </select>
        </label>
    ) : null;

    return (
        <>
            <div className="hidden md:flex items-center justify-between gap-3">
                <h1 className="text-[28px] font-semibold">{title}</h1>
                <div className="flex items-center gap-2">
                    {searchBox}
                    {filterSelect}
                    <button
                        type="button"
                        onClick={function showDeleted() {
                            list.showDeleted(true);
                        }}
                        className="h-10 px-3.5 border border-border rounded-control text-sm font-medium whitespace-nowrap tabular-nums"
                    >
                        Deleted ({list.deletedTotal})
                    </button>
                    <button
                        type="button"
                        onClick={onAdd}
                        className="h-10 px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium flex items-center gap-1.5 whitespace-nowrap"
                    >
                        <PlusIcon size={SEARCH_ICON_SIZE} />
                        {addLabel}
                    </button>
                </div>
            </div>

            <div className="md:hidden px-4 pt-4 flex flex-col gap-3">
                <h1 className="sr-only">{title}</h1>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={function toggleSearch() {
                            setIsPhoneSearchOpen(!isPhoneSearchOpen);
                        }}
                        aria-label="Search"
                        aria-expanded={isPhoneSearchOpen}
                        className={'w-10 h-10 border border-border rounded-control flex items-center justify-center ' + (isPhoneSearchOpen ? 'bg-muted' : '')}
                    >
                        <SearchIcon size={ICON_SIZE} />
                    </button>
                    {hasFilter ? (
                        <button
                            type="button"
                            onClick={function toggleFilter() {
                                setIsPhoneFilterOpen(!isPhoneFilterOpen);
                            }}
                            aria-label={list.isFiltered ? 'Filter, one filter on' : 'Filter'}
                            aria-expanded={isPhoneFilterOpen}
                            className={'relative w-10 h-10 border border-border rounded-control flex items-center justify-center ' + (isPhoneFilterOpen ? 'bg-muted' : '')}
                        >
                            <FilterIcon size={ICON_SIZE} />
                            {list.isFiltered ? <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" /> : null}
                        </button>
                    ) : null}
                    <button
                        type="button"
                        onClick={function showDeleted() {
                            list.showDeleted(true);
                        }}
                        aria-label={'Recently deleted (' + list.deletedTotal + ')'}
                        className="w-10 h-10 border border-border rounded-control flex items-center justify-center"
                    >
                        <TrashIcon size={ICON_SIZE} />
                    </button>
                    <div className="flex-1" />
                    <button
                        type="button"
                        onClick={onAdd}
                        aria-label={addLabel}
                        className="w-10 h-10 rounded-control bg-primary text-primary-foreground flex items-center justify-center"
                    >
                        <PlusIcon size={ICON_SIZE} />
                    </button>
                </div>
                {isPhoneSearchOpen ? searchBox : null}
                {isPhoneFilterOpen ? filterSelect : null}
            </div>
        </>
    );
}

export default AdminToolbar;
