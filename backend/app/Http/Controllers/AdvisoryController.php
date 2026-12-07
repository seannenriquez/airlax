<?php

namespace App\Http\Controllers;

use App\Models\Advisory;
use App\Models\AdvisoryChange;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class AdvisoryController extends Controller
{
    private const ADVISORIES_PER_PAGE = 10;

    private const FIELD_LABELS = [
        'title' => 'Title',
        'aqi_min' => 'AQI from',
        'aqi_max' => 'AQI to',
        'advice' => 'Advice',
    ];

    private const ADVISORY_RULES = [
        'title' => [
            'required',
            'string',
            'min:3',
            'max:150',
        ],
        'aqi_min' => [
            'required',
            'integer',
            'min:0',
            'max:500',
        ],
        'aqi_max' => [
            'required',
            'integer',
            'min:0',
            'max:500',
            'gte:aqi_min',
        ],
        'advice' => [
            'required',
            'string',
            'min:10',
            'max:1000',
        ],
    ];

    private const ADVISORY_MESSAGES = [
        'title.required' => 'Give the advisory a title.',
        'title.min' => 'The title needs at least 3 characters.',
        'title.max' => 'Keep the title under 150 characters.',
        'aqi_min.required' => 'Enter the lowest AQI this advisory covers.',
        'aqi_min.integer' => 'The lowest AQI must be a whole number.',
        'aqi_min.min' => 'The lowest AQI can be 0 at the least.',
        'aqi_min.max' => 'The lowest AQI can be 500 at most.',
        'aqi_max.required' => 'Enter the highest AQI this advisory covers.',
        'aqi_max.integer' => 'The highest AQI must be a whole number.',
        'aqi_max.min' => 'The highest AQI can be 0 at the least.',
        'aqi_max.max' => 'The highest AQI can be 500 at most.',
        'aqi_max.gte' => 'The highest AQI must be the same as or above the lowest AQI.',
        'advice.required' => 'Write the advice, one action per line.',
        'advice.min' => 'The advice needs at least 10 characters.',
        'advice.max' => 'Keep the advice under 1000 characters.',
    ];

    // Admin

    // All advisories, with search
    public function getAdvisories(Request $request): JsonResponse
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

        $query = Advisory::with('updater');

        if (!empty($validatedData['search'])) {
            $search = $validatedData['search'];

            $query->where(function ($searchQuery) use ($search) {
                $searchQuery->where('title', 'like', '%' . $search . '%')
                    ->orWhere('advice', 'like', '%' . $search . '%');
            });
        }

        $advisories = $query->orderBy('aqi_min')->paginate(self::ADVISORIES_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $advisories->total() . ' advisories found.',
            'data' => $advisories,
        ], 200);
    }

    // One advisory
    public function getAdvisory(int $id): JsonResponse
    {
        $advisory = Advisory::with('creator', 'updater')->find($id);

        if ($advisory === null) {
            return $this->advisoryNotFound();
        }

        return response()->json([
            'success' => true,
            'message' => 'Advisory "' . $advisory->title . '".',
            'data' => $advisory,
        ], 200);
    }

    // Add an advisory
    public function createAdvisory(Request $request): JsonResponse
    {
        $validatedData = $request->validate(self::ADVISORY_RULES, self::ADVISORY_MESSAGES);

        $overlapping = Advisory::findOverlapping($validatedData['aqi_min'], $validatedData['aqi_max']);

        if ($overlapping->isNotEmpty()) {
            return $this->rangeAlreadyCovered($overlapping);
        }

        DB::beginTransaction();

        try {
            $advisory = Advisory::create([
                'title' => $validatedData['title'],
                'aqi_min' => $validatedData['aqi_min'],
                'aqi_max' => $validatedData['aqi_max'],
                'advice' => $validatedData['advice'],
                'created_by' => Auth::user()->id,
                'updated_by' => Auth::user()->id,
            ]);

            $this->recordChange($advisory, 'created', $this->describeNewValues($advisory));

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        $advisory->load('updater');

        return response()->json([
            'success' => true,
            'message' => 'Advisory "' . $validatedData['title'] . '" created.',
            'data' => $advisory,
        ], 201);
    }

    // Change an advisory
    public function updateAdvisory(Request $request, int $id): JsonResponse
    {
        $validatedData = $request->validate(self::ADVISORY_RULES, self::ADVISORY_MESSAGES);

        $advisory = Advisory::find($id);

        if ($advisory === null) {
            return $this->advisoryNotFound();
        }

        $overlapping = Advisory::findOverlapping($validatedData['aqi_min'], $validatedData['aqi_max'], $advisory->id);

        if ($overlapping->isNotEmpty()) {
            return $this->rangeAlreadyCovered($overlapping);
        }

        $advisory->title = $validatedData['title'];
        $advisory->aqi_min = $validatedData['aqi_min'];
        $advisory->aqi_max = $validatedData['aqi_max'];
        $advisory->advice = $validatedData['advice'];

        if (!$advisory->isDirty()) {
            return response()->json([
                'success' => false,
                'message' => 'Nothing changed.',
                'data' => null,
            ], 422);
        }

        $changes = $this->describeChanges($advisory);
        $advisory->updated_by = Auth::user()->id;

        DB::beginTransaction();

        try {
            $advisory->save();
            $this->recordChange($advisory, 'updated', $changes);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        $advisory->load('updater');

        return response()->json([
            'success' => true,
            'message' => 'Advisory "' . $advisory->title . '" updated.',
            'data' => [
                'advisory' => $advisory,
                'changes' => $changes,
            ],
        ], 200);
    }

    // Move to Recently deleted
    public function destroyAdvisory(int $id): JsonResponse
    {
        $advisory = Advisory::find($id);

        if ($advisory === null) {
            return $this->advisoryNotFound();
        }

        DB::beginTransaction();

        try {
            $advisory->updated_by = Auth::user()->id;
            $advisory->save();
            $advisory->delete();
            $this->recordChange($advisory, 'deleted', null);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        return response()->json([
            'success' => true,
            'message' => 'Advisory "' . $advisory->title . '" moved to Recently deleted.',
            'data' => null,
        ], 200);
    }

    // Recently deleted advisories
    public function getDeletedAdvisories(): JsonResponse
    {
        $advisories = Advisory::onlyTrashed()
            ->with('updater')
            ->latest('deleted_at')
            ->paginate(self::ADVISORIES_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $advisories->total() . ' recently deleted advisories.',
            'data' => $advisories,
        ], 200);
    }

    // Bring an advisory back
    public function restoreAdvisory(int $id): JsonResponse
    {
        $advisory = Advisory::onlyTrashed()->find($id);

        if ($advisory === null) {
            return $this->advisoryNotFound();
        }

        $overlapping = Advisory::findOverlapping($advisory->aqi_min, $advisory->aqi_max, $advisory->id);

        if ($overlapping->isNotEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'This AQI range is already covered by ' . $overlapping->pluck('title')->map(fn ($title) => '"' . $title . '"')->join(', ', ' and ') . '. Change or delete it first.',
                'data' => null,
            ], 422);
        }

        DB::beginTransaction();

        try {
            $advisory->restore();
            $advisory->updated_by = Auth::user()->id;
            $advisory->save();
            $this->recordChange($advisory, 'restored', null);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        return response()->json([
            'success' => true,
            'message' => 'Advisory "' . $advisory->title . '" restored.',
            'data' => $advisory,
        ], 200);
    }

    // Delete an advisory for good
    public function forceDeleteAdvisory(int $id): JsonResponse
    {
        $advisory = Advisory::onlyTrashed()->find($id);

        if ($advisory === null) {
            return $this->advisoryNotFound();
        }

        $title = $advisory->title;
        $advisory->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'Advisory "' . $title . '" deleted for good.',
            'data' => null,
        ], 200);
    }

    // History of one advisory
    public function getAdvisoryHistory(int $id): JsonResponse
    {
        $advisory = Advisory::withTrashed()->find($id);

        if ($advisory === null) {
            return $this->advisoryNotFound();
        }

        $history = AdvisoryChange::with('user')
            ->where('advisory_id', $advisory->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'success' => true,
            'message' => count($history) . ' changes to "' . $advisory->title . '".',
            'data' => [
                'advisory' => $advisory,
                'history' => $history,
            ],
        ], 200);
    }

    // Save one history entry
    private function recordChange(Advisory $advisory, string $action, ?array $changes): void
    {
        AdvisoryChange::create([
            'advisory_id' => $advisory->id,
            'user_id' => Auth::user()->id,
            'action' => $action,
            'changes' => $changes,
        ]);
    }

    // Old and new value for each changed field
    private function describeChanges(Advisory $advisory): array
    {
        $changes = [];

        foreach (self::FIELD_LABELS as $field => $fieldLabel) {
            if (!$advisory->isDirty($field)) {
                continue;
            }

            $changes[] = [
                'field' => $fieldLabel,
                'old' => $advisory->getOriginal($field),
                'new' => $advisory->getAttribute($field),
            ];
        }

        return $changes;
    }

    // Values of a new advisory
    private function describeNewValues(Advisory $advisory): array
    {
        $values = [];

        foreach (self::FIELD_LABELS as $field => $fieldLabel) {
            $values[] = [
                'field' => $fieldLabel,
                'old' => null,
                'new' => $advisory->getAttribute($field),
            ];
        }

        return $values;
    }

    // Only one advisory can show for an AQI, so point to the one already there
    private function rangeAlreadyCovered(Collection $overlapping): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'This AQI range is already covered by ' . $overlapping->pluck('title')->map(fn ($title) => '"' . $title . '"')->join(', ', ' and ') . '.',
            'data' => [
                'overlapping_advisories' => $overlapping,
            ],
        ], 422);
    }

    // Missing advisory response
    private function advisoryNotFound(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Advisory not found.',
            'data' => null,
        ], 404);
    }
}
