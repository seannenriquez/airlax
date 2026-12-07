<?php

namespace App\Http\Controllers;

use App\Models\City;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminCityController extends Controller
{
    private const CITIES_PER_PAGE = 10;

    private const SOUTHMOST_LATITUDE = 14.3;

    private const NORTHMOST_LATITUDE = 14.9;

    private const WESTMOST_LONGITUDE = 120.8;

    private const EASTMOST_LONGITUDE = 121.2;

    private const FIELD_LABELS = [
        'name' => 'Name',
        'latitude' => 'Latitude',
        'longitude' => 'Longitude',
        'is_active' => 'Active',
    ];

    private const CITY_MESSAGES = [
        'name.required' => 'Enter the city name.',
        'name.min' => 'The city name needs at least 2 characters.',
        'name.max' => 'Keep the city name under 100 characters.',
        'name.unique' => 'A city with this name already exists, maybe in Recently deleted.',
        'latitude.required' => 'Enter the latitude.',
        'latitude.numeric' => 'The latitude must be a number, like 14.676.',
        'latitude.between' => 'The latitude must be inside Metro Manila, between 14.3 and 14.9.',
        'longitude.required' => 'Enter the longitude.',
        'longitude.numeric' => 'The longitude must be a number, like 121.044.',
        'longitude.between' => 'The longitude must be inside Metro Manila, between 120.8 and 121.2.',
        'is_active.required' => 'Say if the city is active.',
        'is_active.boolean' => 'Active must be yes or no.',
    ];

    // Admin

    // All cities, with search and status filter
    public function getAdminCities(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'search' => [
                'nullable',
                'string',
                'max:100',
            ],
            'status' => [
                'nullable',
                'string',
                'in:all,active,inactive',
            ],
            'page' => [
                'nullable',
                'integer',
                'min:1',
            ],
        ], [
            'search.max' => 'Keep the search under 100 characters.',
            'status.in' => 'The status can only be all, active or inactive.',
            'page.integer' => 'The page must be a number.',
            'page.min' => 'The page must be 1 or more.',
        ]);

        $query = City::with('latestReading')->where('is_featured', true);

        if (!empty($validatedData['search'])) {
            $query->where('name', 'like', '%' . $validatedData['search'] . '%');
        }

        if (!empty($validatedData['status']) && $validatedData['status'] === 'active') {
            $query->where('is_active', true);
        }

        if (!empty($validatedData['status']) && $validatedData['status'] === 'inactive') {
            $query->where('is_active', false);
        }

        $cities = $query->orderBy('name')->paginate(self::CITIES_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $cities->total() . ' cities found.',
            'data' => $cities,
        ], 200);
    }

    // Add a city
    public function createCity(Request $request): JsonResponse
    {
        $validatedData = $request->validate($this->cityRules(null), self::CITY_MESSAGES);

        $city = City::create([
            'name' => $validatedData['name'],
            'latitude' => $validatedData['latitude'],
            'longitude' => $validatedData['longitude'],
            'is_active' => $validatedData['is_active'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'City "' . $city->name . '" created.',
            'data' => $city,
        ], 201);
    }

    // Change a city
    public function updateCity(Request $request, int $id): JsonResponse
    {
        $validatedData = $request->validate($this->cityRules($id), self::CITY_MESSAGES);

        $city = City::find($id);

        if ($city === null) {
            return $this->cityNotFound();
        }

        $city->name = $validatedData['name'];
        $city->latitude = $validatedData['latitude'];
        $city->longitude = $validatedData['longitude'];
        $city->is_active = $validatedData['is_active'];

        if (!$city->isDirty()) {
            return response()->json([
                'success' => false,
                'message' => 'Nothing changed.',
                'data' => null,
            ], 422);
        }

        $changes = $this->describeChanges($city);
        $city->save();

        return response()->json([
            'success' => true,
            'message' => 'City "' . $city->name . '" updated.',
            'data' => [
                'city' => $city,
                'changes' => $changes,
            ],
        ], 200);
    }

    // Move to Recently deleted
    public function destroyCity(int $id): JsonResponse
    {
        $city = City::find($id);

        if ($city === null) {
            return $this->cityNotFound();
        }

        $city->delete();

        return response()->json([
            'success' => true,
            'message' => 'City "' . $city->name . '" moved to Recently deleted.',
            'data' => null,
        ], 200);
    }

    // Recently deleted cities
    public function getDeletedCities(): JsonResponse
    {
        $cities = City::onlyTrashed()
            ->where('is_featured', true)
            ->latest('deleted_at')
            ->paginate(self::CITIES_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $cities->total() . ' recently deleted cities.',
            'data' => $cities,
        ], 200);
    }

    // Bring a city back
    public function restoreCity(int $id): JsonResponse
    {
        $city = City::onlyTrashed()->find($id);

        if ($city === null) {
            return $this->cityNotFound();
        }

        $city->restore();

        return response()->json([
            'success' => true,
            'message' => 'City "' . $city->name . '" restored.',
            'data' => $city,
        ], 200);
    }

    // Delete a city for good
    public function forceDeleteCity(int $id): JsonResponse
    {
        $city = City::onlyTrashed()->find($id);

        if ($city === null) {
            return $this->cityNotFound();
        }

        $name = $city->name;
        $city->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'City "' . $name . '" deleted for good.',
            'data' => null,
        ], 200);
    }

    // Rules for a city form
    private function cityRules(?int $cityId): array
    {
        return [
            'name' => [
                'required',
                'string',
                'min:2',
                'max:100',
                Rule::unique('cities', 'name')->ignore($cityId),
            ],
            'latitude' => [
                'required',
                'numeric',
                'between:' . self::SOUTHMOST_LATITUDE . ',' . self::NORTHMOST_LATITUDE,
            ],
            'longitude' => [
                'required',
                'numeric',
                'between:' . self::WESTMOST_LONGITUDE . ',' . self::EASTMOST_LONGITUDE,
            ],
            'is_active' => [
                'required',
                'boolean',
            ],
        ];
    }

    // Old and new value for each changed field
    private function describeChanges(City $city): array
    {
        $changes = [];

        foreach (self::FIELD_LABELS as $field => $fieldLabel) {
            if (!$city->isDirty($field)) {
                continue;
            }

            $oldValue = $city->getOriginal($field);
            $newValue = $city->getAttribute($field);

            if ($field === 'is_active') {
                $oldValue = $oldValue ? 'Yes' : 'No';
                $newValue = $newValue ? 'Yes' : 'No';
            }

            $changes[] = [
                'field' => $fieldLabel,
                'old' => $oldValue,
                'new' => $newValue,
            ];
        }

        return $changes;
    }

    // Missing city response
    private function cityNotFound(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'City not found.',
            'data' => null,
        ], 404);
    }
}
