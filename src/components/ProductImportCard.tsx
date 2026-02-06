import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast'; // Use standard hook
import { Upload, FileSpreadsheet, Loader2, CheckCircle2, AlertCircle, Sparkles, Database } from 'lucide-react';
import { generateDemoData } from '@/utils/demoDataGenerator';
import { db } from '@/lib/firebase';
import { collection, doc, writeBatch, setDoc } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import * as XLSX from 'xlsx';
import { generateClientSideForecasts } from '@/utils/forecastGenerator';

export const ProductImportCard = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]); // Changed to array
  const [importStatus, setImportStatus] = useState<string>("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const validFiles: File[] = [];
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv'
    ];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (validTypes.includes(file.type) || file.name.match(/\.(xlsx|xls|csv)$/i)) {
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) {
      toast({
        title: "Archivos inválidos",
        description: "Por favor selecciona archivos CSV o Excel (.xlsx)",
        variant: "destructive"
      });
      return;
    }

    setSelectedFiles(validFiles);
    setImportStatus("");
    toast({
      title: `${validFiles.length} archivo(s) seleccionado(s)`,
      description: "Listos para importar."
    });
  };

  /**
   * Universal Date Parser (Handles Excel serials, ISO strings, YYYY-MM-DD)
   */
  const parseDate = (val: any): string => {
    if (!val) return new Date().toISOString().split('T')[0];
    if (val instanceof Date) return val.toISOString().split('T')[0];
    // Excel serial date
    if (typeof val === 'number') {
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      return date.toISOString().split('T')[0];
    }
    // String date
    const date = new Date(val);
    if (!isNaN(date.getTime())) return date.toISOString().split('T')[0];
    return new Date().toISOString().split('T')[0]; // Fallback
  };

  const generateSku = (name: string) => {
    return (name || 'UNK').substring(0, 3).toUpperCase() + '-' + Math.floor(Math.random() * 10000);
  };

  /**
   * Main Logic: Iterate Sheets -> Detect Type -> Write Batch
   */
  const handleUpload = async () => {
    if (!user) return;
    if (selectedFiles.length === 0) return;

    setIsUploading(true);
    setImportStatus("Iniciando carga múltiple...");
    let totalSheetsProcessed = 0;
    let filesProcessed = 0;

    try {

      for (const file of selectedFiles) {
        setImportStatus(`Leyendo archivo: ${file.name}...`);

        await new Promise<void>((resolve, reject) => {
          const reader = new FileReader();

          reader.onload = async (e) => {
            try {
              const data = e.target?.result;
              const workbook = XLSX.read(data, { type: 'binary' });
              let sheetsInFile = 0;

              for (const sheetName of workbook.SheetNames) {
                setImportStatus(`Procesando ${file.name} > ${sheetName}...`);
                const sheetData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

                if (sheetData.length === 0) continue;

                // Robust Header Detection
                const rawHeaders = Object.keys(sheetData[0] as object);
                const headers = rawHeaders.map(h => h.toLowerCase().trim().replace(/^[\uFEFF\xA0]+|[\uFEFF\xA0]+$/g, ''));

                console.log(`File: ${file.name}, Sheet: ${sheetName}, Headers:`, headers);

                // MATCHING LOGIC
                const isSales = (headers.includes('fecha') || headers.includes('date')) && (headers.includes('total') || headers.includes('amount') || headers.includes('precio_unitario'));

                const isInventory = (headers.includes('cantidad_actual') || headers.includes('stock') || headers.includes('cantidad') ||
                  (headers.includes('producto') && (headers.includes('precio') || headers.includes('precio_venta')))); // Allow Catalog Import

                const isDonations = (headers.includes('valor_rescatado') || headers.includes('ngo') || headers.includes('ong'));

                if (isSales) { // PRIORITY: If it has Date + Total, it IS a sale. Ignore if it also has 'cantidad'.
                  await importSales(sheetData, file.name);
                  sheetsInFile++;
                } else if (isInventory) {
                  await importInventory(sheetData, file.name);
                  sheetsInFile++;
                } else if (isDonations) {
                  await importDonations(sheetData, file.name);
                  sheetsInFile++;
                } else {
                  const errorMsg = `No se reconoció el tipo de datos en "${file.name}" > "${sheetName}". Cabeceras: ${headers.join(', ')}.`;
                  console.warn(errorMsg);
                  toast({
                    title: "⚠️ Hoja omitida",
                    description: errorMsg,
                    variant: "destructive"
                  });
                }
              }
              totalSheetsProcessed += sheetsInFile;
              filesProcessed++;
              resolve();

            } catch (err) {
              reject(err);
            }
          };

          reader.onerror = (err) => reject(err);
          reader.readAsBinaryString(file);
        });
      }

      toast({
        title: "✅ Carga Múltiple Completada",
        description: `Se procesaron ${filesProcessed} archivos y ${totalSheetsProcessed} hojas.`,
      });
      setImportStatus("¡Carga Exitosa!");

      setTimeout(() => {
        setSelectedFiles([]);
        setImportStatus("");
        const fileInput = document.getElementById('product-file-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      }, 3000);

    } catch (error: any) {
      console.error(error);
      setIsUploading(false);
      setImportStatus("Error en la carga");
      toast({
        title: "Error crítico",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  // --- Sub-functions for Data Types ---

  const importSales = async (data: any[], fileName: string) => { // Updated sig
    const batchSize = 400;
    let batch = writeBatch(db);
    let count = 0;

    for (const row of data) {
      const dateStr = parseDate(row.fecha || row.date);

      // Profit Calc Logic
      const unitCost = Number(row.costo_unitario || row.cost || row.costo || 0);
      const quantity = Number(row.cantidad || row.quantity || 1);
      const price = Number(row.precio_unitario || row.price || row.total);
      const total = Number(row.total || row.amount || 0);
      const totalCost = unitCost * quantity;
      const profit = (unitCost > 0) ? (total - totalCost) : (total * 0.3);

      const saleRef = doc(collection(db, 'sales'));
      batch.set(saleRef, {
        tenant_id: user!.uid,
        sale_date: dateStr,
        created_at: new Date().toISOString(),
        total_price: total,
        amount: total,
        profit: profit,
        source_file: fileName, // Use argument
        items: [{
          name: row.producto || row.product_name || 'Unknown',
          category: row.categoria || row.category || 'General',
          quantity: quantity,
          price: price,
          cost: unitCost,
          total: total
        }]
      });

      count++;
      if (count >= batchSize) {
        await batch.commit();
        batch = writeBatch(db);
        count = 0;
      }
    }
    if (count > 0) await batch.commit();
  };

  const importInventory = async (data: any[], fileName: string) => { // Updated sig
    const batchSize = 200; // 2 writes per row
    let batch = writeBatch(db);
    let count = 0;

    for (const row of data) {
      const expDate = parseDate(row.fecha_caducidad || row.expiration_date);
      const name = row.producto || row.product_name || row.nombre_producto || 'Unknown';
      const sku = row.sku || generateSku(name);
      const qty = Number(row.cantidad_actual || row.quantity || 0);

      // 1. Inventory Batch
      const batchRef = doc(collection(db, 'inventory_batches'));
      batch.set(batchRef, {
        tenant_id: user!.uid,
        product_name: name,
        sku: sku,
        initial_quantity: qty,
        current_quantity: qty,
        expiration_date: expDate,
        reception_date: parseDate(row.fecha_recepcion),
        cost_unit: Number(row.costo_unitario || row.cost || 0),
        status: qty > 0 ? 'active' : 'consumed',
        source_file: fileName, // Use argument
        created_at: new Date().toISOString()
      });

      // 2. Master Product (for Waste Chart compatibility)
      const prodRef = doc(collection(db, 'products'));
      batch.set(prodRef, {
        tenant_id: user!.uid,
        name: name,
        product_name: name,
        sku: sku,
        category: row.categoria || 'General',
        brand: row.marca || '',
        image_url: row.imagen || '',
        stock_quantity: qty,
        expiration_date: expDate,
        price: Number(row.precio_venta || row.price || row.precio || 0),
        status: 'active'
      });

      count += 2;
      if (count >= batchSize) {
        await batch.commit();
        batch = writeBatch(db);
        count = 0;
      }
    }
    if (count > 0) await batch.commit();
  };

  const importDonations = async (data: any[], fileName: string) => { // Updated sig
    const batchSize = 400;
    let batch = writeBatch(db);
    let count = 0;

    for (const row of data) {
      const dateStr = parseDate(row.fecha || row.date);
      const quantity = Number(row.cantidad_kg || row.quantity || 1);
      const value = Number(row.valor_rescatado || row.value || 0);

      const donationRef = doc(collection(db, 'donations'));
      batch.set(donationRef, {
        tenant_id: user!.uid,
        donation_date: dateStr,
        created_at: new Date().toISOString(),
        status: 'completed',
        ngo_name: row.ngo || row.ong || 'Banco de Alimentos',
        total_items: 1,
        total_weight_kg: quantity,
        estimated_value: value,
        source_file: fileName, // Use argument
        items: [{
          name: row.producto || row.product_name || 'Generic Donation',
          category: row.categoria || 'General',
          quantity: 1,
          weight_kg: quantity,
          value_eur: value
        }]
      });

      count++;
      if (count >= batchSize) {
        await batch.commit();
        batch = writeBatch(db);
        count = 0;
      }
    }
    if (count > 0) await batch.commit();
  };

  return (
    <Card className="border-primary/20 hover:border-primary/40 transition-colors">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <FileSpreadsheet className="w-6 h-6 text-primary" />
          </div>
          <div>
            <CardTitle>Importador Universal</CardTitle>
            <CardDescription>
              Arrastra tu Excel con Ventas, Inventario o Donaciones.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Input
              id="product-file-input"
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              disabled={isUploading}
              className="cursor-pointer"
              multiple
            />
          </div>
          {selectedFiles.length > 0 && (
            <div className="space-y-1">
              {selectedFiles.map((f, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>{f.name}</span>
                  </div>
                </div>
              ))}
              {importStatus && (
                <div className="text-primary font-medium animate-pulse text-sm mt-2 border-t pt-1">
                  {importStatus}
                </div>
              )}
            </div>
          )}
        </div>

        <Button
          onClick={handleUpload}
          disabled={selectedFiles.length === 0 || isUploading}
          className="w-full"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Procesando...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              Importar Datos
            </>
          )}
        </Button>

        {/* AI GENERATION BUTTON */}
        <Button
          variant="outline"
          onClick={async () => {
            if (!user) return;
            setIsUploading(true);
            try {
              toast({ title: "🧠 Iniciando Análisis AI...", description: "Calculando tendencias basado en tu histórico..." });

              const count = await generateClientSideForecasts(user.uid);

              if (count > 0) {
                toast({
                  title: "✅ Análisis Completado",
                  description: `Se han generado predicciones para ${count} productos. Revisa el dashboard.`,
                  className: "bg-green-50 border-green-200"
                });
              } else {
                toast({
                  title: "⚠️ Sin datos suficientes",
                  description: "Sube archivos de VENTAS primero para generar predicciones.",
                  variant: "destructive"
                });
              }

            } catch (e: any) {
              toast({
                title: "Error en Análisis",
                description: e.message,
                variant: "destructive"
              });
            } finally {
              setIsUploading(false);
            }
          }}
          className="w-full mt-2 border-purple-200 text-purple-700 hover:bg-purple-50 group"
          disabled={isUploading}
        >
          <Sparkles className="w-4 h-4 mr-2 group-hover:animate-spin" />
          Generar Análisis de Ciclo de Vida (IA)
        </Button>

        {/* DEMO DATA BUTTON */}
        <Button
          variant="ghost"
          onClick={async () => {
            if (!user) return;
            setIsUploading(true);
            try {
              toast({ title: "⏳ Generando Datos Demo...", description: "Creando 1 año de historial de ventas..." });

              const count = await generateDemoData(user.uid, (msg) => {
                toast({ title: "Cargando...", description: msg });
              });

              toast({
                title: "✅ Datos Demo Cargados",
                description: `Se han inyectado ${count} registros de venta. Ahora puedes ejecutar el Análisis IA.`,
                className: "bg-blue-50 border-blue-200"
              });

            } catch (e: any) {
              toast({
                title: "Error",
                description: e.message,
                variant: "destructive"
              });
            } finally {
              setIsUploading(false);
            }
          }}
          className="w-full mt-2 text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-50"
          disabled={isUploading}
        >
          <Database className="w-3 h-3 mr-2" />
          Cargar Histórico Demo (1 Año)
        </Button>

        <div className="text-xs text-muted-foreground bg-muted p-2 rounded-md">
          <p className="font-semibold mb-1">Formatos Dectectados Automáticamente:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>Ventas:</strong> Busca columnas fecha, producto, total.</li>
            <li><strong>Inventario:</strong> Busca cantidad_actual, fecha_caducidad.</li>
            <li><strong>Donaciones:</strong> Busca valor_rescatado o cantidad_kg.</li>
          </ul>
        </div>
      </CardContent>
    </Card >
  );
};
