<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8">
        <title>{{ $title }}</title>
        <style>
            body {
                margin: 0;
                padding: 24px;
                background-color: #FAFAFA;
                color: #09090B;
                font-family: Inter, Arial, sans-serif;
            }

            .card {
                max-width: 440px;
                margin: 0 auto;
                padding: 32px;
                background-color: #FFFFFF;
                border: 1px solid #E4E4E7;
                border-radius: 10px;
            }

            .brand {
                font-size: 16px;
                font-weight: 600;
            }

            .title {
                margin: 24px 0 8px;
                font-size: 22px;
                font-weight: 600;
            }

            .text {
                margin: 0;
                font-size: 14px;
                line-height: 22px;
            }

            .code {
                margin: 24px 0;
                padding: 16px;
                background-color: #F4F4F5;
                border-radius: 8px;
                font-size: 32px;
                font-weight: 600;
                letter-spacing: 8px;
                text-align: center;
            }

            .note {
                margin: 0;
                font-size: 13px;
                line-height: 20px;
                color: #71717A;
            }
        </style>
    </head>
    <body>
        <div class="card">
            <div class="brand">{{ config('app.name') }}</div>
            <h1 class="title">{{ $title }}</h1>
            <p class="text">{{ $reason }}</p>
            <div class="code">{{ $code }}</div>
            <p class="note">The code expires in {{ $minutesValid }} minutes.</p>
            <p class="note">If you did not ask for this, you can ignore this email.</p>
        </div>
    </body>
</html>
