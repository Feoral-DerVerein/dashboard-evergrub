interface SquareCredentials {
  application_id: string;
  access_token: string;
  location_id: string;
}

export const testSquareConnection = async (
  credentials: SquareCredentials
): Promise<{ success: boolean; locationName?: string; error?: string }> => {
  try {
    // Use local proxy in development to bypass CORS, or direct URL in production if using a backend
    const baseUrl = import.meta.env.DEV ? '/square-api' : 'https://connect.squareup.com';

    const response = await fetch(
      `${baseUrl}/v2/locations/${credentials.location_id}`,
      {
        method: 'GET',
        headers: {
          'Square-Version': '2024-12-18',
          'Authorization': `Bearer ${credentials.access_token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.errors?.[0]?.detail || `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    const data = await response.json();

    return {
      success: true,
      locationName: data.location?.name || 'Unknown Location',
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error occurred',
    };
  }
};

export const squareService = {
  testConnection: testSquareConnection,
  getProducts: async (credentials: SquareCredentials): Promise<{
    success: boolean;
    products?: any[];
    error?: string;
  }> => {
    try {
      const baseUrl = import.meta.env.DEV ? '/square-api' : 'https://connect.squareup.com';
      const response = await fetch(`${baseUrl}/v2/catalog/list?types=ITEM`, {
        headers: {
          'Square-Version': '2024-12-18',
          'Authorization': `Bearer ${credentials.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return {
          success: false,
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      const data = await response.json();
      return {
        success: true,
        products: data.objects || [],
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch Square products',
      };
    }
  },
  getOrders: async (credentials: SquareCredentials): Promise<{
    success: boolean;
    orders?: any[];
    error?: string;
  }> => {
    try {
      const baseUrl = import.meta.env.DEV ? '/square-api' : 'https://connect.squareup.com';
      // Search orders in the last 30 days is better for dashboard
      const endAt = new Date().toISOString();
      const startAt = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

      const response = await fetch(`${baseUrl}/v2/orders/search`, {
        method: 'POST',
        headers: {
          'Square-Version': '2024-12-18',
          'Authorization': `Bearer ${credentials.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          location_ids: [credentials.location_id],
          query: {
            filter: {
              date_time_filter: {
                closed_at: {
                  start_at: startAt,
                  end_at: endAt
                }
              },
              state_filter: {
                states: ["COMPLETED"]
              }
            },
            sort: {
              sort_field: "CLOSED_AT",
              sort_order: "DESC"
            }
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.errors?.[0]?.detail || `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      const data = await response.json();
      return {
        success: true,
        orders: data.orders || [],
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch Square orders',
      };
    }
  },

  adjustInventory: async (
    credentials: SquareCredentials,
    catalogObjectId: string,
    quantityDelta: number
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const baseUrl = import.meta.env.DEV ? '/square-api' : 'https://connect.squareup.com';

      const response = await fetch(`${baseUrl}/v2/inventory/adjustment`, { // Note: using BatchChange (changes) or Adjustment
        method: 'POST',
        headers: {
          'Square-Version': '2024-12-18',
          'Authorization': `Bearer ${credentials.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          idempotency_key: crypto.randomUUID(),
          adjustment: {
            catalog_object_id: catalogObjectId,
            from_state: "IN_STOCK",
            to_state: "WASTE", // Move to WASTE or SOLD? For donation usage "WASTE" or "SOLD" might be better. Let's use simple decrement via physical count or adjustment.
            // Square Inventory API is complex. The simplest way to just "reduce count" is an adjustment from IN_STOCK -> SOLD/WASTE
            location_id: credentials.location_id,
            quantity: String(Math.abs(quantityDelta)), // Quantity to move
            occurred_at: new Date().toISOString()
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.errors?.[0]?.detail || `HTTP ${response.status}`
        };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to adjust Square inventory'
      };
    }
  },

  /**
   * Add inventory (increase stock) in Square
   * Uses RECEIVE_STOCK or a positive physical count adjustment
   */
  addInventory: async (
    credentials: SquareCredentials,
    catalogObjectId: string,
    quantityToAdd: number
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const baseUrl = import.meta.env.DEV ? '/square-api' : 'https://connect.squareup.com';

      const response = await fetch(`${baseUrl}/v2/inventory/changes/batch-create`, {
        method: 'POST',
        headers: {
          'Square-Version': '2024-12-18',
          'Authorization': `Bearer ${credentials.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          idempotency_key: crypto.randomUUID(),
          changes: [
            {
              type: 'PHYSICAL_COUNT',
              physical_count: {
                catalog_object_id: catalogObjectId,
                location_id: credentials.location_id,
                state: 'IN_STOCK',
                quantity: String(quantityToAdd),
                occurred_at: new Date().toISOString()
              }
            }
          ]
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.errors?.[0]?.detail || `HTTP ${response.status}`
        };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add Square inventory'
      };
    }
  }
};
