import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { Product } from "@/types/product.types"; // Corrected import path
import { format, addDays } from "date-fns";

export interface TGTGExportRow {
    "SKU": string;
    "Product Name": string;
    "Quantity Available": number;
    "Expiry Date": string;
    "Original Price": string;
    "Discounted Price": string; // TGTG typically 33% of original
    "Category": string;
}

export const tgtgExportService = {
    /**
     * Generates a CSV export of products expiring within the next 48 hours.
     * This file format matches the "Surplus Loader" requirements for TGTG partners.
     */
    async generateDailySurplusExport(userId: string): Promise<{ success: boolean; count: number }> {
        try {
            // 1. Fetch Inventory
            const productsRef = collection(db, "products");
            // Ideally we query by date, but for now we fetch user's products and filter in memory
            // to handle diverse date formats stored.
            const q = query(productsRef, where("user_id", "==", userId));
            const snapshot = await getDocs(q);

            const now = new Date();
            const within48h = addDays(now, 2);

            const surplusProducts: TGTGExportRow[] = [];

            snapshot.docs.forEach(doc => {
                const data = doc.data() as any;

                // Normalize expiry date
                let expiry: Date | null = null;
                if (data.expiryDate && data.expiryDate.toDate) {
                    expiry = data.expiryDate.toDate();
                } else if (data.expiryDate) {
                    expiry = new Date(data.expiryDate);
                }

                if (expiry && expiry > now && expiry <= within48h) {
                    const price = parseFloat(data.price || "0");
                    const discountPrice = (price * 0.33).toFixed(2); // 1/3rd of price rule

                    surplusProducts.push({
                        "SKU": data.sku || doc.id,
                        "Product Name": data.name,
                        "Quantity Available": parseInt(data.quantity || "0"),
                        "Expiry Date": format(expiry, "yyyy-MM-dd"),
                        "Original Price": price.toFixed(2),
                        "Discounted Price": discountPrice,
                        "Category": data.category || "General"
                    });
                }
            });

            if (surplusProducts.length === 0) {
                return { success: true, count: 0 };
            }

            // 2. Convert to CSV
            const headers = Object.keys(surplusProducts[0]).join(",");
            const rows = surplusProducts.map(row =>
                Object.values(row).map(val => `"${val}"`).join(",")
            );
            const csvContent = [headers, ...rows].join("\n");

            // 3. Trigger Download
            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `tgtg_surplus_${format(now, "yyyyMMdd")}.csv`);
            link.style.visibility = "hidden";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            return { success: true, count: surplusProducts.length };

        } catch (error) {
            console.error("TGTG Export Error:", error);
            throw error;
        }
    }
};
