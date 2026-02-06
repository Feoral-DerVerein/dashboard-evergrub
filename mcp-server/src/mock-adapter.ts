import { POSAdapter, POSSale, POSProduct } from './types.js';

export class MockPOSAdapter implements POSAdapter {
    private products: POSProduct[] = [
        {
            id: "prod_001",
            sourceId: "mock_coffee",
            name: "Latte Machiatto",
            price: 3.50,
            currency: "EUR",
            active: true
        },
        {
            id: "prod_002",
            sourceId: "mock_croissant",
            name: "Croissant",
            price: 2.00,
            currency: "EUR",
            active: true
        }
    ];

    async getSales(startDate: string, endDate: string): Promise<POSSale[]> {
        console.error(`[MockAdapter] Fetching sales from ${startDate} to ${endDate}`);

        // Return some dummy sales
        return [
            {
                id: "sale_101",
                sourceId: "mock_trans_1",
                date: new Date().toISOString(),
                status: 'completed',
                totalAmount: 5.50,
                currency: "EUR",
                paymentMethod: "card",
                items: [
                    {
                        productId: "prod_001",
                        productName: "Latte Machiatto",
                        quantity: 1,
                        unitPrice: 3.50,
                        totalPrice: 3.50
                    },
                    {
                        productId: "prod_002",
                        productName: "Croissant",
                        quantity: 1,
                        unitPrice: 2.00,
                        totalPrice: 2.00
                    }
                ]
            },
            {
                id: "sale_102",
                sourceId: "mock_trans_2",
                date: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
                status: 'completed',
                totalAmount: 3.50,
                currency: "EUR",
                paymentMethod: "cash",
                items: [
                    {
                        productId: "prod_001",
                        productName: "Latte Machiatto",
                        quantity: 1,
                        unitPrice: 3.50,
                        totalPrice: 3.50
                    }
                ]
            }
        ];
    }

    async getInventory(productIds?: string[]): Promise<any[]> {
        return this.products.map(p => ({
            productId: p.id,
            quantity: Math.floor(Math.random() * 50) + 5, // Random stock between 5 and 55
            updatedAt: new Date().toISOString()
        }));
    }
}
