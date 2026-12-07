import { useContext, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppLayout } from '../components/Layout.jsx';
import { AdvisoryCard, CitySearch, DataSourceNote, MetroManilaMap, StatisticsCard } from '../components/AirQuality.jsx';
import { SavePlaceButton } from '../components/Records.jsx';
import { EmptyState, SkeletonBlock, SkeletonPanel, SkeletonStatistics, StatusMessage } from '../components/Feedback.jsx';
import { MinusIcon, PlusIcon } from '../components/Icons.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { getCities, getCity, refreshCity } from '../api/cities.js';
import { getPlaceConditions } from '../api/places.js';
import { getSavedTowns } from '../api/savedPlaces.js';
import { pickStartingCity } from '../logic/cities.js';
import { buildPlaceAddress, buildPlaceQuery, readPlaceFromAddress } from '../logic/places.js';
import { getErrorMessage } from '../logic/errors.js';
import { MAP_LAYERS } from '../constants/options.js';
import { LARGEST_ZOOM, SMALLEST_ZOOM, STARTING_ZOOM } from '../constants/map.js';

const COORDINATE_DECIMALS = 4;
const ZOOM_ICON_SIZE = 18;
const SEARCHED_PLACE_OPTION = 'searched';
const ZOOM_BUTTON = 'w-[34px] h-[34px] rounded-control border border-border bg-background text-foreground flex items-center justify-center disabled:text-disabled';

// Advisory and Main Statistics, Main Statistics first on phones
function AirQualityCards({ statistics, advisory }) {
    return (
        <div className="flex flex-col gap-4">
            {statistics}
            <div className="md:order-first">{advisory}</div>
        </div>
    );
}

function HomePage() {
    const { currentUser } = useContext(CurrentUserContext);
    const [searchParams, setSearchParams] = useSearchParams();
    const [cities, setCities] = useState([]);
    const [isLoadingCities, setIsLoadingCities] = useState(true);
    const [citiesError, setCitiesError] = useState('');
    const [result, setResult] = useState({ selectionKey: null, details: null, errorMessage: '' });
    const [mapLayer, setMapLayer] = useState('aqi');
    const [zoom, setZoom] = useState(STARTING_ZOOM);
    const [savedTownsResult, setSavedTownsResult] = useState({ userId: null, towns: [] });
    const [savedTownsVersion, setSavedTownsVersion] = useState(0);

    const selectedCity = pickStartingCity(cities, Number(searchParams.get('city')), currentUser?.home_city_id);
    const searchedPlace = readPlaceFromAddress(searchParams);
    const shownPlace = searchedPlace ?? selectedCity;

    let selectionKey = selectedCity ? `city:${selectedCity.id}` : null;

    if (searchedPlace) {
        selectionKey = `place:${searchedPlace.latitude},${searchedPlace.longitude}`;
    }

    // Load cities
    useEffect(() => {
        getCities()
            .then((loadedCities) => setCities(loadedCities))
            .catch((error) => setCitiesError(getErrorMessage(error)))
            .finally(() => setIsLoadingCities(false));
    }, []);

    // Load the towns outside Metro Manila I saved
    const currentUserId = currentUser?.id ?? null;

    useEffect(() => {
        if (currentUserId === null) {
            return;
        }

        getSavedTowns()
            .then((towns) => setSavedTownsResult({ userId: currentUserId, towns }))
            .catch(() => setSavedTownsResult({ userId: currentUserId, towns: [] }));
    }, [currentUserId, savedTownsVersion]);

    const savedTowns = savedTownsResult.userId === currentUserId ? savedTownsResult.towns : [];

    // Load the chosen city or searched place
    useEffect(() => {
        if (!selectionKey) {
            return;
        }

        let isStillSelected = true;
        const request = searchedPlace ? getPlaceConditions(searchedPlace) : getCity(selectedCity.id);

        request
            .then((details) => isStillSelected && setResult({ selectionKey, details, errorMessage: '' }))
            .catch((error) => isStillSelected && setResult({ selectionKey, details: null, errorMessage: getErrorMessage(error) }));

        return () => {
            isStillSelected = false;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectionKey]);

    // Fetch new data for the shown place, keeping the old data if it fails
    const refreshDetails = async () => {
        const refreshedKey = selectionKey;
        const details = searchedPlace ? await getPlaceConditions(searchedPlace, true) : await refreshCity(selectedCity.id);

        setResult((current) => (current.selectionKey === refreshedKey ? { selectionKey: refreshedKey, details, errorMessage: '' } : current));

        if (!searchedPlace) {
            getCities().then((loadedCities) => setCities(loadedCities)).catch(() => {});
        }
    };

    const pickCity = (city) => setSearchParams({ city: String(city.id) });
    const pickPlace = (place) => setSearchParams(buildPlaceAddress(place));
    const pickTown = (town) => pickPlace({ name: town.name, province: '', latitude: town.latitude, longitude: town.longitude });

    const isResultForSelected = Boolean(selectionKey) && result.selectionKey === selectionKey;
    const isLoadingPlace = Boolean(selectionKey) && !isResultForSelected;
    const details = isResultForSelected ? result.details : null;
    const placeError = isResultForSelected ? result.errorMessage : '';
    const latestReading = details?.city.latest_reading ?? null;

    let forecastPath = '/forecast';

    if (searchedPlace) {
        forecastPath = `/forecast?${buildPlaceQuery(searchedPlace)}`;
    } else if (selectedCity) {
        forecastPath = `/forecast?city=${selectedCity.id}`;
    }

    let locationValue = selectedCity ? String(selectedCity.id) : '';

    if (searchedPlace) {
        locationValue = SEARCHED_PLACE_OPTION;
    }

    return (
        <AppLayout>
            <div className="lg:flex lg:h-screen">
                <section className="relative bg-muted-subtle p-4 md:p-6 lg:flex-1 lg:min-w-0 lg:p-0 lg:overflow-hidden" aria-label="Map">
                    <div className="relative z-20 mb-3 lg:absolute lg:top-5 lg:left-6 lg:right-6 lg:mb-0 lg:max-w-[340px]">
                        <CitySearch cities={cities} onPickCity={pickCity} onPickPlace={pickPlace} />
                    </div>

                    <div className="relative isolate w-full h-[420px] border border-border rounded-panel overflow-hidden bg-muted-subtle lg:absolute lg:inset-0 lg:h-auto lg:border-0 lg:rounded-none">
                        {isLoadingCities ? (
                            <div role="status" className="absolute inset-0">
                                <span className="sr-only">Loading the map</span>
                                <SkeletonBlock className="w-full h-full rounded-none" />
                            </div>
                        ) : (
                            <MetroManilaMap
                                cities={cities}
                                savedTowns={savedTowns}
                                selectedCityId={searchedPlace ? null : selectedCity?.id}
                                searchedPlace={searchedPlace ? (details?.city ?? searchedPlace) : null}
                                layer={mapLayer}
                                zoom={zoom}
                                onZoomChange={setZoom}
                                onPickCity={pickCity}
                                onPickTown={pickTown}
                            />
                        )}
                    </div>

                    <div className="relative z-20 mt-3 flex flex-wrap items-center justify-between gap-3 lg:absolute lg:bottom-6 lg:left-6 lg:right-6 lg:mt-0">
                        <div className="flex p-[3px] bg-background border border-border rounded-panel" role="group" aria-label="What the markers show">
                            {MAP_LAYERS.map((layer) => (
                                <button
                                    key={layer.value}
                                    type="button"
                                    onClick={() => setMapLayer(layer.value)}
                                    aria-pressed={layer.value === mapLayer}
                                    className={`h-[34px] px-3.5 rounded-[7px] text-[13px] font-medium ${layer.value === mapLayer ? 'bg-primary text-primary-foreground' : 'text-foreground'}`}
                                >
                                    {layer.label}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-4 text-[13px] text-muted-foreground tabular-nums">
                            {shownPlace && (
                                <span className="flex gap-3.5">
                                    <span>Lat {shownPlace.latitude.toFixed(COORDINATE_DECIMALS)}</span>
                                    <span>Lon {shownPlace.longitude.toFixed(COORDINATE_DECIMALS)}</span>
                                </span>
                            )}
                            <div className="flex gap-1.5">
                                <button type="button" onClick={() => setZoom(Math.min(LARGEST_ZOOM, zoom + 1))} disabled={zoom >= LARGEST_ZOOM} aria-label="Zoom in" className={ZOOM_BUTTON}>
                                    <PlusIcon size={ZOOM_ICON_SIZE} />
                                </button>
                                <button type="button" onClick={() => setZoom(Math.max(SMALLEST_ZOOM, zoom - 1))} disabled={zoom <= SMALLEST_ZOOM} aria-label="Zoom out" className={ZOOM_BUTTON}>
                                    <MinusIcon size={ZOOM_ICON_SIZE} />
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                <aside className="bg-background border-t border-border p-4 md:p-6 flex flex-col gap-4 lg:w-[440px] lg:shrink-0 lg:border-t-0 lg:border-l lg:overflow-y-auto">
                    <div>
                        <h1 className="sr-only md:not-sr-only text-[22px] font-semibold">Weather Air Advisory</h1>
                        {latestReading && (
                            <div className="md:mt-1">
                                <DataSourceNote key={selectionKey} reading={latestReading} isStale={details.is_stale} onRefresh={refreshDetails} />
                            </div>
                        )}
                        {cities.length > 0 && (
                            <div className="flex items-end gap-2 mt-3.5">
                                <label className="flex flex-col gap-1.5 flex-1 min-w-0 text-xs font-medium">
                                    Location
                                    <select
                                        value={locationValue}
                                        onChange={(event) => event.target.value !== SEARCHED_PLACE_OPTION && setSearchParams({ city: event.target.value })}
                                        className="h-10 px-3 border border-border rounded-control bg-background text-sm font-normal"
                                    >
                                        {searchedPlace && <option value={SEARCHED_PLACE_OPTION}>{searchedPlace.name}</option>}
                                        {cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
                                    </select>
                                </label>
                                <SavePlaceButton key={selectionKey} city={searchedPlace ? details?.city : selectedCity} onSaved={() => setSavedTownsVersion(savedTownsVersion + 1)} />
                            </div>
                        )}
                    </div>

                    {isLoadingCities && <AirQualityCards statistics={<SkeletonStatistics label="Loading air quality" />} advisory={<SkeletonPanel label="Loading the advisory" />} />}
                    {citiesError && <StatusMessage kind="error">{citiesError}</StatusMessage>}
                    {!isLoadingCities && !citiesError && cities.length === 0 && <EmptyState message="No cities are being tracked yet." />}

                    {isLoadingPlace && <AirQualityCards statistics={<SkeletonStatistics label={`Loading air quality for ${shownPlace.name}`} />} advisory={<SkeletonPanel label="Loading the advisory" />} />}
                    {placeError && <StatusMessage kind="error">{placeError}</StatusMessage>}
                    {details && !latestReading && <EmptyState message={`No readings yet for ${shownPlace.name}.`} />}

                    {latestReading && (
                        <AirQualityCards
                            statistics={<StatisticsCard placeName={details.city.name} forecastPath={forecastPath} reading={latestReading} recentReadings={details.readings} layer={mapLayer} />}
                            advisory={<AdvisoryCard advisory={details.advisory} aqi={latestReading.aqi} />}
                        />
                    )}

                    {!currentUser && (
                        <div className="bg-muted-subtle border border-border rounded-panel px-[18px] py-4 flex flex-col gap-2.5">
                            <p className="text-sm leading-normal">Save your home, school or work to get advice for your own places.</p>
                            <div className="flex items-center gap-3.5">
                                <Link to="/register" className="h-10 px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium flex items-center">Create free account</Link>
                                <Link to="/login" className="text-sm">Log in</Link>
                            </div>
                        </div>
                    )}
                </aside>
            </div>
        </AppLayout>
    );
}

export default HomePage;
