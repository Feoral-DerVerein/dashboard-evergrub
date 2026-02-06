# 🌱 Demo Data - Cámara de Comercio Lleida

## Qué hace este script

Carga **datos de demostración realistas** en Firestore para la presentación del lunes:

### Contenido
- ✅ **60 productos** del sector alimentario de Lleida
  - 20 frutas y verduras
  - 15 lácteos
  - 10 embutidos
  - 10 panadería
  - 5 conservas

- ✅ **~5,000 ventas** con patrón realista (45 días)
  - Más ventas viernes-sábado
  - Variabilidad natural
  - Datos suficientes para TimesFM

- ✅ **8 donaciones** con impacto CO2
  - Banc dels Aliments (5)
  - Cáritas Diocesana (2)
  - Cruz Roja (1)

## Cómo ejecutar

### Opción 1: NPM Script (Recomendado)
```bash
npm run seed:demo
```

### Opción 2: Manual
```bash
npx tsx scripts/seedDemoData.ts
```

## Verificación Post-Carga

1. ✅ Ir a `/dashboard` - Ver KPIs actualizados
2. ✅ Ir a `/analytics` - Ver gráfico de ventas
3. ✅ Ir a `/chat` - Preguntar "¿Qué productos caducan esta semana?"
4. ✅ Verificar TimesFM genera predicciones

## Notas Importantes

⚠️ **Este script usa un usuario demo:** `demo-lleida-user`

Antes de ejecutar en producción:
1. Cambiar `DEMO_USER_ID` por tu ID real
2. Revisar los productos si necesitas personalizarlos
3. Ajustar fechas si quieres datos más recientes

## Timeline Demo

**Viernes (hoy):** Cargar datos
**Sábado:** Verificar todo funciona
**Domingo:** Ensayo completo
**Lunes:** 🎯 Presentación Cámara de Comercio

---

**Estado:** ✅ Listo para ejecutar
**Tiempo estimado:** ~2-3 minutos
