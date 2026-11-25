<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('forecasts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('city_id')->constrained('cities')->cascadeOnDelete();
            $table->timestamp('forecast_for');
            $table->unsignedInteger('aqi');
            $table->decimal('temperature', 5, 1);
            $table->unsignedInteger('rain_chance');
            $table->decimal('wind_speed', 5, 1);
            $table->string('weather');
            $table->timestamps();
            $table->index(['city_id', 'forecast_for']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('forecasts');
    }
};
