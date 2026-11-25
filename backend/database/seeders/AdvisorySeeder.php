<?php

namespace Database\Seeders;

use App\Models\Advisory;
use App\Models\AdvisoryChange;
use App\Models\User;
use App\Support\AqiScale;
use Illuminate\Database\Seeder;

class AdvisorySeeder extends Seeder
{
    private const ADVISORIES = [
        [
            'title' => 'Enjoy the fresh air',
            'aqi_min' => 0,
            'aqi_max' => AqiScale::GOOD_MAX,
            'advice' => [
                'Air is clean. Outdoor activities are fine for everyone.',
                'A good time to walk or bike for short trips.',
                'Open windows to let fresh air into your home or classroom.',
            ],
        ],
        [
            'title' => 'Bring a mask for busy roads',
            'aqi_min' => AqiScale::GOOD_MAX + 1,
            'aqi_max' => AqiScale::MODERATE_MAX,
            'advice' => [
                'Outdoor activities are fine for most people.',
                'People with asthma or heart conditions: limit long time outdoors.',
                'Bring a mask for busy roads like EDSA.',
            ],
        ],
        [
            'title' => 'Sensitive groups take care',
            'aqi_min' => AqiScale::MODERATE_MAX + 1,
            'aqi_max' => AqiScale::UNHEALTHY_FOR_SENSITIVE_GROUPS_MAX,
            'advice' => [
                'Children, older adults and people with asthma: cut back on time outdoors.',
                'Wear a mask while waiting for jeepneys and buses on busy roads.',
                'Keep reliever inhalers and medicine close.',
            ],
        ],
        [
            'title' => 'Wear a mask on your commute',
            'aqi_min' => AqiScale::UNHEALTHY_FOR_SENSITIVE_GROUPS_MAX + 1,
            'aqi_max' => AqiScale::UNHEALTHY_MAX,
            'advice' => [
                'Wear an N95 or KN95 mask outdoors.',
                'Move sports and long walks indoors.',
                'Close windows at home and in vehicles.',
            ],
        ],
        [
            'title' => 'Stay indoors when you can',
            'aqi_min' => AqiScale::UNHEALTHY_MAX + 1,
            'aqi_max' => AqiScale::VERY_UNHEALTHY_MAX,
            'advice' => [
                'Stay indoors and keep windows closed.',
                'Wear an N95 or KN95 if you must go out.',
                'Check on older relatives and people with lung or heart conditions.',
            ],
        ],
        [
            'title' => 'Health emergency: stay inside',
            'aqi_min' => AqiScale::VERY_UNHEALTHY_MAX + 1,
            'aqi_max' => AqiScale::SCALE_MAX,
            'advice' => [
                'Everyone should stay indoors.',
                'Wear an N95 and keep trips outside as short as possible.',
                'Seek medical help if breathing becomes hard.',
            ],
        ],
    ];

    public function run(): void
    {
        $admin = User::where('email', UserSeeder::ADMIN_EMAIL)->first();

        foreach (self::ADVISORIES as $advisoryData) {
            $adviceText = implode("\n", $advisoryData['advice']);

            $advisory = Advisory::create([
                'title' => $advisoryData['title'],
                'aqi_min' => $advisoryData['aqi_min'],
                'aqi_max' => $advisoryData['aqi_max'],
                'advice' => $adviceText,
                'created_by' => $admin->id,
                'updated_by' => $admin->id,
            ]);

            AdvisoryChange::create([
                'advisory_id' => $advisory->id,
                'user_id' => $admin->id,
                'action' => 'created',
                'changes' => null,
            ]);
        }
    }
}
