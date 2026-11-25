<?php

namespace App\Mail;

use App\Models\VerificationCode;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class VerificationCodeMail extends Mailable
{
    public function __construct(
        public string $code,
        public string $purpose,
        public int $minutesValid,
    ) {
    }

    public function envelope(): Envelope
    {
        $subject = 'Your Airlax code';

        if ($this->purpose === VerificationCode::PURPOSE_RESET_PASSWORD) {
            $subject = 'Your Airlax password reset code';
        }

        return new Envelope(
            subject: $subject,
        );
    }

    public function content(): Content
    {
        $title = 'Confirm your email';
        $reason = 'Use this code to finish creating your Airlax account.';

        if ($this->purpose === VerificationCode::PURPOSE_RESET_PASSWORD) {
            $title = 'Reset your password';
            $reason = 'Use this code to set a new password for your Airlax account.';
        }

        return new Content(
            view: 'emails.verification-code',
            with: [
                'title' => $title,
                'reason' => $reason,
            ],
        );
    }
}
