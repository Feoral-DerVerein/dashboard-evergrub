import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, Timestamp } from "firebase/firestore";
import { ProductoExpirando } from "@/components/sustainability/TablaProductosPorExpirar";

const SECTIONS_MAPPING: Record<string, { codigo: string; nombre: string; descripcion: string }> = {
    'FRU': { codigo: 'FRU', nombre: 'Frutería Central', descripcion: 'Frutas, verduras y hortalizas del día.' },
    'CUI': { codigo: 'CUI', nombre: 'Cuina (Platos)', descripcion: 'Cremas, ensaladas preparadas, platos listos.' },
    'OBR': { codigo: 'OBR', nombre: 'Obrador', descripcion: 'Panes, repostería, harinas y desayunos.' },
    'REF': { codigo: 'REF', nombre: 'Refrigerados', descripcion: 'Lácteos, yogures y embutido envasado.' },
    'CAR': { codigo: 'CAR', nombre: 'Carnicería', descripcion: 'Cortes frescos y aves.' },
    'CEL': { codigo: 'CEL', nombre: 'Celler (Bodega)', descripcion: 'Vinos, aceites y selección gourmet.' },
};

export const expiringProductsService = {
    async getExpiringProducts(userId: string): Promise<ProductoExpirando[]> {
        try {
            const q = query(collection(db, "products"), where("tenant_id", "==", userId));
            const snapshot = await getDocs(q);

            if (snapshot.empty) return [];

            const now = new Date();

            return snapshot.docs.map(doc => {
                const data = doc.data();
                const expDate = data.expiration_date ? new Date(data.expiration_date) : null;

                let diasRestantes = 99;
                if (expDate) {
                    const diffTime = expDate.getTime() - now.getTime();
                    diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                }

                // Determine state based on days remaining
                let estado: "Crítico" | "Advertencia" | "OK" = "OK";
                if (diasRestantes <= 2) estado = "Crítico";
                else if (diasRestantes <= 5) estado = "Advertencia";

                // Map section based on section_code or a fallback based on category keywords
                const sectionCode = data.section_code || this.inferSectionCode(data.category, data.product_name);
                const seccion = SECTIONS_MAPPING[sectionCode];

                return {
                    id: doc.id,
                    nombre: data.product_name || data.name || "Producto sin nombre",
                    categoria: data.category || "General",
                    cantidad: Number(data.stock_quantity) || 0,
                    diasRestantes,
                    estado,
                    precio: `$${data.price || "0.00"}`,
                    sku: data.barcode || data.sku || "",
                    seccion
                } as ProductoExpirando;
            }).sort((a, b) => a.diasRestantes - b.diasRestantes);

        } catch (error) {
            console.error("Error fetching expiring products:", error);
            return [];
        }
    },

    inferSectionCode(category: string = "", name: string = ""): string {
        const cat = category.toLowerCase();
        const nm = name.toLowerCase();
        const searchStr = `${cat} ${nm}`;

        // FRU: Frutería Central (Frutas, verduras y hortalizas)
        if (searchStr.includes('frut') || searchStr.includes('verd') || searchStr.includes('hortaliza') ||
            searchStr.includes('manzana') || searchStr.includes('pera') || searchStr.includes('tomate') ||
            searchStr.includes('lechuga') || searchStr.includes('plátano') || searchStr.includes('naranja') ||
            searchStr.includes('fresa') || searchStr.includes('uva') || searchStr.includes('aguacate')) return 'FRU';

        // CUI: Cuina (Platos preparados, cremas, ensaladas)
        if (searchStr.includes('plat') || searchStr.includes('cuin') || searchStr.includes('ensalada') ||
            searchStr.includes('crema') || searchStr.includes('listo para') || searchStr.includes('lasaña') ||
            searchStr.includes('paella') || searchStr.includes('canelones') || searchStr.includes('gazpacho') ||
            searchStr.includes('tortilla')) return 'CUI';

        // OBR: Obrador (Panes, repostería, harinas, desayunos)
        if (searchStr.includes('pan') || searchStr.includes('obra') || searchStr.includes('reposter') ||
            searchStr.includes('harina') || searchStr.includes('desayun') || searchStr.includes('bollería') ||
            searchStr.includes('croissant') || searchStr.includes('baguette') || searchStr.includes('magdalena')) return 'OBR';

        // CAR: Carnicería (Cortes frescos y aves)
        if (searchStr.includes('carn') || searchStr.includes('ave') || searchStr.includes('pollo') ||
            searchStr.includes('ternera') || searchStr.includes('cerdo') || searchStr.includes('filete') ||
            searchStr.includes('hamburguesa') || searchStr.includes('lomo') || searchStr.includes('pechuga')) return 'CAR';

        // CEL: Celler (Vinos, aceites y gourmet)
        if (searchStr.includes('vin') || searchStr.includes('aceite') || searchStr.includes('bodeg') ||
            searchStr.includes('celler') || searchStr.includes('gourmet') || searchStr.includes('oliva') ||
            searchStr.includes('cava') || searchStr.includes('licor') || searchStr.includes('aperitivo')) return 'CEL';

        // REF: Refrigerados (Lácteos, yogures, embutidos)
        if (searchStr.includes('láct') || searchStr.includes('yog') || searchStr.includes('refri') ||
            searchStr.includes('embutid') || searchStr.includes('queso') || searchStr.includes('leche') ||
            searchStr.includes('mantequilla') || searchStr.includes('nata') || searchStr.includes('kefir') ||
            searchStr.includes('salmón') || searchStr.includes('pesca') || searchStr.includes('merluza')) return 'REF';

        return 'REF'; // Default
    }
};
