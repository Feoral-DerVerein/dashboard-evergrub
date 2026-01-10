# ✅ Stripe API Keys - Actualizadas

**Fecha**: 8 Enero 2026, 22:36 CET  
**Cuenta**: Nueva cuenta Stripe

---

## ✅ Keys Configuradas

### Frontend ✅
**Archivo**: `.env.local`

```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_51SnQpUQyF7hOdF07dMtQuPBt9DUhzYibqknXs08M1rytlGFIiGruFzfibHA162n2ra7qkiJzF2yHWxm72McalNH200I50NwYBN
```

### Backend ✅
**Archivo**: `functions/.env`

```bash
STRIPE_SECRET_KEY=sk_test_51SnQpUQyF7hOdF07eKwbD5L5bVc1JnOqACohNU28Zp8sTWUTcLr17I9WJgdu4rUFlQmHVpByaHeaFAHYxz49Kc7T00SwlHPNeo
FRONTEND_URL=http://localhost:8082
```

---

## 🎯 Próximos Pasos

### 1. Crear Producto en Stripe

**URL**: https://dashboard.stripe.com/test/products

**Crear 1 producto**:

```
Click "Add product"

Name: Negentropy AI Professional
Description: Plan profesional con IA - 30 consultas diarias

Pricing:
  ☑️ Recurring
  Price: 70.00
  Currency: EUR (€)
  Billing period: Monthly

Advanced options:
  ☑️ Trial period: 14 days
  Lookup key: negentropy_professional_monthly

Click "Add product"
```

### 2. Copiar Price ID

Después de crear, verás:

```
Negentropy AI Professional
€70.00/month

Pricing
  Monthly
  price_XXXXXXXXXXXXX  ← COPIAR ESTE
  [Copy]
```

### 3. Dame el Price ID

Formato: `price_XXXXXXXXXXXXX`

Y yo actualizo automáticamente:
- `src/types/subscription.ts`
- `functions/src/stripe.ts`

---

## 🔄 Reiniciar Dev Server

Para cargar las nuevas keys:

```bash
# Ctrl+C en la terminal del dev server
# Luego:
npm run dev -- --port 8082
```

---

## ✅ Todo Listo Para

1. ✅ Frontend configurado
2. ✅ Backend configurado
3. ⏳ Crear producto (€70/mes)
4. ⏳ Obtener Price ID
5. ⏳ Deploy functions
6. ⏳ Configurar webhook

**Cuando tengas el Price ID, continuamos** 🚀
