<?php

namespace Tests\Unit;

use App\Services\Payments;
use Tests\TestCase;

class PixPayloadTest extends TestCase
{
    public function test_payload_has_amount_and_valid_crc(): void
    {
        config(['zunna.pix.key' => 'clinica@teste.com']);
        $payload = Payments::pixPayload(12345, 'ZUNNA7');
        $this->assertStringStartsWith('000201', $payload);
        $this->assertStringContainsString('5406123.45', $payload);
        $this->assertStringContainsString('ZUNNA7', $payload);
        $this->assertMatchesRegularExpression('/6304[0-9A-F]{4}$/', $payload);
    }
}
