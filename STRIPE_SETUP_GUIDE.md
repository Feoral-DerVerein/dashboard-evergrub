# 💳 Stripe Billing - Setup Guide

**Fecha**: 8 Enero 2026, 22:20 CET

---

## ✅ Lo Implementado

### Backend ✅
1. **Cloud Function**: `createCheckoutSession`
2. **Cloud Function**: `stripeWebhook`
3. **Cloud Function**: `cancelSubscription`
4. **Cloud Function**: `createPortalSession`
5. **Exports** en `functions/src/index.ts`

### Frontend ✅
1. **Page**: `/billing` completamente integrada
2. **Hook**: `useSubscription()` con feature gating
3. **Types**: Subscription, Usage, Plans
4. **Stripe.js**: Instalado y configurado

---

## 🔑 Configuración Necesaria (IMPORTANTE)

### 1. Crear Cuenta Stripe

**URL**: https://dashboard.stripe.com/register

1. Registrarte  
2. Activar cuenta (verificación)
3. Ir a modo Test (mientras desarrollas)

---

### 2. Obtener API Keys

**Stripe Dashboard** → **Developers** → **API Keys**

Copiar:
- **Publishable key** (empieza con `pk_test_...`)
- **Secret key** (empieza con `sk_test_...`)

---

### 3. Crear Productos en Stripe

**Stripe Dashboard** → **Products** → **Add Product**

#### Producto 1: Negentropy AI Pro
- **Name**: Negentropy AI Pro
- **Description**: Plan profesional con todas las funciones
- **Pricing**: $29.00 USD
- **Billing period**: Monthly
- **Lookup key**: `negentropy_pro_monthly` ← **IMPORTANTE**

Copiar el **Price ID** (empieza con `price_...`)

#### Producto 2: Negentropy AI Enterprise
- **Name**: Negentropy AI Enterprise
- **Description**: Plan empresarial con multi-sede y soporte
- **Pricing**: $99.00 USD
- **Billing period**: Monthly
- **Lookup key**: `negentropy_enterprise_monthly`

Copiar el **Price ID**

---

### 4. Configurar Variables de Entorno

#### Frontend (`.env.local`)

```bash
# Stripe
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_XXXXXXXXXXXXXXXXXXXXXXXX
```

#### Backend (`functions/.env`)

Crear archivo `functions/.env`:

```bash
# Stripe
STRIPE_SECRET_KEY=sk_test_YYYYYYYYYYYYYYYYYYYYYYYY
STRIPE_WEBHOOK_SECRET=whsec_ZZZZZZZZZZZZZZZZZZZZZZZZ

# Frontend URL (for redirects)
FRONTEND_URL=http://localhost:8082
```

---

### 5. Actualizar Price IDs

**Archivo**: `src/types/subscription.ts`

Reemplazar líneas 40-41:

```typescript
pro: {
  name: 'Pro',
  price: 29,
  priceId: 'price_XXXXXXXXXXXXXXXX', // ← Tu Price ID de Stripe
  features: [...]
},
enterprise: {
  name: 'Enterprise',
  price: 99,
  priceId: 'price_YYYYYYYYYYYYYYYY', // ← Tu Price ID de Stripe
  features: [...]
}
```

---

### 6. Actualizar stripe.ts

**Archivo**: `functions/src/stripe.ts`

Línea 321 - Reemplazar:

```typescript
function getPlanFromPriceId(priceId: string): 'free' | 'pro' | 'enterprise' {
  const priceMap: Record<string, 'free' | 'pro' | 'enterprise'> = {
    'price_XXXXXXXXXXXXXXXX': 'pro',        // ← Tu Price ID Pro
    'price_YYYYYYYYYYYYYYYY': 'enterprise'  // ← Tu Price ID Enterprise
  }

  return priceMap[priceId] || 'free';
}
```

---

### 7. Deploy Cloud Functions

```bash
cd functions
npm run build
firebase deploy --only functions
```

**Funciones desplegadas**:
- ✅ `createCheckoutSession`
- ✅ `stripeWebhook`
- ✅ `cancelSubscription`
- ✅ `createPortalSession`

---

### 8. Configurar Webhook en Stripe

**Stripe Dashboard** → **Developers** → **Webhooks** → **Add endpoint**

**Endpoint URL**:
```
https://us-central1-negentropyai.cloudfunctions.net/stripeWebhook
```

(Reemplaza `negentropyai` con tu project ID)

**Events to send**:
- ✅ `customer.subscription.created`
- ✅ `customer.subscription.updated`
- ✅ `customer.subscription.deleted`
- ✅ `invoice.payment_succeeded`
- ✅ `invoice.payment_failed`
- ✅ `checkout.session.completed`

**Guardar** → Copiar **Signing secret** (empieza con `whsec_...`)

Agregar a `functions/.env`:
```bash
STRIPE_WEBHOOK_SECRET=whsec_ZZZZZZZZZZZZZZZZ
```

Re-deploy functions:
```bash
firebase deploy --only functions
```

---

## 🧪 Testing

### 1. Test Cards de Stripe

**Success**:
- Card: `4242 4242 4242 4242`
- Expiry: Cualquier fecha futura (ej: 12/34)
- CVC: Cualquier 3 dígitos (ej: 123)

**Declined**:
- Card: `4000 0000 0000 0002`

**Requires Authentication**:
- Card: `4000 0025 0000 3155`

---

### 2. Flujo de Testing

1. **Ir a** `/billing`
2. **Click** "Empezar Prueba Gratis" (Pro)
3. **Redirectea** a Stripe Checkout
4. **Completar** con test card
5. **Redirectea** a `/billing?success=true`
6. **Verificar**:
   - Subscription status = "trialing"
   - Trial days = 14
   - Plan = "Pro"
7. **Firestore**: Ver `/users/{userId}/subscription/current`

---

## 📊 Checklist Final

### Setup
- [ ] Cuenta Stripe creada
- [ ] API keys obtenidas
- [ ] Productos creados en Stripe
- [ ] Price IDs copiados
- [ ] `.env.local` configurado
- [ ] `functions/.env` configurado
- [ ] Price IDs actualizados en código

### Deployment
- [ ] Cloud Functions deployed
- [ ] Webhook configurado en Stripe
- [ ] Webhook secret guardado
- [ ] Functions re-deployed con secret

### Testing
- [ ] Test upgrade a Pro
- [ ] Test checkout completo
- [ ] Test webhook received
- [ ] Test subscription en Firestore
- [ ] Test billing page muestra Pro
- [ ] Test trial countdown
- [ ] Test customer portal

---

## 🚀 Producción

Cuando estés listo para producción:

1. **Stripe**: Cambiar a **Live mode**
2. **Obtener** Live API keys
3. **Crear** productos en Live mode
4. **Actualizar** environment variables
5. **Deploy** a producción
6. **Configurar** webhook para prod URL

---

## 💰 Precios Recomendados

**Basado en competencia**:

| Competitor | Price | Features |
|------------|-------|----------|
| Square | Free + $60/mo | POS + Inventory |  
| Toast | $69/mo | Restaurant POS |
| Lightspeed | $69/mo | Retail POS |

**Negentropy AI** (diferenciador = AI):
- **Free**: $0 (lead gen)
- **Pro**: $29/mo (50% más barato) ✅
- **Enterprise**: $99/mo (competitivo)

---

## ✅ Estado Final

**Frontend**: ✅ 100%  
**Backend**: ✅ 100%  
**Config**: ⏳ Requiere tu setup de Stripe

**Cuando tengas las keys, funcionará completamente en ~15 minutos**.

---

**Archivos creados**:
1. `functions/src/stripe.ts` - Backend completo
2. `src/pages/Billing.tsx` - Frontend integrado
3. `src/hooks/useSubscription.ts` - Feature gating
4. `src/types/subscription.ts` - Types

**¿Necesitas ayuda con algún paso del setup?**
