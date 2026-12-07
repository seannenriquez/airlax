<?php

namespace App\Http\Controllers;

use App\Models\Advisory;
use App\Models\City;
use App\Models\SavedPlace;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    private const USERS_PER_PAGE = 10;

    private const FIELD_LABELS = [
        'name' => 'Full name',
        'email' => 'Email',
        'role' => 'Role',
        'home_city_id' => 'Home city',
    ];

    private const USER_MESSAGES = [
        'name.required' => 'Enter the full name.',
        'name.min' => 'The name needs at least 2 characters.',
        'name.max' => 'Keep the name under 100 characters.',
        'email.required' => 'Enter the email address.',
        'email.email' => 'Enter a valid email address, like name@email.com.',
        'email.max' => 'Keep the email under 150 characters.',
        'email.unique' => 'Another account already uses this email, maybe in Recently deleted.',
        'role.required' => 'Choose a role.',
        'role.in' => 'The role must be Admin or Viewer.',
        'home_city_id.exists' => 'Choose a city from the list.',
    ];

    // Admin

    // Counts for the dashboard
    public function getAdminSummary(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Airlax at a glance.',
            'data' => [
                'active_cities' => City::where('is_active', true)->where('is_featured', true)->count(),
                'advisories' => Advisory::count(),
                'users' => User::count(),
                'admins' => User::where('role', User::ROLE_ADMIN)->count(),
                'saved_places' => SavedPlace::count(),
            ],
        ], 200);
    }

    // All users, with search and role filter
    public function getUsers(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'search' => [
                'nullable',
                'string',
                'max:100',
            ],
            'role' => [
                'nullable',
                'string',
                'in:all,admin,viewer',
            ],
            'page' => [
                'nullable',
                'integer',
                'min:1',
            ],
        ], [
            'search.max' => 'Keep the search under 100 characters.',
            'role.in' => 'The role filter can only be all, admin or viewer.',
            'page.integer' => 'The page must be a number.',
            'page.min' => 'The page must be 1 or more.',
        ]);

        $query = User::with('homeCity');

        if (!empty($validatedData['search'])) {
            $search = $validatedData['search'];

            $query->where(function ($searchQuery) use ($search) {
                $searchQuery->where('name', 'like', '%' . $search . '%')
                    ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        if (!empty($validatedData['role']) && $validatedData['role'] !== 'all') {
            $query->where('role', $validatedData['role']);
        }

        $users = $query->latest()->paginate(self::USERS_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $users->total() . ' users found.',
            'data' => $users,
        ], 200);
    }

    // Add a user
    public function createUser(Request $request): JsonResponse
    {
        $validatedData = $request->validate(
            array_merge($this->userRules(null), [
                'password' => AuthController::PASSWORD_RULES,
            ]),
            array_merge(self::USER_MESSAGES, AuthController::PASSWORD_MESSAGES)
        );

        $homeCityId = null;

        if (array_key_exists('home_city_id', $validatedData)) {
            $homeCityId = $validatedData['home_city_id'];
        }

        $user = User::create([
            'name' => $validatedData['name'],
            'email' => strtolower($validatedData['email']),
            'password' => $validatedData['password'],
            'role' => $validatedData['role'],
            'home_city_id' => $homeCityId,
            'email_verified_at' => now(),
        ]);

        $user->load('homeCity');

        return response()->json([
            'success' => true,
            'message' => 'User created successfully.',
            'data' => $user,
        ], 201);
    }

    // Change a user
    public function updateUser(Request $request, int $id): JsonResponse
    {
        $validatedData = $request->validate($this->userRules($id), self::USER_MESSAGES);

        $user = User::find($id);

        if ($user === null) {
            return $this->userNotFound();
        }

        $isChangingOwnRole = $user->id === Auth::user()->id && $validatedData['role'] !== $user->role;

        if ($isChangingOwnRole) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot change your own role. Ask another admin.',
                'data' => null,
            ], 422);
        }

        $homeCityId = null;

        if (array_key_exists('home_city_id', $validatedData)) {
            $homeCityId = $validatedData['home_city_id'];
        }

        $user->name = $validatedData['name'];
        $user->email = strtolower($validatedData['email']);
        $user->role = $validatedData['role'];
        $user->home_city_id = $homeCityId;

        if (!$user->isDirty()) {
            return response()->json([
                'success' => false,
                'message' => 'Nothing changed.',
                'data' => null,
            ], 422);
        }

        $changes = $this->describeChanges($user);
        $user->save();
        $user->load('homeCity');

        return response()->json([
            'success' => true,
            'message' => 'User "' . $user->name . '" updated.',
            'data' => [
                'user' => $user,
                'changes' => $changes,
            ],
        ], 200);
    }

    // Move to Recently deleted
    public function destroyUser(int $id): JsonResponse
    {
        $user = User::find($id);

        if ($user === null) {
            return $this->userNotFound();
        }

        if ($user->id === Auth::user()->id) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot delete your own account while logged in.',
                'data' => null,
            ], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'User "' . $user->name . '" moved to Recently deleted.',
            'data' => null,
        ], 200);
    }

    // Recently deleted users
    public function getDeletedUsers(): JsonResponse
    {
        $users = User::onlyTrashed()
            ->with('homeCity')
            ->latest('deleted_at')
            ->paginate(self::USERS_PER_PAGE);

        return response()->json([
            'success' => true,
            'message' => $users->total() . ' recently deleted users.',
            'data' => $users,
        ], 200);
    }

    // Bring a user back
    public function restoreUser(int $id): JsonResponse
    {
        $user = User::onlyTrashed()->find($id);

        if ($user === null) {
            return $this->userNotFound();
        }

        $user->restore();

        return response()->json([
            'success' => true,
            'message' => 'User "' . $user->name . '" restored.',
            'data' => $user,
        ], 200);
    }

    // Delete a user for good
    public function forceDeleteUser(int $id): JsonResponse
    {
        $user = User::onlyTrashed()->find($id);

        if ($user === null) {
            return $this->userNotFound();
        }

        $name = $user->name;
        $user->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'User "' . $name . '" deleted for good.',
            'data' => null,
        ], 200);
    }

    // Rules for a user form
    private function userRules(?int $userId): array
    {
        return [
            'name' => [
                'required',
                'string',
                'min:2',
                'max:100',
            ],
            'email' => [
                'required',
                'string',
                'email',
                'max:150',
                Rule::unique('users', 'email')->ignore($userId),
            ],
            'role' => [
                'required',
                'string',
                'in:' . User::ROLE_ADMIN . ',' . User::ROLE_VIEWER,
            ],
            'home_city_id' => [
                'nullable',
                'integer',
                'exists:cities,id,deleted_at,NULL',
            ],
        ];
    }

    // Old and new value for each changed field
    private function describeChanges(User $user): array
    {
        $changes = [];

        foreach (self::FIELD_LABELS as $field => $fieldLabel) {
            if (!$user->isDirty($field)) {
                continue;
            }

            $oldValue = $user->getOriginal($field);
            $newValue = $user->getAttribute($field);

            if ($field === 'home_city_id') {
                $oldValue = $this->cityName($oldValue);
                $newValue = $this->cityName($newValue);
            }

            $changes[] = [
                'field' => $fieldLabel,
                'old' => $oldValue,
                'new' => $newValue,
            ];
        }

        return $changes;
    }

    // City name for an id, or a dash
    private function cityName(?int $cityId): string
    {
        if ($cityId === null) {
            return '—';
        }

        $city = City::withTrashed()->find($cityId);

        if ($city === null) {
            return '—';
        }

        return $city->name;
    }

    // Missing user response
    private function userNotFound(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'User not found.',
            'data' => null,
        ], 404);
    }
}
