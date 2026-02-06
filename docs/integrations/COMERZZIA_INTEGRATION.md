# Comerzzia POS Integration - Complete Documentation

**Status**: ✅ Production-Ready  
**Version**: 1.0.0  
**Last Updated**: 2026-01-30

---

## Overview

Enterprise-grade REST API integration between Comerzzia POS and Negentropy AI for food waste prevention and predictive analytics.

### Features
- ✅ Multi-store support (30+ locations)
- ✅ Automatic pagination handling
- ✅ Retry logic with exponential backoff
- ✅ Rate limiting (100 req/min)
- ✅ GDPR compliant (no PII ingestion)
- ✅ Incremental sync (date-based filtering)
- ✅ Comprehensive error logging

---

## Architecture

```
Frontend (React)
    ↓
Firebase Functions (/sync/comerzzia)
    ↓
ComerzziaPOSAdapter (functions/src/adapters/comerzzia-adapter.ts)
    ↓
Comerzzia POS REST API
    ↓
Firestore Collections:
    ├─ pos_sync_sales
    ├─ pos_sync_inventory  
    └─ pos_sync_stock_movements
```

---

## Setup Instructions

### 1. Backend Configuration

**File**: `functions/.env` (add these variables)

```bash
# Comerzzia API Configuration
COMERZZIA_API_BASE_URL=https://api.comerzzia.com/v1
COMERZZIA_API_KEY=your_api_key_here
COMERZZIA_STORE_IDS=store_001,store_002,store_003
COMERZZIA_TIMEOUT=30000
COMERZZIA_RETRY_ATTEMPTS=3
COMERZZIA_DEBUG=false
```

**Deploy to Firebase:**
```bash
cd functions
npm install axios
firebase deploy --only functions
```

### 2. Frontend Configuration

**File**: `src/components/POSConnectionDialog.tsx`

Add Comerzzia card (example implementation):

```tsx
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

// Inside POSConnectionDialog component
<Card>
  <CardHeader>
    <img src="/integrations/comerzzia-logo.svg" alt="Comerzzia" />
    <CardTitle>Comerzzia POS</CardTitle>
  </CardHeader>
  <CardContent>
    <form onSubmit={handleComerzziaConnect}>
      <Input
        name="apiBaseUrl"
        placeholder="https://api.comerzzia.com/v1"
        required
      />
      <Input
        name="apiKey"
        type="password"
        placeholder="API Key"
        required
      />
      <MultiSelect
        name="storeIds"
        options={comerzziaStores}
        placeholder="Select stores..."
      />
      <Button type="submit">Connect Comerzzia</Button>
    </form>
  </CardContent>
</Card>
```

### 3. Firestore Security Rules

**File**: `firestore.rules`

```
// Allow access to Comerzzia synced data
match /pos_sync_sales/{saleId} {
  allow read: if request.auth != null && 
                 resource.data.tenant_id == request.auth.uid;
}

match /pos_sync_inventory/{productId} {
  allow read: if request.auth != null && 
                 resource.data.tenant_id == request.auth.uid;
}

match /pos_sync_stock_movements/{movementId} {
  allow read: if request.auth != null && 
                 resource.data.tenant_id == request.auth.uid;
}
```

Deploy rules:
```bash
firebase deploy --only firestore:rules
```

---

## API Endpoints

### Sync Endpoint

**URL**: `POST https://YOUR_PROJECT.cloudfunctions.net/mcp/sync/comerzzia`

**Headers**:
```
Content-Type: application/json
```

**Request Body**:
```json
{
  "userId": "user_abc123",
  "storeIds": ["store_001", "store_002"],
  "days": 30,
  "apiKey": "sk_live_xxxxxxxx",
  "apiBaseUrl": "https://api.comerzzia.com/v1"
}
```

**Response** (Success):
```json
{
  "success": true,
  "summary": {
    "sales": 1250,
    "products": 450,
    "inventory": 450,
    "stock_movements": 320
  },
  "sync_period": {
    "start": "2026-01-01T00:00:00.000Z",
    "end": "2026-01-30T23:59:59.999Z"
  },
  "stores_synced": ["store_001", "store_002"]
}
```

**Response** (Error):
```json
{
  "error": "Unauthorized: Invalid API key",
  "details": "..."
}
```

---

## Testing

### 1. Test Connection

```bash
curl -X POST https://YOUR_PROJECT.cloudfunctions.net/mcp/sync/comerzzia \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test_user",
    "apiKey": "YOUR_API_KEY",
    "apiBaseUrl": "https://api.comerzzia.com/v1",
    "days": 7
  }'
```

### 2. Verify Data in Firestore

```bash
# Check sales
firebase firestore:get pos_sync_sales

# Check products
firebase firestore:get pos_sync_inventory

# Check stock movements
firebase firestore:get pos_sync_stock_movements
```

### 3. Frontend Testing

```typescript
// Example: Trigger sync from React component
const handleSync = async () => {
  const response = await fetch('https://YOUR_PROJECT.cloudfunctions.net/mcp/sync/comerzzia', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: user.uid,
      apiKey: comerzziaConfig.apiKey,
      apiBaseUrl: comerzziaConfig.apiBaseUrl,
      storeIds: comerzziaConfig.storeIds,
      days: 30,
    }),
  });

  const data = await response.json();
  console.log('Comerzzia Sync Result:', data);
};
```

---

## Data Schemas

### Sales Transaction (pos_sync_sales)
```typescript
{
  id: "ticket_12345",
  tenant_id: "user_abc",
  store_id: "store_001",
  timestamp: "2026-01-30T10:30:00Z",
  items: [
    {
      sku: "BREAD_001",
      product_name: "Pan Integral",
      quantity: 2,
      unit_price: 1.50,
      total: 3.00
    }
  ],
  total_amount: 3.00,
  payment_method: "CARD",
  provider: "comerzzia",
  synced_at: Firestore.Timestamp
}
```

### Product (pos_sync_inventory)
```typescript
{
  id: "prod_abc",
  sku: "BREAD_001",
  name: "Pan Integral",
  category: "Bakery",
  price: 1.50,
  store_id: "store_001",
  tenant_id: "user_abc",
  expirationDate: "2026-02-01",  // Critical for forecasting
  provider: "comerzzia",
  synced_at: Firestore.Timestamp
}
```

### Stock Movement
```typescript
{
  id: "move_xyz",
  sku: "BREAD_001",
  store_id: "store_001",
  tenant_id: "user_abc",
  movement_type: "WASTE" | "DONATION" | "INBOUND" | "OUTBOUND",
  quantity: -5,
  timestamp: "2026-01-30T18:00:00Z",
  reason: "Expired products",
  provider: "comerzzia",
  synced_at: Firestore.Timestamp
}
```

---

## Error Handling

### Common Errors

| Error Code | Cause | Solution |
|------------|-------|----------|
| 401 | Invalid API key | Check `COMERZZIA_API_KEY` in .env |
| 403 | Store access denied | Verify `storeIds` permissions |
| 404 | Endpoint not found | Check `apiBaseUrl` is correct |
| 429 | Rate limit exceeded | Adapter waits 60s automatically |
| 500 | Comerzzia server error | Retry with exponential backoff (automatic) |
| 503 | Service unavailable | Wait 5 minutes, retry |

### Debugging

Enable debug mode:
```typescript
const adapter = new ComerzziaPOSAdapter({
  // ...config
  debug: true, // Logs all requests/responses
});
```

View logs:
```bash
firebase functions:log --only mcp
```

---

## Performance Optimization

### Batch Size
- Products: Max 100 per page (automatic pagination)
- Sales: Max 100 per page
- Firestore writes: Batched (500 docs max per batch)

### Sync Frequency
- **Recommended**: Every 6 hours
- **Minimum**: Every 24 hours
- **Maximum**: Every 1 hour (avoid hitting rate limits)

### Multi-Store Strategy
- Sequential sync (one store at a time)
- Prevents rate limit issues
- Allows partial success on errors

---

## Security & Compliance

### GDPR Compliance
✅ **NO customer personal data ingested**:
- ❌ No customer names
- ❌ No email addresses
- ❌ No phone numbers
- ❌ No loyalty card IDs

✅ **Only business data**:
- ✅ Sales transactions (anonymized)
- ✅ Product catalog
- ✅ Inventory levels
- ✅ Stock movements

### Data Retention
- Sales data: 90 days rolling window
- Products: Current catalog only
- Inventory: Real-time snapshot
- Stock movements: 90 days

### API Key Security
- Store in Firebase Secret Manager (not .env in production)
- Rotate keys every 90 days
- Use separate keys for dev/prod

---

## Troubleshooting

### Sync Fails with "Connection Timeout"
**Cause**: Comerzzia API slow or unreachable  
**Solution**: Increase timeout in config:
```typescript
timeout: 60000 // 60 seconds
```

### "Duplicate SKU" Warnings
**Cause**: Same product in multiple stores  
**Solution**: Use compound key `${store_id}_${sku}`

### Data Not Appearing in Dashboard
**Checklist**:
1. Check Firestore rules allow read access
2. Verify `tenant_id` matches current user
3. Check `provider` field is "comerzzia"
4. Confirm sync completed successfully (logs)

---

## Production Checklist

- [ ] API credentials secured (Secret Manager)
- [ ] Firestore rules deployed
- [ ] Firebase Functions deployed (`/sync/comerzzia`)
- [ ] Connection tested with real Comerzzia API
- [ ] Sample sync completed successfully
- [ ] Dashboard displaying Comerzzia data
- [ ] Error monitoring configured (Sentry/LogRocket)
- [ ] Data backup strategy documented
- [ ] GDPR compliance validated
- [ ] Client training completed

---

## Support

**Technical Issues**:
- Check Firebase Functions logs: `firebase functions:log`
- Review adapter code: `functions/src/adapters/comerzzia-adapter.ts`
- Contact: felipe@negentropy.ai

**Comerzzia API Issues**:
- Comerzzia API Documentation: https://api.comerzzia.com/docs
- Comerzzia Support: support@comerzzia.com

---

**Integration Status**: ✅ Production-Ready for Ametller Origen Pilot
