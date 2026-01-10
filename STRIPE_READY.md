# ✅ Stripe Integration - COMPLETE

**Fecha**: 8 Enero 2026, 22:43 CET  
**Estado**: Listo para deploy y testing

---

## ✅ Configuración Completa

### Stripe Product ✅
```
Name: Negentropy AI Professional
Price: €70.00/month
Price ID: price_1SnQwmQyF7hOdF07V2hEIJaO
Trial: 14 days (configurado en código)
Lookup key: negentropy_professional_monthly
```

### API Keys ✅
```
Frontend: pk_test_51SnQpU...
Backend: sk_test_51SnQpU...
```

### Code Updated ✅
```
✅ src/types/subscription.ts - Price ID actualizado
✅ functions/src/stripe.ts - Price ID mapeado
✅ trial_period_days: 14 - Ya configurado
```

---

## 🚀 Deploy Cloud Functions

### 1. Build Functions
```bash
cd functions
npm run build
```

### 2. Deploy to Firebase
```bash
firebase deploy --only functions
```

**Functions que se deployarán**:
- ✅ `createCheckoutSession` - Stripe Checkout
- ✅ `stripeWebhook` - Procesar eventos
- ✅ `cancelSubscription` - Cancelar plan
- ✅ `createPortalSession` - Portal de cliente
- ✅ `resetMonthlyUsage` - Reset mensual (scheduled)

### 3. Obtener URL del Webhook

Después del deploy, verás:
```
✔  functions[stripeWebhook(us-central1)]: Successful create operation
Function URL: https://us-central1-YOUR_PROJECT.cloudfunctions.net/stripeWebhook
```

**Copiar esa URL** para configurar webhook.

---

## 🔗 Configurar Webhook en Stripe

### 1. Ir a Webhooks
https://dashboard.stripe.com/test/webhooks

### 2. Add Endpoint
```
Click "Add endpoint"

Endpoint URL: https://us-central1-YOUR_PROJECT.cloudfunctions.net/stripeWebhook

Events to send (seleccionar todos):
  ☑️ checkout.session.completed
  ☑️ customer.subscription.created
  ☑️ customer.subscription.updated
  ☑️ customer.subscription.deleted
  ☑️ invoice.payment_succeeded
  ☑️ invoice.payment_failed

Click "Add endpoint"
```

### 3. Copiar Signing Secret

Verás:
```
Signing secret
  whsec_XXXXXXXXXXXXXXXXXX
  [Reveal]  [Copy]
```

**Copiar ese secret**.

### 4. Actualizar Backend

Agregar a `functions/.env`:
```bash
STRIPE_WEBHOOK_SECRET=whsec_XXXXXXXXXXXXXXXXXX
```

### 5. Re-deploy Functions
```bash
firebase deploy --only functions
```

---

## 🧪 Testing Completo

### 1. Reiniciar Dev Server
```bash
# Ctrl+C en terminal
npm run dev -- --port 8082
```

### 2. Test Billing Page

**Visitar**: http://localhost:8082/billing

**Verificar**:
- ✅ Muestra plan "Professional"
- ✅ Precio "€70/mes"
- ✅ Features listados
- ✅ Botón "Upgrade to Professional"

### 3. Test Checkout Flow

**1. Click "Upgrade"**
- ✅ Redirectea a Stripe Checkout
- ✅ Muestra €70.00
- ✅ Muestra "14-day trial"

**2. Completar con Test Card**
```
Card: 4242 4242 4242 4242
Expiry: 12/34
CVC: 123
ZIP: 12345
```

**3. Verificar Success**
- ✅ Redirectea a `/billing?success=true`
- ✅ Banner verde de éxito
- ✅ Plan muestra "Professional"
- ✅ Status "En periodo de prueba"
- ✅ "14 días restantes"

### 4. Verificar Firestore

**Ir a**: Firebase Console → Firestore

**Verificar**:
```
/users/{userId}/subscription/current/
  ✅ plan: "professional"
  ✅ status: "trialing"
  ✅ trial_end: (fecha 14 días)
  ✅ stripe_customer_id: "cus_XXXXX"
  ✅ stripe_subscription_id: "sub_XXXXX"
```

### 5. Test Webhook

**Stripe Dashboard** → **Events**

**Verificar eventos recibidos**:
- ✅ `checkout.session.completed`
- ✅ `customer.subscription.created`

### 6. Test Customer Portal

**Click "Gestionar Facturación"**
- ✅ Redirectea a Stripe Portal
- ✅ Muestra subscription
- ✅ Puede ver invoices
- ✅ Puede actualizar tarjeta
- ✅ Puede cancelar (opcional)

### 7. Test API Limits

**Ir a**: `/billing`

**Verificar ApiUsageCard**:
- ✅ Muestra "0/30 consultas hoy"
- ✅ Progress bar verde
- ✅ "30 restantes"
- ✅ "Reset en Xh"

---

## 📋 Deployment Checklist

### Backend
- [x] Price ID actualizado en código
- [x] Functions compiladas
- [ ] Functions deployed
- [ ] Webhook URL obtenida
- [ ] Webhook configurado en Stripe
- [ ] Webhook secret agregado
- [ ] Functions re-deployed

### Frontend
- [x] Price ID actualizado
- [ ] Dev server reiniciado
- [ ] Test billing page
- [ ] Test checkout flow
- [ ] Test success redirect

### Stripe Dashboard
- [x] Producto creado
- [ ] Webhook endpoint agregado
- [ ] Events verificados

### Testing
- [ ] Test card checkout
- [ ] Verify Firestore data
- [ ] Verify webhook events
- [ ] Test customer portal
- [ ] Test cancellation flow

---

## 💰 Revenue Tracking

### Dashboard Stripe

**Metrics a ver**:
- MRR (Monthly Recurring Revenue)
- Active Subscriptions
- Churned Subscriptions
- Failed Payments

**URL**: https://dashboard.stripe.com/test/dashboard

---

## 🎉 Una Vez Completado

**Tendrás**:
- ✅ Sistema de billing 100% funcional
- ✅ Checkout con Stripe
- ✅ Trial de 14 días automático
- ✅ Webhooks procesando pagos
- ✅ Subscriptions en Firestore
- ✅ Customer portal
- ✅ 30 API calls/día enforced
- ✅ Auto-reset diario
- ✅ Listo para cobrar clientes reales

**Puedes empezar a vender** 🚀

---

## 🔄 Para Producción

Cuando estés listo:

1. **Stripe**: Switch to Live mode
2. **Crear** producto en Live (€70)
3. **Obtener** Live API keys
4. **Actualizar** env variables
5. **Deploy** a producción
6. **Configurar** webhook Live
7. **Launch!** 🎉

---

**Next Step**: Deploy functions y configurar webhook 🚀
