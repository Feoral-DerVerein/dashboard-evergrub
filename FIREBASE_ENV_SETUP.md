# 🔧 Configurar Variables de Entorno en Firebase

**Problema**: Firebase Functions no puede acceder a `.env` durante el deploy

**Solución**: Usar Firebase Environment Variables

---

## 📝 Pasos para Configurar

### Opción 1: Firebase CLI (Recomendado)

```bash
# 1. Configurar Stripe Secret Key
npx firebase-tools functions:secrets:set STRIPE_SECRET_KEY

# Cuando te pregunte, pegar:
sk_test_51SnQpUQyF7hOdF07eKwbD5L5bVc1JnOqACohNU28Zp8sTWUTcLr17I9WJgdu4rUFlQmHVpByaHeaFAHYxz49Kc7T00SwlHPNeo

# 2. Configurar Frontend URL
npx firebase-tools functions:config:set frontend.url="http://localhost:8082"

# 3. Re-deploy
npx firebase-tools deploy --only functions
```

### Opción 2: Firebase Console (UI)

1. **Ir a**: https://console.firebase.google.com/project/negentropyai/functions
2. **Click**: En cualquier function → **Configuration** tab
3. **Add variable**:
   - Key: `STRIPE_SECRET_KEY`
   - Value: `sk_test_51SnQpUQyF7hOdF07eKwbD5L5bVc1JnOqACohNU28Zp8sTWUTcLr17I9WJgdu4rUFlQmHVpByaHeaFAHYxz49Kc7T00SwlHPNeo`
4. **Add variable**:
   - Key: `FRONTEND_URL`
   - Value: `http://localhost:8082`
5. **Deploy** de nuevo

---

## 🔄 Alternativa: Actualizar código

Modificar `stripe.ts` para no inicializar Stripe al cargar:

```typescript
// En vez de esto (línea 5-8):
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-12-15.clover'
});

// Usar lazy initialization:
let stripe: Stripe;
function getStripe(): Stripe {
  if (!stripe) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2025-12-15.clover'
    });
  }
  return stripe;
}

// Luego en cada función, usar getStripe() en vez de stripe
```

---

## ✅ Recomendación

**Opción más rápida**: Usar Firebase Secrets

```bash
# En tu terminal:
npx firebase-tools functions:secrets:set STRIPE_SECRET_KEY
# Pegar la key cuando te pregunte

npx firebase-tools functions:config:set frontend.url="http://localhost:8082"

# Re-deploy
npx firebase-tools deploy --only functions
```

**¿Quieres que te ayude a ejecutar estos comandos?**
