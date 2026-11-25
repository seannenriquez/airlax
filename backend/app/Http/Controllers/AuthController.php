<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\VerificationCode;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

class AuthController extends Controller
{
    private const CODE_LENGTH = 6;

    private const LARGEST_CODE = 999999;

    private const CODE_LIFETIME_MINUTES = 10;

    private const MAX_CODE_ATTEMPTS = 5;

    private const RESEND_DELAY_SECONDS = 45;

    private const REMEMBER_ME_DAYS = 30;

    private const SESSION_HOURS = 12;

    private const TOKEN_NAME = 'airlax-web';

    private const PASSWORD_RULES = [
        'required',
        'string',
        'min:8',
        'max:72',
        'regex:/[A-Z]/',
        'regex:/[0-9]/',
        'regex:/[^A-Za-z0-9]/',
        'confirmed',
    ];

    private const PASSWORD_MESSAGES = [
        'password.required' => 'Enter a password.',
        'password.min' => 'Use at least 8 characters for the password.',
        'password.max' => 'Use 72 characters or fewer for the password.',
        'password.regex' => 'Use at least one uppercase letter, one number and one symbol in the password.',
        'password.confirmed' => 'The two passwords do not match.',
    ];

    private const CODE_RULES = [
        'required',
        'string',
        'digits:6',
    ];

    private const CODE_MESSAGES = [
        'code.required' => 'Enter the 6-digit code from your email.',
        'code.digits' => 'The code has exactly 6 digits.',
    ];

    // Register
    public function register(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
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
            ],
            'home_city_id' => [
                'required',
                'integer',
                'exists:cities,id',
            ],
            'password' => self::PASSWORD_RULES,
        ], array_merge([
            'name.required' => 'Enter your full name.',
            'name.min' => 'Your name needs at least 2 characters.',
            'name.max' => 'Keep your name under 100 characters.',
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address, like name@email.com.',
            'email.max' => 'Keep your email under 150 characters.',
            'home_city_id.required' => 'Choose your home city.',
            'home_city_id.exists' => 'Choose a city from the list.',
        ], self::PASSWORD_MESSAGES));

        $email = strtolower($validatedData['email']);
        $existingUser = User::withTrashed()->where('email', $email)->first();

        if ($existingUser !== null && $existingUser->email_verified_at !== null) {
            return response()->json([
                'success' => false,
                'message' => 'An account already uses this email. Log in instead.',
                'data' => null,
                'errors' => [
                    'email' => ['An account already uses this email. Log in instead.'],
                ],
            ], 422);
        }

        if ($existingUser !== null) {
            $existingUser->forceDelete();
        }

        $user = User::create([
            'name' => $validatedData['name'],
            'email' => $email,
            'password' => $validatedData['password'],
            'role' => User::ROLE_VIEWER,
            'home_city_id' => $validatedData['home_city_id'],
        ]);

        $this->sendNewCode($user->email, VerificationCode::PURPOSE_REGISTER);

        return response()->json([
            'success' => true,
            'message' => 'We sent a 6-digit code to ' . $user->email . '.',
            'data' => [
                'email' => $user->email,
                'resend_available_in' => self::RESEND_DELAY_SECONDS,
            ],
        ], 201);
    }

    // Verify the registration code
    public function verifyRegistration(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'email' => [
                'required',
                'string',
                'email',
            ],
            'code' => self::CODE_RULES,
        ], array_merge([
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address, like name@email.com.',
        ], self::CODE_MESSAGES));

        $email = strtolower($validatedData['email']);
        $user = User::where('email', $email)->first();

        if ($user === null) {
            return response()->json([
                'success' => false,
                'message' => 'No account is waiting for this code. Create your account again.',
                'data' => null,
            ], 404);
        }

        if ($user->email_verified_at !== null) {
            return response()->json([
                'success' => false,
                'message' => 'This account is already verified. Log in instead.',
                'data' => null,
            ], 422);
        }

        $codeProblem = $this->checkCode($email, VerificationCode::PURPOSE_REGISTER, $validatedData['code']);

        if ($codeProblem !== null) {
            return $this->codeErrorResponse($codeProblem);
        }

        $user->email_verified_at = now();
        $user->save();

        $this->deleteCodes($email, VerificationCode::PURPOSE_REGISTER);

        $token = $user->createToken(self::TOKEN_NAME, ['*'], now()->addHours(self::SESSION_HOURS));
        $user->load('homeCity');

        return response()->json([
            'success' => true,
            'message' => 'Account created.',
            'data' => [
                'user' => $user,
                'token' => $token->plainTextToken,
            ],
        ], 200);
    }

    // Resend a code
    public function resendCode(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'email' => [
                'required',
                'string',
                'email',
            ],
            'purpose' => [
                'required',
                'string',
                'in:' . VerificationCode::PURPOSE_REGISTER . ',' . VerificationCode::PURPOSE_RESET_PASSWORD,
            ],
        ], [
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address, like name@email.com.',
            'purpose.required' => 'Say what the code is for.',
            'purpose.in' => 'The code can only be for registering or resetting a password.',
        ]);

        $email = strtolower($validatedData['email']);
        $secondsToWait = $this->secondsUntilResend($email, $validatedData['purpose']);

        if ($secondsToWait > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Wait ' . $secondsToWait . ' seconds before asking for a new code.',
                'data' => [
                    'resend_available_in' => $secondsToWait,
                ],
            ], 422);
        }

        $user = User::where('email', $email)->first();
        $canSend = false;

        if ($user !== null && $validatedData['purpose'] === VerificationCode::PURPOSE_REGISTER) {
            $canSend = $user->email_verified_at === null;
        }

        if ($user !== null && $validatedData['purpose'] === VerificationCode::PURPOSE_RESET_PASSWORD) {
            $canSend = $user->email_verified_at !== null;
        }

        if ($canSend) {
            $this->sendNewCode($email, $validatedData['purpose']);
        }

        return response()->json([
            'success' => true,
            'message' => 'We sent a new code to ' . $email . '.',
            'data' => [
                'email' => $email,
                'resend_available_in' => self::RESEND_DELAY_SECONDS,
            ],
        ], 200);
    }

    // Log in
    public function login(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'email' => [
                'required',
                'string',
                'email',
            ],
            'password' => [
                'required',
                'string',
            ],
            'remember' => [
                'sometimes',
                'boolean',
            ],
        ], [
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address, like name@email.com.',
            'password.required' => 'Enter your password.',
            'remember.boolean' => 'Remember me must be on or off.',
        ]);

        $email = strtolower($validatedData['email']);
        $user = User::where('email', $email)->first();

        if ($user === null || !Hash::check($validatedData['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => "These details don't match an account. Check them and try again.",
                'data' => null,
            ], 401);
        }

        if ($user->email_verified_at === null) {
            return response()->json([
                'success' => false,
                'message' => 'Verify your email first. Enter the 6-digit code we sent you.',
                'data' => [
                    'email' => $user->email,
                    'needs_verification' => true,
                ],
            ], 403);
        }

        $remember = false;

        if (array_key_exists('remember', $validatedData)) {
            $remember = (bool) $validatedData['remember'];
        }

        $expiresAt = now()->addHours(self::SESSION_HOURS);

        if ($remember) {
            $expiresAt = now()->addDays(self::REMEMBER_ME_DAYS);
        }

        $token = $user->createToken(self::TOKEN_NAME, ['*'], $expiresAt);
        $user->load('homeCity');

        return response()->json([
            'success' => true,
            'message' => 'Welcome back, ' . $user->name . '.',
            'data' => [
                'user' => $user,
                'token' => $token->plainTextToken,
                'expires_at' => $expiresAt,
            ],
        ], 200);
    }

    // Current user
    public function getCurrentUser(): JsonResponse
    {
        $user = Auth::user();
        $user->load('homeCity');

        return response()->json([
            'success' => true,
            'message' => 'Logged in as ' . $user->name . '.',
            'data' => $user,
        ], 200);
    }

    // Log out
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'You are logged out.',
            'data' => null,
        ], 200);
    }

    // Forgot password
    public function sendPasswordResetCode(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'email' => [
                'required',
                'string',
                'email',
            ],
        ], [
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address, like name@email.com.',
        ]);

        $email = strtolower($validatedData['email']);
        $secondsToWait = $this->secondsUntilResend($email, VerificationCode::PURPOSE_RESET_PASSWORD);

        if ($secondsToWait > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Wait ' . $secondsToWait . ' seconds before asking for a new code.',
                'data' => [
                    'resend_available_in' => $secondsToWait,
                ],
            ], 422);
        }

        $user = User::where('email', $email)->first();

        if ($user !== null && $user->email_verified_at !== null) {
            $this->sendNewCode($email, VerificationCode::PURPOSE_RESET_PASSWORD);
        }

        return response()->json([
            'success' => true,
            'message' => 'If an account uses ' . $email . ', we sent it a 6-digit code.',
            'data' => [
                'email' => $email,
                'resend_available_in' => self::RESEND_DELAY_SECONDS,
            ],
        ], 200);
    }

    // Check the password reset code
    public function verifyPasswordResetCode(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'email' => [
                'required',
                'string',
                'email',
            ],
            'code' => self::CODE_RULES,
        ], array_merge([
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address, like name@email.com.',
        ], self::CODE_MESSAGES));

        $email = strtolower($validatedData['email']);
        $codeProblem = $this->checkCode($email, VerificationCode::PURPOSE_RESET_PASSWORD, $validatedData['code']);

        if ($codeProblem !== null) {
            return $this->codeErrorResponse($codeProblem);
        }

        return response()->json([
            'success' => true,
            'message' => 'Code accepted. Set a new password.',
            'data' => [
                'email' => $email,
            ],
        ], 200);
    }

    // Set a new password
    public function resetPassword(Request $request): JsonResponse
    {
        $validatedData = $request->validate([
            'email' => [
                'required',
                'string',
                'email',
            ],
            'code' => self::CODE_RULES,
            'password' => self::PASSWORD_RULES,
        ], array_merge([
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address, like name@email.com.',
        ], self::CODE_MESSAGES, self::PASSWORD_MESSAGES));

        $email = strtolower($validatedData['email']);
        $codeProblem = $this->checkCode($email, VerificationCode::PURPOSE_RESET_PASSWORD, $validatedData['code']);

        if ($codeProblem !== null) {
            return $this->codeErrorResponse($codeProblem);
        }

        $user = User::where('email', $email)->first();

        if ($user === null) {
            return response()->json([
                'success' => false,
                'message' => 'No account uses this email.',
                'data' => null,
            ], 404);
        }

        $user->password = $validatedData['password'];
        $user->save();

        $user->tokens()->delete();
        $this->deleteCodes($email, VerificationCode::PURPOSE_RESET_PASSWORD);

        return response()->json([
            'success' => true,
            'message' => 'Password updated.',
            'data' => [
                'email' => $user->email,
                'password_changed_at' => $user->updated_at,
            ],
        ], 200);
    }

    // Make, save and email a new code
    private function sendNewCode(string $email, string $purpose): void
    {
        $this->deleteCodes($email, $purpose);

        $code = str_pad((string) random_int(0, self::LARGEST_CODE), self::CODE_LENGTH, '0', STR_PAD_LEFT);

        VerificationCode::create([
            'email' => $email,
            'purpose' => $purpose,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(self::CODE_LIFETIME_MINUTES),
        ]);

        $subject = 'Your Airlax code';

        if ($purpose === VerificationCode::PURPOSE_RESET_PASSWORD) {
            $subject = 'Your Airlax password reset code';
        }

        $body = 'Your Airlax code is ' . $code . '. It expires in ' . self::CODE_LIFETIME_MINUTES . ' minutes.';

        Mail::raw($body, function ($message) use ($email, $subject) {
            $message->to($email);
            $message->subject($subject);
        });
    }

    // Check a code, returns the problem or null
    private function checkCode(string $email, string $purpose, string $code): ?string
    {
        $verificationCode = VerificationCode::where('email', $email)
            ->where('purpose', $purpose)
            ->latest()
            ->first();

        if ($verificationCode === null) {
            return 'There is no code for this email. Ask for a new code.';
        }

        if ($verificationCode->expires_at->isPast()) {
            return 'This code has expired. Ask for a new code.';
        }

        if ($verificationCode->attempts >= self::MAX_CODE_ATTEMPTS) {
            return 'Too many wrong tries. Ask for a new code.';
        }

        if (!Hash::check($code, $verificationCode->code_hash)) {
            $verificationCode->attempts = $verificationCode->attempts + 1;
            $verificationCode->save();

            $triesLeft = self::MAX_CODE_ATTEMPTS - $verificationCode->attempts;

            if ($triesLeft === 0) {
                return 'That code is wrong and you have no tries left. Ask for a new code.';
            }

            if ($triesLeft === 1) {
                return 'That code is wrong. You have 1 try left.';
            }

            return 'That code is wrong. You have ' . $triesLeft . ' tries left.';
        }

        return null;
    }

    // Seconds until a new code can be sent
    private function secondsUntilResend(string $email, string $purpose): int
    {
        $verificationCode = VerificationCode::where('email', $email)
            ->where('purpose', $purpose)
            ->latest()
            ->first();

        if ($verificationCode === null) {
            return 0;
        }

        $resendAvailableAt = $verificationCode->created_at->copy()->addSeconds(self::RESEND_DELAY_SECONDS);

        if ($resendAvailableAt->isPast()) {
            return 0;
        }

        return (int) ceil(now()->diffInSeconds($resendAvailableAt));
    }

    // Remove old codes
    private function deleteCodes(string $email, string $purpose): void
    {
        VerificationCode::where('email', $email)
            ->where('purpose', $purpose)
            ->delete();
    }

    // Code error response
    private function codeErrorResponse(string $problem): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $problem,
            'data' => null,
            'errors' => [
                'code' => [$problem],
            ],
        ], 422);
    }
}
