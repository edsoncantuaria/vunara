<?php

return [
    'payment_provider' => env('PAYMENT_PROVIDER', 'pix'),
    'pix' => [
        'key' => env('PIX_KEY'),
        'receiver_name' => env('PIX_RECEIVER_NAME', 'VUNARA'),
        'receiver_city' => env('PIX_RECEIVER_CITY', 'SAO PAULO'),
        'webhook_secret' => env('PIX_WEBHOOK_SECRET'),
    ],
    'stripe' => [
        'secret_key' => env('STRIPE_SECRET_KEY'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
    ],
    'mercadopago' => [
        'access_token' => env('MERCADOPAGO_ACCESS_TOKEN'),
        'webhook_secret' => env('MERCADOPAGO_WEBHOOK_SECRET'),
    ],
];
