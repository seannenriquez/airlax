<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'email',
    'purpose',
    'code_hash',
    'attempts',
    'expires_at',
])]
#[Hidden([
    'code_hash',
])]
class VerificationCode extends Model
{
    public const PURPOSE_REGISTER = 'register';

    public const PURPOSE_RESET_PASSWORD = 'reset_password';

    protected function casts(): array
    {
        return [
            'attempts' => 'integer',
            'expires_at' => 'datetime',
        ];
    }
}
