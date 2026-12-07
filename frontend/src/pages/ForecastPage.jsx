import { useContext, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLayout } from '../components/Layout.jsx';
import { CitySearch, DataSourceNote, HourlyForecast } from '../components/AirQuality.jsx';
import { SavePlaceButton } from '../components/Records.jsx';
import { EmptyState, SkeletonCards, SkeletonTable, StatusMessage } from '../components/Feedback.jsx';
import { WeatherIcon } from '../components/Icons.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { getCities, getCityForecast, refreshCity } from '../api/cities.js';
import { getPlaceForecast } from '../api/places.js';
import { buildPlaceAddress, readPlaceFromAddress } from '../logic/places.js';
import { pickStartingCity } from '../logic/cities.js';
import { getErrorMessage } from '../logic/errors.js';
import { findAqiLevel } from '../logic/aqi.js';
import { formatDayName } from '../logic/dates.js';
import { WEATHER_LABELS } from '../constants/options.js';

const DAY_WEATHER_ICON_SIZE = 24;
const DAY_COLUMNS = ['Weather', 'High', 'Low', 'Rain chance', 'Wind', 'Expected AQI', 'Mask'];

function ForecastPage() {
    const { currentUser } = useContext(CurrentUserContext);
    const [searchParams, setSearchParams] = useSearchParams();
    const [cities, setCities] = useState([]);
    const [isLoadingCities, setIsLoadingCities] = useState(true);
    const [citiesError, setCitiesError] = useState('');
    const [result, setResult] = useState({ selectionKey: null, forecast: null, errorMessage: '' });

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

    // Load the forecast for the chosen city or searched place
    useEffect(() => {
        if (!selectionKey) {
            return;
        }

        let isStillSelected = true;
        const request = searchedPlace ? getPlaceForecast(searchedPlace) : getCityForecast(selectedCity.id);

        request
            .then((forecast) => isStillSelected && setResult({ selectionKey, forecast, errorMessage: '' }))
            .catch((error) => isStillSelected && setResult({ selectionKey, forecast: null, errorMessage: getErrorMessage(error) }));

        return () => {
            isStillSelected = false;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectionKey]);

    // Fetch new data for the shown place, keeping the old forecast if it fails
    const refreshForecast = async () => {
        const refreshedKey = selectionKey;
        let newForecast;

        if (searchedPlace) {
            newForecast = await getPlaceForecast(searchedPlace, true);
        } else {
            await refreshCity(selectedCity.id);
            newForecast = await getCityForecast(selectedCity.id);
        }

        setResult((current) => (current.selectionKey === refreshedKey ? { selectionKey: refreshedKey, forecast: newForecast, errorMessage: '' } : current));
    };

    const pickCity = (city) => setSearchParams({ city: String(city.id) });
    const pickPlace = (place) => setSearchParams(buildPlaceAddress(place));

    const isResultForSelected = Boolean(selectionKey) && result.selectionKey === selectionKey;
    const isLoadingForecast = Boolean(selectionKey) && !isResultForSelected;
    const forecast = isResultForSelected ? result.forecast : null;
    const forecastError = isResultForSelected ? result.errorMessage : '';
    const latestReading = forecast?.city.latest_reading ?? null;

    return (
        <AppLayout>
            <main className="px-4 py-5 md:px-10 md:py-8 flex flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-[22px] md:text-[28px] font-semibold">{shownPlace ? `Forecast for ${shownPlace.name}` : 'Forecast'}</h1>
                        {latestReading && (
                            <div className="mt-1">
                                <DataSourceNote key={selectionKey} reading={latestReading} isStale={forecast.is_stale} onRefresh={refreshForecast} />
                            </div>
                        )}
                    </div>
                    {cities.length > 0 && (
                        <div className="flex items-start gap-2 w-full md:w-auto md:flex-[0_1_460px] md:justify-end">
                            <CitySearch cities={cities} onPickCity={pickCity} onPickPlace={pickPlace} />
                            <SavePlaceButton key={selectionKey} city={searchedPlace ? forecast?.city : selectedCity} />
                        </div>
                    )}
                </div>

                {isLoadingCities && (
                    <>
                        <SkeletonCards label="Loading the forecast" />
                        <SkeletonTable label="Loading the next 4 days" rowCount={4} />
                    </>
                )}
                {citiesError && <StatusMessage kind="error">{citiesError}</StatusMessage>}
                {!isLoadingCities && !citiesError && cities.length === 0 && <EmptyState message="No cities are being tracked yet." />}

                {isLoadingForecast && (
                    <>
                        <SkeletonCards label={`Loading the forecast for ${shownPlace.name}`} />
                        <SkeletonTable label="Loading the next 4 days" rowCount={4} />
                    </>
                )}
                {forecastError && <StatusMessage kind="error">{forecastError}</StatusMessage>}

                {forecast && (
                    <>
                        <section className="border border-border rounded-panel p-4 md:p-5">
                            <h2 className="text-base font-medium">Next 24 hours</h2>
                            {forecast.hours.length === 0
                                ? <p className="mt-3 text-sm text-muted-foreground">No hourly forecast yet for {shownPlace.name}.</p>
                                : <HourlyForecast key={selectionKey} hours={forecast.hours} />}
                        </section>

                        <section className="border border-border rounded-panel overflow-x-auto">
                            <h2 className="px-5 pt-[18px] pb-1.5 text-base font-medium">Next 4 days</h2>
                            {forecast.days.length === 0 ? (
                                <p className="px-5 pb-5 text-sm text-muted-foreground">No daily forecast yet for {shownPlace.name}.</p>
                            ) : (
                                <table className="data-table w-full min-w-[720px] border-collapse">
                                    <thead>
                                        <tr>
                                            <th className="pl-5">Day</th>
                                            {DAY_COLUMNS.map((column) => <th key={column}>{column}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {forecast.days.map((day, index) => {
                                            const level = findAqiLevel(day.aqi);

                                            return (
                                                <tr key={day.date}>
                                                    <td className="pl-5 font-medium">{formatDayName(day.date, index)}</td>
                                                    <td>
                                                        <div className="flex items-center gap-2">
                                                            <WeatherIcon weather={day.weather} size={DAY_WEATHER_ICON_SIZE} />
                                                            <span>{WEATHER_LABELS[day.weather]}</span>
                                                        </div>
                                                    </td>
                                                    <td className="tabular-nums">{Math.round(day.high)}°C</td>
                                                    <td className="tabular-nums text-muted-foreground">{Math.round(day.low)}°C</td>
                                                    <td className="tabular-nums">{day.rain_chance}%</td>
                                                    <td className="tabular-nums">{Math.round(day.wind_speed)} km/h</td>
                                                    <td className="tabular-nums">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            {day.aqi}
                                                            <span className="px-1.5 py-px rounded-tag bg-muted text-xs whitespace-nowrap">{level.name}</span>
                                                        </span>
                                                    </td>
                                                    <td className={level.maskNeeded ? 'font-semibold' : ''}>{level.forecastMask}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </section>
                        <p className="text-xs text-muted-foreground">
                            Weather and air quality data: <a href="https://open-meteo.com/" className="underline">Open-Meteo</a> (CAMS)
                        </p>
                    </>
                )}
            </main>
        </AppLayout>
    );
}

export default ForecastPage;
