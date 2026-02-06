# 📋 Firestore Indexes - Guía de Deployment

## ✅ Archivo Creado
- `firestore.indexes.json` - Configuración de 8 índices compuestos
- `firebase.json` - Actualizado para incluir referencia a indexes

---

## 🎯 Índices Creados

### 1. **inventory_batches**
- `tenant_id` (ASC) + `created_at` (DESC)
- **Usado en:** `chatbotService.ts` línea 112

### 2-4. **Deliverect Collections**
- `deliverect_shipments`: `user_id` (ASC) + `created_at` (DESC)
- `deliverect_orders`: `user_id` (ASC) + `created_at` (DESC)  
- `deliverect_deliveries`: `user_id` (ASC) + `created_at` (DESC)
- **Usado en:** `deliverectService.ts`

### 5-7. **Multi-Location Queries**
- `sales`: `tenant_id` (ASC) + `location_nick` (ASC)
- `products`: `tenant_id` (ASC) + `location_nick` (ASC)
- `donations`: `tenant_id` (ASC) + `location_nick` (ASC)
- **Usado en:** `unifiedDashboardService.ts` (queries con filtro de ubicación)

### 8. **price_history**
- `user_id` (ASC) + `product_id` (ASC)
- **Usado en:** `pricingEngineService.ts` línea 145

---

## 🚀 Cómo Deployar

### **Opción 1: Firebase CLI (Recomendada)**

Si ya tienes Firebase CLI instalado:

```bash
# En la carpeta del proyecto
cd ~/.gemini/antigravity/scratch

# Deployar SOLO los índices (no afecta a rules ni hosting)
firebase deploy --only firestore:indexes
```

Firebase creará los índices automáticamente. Puede tomar **5-15 minutos** dependiendo del tamaño de las colecciones.

---

### **Opción 2: Firebase Console (Manual)**

Si prefieres hacerlo visualmente:

1. Ve a: https://console.firebase.google.com/
2. Selecciona tu proyecto
3. Click en **"Firestore Database"** (menú izquierdo)
4. Click en la pestaña **"Indexes"**
5. Click en **"Add Index"** para cada uno:

#### Ejemplo para `inventory_batches`:
- **Collection ID:** `inventory_batches`
- **Query scope:** Collection
- **Fields:**
  - `tenant_id` - Ascending
  - `created_at` - Descending
- Click **"Create"**

Repite para los otros 7 índices (ver lista arriba).

---

## ⚠️ NOTA IMPORTANTE

**Los índices se crean EN SEGUNDO PLANO.**  

Después de deployar, verás:
```
✔ Indexes deployed successfully

Building indexes...
  ⏳ inventory_batches (tenant_id, created_at) - BUILDING
  ⏳ sales (tenant_id, location_nick) - BUILDING
```

**Mientras se construyen:**
- Queries simples (1 campo) seguirán funcionando
- Queries compuestas darán error temporal o serán lentas
- Firebase te mostrará links para crear índices en consola

**Cuando estén listos:**
- Verás "✅ READY" en Firebase Console
- Queries compuestas funcionarán rápido
- No más errores de "index required"

---

## 🔍 Verificar Estado

### **En Firebase Console:**
https://console.firebase.google.com/ > Tu Proyecto > Firestore > Indexes

Busca:
- ✅ Verde = READY (listo para usar)
- 🟡 Amarillo = BUILDING (construyendo, espera)
- ❌ Rojo = FAILED (revisa configuración)

### **En la Terminal:**
```bash
firebase firestore:indexes
```

---

## 🐛 Troubleshooting

### Error: "The query requires an index"
**Solución:** Espera a que se construyan los índices (10-15 min) o usa el link que Firebase te da para crearlos manualmente.

### Error: "Field does not exist"
**Solución:** Verifica que los campos (`tenant_id`, `location_nick`, etc.) existen en tus documentos de Firestore.

### Build muy lento (>30 min)
**Solución:** Normal si tienes muchos documentos (>10,000). Firebase los construye en background sin afectar tu app.

---

## ✅ Checklist Post-Deployment

```bash
[ ] firebase deploy --only firestore:indexes ejecutado
[ ] Sin errores en consola
[ ] Firebase Console > Indexes muestra los 8 índices
[ ] Esperar hasta que todos muestren "✅ Ready"
[ ] Probar query compuesta (ej: dashboard con filtro location)
[ ] Verificar que carga rápido (<2s)
```

---

**¿Necesitas ayuda?** Los links de error de Firebase suelen incluir un botón "Create Index" que lo hace automáticamente.
