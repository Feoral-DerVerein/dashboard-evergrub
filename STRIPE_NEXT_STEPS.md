# ✅ Stripe API Keys - Configuración Completa

**Fecha**: 8 Enero 2026, 22:26 CET

---

## ✅ Keys Configuradas

### Frontend ✅
**Archivo**: `.env.local`

```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_51RzZwUJ2j7KO3scs0jdRRMmkWBglvhVDA8ojK9CewmZkCBAeKoLQopKq7ZzUulPifMNbWEON5ys9nFh1IEjcISeD00MZNlDm2F
```

### Backend ✅
**Archivo**: `functions/.env`

```bash
STRIPE_SECRET_KEY=sk_test_51RzZwUJ2j7KO3scspXyG5MRt071hwqoKbQbwLJAEgpFCeh55fyvw8DoeESZX34izTnWmRd2mnTZYLKrTDnzI70c900kJ22tOob
FRONTEND_URL=http://localhost:8082
```

---

## 🎯 Próximos Pasos

### 1. Crear Productos en Stripe Dashboard

**URL**: https://dashboard.stripe.com/test/products

#### Producto 1: Negentropy AI Pro

1. Click **"+ Add product"**
2. **Name**: `Negentropy AI Pro`
3. **Description**: `Plan profesional con todas las funciones`
4. **Pricing**:
   - **Price**: `29.00`
   - **Currency**: `USD`
   - **Billing period**: `Monthly`
5. **Advanced pricing**:
   - **Lookup key**: `negentropy_pro_monthly`
6. Click **"Save product"**
7. **COPIAR PRICE ID** (formato: `price_XXXXXXXXXXXXX`)

#### Producto 2: Negentropy AI Enterprise

1. Click **"+ Add product"**
2. **Name**: `Negentropy AI Enterprise`
3. **Description**: `Plan empresarial con múltiples sedes`
4. **Pricing**:
   - **Price**: `99.00`
   - **Currency**: `USD`
   - **Billing period**: `Monthly`
5. **Advanced pricing**:
   - **Lookup key**: `negentropy_enterprise_monthly`
6. Click **"Save product"**
7. **COPIAR PRICE ID** (formato: `price_YYYYYYYYYYYYYYY`)

---

### 2. Actualizar Price IDs en el Código

**Archivo**: `src/types/subscription.ts`

Líneas 40-60, reemplazar:

```typescript
pro: {
  name: 'Pro',
  price: 29,
  priceId: 'TU_PRICE_ID_PRO_AQUI', // ← Pegar aquí
  features: [...]
},
enterprise: {
  name: 'Enterprise',
  price: 99,
  priceId: 'TU_PRICE_ID_ENTERPRISE_AQUI', // ← Pegar aquí
  features: [...]
}
```

---

### 3. Actualizar stripe.ts

**Archivo**: `functions/src/stripe.ts`

Línea ~321, función `getPlanFromPriceId`:

```typescript
function getPlanFromPriceId(priceId: string): 'free' | 'pro' | 'enterprise' {
  const priceMap: Record<string, 'free' | 'pro' | 'enterprise'> = {
    'TU_PRICE_ID_PRO_AQUI': 'pro',
    'TU_PRICE_ID_ENTERPRISE_AQUI': 'enterprise'
  };

  return priceMap[priceId] || 'free';
}
```

---

### 4. Deploy Cloud Functions

```bash
cd functions
npm run build
firebase deploy --only functions
```

**Funciones que se deployarán**:
- ✅ `createCheckoutSession`
- ✅ `stripeWebhook`
- ✅ `cancelSubscription`
- ✅ `createPortalSession`

---

### 5. Configurar Webhook en Stripe

Una vez deployed, obtendrás URLs como:
```
https://us-central1-TU_PROJECT_ID.cloudfunctions.net/stripeWebhook
```

**En Stripe Dashboard**:

1. **Developers** → **Webhooks** → **Add endpoint**
2. **Endpoint URL**: Pegar tu URL de `stripeWebhook`
3. **Events to send** (seleccionar todos):
   - ✅ `checkout.session.completed`
   - ✅ `customer.subscription.created`
   - ✅ `customer.subscription.updated`
   - ✅ `customer.subscription.deleted`
   - ✅ `invoice.payment_succeeded`
   - ✅ `invoice.payment_failed`
4. Click **"Add endpoint"**
5. **Copiar Signing secret** (formato: `whsec_XXXXXXXXXXXXX`)

**Actualizar** `functions/.env`:
```bash
STRIPE_WEBHOOK_SECRET=whsec_XXXXXXXXXXXXX
```

**Re-deploy**:
```bash
firebase deploy --only functions
```

---

### 6. Reiniciar Dev Server

Para cargar las nuevas env variables:

```bash
# En la terminal del dev server
# Ctrl+C para detener
npm run dev -- --port 8082
```

---

## 🧪 Testing

### Test Card de Stripe

**Success**:
- **Card**: `4242 4242 4242 4242`
- **Expiry**: `12/34` (cualquier fecha futura)
- **CVC**: `123` (cualquier 3 dígitos)
- **ZIP**: `12345`

### Flujo de Test

1. Ir a http://localhost:8082/billing
2. Click **"Empezar Prueba Gratis"** (Pro plan)
3. Completar con test card
4. Redirectea a `/billing?success=true`
5. ✅ Ver banner verde de éxito
6. ✅ Plan muestra "Pro" con badge
7. ✅ Status muestra "En periodo de prueba"
8. ✅ Ver "14 días restantes"

---

## 📋 Checklist Completo

### Configuración ✅
- [x] Frontend API key configurada
- [x] Backend API key configurada
- [ ] Productos creados en Stripe
- [ ] Price IDs actualizados en código
- [ ] Cloud Functions deployed
- [ ] Webhook configurado
- [ ] Dev server reiniciado

### Testing ⏳
- [ ] Test upgrade a Pro
- [ ] Test payment success
- [ ] Test payment cancel
- [ ] Test webhook received
- [ ] Test Firestore updated
- [ ] Test customer portal

---

## 🎉 Una Vez Completado

**Tendrás**:
- ✅ Sistema de billing completo
- ✅ Checkout con Stripe
- ✅ Webhooks procesando pagos
- ✅ Subscriptions en Firestore
- ✅ Customer portal funcionando
- ✅ Trial de 14 días automático

**Podrás**:
- 💰 Cobrar a clientes
- 📊 Ver subscriptions en Dashboard
- 🔄 Gestionar billing desde app
- 📧 Recibir invoices automáticos

---

**Next**: Crear los 2 productos en Stripe Dashboard y copiarme los Price IDs 🚀
