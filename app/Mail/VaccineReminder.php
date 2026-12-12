<?php

namespace App\Mail;

use App\Models\Vaccine;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class VaccineReminder extends Mailable
{
    public function __construct(public Vaccine $vaccine) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Lembrete de vacina: '.$this->vaccine->pet->name);
    }

    public function content(): Content
    {
        return new Content(view: 'mail.vaccine-reminder');
    }
}
