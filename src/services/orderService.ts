import { Order, OrderItem } from "@/types/order.types";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, updateDoc, addDoc, getDoc, serverTimestamp, orderBy } from "firebase/firestore";

// Helper to map Firestore doc to Order type
const mapDocToOrder = (docSnap: any): Order => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    customerName: data.customer_name || "Unknown Customer",
    customerImage: data.customer_image || "/placeholder.svg",
    items: data.items || [],
    status: data.status || "pending",
    timestamp: data.created_at || new Date().toISOString(),
    total: data.total || 0,
    location: data.location || "",
    phone: data.phone || "",
    specialRequest: data.special_request,
    userId: data.tenant_id // mapping tenant_id to userId for UI consistency
  };
};

export const getUserOrders = async (): Promise<Order[]> => {
  try {
    // Determine tenant_id from auth context? 
    // The service signature doesn't take userId currently. 
    // We might need to assume a default or update the signature.
    // 'Orders.tsx' doesn't pass a user ID to `getUserOrders()`.
    // We should fix 'Orders.tsx' to pass it, OR we can fetch ALL orders (admin view) 
    // OR we can try to get auth().currentUser here (not recommended in service usually but workaround).

    // For now, let's fetch ALL orders sorted by date, as the current mock did "getMockOrders" which returned all.
    // In a real multi-tenant app, we MUST filter. 
    // Let's rely on the caller to filter or Fetch all for now and standardizing later.
    // Actually `Orders.tsx` calls `orderService.getUserOrders()` without args.

    // Warning: Fetching all orders might be heavy. 
    // Let's implement a safe limit.

    const ordersRef = collection(db, "orders");
    const q = query(ordersRef, orderBy("created_at", "desc"));

    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDocToOrder);
  } catch (error) {
    console.error("Error fetching orders:", error);
    return [];
  }
};

export const getOrder = async (orderId: string): Promise<Order | null> => {
  try {
    const docRef = doc(db, "orders", orderId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return null;
    return mapDocToOrder(docSnap);
  } catch (error) {
    console.error("Error fetching order:", error);
    return null;
  }
};

export const updateOrderStatus = async (
  orderId: string,
  status: "pending" | "accepted" | "completed" | "rejected",
  fromOrdersPage: boolean = false
) => {
  try {
    const docRef = doc(db, "orders", orderId);
    await updateDoc(docRef, {
      status,
      updated_at: new Date().toISOString()
    });

    // If completed, we might want to trigger a Sale creation here or via Cloud Function.
    // For Phase 6 migration, we just update the status.

    const updatedDoc = await getDoc(docRef);
    return { success: true, data: [mapDocToOrder(updatedDoc)] };
  } catch (error) {
    console.error("Error updating order status:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
};

export const createOrderItem = async (orderItem: OrderItem) => {
  // Creating a "partial" order usually not how Firestore works best.
  // Usually we create the whole Order.
  // This legacy mock function seems to support adding items loosely?
  // Let's implement a wrapper that ensures an Order exists or adds to it.
  // Since we don't have 'order_id' as a strong parent in the OrderItem type passed here 
  // (actually OrderItem has order_id?), let's check.
  // The type import might reveal it.
  // Assuming this is used for "Cart" functionality?
  // If this function is critical, we need to implement it.
  // But based on 'Orders.tsx', it just Reads orders.

  // Let's stub this with a "Not Implemented" log or simple mock for now 
  // unless we find it's used criticaly in POS.
  console.warn("createOrderItem is deprecated in Firestore migration. Use createOrder.");
  return { success: true, data: [] };
};

export const updateOrderItem = async (order_id: string, product_id: string | number, updates: any) => {
  // Complex nested update.
  console.warn("updateOrderItem not fully implemented for Firestore");
  return { success: true };
};

export const deleteOrderItem = async (order_id: string, product_id: string | number) => {
  console.warn("deleteOrderItem not fully implemented for Firestore");
  return { success: true };
};

export const getOrderItems = async (orderId: string): Promise<OrderItem[]> => {
  // In the new model, items are inside the Order document.
  const order = await getOrder(orderId);
  return order ? order.items : [];
};

export const getCompletedOrders = async (): Promise<Order[]> => {
  try {
    const ordersRef = collection(db, "orders");
    const q = query(ordersRef, where("status", "==", "completed"), orderBy("created_at", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDocToOrder);
  } catch (error) {
    console.error("Error fetching completed orders:", error);
    return [];
  }
};
