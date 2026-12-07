<?php

namespace App\Http\Controllers;

use App\Models\City;
use App\Models\SavedPlace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class SavedPlaceController extends Controller
{
    private const PLACES_PER_PAGE = 10;

    private const FIELD_LABELS = [
        'label' => 'Place name',
        'city_id' => 'City',
    ];

    private const PLACE_RULES = [
        'label' => [
            'required',
            'string',
            'min:2',
            'max:60',
        ],
        'city_id' => [
            'required',
            'integer',
            'exists:cities,id,is_active,1,deleted_at,NULL',
        ],
    ];

    private const PLACE_MESSAGES = [
        'label.required' => 'Give the place a name, like Home or School.',
        'label.min' => 'The place name needs at least 2 characters.',
        'label.max' => 'Keep the place name under 60 characters.',
        'city_id.required' => 'Choose a city.',
        'city_id.exists' => 'Choose a city from the list.',
    ];

    // User

    // My saved places, with search
    public function getSavedPlaces(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'search' => [
                'nullable',
                'string',
                'max:100',
            ],
            'page' => [
                'nullable',
                'integer',
                'min:1',
            ],
        ], [
            'search.max' => 'Keep the search under 100 characters.',
            'page.integer' => 'The page must be a number.',
            'page.min' => 'The page must be 1 or more.',
        ]);

        $query = SavedPlace::with('city.latestReading')
            ->where('user_id', Auth::user()->id);

        if (!empty($validatedData['search'])) {
            $search = $validatedData['search'];

            $query->where(function ($searchQuery) use ($search) {
                $searchQuery->where('label', 'like', '%' . $search . '%')
                    ->orWhereHas('city', function ($cityQuery) use ($search) {
                        $cityQuery->where('name', 'like', '%' . $search . '%');
                    });
            });
        }

        $savedPlaces = $query->latest()->paginate(self::PLACES_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $savedPlaces->total() . ' saved places found.',
            'data' => $savedPlaces,
        ], 200);
    }

    // Cities I already saved
    public function getSavedCityIds(): JsonResponse
    {
        $cityIds = SavedPlace::where('user_id', Auth::user()->id)
            ->pluck('city_id')
            ->unique()
            ->values();

        return response()->json([
            'success' => true,
            'message' => count($cityIds) . ' cities saved.',
            'data' => $cityIds,
        ], 200);
    }

    // Towns outside Metro Manila that I saved, for the map
    public function getSavedTowns(): JsonResponse
    {
        $cityIds = SavedPlace::where('user_id', Auth::user()->id)->pluck('city_id');

        $towns = City::with('latestReading')
            ->whereIn('id', $cityIds)
            ->where('is_featured', false)
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'message' => count($towns) . ' saved towns.',
            'data' => $towns,
        ], 200);
    }

    // One saved place
    public function getSavedPlace(int $id): JsonResponse
    {
        $savedPlace = $this->findMyPlace($id);

        if ($savedPlace === null) {
            return $this->placeNotFound();
        }

        $savedPlace->load('city.latestReading');

        return response()->json([
            'success' => true,
            'message' => 'Saved place "' . $savedPlace->label . '".',
            'data' => $savedPlace,
        ], 200);
    }

    // Save a place
    public function createSavedPlace(Request $request): JsonResponse
    {
        $validatedData = $request->validate(self::PLACE_RULES, self::PLACE_MESSAGES);

        $savedPlace = SavedPlace::create([
            'user_id' => Auth::user()->id,
            'city_id' => $validatedData['city_id'],
            'label' => $validatedData['label'],
        ]);

        $savedPlace->load('city.latestReading');

        return response()->json([
            'success' => true,
            'message' => 'Place "' . $savedPlace->label . '" saved.',
            'data' => $savedPlace,
        ], 201);
    }

    // Save a town found with the search, adding it as a hidden city the first time
    public function createSavedTown(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'label' => self::PLACE_RULES['label'],
            'name' => [
                'required',
                'string',
                'max:100',
            ],
            'province' => [
                'nullable',
                'string',
                'max:100',
            ],
            'latitude' => [
                'required',
                'numeric',
                'between:4.5,21.5',
            ],
            'longitude' => [
                'required',
                'numeric',
                'between:116,127',
            ],
        ], array_merge(self::PLACE_MESSAGES, [
            'name.required' => 'Search for a town first.',
            'latitude.required' => 'The town is missing its latitude.',
            'latitude.between' => 'This town is outside the Philippines.',
            'longitude.required' => 'The town is missing its longitude.',
            'longitude.between' => 'This town is outside the Philippines.',
        ]));

        $townName = $validatedData['name'];
        $province = str_replace('Province of ', '', $validatedData['province'] ?? '');

        if ($province !== '' && $province !== $validatedData['name']) {
            $townName = $validatedData['name'] . ', ' . $province;
        }

        $city = City::findNear((float) $validatedData['latitude'], (float) $validatedData['longitude']);
        $isNewTown = false;

        if ($city === null) {
            $city = City::where('name', $townName)->first();
        }

        DB::beginTransaction();

        try {
            if ($city === null) {
                $city = City::create([
                    'name' => $townName,
                    'latitude' => $validatedData['latitude'],
                    'longitude' => $validatedData['longitude'],
                    'is_active' => true,
                    'is_featured' => false,
                ]);
                $isNewTown = true;
            }

            $savedPlace = SavedPlace::create([
                'user_id' => Auth::user()->id,
                'city_id' => $city->id,
                'label' => $validatedData['label'],
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        if ($isNewTown) {
            Artisan::call('airlax:fetch-readings', [
                '--city' => $city->id,
            ]);
        }

        $savedPlace->load('city.latestReading');

        return response()->json([
            'success' => true,
            'message' => 'Place "' . $savedPlace->label . '" saved.',
            'data' => $savedPlace,
        ], 201);
    }

    // Change a saved place
    public function updateSavedPlace(Request $request, int $id): JsonResponse
    {
        $validatedData = $request->validate(self::PLACE_RULES, self::PLACE_MESSAGES);

        $savedPlace = $this->findMyPlace($id);

        if ($savedPlace === null) {
            return $this->placeNotFound();
        }

        $savedPlace->label = $validatedData['label'];
        $savedPlace->city_id = $validatedData['city_id'];

        if (!$savedPlace->isDirty()) {
            return response()->json([
                'success' => false,
                'message' => 'Nothing changed.',
                'data' => null,
            ], 422);
        }

        $changes = $this->describeChanges($savedPlace);
        $savedPlace->save();
        $savedPlace->load('city.latestReading');

        return response()->json([
            'success' => true,
            'message' => 'Place "' . $savedPlace->label . '" updated.',
            'data' => [
                'savedPlace' => $savedPlace,
                'changes' => $changes,
            ],
        ], 200);
    }

    // Move to Recently deleted
    public function destroySavedPlace(int $id): JsonResponse
    {
        $savedPlace = $this->findMyPlace($id);

        if ($savedPlace === null) {
            return $this->placeNotFound();
        }

        $savedPlace->delete();

        return response()->json([
            'success' => true,
            'message' => 'Place "' . $savedPlace->label . '" moved to Recently deleted.',
            'data' => null,
        ], 200);
    }

    // My recently deleted places
    public function getDeletedSavedPlaces(): JsonResponse
    {
        $deletedPlaces = SavedPlace::onlyTrashed()
            ->with('city')
            ->where('user_id', Auth::user()->id)
            ->latest('deleted_at')
            ->paginate(self::PLACES_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $deletedPlaces->total() . ' recently deleted places.',
            'data' => $deletedPlaces,
        ], 200);
    }

    // Bring a place back
    public function restoreSavedPlace(int $id): JsonResponse
    {
        $savedPlace = $this->findMyDeletedPlace($id);

        if ($savedPlace === null) {
            return $this->placeNotFound();
        }

        $savedPlace->restore();

        return response()->json([
            'success' => true,
            'message' => 'Place "' . $savedPlace->label . '" restored.',
            'data' => $savedPlace,
        ], 200);
    }

    // Delete a place for good
    public function forceDeleteSavedPlace(int $id): JsonResponse
    {
        $savedPlace = $this->findMyDeletedPlace($id);

        if ($savedPlace === null) {
            return $this->placeNotFound();
        }

        $label = $savedPlace->label;
        $savedPlace->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'Place "' . $label . '" deleted for good.',
            'data' => null,
        ], 200);
    }

    // Find one of my places
    private function findMyPlace(int $id): ?SavedPlace
    {
        return SavedPlace::where('user_id', Auth::user()->id)->find($id);
    }

    // Find one of my deleted places
    private function findMyDeletedPlace(int $id): ?SavedPlace
    {
        return SavedPlace::onlyTrashed()
            ->where('user_id', Auth::user()->id)
            ->find($id);
    }

    // Missing place response
    private function placeNotFound(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Saved place not found.',
            'data' => null,
        ], 404);
    }

    // List of field, old value, new value
    private function describeChanges(SavedPlace $savedPlace): array
    {
        $changes = [];

        foreach (self::FIELD_LABELS as $field => $fieldLabel) {
            if (!$savedPlace->isDirty($field)) {
                continue;
            }

            $oldValue = $savedPlace->getOriginal($field);
            $newValue = $savedPlace->getAttribute($field);

            if ($field === 'city_id') {
                $oldValue = City::withTrashed()->find($oldValue)->name;
                $newValue = City::withTrashed()->find($newValue)->name;
            }

            $changes[] = [
                'field' => $fieldLabel,
                'old' => $oldValue,
                'new' => $newValue,
            ];
        }

        return $changes;
    }
}
