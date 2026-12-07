import { useContext, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout.jsx';
import CitySearch from '../components/CitySearch.jsx';
import SavePlaceButton from '../components/SavePlaceButton.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonCards, SkeletonTable } from '../components/Skeleton.jsx';
import HourlyForecast from '../components/HourlyForecast.jsx';
import { WeatherIcon } from '../components/Icons.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { getCities, getCityForecast } from '../api/cities.js';
import { getPlaceForecast } from '../api/places.js';
import { buildPlaceAddress, readPlaceFromAddress } from '../logic/places.js';
import { pickStartingCity } from '../logic/cities.js';
import { getErrorMessage } from '../logic/errors.js';
import { findAqiLevel } from '../logic/aqi.js';
import { formatDayName } from '../logic/dates.js';
import DataSourceNote from '../components/DataSourceNote.jsx';
import { WEATHER_LABELS } from '../constants/options.js';

const DAY_WEATHER_ICON_SIZE = 24;

function ForecastPage() {
    const { currentUser } = useContext(CurrentUserContext);
    const [searchParams, setSearchParams] = useSearchParams();

    const [cities, setCities] = useState([]);
    const [isLoadingCities, setIsLoadingCities] = useState(true);
    const [citiesError, setCitiesError] = useState('');

    const [forecastResult, setForecastResult] = useState({
        selectionKey: null,
        forecast: null,
        errorMessage: '',
    });

    let homeCityId = null;

    if (currentUser !== null) {
        homeCityId = currentUser.home_city_id;
    }

    const requestedCityId = Number(searchParams.get('city'));
    const selectedCity = pickStartingCity(cities, requestedCityId, homeCityId);
    const selectedCityId = selectedCity === null ? null : selectedCity.id;
    const searchedPlace = readPlaceFromAddress(searchParams);
    let shownPlace = selectedCity;
    let selectionKey = selectedCityId === null ? null : 'city:' + selectedCityId;

    if (searchedPlace !== null) {
        shownPlace = searchedPlace;
        selectionKey = 'place:' + searchedPlace.latitude + ',' + searchedPlace.longitude;
    }

    // Load cities
    useEffect(function loadCities() {
        getCities()
            .then(function saveCities(loadedCities) {
                setCities(loadedCities);
            })
            .catch(function showError(error) {
                setCitiesError(getErrorMessage(error));
            })
            .finally(function stopLoading() {
                setIsLoadingCities(false);
            });
    }, []);

    // Load the forecast for the chosen city or searched place
    useEffect(function loadForecast() {
        if (selectionKey === null) {
            return;
        }

        let isStillSelected = true;
        let request;

        if (searchedPlace !== null) {
            request = getPlaceForecast(searchedPlace);
        } else {
            request = getCityForecast(selectedCityId);
        }

        request
            .then(function saveForecast(loadedForecast) {
                if (isStillSelected) {
                    setForecastResult({
                        selectionKey: selectionKey,
                        forecast: loadedForecast,
                        errorMessage: '',
                    });
                }
            })
            .catch(function showError(error) {
                if (isStillSelected) {
                    setForecastResult({
                        selectionKey: selectionKey,
                        forecast: null,
                        errorMessage: getErrorMessage(error),
                    });
                }
            });

        return function forgetOldRequest() {
            isStillSelected = false;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectionKey]);

    function pickCity(city) {
        setSearchParams({ city: String(city.id) });
    }

    function pickPlace(place) {
        setSearchParams(buildPlaceAddress(place));
    }

    const isResultForSelected = selectionKey !== null && forecastResult.selectionKey === selectionKey;
    const isLoadingForecast = selectionKey !== null && !isResultForSelected;
    const hasForecastForSelected = isResultForSelected && forecastResult.forecast !== null;
    const forecast = forecastResult.forecast;
    let forecastError = '';
    let pageTitle = 'Forecast';
    let latestReading = null;

    if (isResultForSelected) {
        forecastError = forecastResult.errorMessage;
    }

    if (shownPlace !== null) {
        pageTitle = 'Forecast for ' + shownPlace.name;
    }

    if (hasForecastForSelected) {
        latestReading = forecast.city.latest_reading;
    }

    return (
        <AppLayout>
            <main className="px-4 py-5 md:px-10 md:py-8 flex flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-[22px] md:text-[28px] font-semibold">{pageTitle}</h1>
                        {latestReading !== null ? (
                            <div className="mt-1">
                                <DataSourceNote reading={latestReading} isStale={forecast.is_stale} />
                            </div>
                        ) : null}
                    </div>
                    {cities.length > 0 ? (
                        <div className="flex items-start gap-2 w-full md:w-auto md:flex-[0_1_460px] md:justify-end">
                            <CitySearch cities={cities} onPickCity={pickCity} onPickPlace={pickPlace} />
                            {searchedPlace === null ? <SavePlaceButton city={selectedCity} /> : null}
                        </div>
                    ) : null}
                </div>

                {isLoadingCities ? (
                    <>
                        <SkeletonCards label="Loading the forecast" />
                        <SkeletonTable label="Loading the next 4 days" rowCount={4} />
                    </>
                ) : null}
                {citiesError !== '' ? <StatusMessage kind="error">{citiesError}</StatusMessage> : null}
                {!isLoadingCities && citiesError === '' && cities.length === 0 ? (
                    <EmptyState message="No cities are being tracked yet." />
                ) : null}

                {isLoadingForecast ? (
                    <>
                        <SkeletonCards label={'Loading the forecast for ' + shownPlace.name} />
                        <SkeletonTable label="Loading the next 4 days" rowCount={4} />
                    </>
                ) : null}
                {forecastError !== '' ? <StatusMessage kind="error">{forecastError}</StatusMessage> : null}

                {hasForecastForSelected ? (
                    <>
                        <section className="border border-border rounded-panel p-4 md:p-5">
                            <h2 className="text-base font-medium">Next 24 hours</h2>
                            {forecast.hours.length === 0 ? (
                                <p className="mt-3 text-sm text-muted-foreground">No hourly forecast yet for {shownPlace.name}.</p>
                            ) : (
                                <HourlyForecast key={selectedCity.id} hours={forecast.hours} />
                            )}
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
                                            <th>Weather</th>
                                            <th>High</th>
                                            <th>Low</th>
                                            <th>Rain chance</th>
                                            <th>Wind</th>
                                            <th>Expected AQI</th>
                                            <th>Mask</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {forecast.days.map(function renderDay(day, index) {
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
                ) : null}
            </main>
        </AppLayout>
    );
}

export default ForecastPage;
