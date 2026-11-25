<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('readings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('city_id')->constrained('cities')->cascadeOnDelete();
            $table->unsignedInteger('aqi');
            $table->string('category');
            $table->string('dominant_pollutant')->nullable();
            $table->decimal('pm25', 8, 2)->nullable();
            $table->decimal('pm10', 8, 2)->nullable();
            $table->decimal('o3', 8, 2)->nullable();
            $table->decimal('no2', 8, 2)->nullable();
            $table->decimal('co', 8, 2)->nullable();
            $table->decimal('so2', 8, 2)->nullable();
            $table->decimal('temperature', 5, 1)->nullable();
            $table->unsignedInteger('humidity')->nullable();
            $table->decimal('wind_speed', 5, 1)->nullable();
            $table->unsignedInteger('wind_direction')->nullable();
            $table->unsignedInteger('rain_chance')->nullable();
            $table->string('source')->default('sample');
            $table->timestamp('recorded_at');
            $table->timestamps();
            $table->index(['city_id', 'recorded_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('readings');
    }
};
