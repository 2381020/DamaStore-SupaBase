<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProductService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?UploadedFile $image = null): Product
    {
        $data['sku'] = $this->resolveSku($data['sku'] ?? null);
        $data['barcode'] = $this->normalizeNullable($data['barcode'] ?? null);
        $data['unit'] = $data['unit'] ?? 'pcs';

        if ($image) {
            $data['image_path'] = $image->store('products', 'public');
        }

        unset($data['image']);

        return Product::create($data);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Product $product, array $data, ?UploadedFile $image = null): Product
    {
        if (array_key_exists('sku', $data)) {
            if (blank($data['sku'])) {
                unset($data['sku']);
            } else {
                $data['sku'] = $data['sku'];
            }
        }

        if (array_key_exists('barcode', $data)) {
            $data['barcode'] = $this->normalizeNullable($data['barcode']);
        }

        if ($image) {
            $this->deleteImage($product);
            $data['image_path'] = $image->store('products', 'public');
        }

        unset($data['image']);

        $product->update($data);

        return $product;
    }

    public function delete(Product $product): void
    {
        $this->deleteImage($product);
        $product->delete();
    }

    private function resolveSku(?string $sku): string
    {
        if (filled($sku)) {
            return $sku;
        }

        do {
            $sku = 'SKU-'.strtoupper(Str::random(8));
        } while (Product::withTrashed()->where('sku', $sku)->exists());

        return $sku;
    }

    private function normalizeNullable(?string $value): ?string
    {
        return filled($value) ? $value : null;
    }

    private function deleteImage(Product $product): void
    {
        if ($product->image_path) {
            Storage::disk('public')->delete($product->image_path);
        }
    }
}
