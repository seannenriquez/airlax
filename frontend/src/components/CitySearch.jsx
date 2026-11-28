import { useState } from 'react';
import { SearchIcon } from './Icons.jsx';

const SEARCH_ICON_SIZE = 16;

function CitySearch({ cities, onPickCity }) {
    const [searchText, setSearchText] = useState('');

    const trimmedSearch = searchText.trim().toLowerCase();
    const hasSearch = trimmedSearch !== '';

    const matchingCities = cities.filter(function matchesSearch(city) {
        return city.name.toLowerCase().includes(trimmedSearch);
    });

    function pickCity(city) {
        setSearchText('');
        onPickCity(city);
    }

    function handleKeyDown(event) {
        if (event.key === 'Escape') {
            setSearchText('');
        }
    }

    return (
        <div className="relative w-full md:max-w-[320px]">
            <label>
                <span className="sr-only">Search a city</span>
                <input
                    type="search"
                    value={searchText}
                    onChange={function updateSearch(event) {
                        setSearchText(event.target.value);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Search a city"
                    className="w-full h-10 pl-9 pr-3 border border-border rounded-control bg-background text-sm"
                />
            </label>
            <span className="absolute left-3 top-3 text-muted-foreground pointer-events-none">
                <SearchIcon size={SEARCH_ICON_SIZE} />
            </span>
            {hasSearch ? (
                <div className="absolute z-20 top-[46px] left-0 right-0 bg-background border border-border rounded-panel p-1">
                    {matchingCities.map(function renderMatch(city) {
                        return (
                            <button
                                key={city.id}
                                type="button"
                                onClick={function choose() {
                                    pickCity(city);
                                }}
                                className="w-full h-[38px] px-2.5 rounded-item flex items-center justify-between text-sm text-left hover:bg-muted"
                            >
                                <span>{city.name}</span>
                                {city.latest_reading ? (
                                    <span className="text-xs text-muted-foreground tabular-nums">AQI {city.latest_reading.aqi}</span>
                                ) : null}
                            </button>
                        );
                    })}
                    {matchingCities.length === 0 ? (
                        <div className="p-2.5 text-[13px] text-muted-foreground">No city matches “{searchText.trim()}”</div>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}

export default CitySearch;
