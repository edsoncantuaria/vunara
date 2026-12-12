<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

/** Photo upload checked by magic bytes, never by the client-provided name. */
class PhotoUpload
{
    private const MIMES = [
        'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif',
    ];

    public static function store(UploadedFile $file, string $folder): string
    {
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($file->getRealPath());
        if (! isset(self::MIMES[$mime]) || @getimagesize($file->getRealPath()) === false) {
            throw ValidationException::withMessages(['photo' => 'Envie uma imagem JPEG, PNG, WebP ou GIF válida.']);
        }
        $name = bin2hex(random_bytes(12)).'.'.self::MIMES[$mime];
        $file->storeAs($folder, $name, 'public');

        return $folder.'/'.$name;
    }
}
