/**
 * Open Food Facts Service
 * Integration with Open Food Facts API to retrieve product information from barcodes
 */
import { logger } from '@/utils/logger';

export interface OFFProduct {
    barcode: string;
    name: string;
    brand?: string;
    description?: string;
    imageUrl?: string;
    categories?: string[];
    nutriscore?: string;
    quantity?: string;
}

export const openFoodFactsService = {
    /**
     * Fetch product details from Open Food Facts API
     * @param barcode The barcode of the product
     */
    async getProductByBarcode(barcode: string): Promise<OFFProduct | null> {
        try {
            logger.log(`🔍 Searching Open Food Facts for barcode: ${barcode}`);

            const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`, {
                headers: {
                    'User-Agent': 'NegentropyAI - Web - Version 1.0 - https://negentropy-ai.com'
                }
            });

            if (!response.ok) {
                throw new Error(`OFF API error: ${response.statusText}`);
            }

            const data = await response.json();

            if (data.status === 0 || !data.product) {
                logger.warn(`❌ Product not found in Open Food Facts: ${barcode}`);
                return null;
            }

            const p = data.product;

            const product: OFFProduct = {
                barcode,
                name: p.product_name || p.product_name_es || p.product_name_en || 'Producto desconocido',
                brand: p.brands,
                description: p.generic_name || p.ingredients_text || p.categories || '',
                imageUrl: p.image_url || p.image_front_url || p.image_small_url,
                categories: p.categories_tags ? p.categories_tags.map((tag: string) => tag.replace('en:', '').replace('es:', '')) : [],
                nutriscore: p.nutriscore_grade,
                quantity: p.quantity
            };

            logger.log(`✅ Found product in OFF: ${product.name}`);
            return product;
        } catch (error) {
            logger.error('Error fetching from Open Food Facts:', error);
            return null;
        }
    }
};
