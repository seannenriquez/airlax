<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('saved_places', function (Blueprint $table) {
            $table->dropColumn('alert_above');
        });
    }

    public function down(): void
    {
        Schema::table('saved_places', function (Blueprint $table) {
            $table->unsignedInteger('alert_above')->default(100);
        });
    }
};
