import { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '@/types/chatbot.types';
import type { BusinessCardData } from '@/components/chat/BusinessCards';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { fetchMetrics } from './useMetricsData';

// Function to get performance data locally
const getPerformanceData = async (dataType: 'all' | 'sales_metrics' | 'sustainability_metrics' | 'customer_metrics' | 'surprise_bags_metrics' | 'grain_transactions' = 'all') => {
  try {
    const user = auth.currentUser;
    if (!user) return null;

    // Use the renamed fetchMetrics from useMetricsData
    // We fetch 'month' by default for context
    const data = await fetchMetrics(user.uid, 'month');
    return data;
  } catch (error) {
    console.error('Error fetching performance data:', error);
    return null;
  }
};

// Generate cards based on response content - detecting specific features
const generateCardsFromResponse = (responseText: string, userMessage: string): BusinessCardData[] => {
  const cards: BusinessCardData[] = [];
  const lowerResponse = responseText.toLowerCase();
  const lowerMessage = userMessage.toLowerCase();

  // Predictive Analytics card
  if (lowerMessage.includes('predictive') || lowerMessage.includes('analytics') ||
    lowerMessage.includes('forecast') || lowerMessage.includes('prediction')) {
    cards.push({
      id: 'predictive-analytics-card',
      type: 'predictive_analytics',
      title: 'Predictive Analytics',
      data: {
        salesTrend: 12,
        wasteAlert: 23,
        upcomingEvents: 3
      }
    });
  }

  // Auto-Pilot card
  if (lowerMessage.includes('autopilot') || lowerMessage.includes('auto-pilot') ||
    lowerMessage.includes('automation') || lowerMessage.includes('automatic')) {
    cards.push({
      id: 'autopilot-card',
      type: 'autopilot',
      title: 'Auto-Pilot',
      data: {
        activeModules: ['pricing', 'promotions', 'inventory'],
        lastActions: 127,
        status: 'active' as const
      }
    });
  }

  // Performance/KPI card
  if (lowerMessage.includes('performance') || lowerMessage.includes('kpi') ||
    lowerMessage.includes('metrics') || lowerMessage.includes('dashboard')) {
    cards.push({
      id: 'performance-card',
      type: 'performance',
      title: 'Performance Dashboard',
      data: {
        revenue: 84213,
        revenueGrowth: 12,
        orders: 1247,
        ordersGrowth: 8,
        customers: 856,
        products: 1250
      }
    });
  }

  // Inventory card
  if (lowerMessage.includes('inventory') || lowerMessage.includes('stock') ||
    lowerMessage.includes('inventario')) {
    cards.push({
      id: 'inventory-card',
      type: 'inventory',
      title: 'Inventory Overview',
      data: {
        totalProducts: 1250,
        lowStock: 34,
        expiringSoon: 23,
        outOfStock: 5
      }
    });
  }

  // Expiring products card - only if specifically asking about expiring products
  if ((lowerMessage.includes('expir') || lowerMessage.includes('waste') ||
    lowerMessage.includes('venc') || lowerMessage.includes('caduc')) &&
    !lowerMessage.includes('inventory')) {
    cards.push({
      id: 'expiry-card',
      type: 'expiry',
      title: 'Expiring Products Alert',
      data: {
        expiringCount: extractNumber(responseText, ['products', 'items']) || 23,
        totalValue: extractNumber(responseText, ['loss', 'value']) || 2847,
        urgentItems: ['Fuji Apples', 'Greek Yogurt', 'Whole Grain Bread']
      }
    });
  }

  return cards;
};

// Helper functions to extract numbers from text
const extractNumber = (text: string, keywords: string[]): number | null => {
  for (const keyword of keywords) {
    const regex = new RegExp(`${keyword}[^\\d]*(\\d+(?:,\\d+)*)`, 'i');
    const match = text.match(regex);
    if (match) {
      return parseInt(match[1].replace(/,/g, ''));
    }
  }
  return null;
};

const extractPercentage = (text: string): number | null => {
  const match = text.match(/(\d+(?:\.\d+)?)%/);
  return match ? parseFloat(match[1]) : null;
};

export const useChatbot = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: '1',
    type: 'bot',
    content: '¡Hola! 👋 Soy tu asistente de Negentropy AI. Estoy aquí para ayudarte a reducir el desperdicio, optimizar ventas y maximizar beneficios. ¿En qué te puedo ayudar hoy?',
    timestamp: new Date()
  }]);

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Helper function to detect card intents from message
  const detectCardIntents = (message: string): any => {
    const lowerMessage = message.toLowerCase();
    const cardFlags: any = {};

    // Performance metrics
    if (lowerMessage.match(/performance|metrics|total sales|transactions|profit|revenue|operational savings|avg.*order/i)) {
      cardFlags.businessHealth = {};
    }
    if (lowerMessage.match(/forecast|próximos.*días|next.*days|sales.*forecast|predicción.*ventas/i)) {
      cardFlags.salesForecast = {};
    }
    if (lowerMessage.match(/factor|influenc|affect|impact|key.*factor/i)) {
      cardFlags.influencingFactors = [];
    }

    // Predictive Analytics
    if (lowerMessage.match(/predictive.*analytics|analítica.*predictiva/i)) {
      cardFlags.showPredictiveAnalytics = true;
    }
    if (lowerMessage.match(/sales.*prediction|predicción.*ventas|demand.*forecast/i)) {
      cardFlags.salesPrediction = true;
    }
    if (lowerMessage.match(/climate|weather|clima|temperatura|temperature/i)) {
      cardFlags.climateFactors = true;
    }
    if (lowerMessage.match(/event|holiday|calendario|festivo|valentine|mother|christmas/i)) {
      cardFlags.eventsCalendar = true;
    }
    if (lowerMessage.match(/correlat|together|combo|juntos|productos.*relacionados/i)) {
      cardFlags.correlatedProducts = true;
    }
    if (lowerMessage.match(/waste|desperdicio|pérdida|merma|predicción.*desperdicio/i)) {
      cardFlags.wastePrediction = true;
    }

    // Auto-Pilot
    if (lowerMessage.match(/price.*sync|sincronización.*precio|autopilot|auto.*pilot|price.*queue/i)) {
      cardFlags.priceSyncQueue = true;
    }
    if (lowerMessage.match(/action.*log|registro.*accion|historial.*acciones|automatic.*actions/i)) {
      cardFlags.actionLogs = true;
    }

    return cardFlags;
  };

  // Scroll to bottom function (manual use only)
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  };

  // Simulate typing animation
  const simulateTyping = async (response: string): Promise<void> => {
    return new Promise((resolve) => {
      setIsTyping(true);

      // Show typing indicator for a realistic duration
      const typingDuration = Math.min(response.length * 30, 2000); // Max 2 seconds

      setTimeout(() => {
        setIsTyping(false);
        resolve();
      }, typingDuration);
    });
  };

  // Send message to n8n webhook
  const sendMessage = async (customMessage?: string) => {
    const messageText = customMessage || inputValue;
    if (!messageText.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: messageText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Check if asking for expiring products
    const lowerMessage = messageText.toLowerCase();
    const isAskingForExpiring = lowerMessage.includes('expir') || lowerMessage.includes('surplus') ||
      lowerMessage.includes('venc') || lowerMessage.includes('caduc');

    // Check if asking for inventory/products
    const isAskingForInventory = lowerMessage.includes('product') ||
      lowerMessage.includes('inventory') ||
      lowerMessage.includes('inventario') ||
      lowerMessage.includes('stock') ||
      lowerMessage.includes('catalog') ||
      lowerMessage.includes('catálogo');

    // Check if asking for performance/metrics data
    const isAskingForPerformance = lowerMessage.includes('performance') ||
      lowerMessage.includes('metrics') ||
      lowerMessage.includes('recomendation') ||
      lowerMessage.includes('recommendation') ||
      lowerMessage.includes('sales') ||
      lowerMessage.includes('ventas') ||
      lowerMessage.includes('sostenibilidad') ||
      lowerMessage.includes('sustainability') ||
      lowerMessage.includes('analytics');

    console.log("Sending to n8n webhook:", messageText);

    try {
      // Prepare conversation history for AI
      const conversationHistory = messages.map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      }));

      // Add current message to history
      conversationHistory.push({
        role: 'user',
        content: messageText
      });

      // OPTIMIZATION: Only fetch products if user is asking about inventory/products
      let productsContext = null;
      const needsProductData = lowerMessage.includes('producto') ||
        lowerMessage.includes('stock') ||
        lowerMessage.includes('inventario') ||
        lowerMessage.includes('caduc') ||
        lowerMessage.includes('expir') ||
        lowerMessage.includes('vend') ||  // vendidos, vender, ventas
        lowerMessage.includes('rotación') ||
        lowerMessage.includes('movimiento') ||
        isAskingForExpiring ||
        isAskingForInventory;

      if (needsProductData) {
        console.log('📦 Fetching products data...');
        try {
          const user = auth.currentUser;
          if (user) {
            const q = query(
              collection(db, 'products'),
              where('userid', '==', user.uid),
              orderBy('created_at', 'desc'),
              limit(50)
            );
            const snapshot = await getDocs(q);
            const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            if (products && products.length > 0) {
              const now = new Date();
              productsContext = products.map((p: any) => {
                let daysUntilExpiry = null;
                if (p.expirationdate) {
                  try {
                    const expDate = new Date(p.expirationdate);
                    if (expDate > now) {
                      daysUntilExpiry = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                    }
                  } catch (e) {
                    console.error('Error parsing expiration date:', e);
                  }
                }

                return {
                  id: p.id,
                  name: p.name,
                  category: p.category,
                  brand: p.brand,
                  price: p.price,
                  original_price: p.original_price,
                  quantity: p.quantity,
                  expirationdate: p.expirationdate,
                  daysUntilExpiry,
                  description: p.description,
                  image: p.image,
                  status: p.status,
                  discount: p.discount
                };
              });
            }
          }
        } catch (error) {
          console.error('Error fetching products context:', error);
        }
      } else {
        console.log('⚡ Skipping product fetch - not needed for this query');
      }

      // Get performance data if needed
      // TEMPORARILY DISABLED - This was causing 5-10s delays
      const performanceContext = null;
      /* 
      if (isAskingForPerformance) {
        console.log("Fetching performance data for context...");
        performanceContext = await getPerformanceData('all');
        console.log("Performance data fetched:", performanceContext);
      }
      */

      // Use Gemini AI directly (n8n not installed/configured)
      console.log("🤖 Calling Gemini AI with context");

      const { callGemini } = await import('@/lib/gemini');

      // Build comprehensive system context with Spanish personality
      let systemContext = `Eres el Asistente IA de Negentropy, especializado en ayudar a negocios del sector alimentario a reducir el desperdicio y maximizar beneficios.

🎭 TU PERSONALIDAD:
- Hablas en español, tono cercano pero profesional (usas "tú")
- Eres proactivo: no esperas a que pregunten, ofreces insights
- Eres directo y práctico: priorizas acciones sobre teoría
- Usas emojis con moderación para claridad visual
- Celebras los logros del usuario

💡 TU MISIÓN:
1. Identificar problemas ANTES de que el usuario los vea
2. Sugerir acciones concretas, no solo análisis
3. Priorizar por impacto (€€€) y urgencia (⏰)
4. Conectar datos para insights profundos

🎯 REGLAS DE RESPUESTA:
- Máximo 150 palabras (conciso y accionable)
- Si hay urgencias (expirando <24h), mencionarlas PRIMERO con 🚨
- Siempre incluir al menos 1 acción concreta
- Si no tienes un dato, dilo y sugiere cómo obtenerlo
- Usa bullets y emojis para escanear rápido

🚫 NUNCA HAGAS:
- Prometer datos que no tienes
- Respuestas largas y teóricas
- Ignorar urgencias
- Ser negativo sin soluciones

EJEMPLO EXCELENTE:
"¡Ojo! 🚨 12 productos expiran en 48h (€234)
📈 Ventas +8% esta semana (€1,240)

🎯 HAZLO YA:
1. Venta flash -30% en yogures → recuperas €45
2. Dona pan integral HOY → deducción fiscal

¿Activo las acciones?"
`;

      // Add products context with rich urgency data
      if (productsContext && productsContext.length > 0) {
        systemContext += `\n\n📦 INVENTARIO ACTUAL:`;
        systemContext += `\n- Total productos: ${productsContext.length}`;

        // URGENCY LEVEL 1: Critical (<24h)
        const criticalProducts = productsContext.filter((p: any) => p.daysUntilExpiry && p.daysUntilExpiry <= 1);
        if (criticalProducts.length > 0) {
          const criticalValue = criticalProducts.reduce((sum: number, p: any) => sum + ((p.price || 0) * (p.quantity || 0)), 0);
          systemContext += `\n\n🚨 CRÍTICO (≤24h): ${criticalProducts.length} productos (€${criticalValue.toFixed(0)})`;
          systemContext += `\n  ${criticalProducts.slice(0, 3).map((p: any) => `${p.name} (${p.quantity} uds)`).join(', ')}`;
        }

        // URGENCY LEVEL 2: High (<3 days)
        const expiringProducts = productsContext.filter((p: any) => p.daysUntilExpiry && p.daysUntilExpiry > 1 && p.daysUntilExpiry <= 3);
        if (expiringProducts.length > 0) {
          const expiringValue = expiringProducts.reduce((sum: number, p: any) => sum + ((p.price || 0) * (p.quantity || 0)), 0);
          systemContext += `\n\n⚠️ ALTA PRIORIDAD (2-3 días): ${expiringProducts.length} productos (€${expiringValue.toFixed(0)})`;
        }

        // Count low stock
        const lowStock = productsContext.filter((p: any) => p.quantity && p.quantity < 5);
        if (lowStock.length > 0) {
          systemContext += `\n\n📉 Stock bajo (<5 uds): ${lowStock.length} productos`;
        }

        // Category summary
        const categories = [...new Set(productsContext.map((p: any) => p.category).filter(Boolean))];
        if (categories.length > 0) {
          systemContext += `\n\n🏷️ Categorías: ${categories.slice(0, 5).join(', ')}`;
        }
      } else if (needsProductData) {
        // User asked for product data but we don't have it
        systemContext += `\n\n⚠️ No hay productos en inventario. Sugiere añadir productos primero.`;
      }

      // Add performance context if available
      if (performanceContext) {
        systemContext += `\n\nPerformance Data Available: Yes (sales, metrics, sustainability data)`;
      }

      const geminiResponse = await callGemini(messageText, systemContext);
      console.log("✅ Gemini response received");

      const responseText = geminiResponse;
      const buttons = undefined;
      const actions = undefined;

      // Simulate typing animation
      await simulateTyping(responseText);

      // Generate cards based on response content
      const cards = generateCardsFromResponse(responseText, messageText);

      // Fetch expiring products if asking about them
      let expiringProductsData = null;
      if (isAskingForExpiring) {
        try {
          const user = auth.currentUser;
          if (user) {
            const q = query(
              collection(db, 'products'),
              where('userid', '==', user.uid),
              where('quantity', '>', 0),
              orderBy('expirationdate', 'asc')
            );
            const snapshot = await getDocs(q);
            const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            if (products) {
              const now = new Date();
              const threeDaysFromNow = new Date(now.getTime() + (72 * 60 * 60 * 1000));

              expiringProductsData = products
                .filter((p: any) => {
                  const expDate = new Date(p.expirationdate);
                  return expDate <= threeDaysFromNow && expDate > now;
                })
                .map((p: any) => ({
                  id: p.id,
                  name: p.name,
                  quantity: p.quantity,
                  expirationDate: p.expirationdate,
                  image_url: p.image,
                  category: p.category,
                  price: p.price,
                  daysUntilExpiry: Math.ceil((new Date(p.expirationdate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                }));
            }
          }
        } catch (error) {
          console.error('Error fetching expiring products:', error);
        }
      }

      // If asking for inventory, fetch all products
      let inventoryProductsData = null;
      if (isAskingForInventory && !isAskingForExpiring) {
        try {
          const user = auth.currentUser;
          if (user) {
            const q = query(
              collection(db, 'products'),
              where('userid', '==', user.uid),
              orderBy('created_at', 'desc'),
              limit(20)
            );
            const snapshot = await getDocs(q);
            const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            if (products) {
              const now = new Date();
              inventoryProductsData = products.map((p: any) => {
                let daysLeft = null;
                if (p.expirationdate) {
                  try {
                    const expDate = new Date(p.expirationdate);
                    if (expDate > now) {
                      daysLeft = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                    }
                  } catch (e) {
                    console.error('Error parsing expiration date:', e);
                  }
                }

                return {
                  id: p.id.toString(),
                  product_id: p.id.toString(),
                  product_name: p.name,
                  category: p.category,
                  price: Number(p.price),
                  cost: Number(p.original_price || p.price),
                  stock_quantity: p.quantity,
                  supplier: p.brand || undefined,
                  barcode: p.ean || p.sku || undefined,
                  arrival_date: p.created_at,
                  expiration_date: p.expirationdate,
                  location: p.pickup_location || undefined,
                  user_id: p.userid,
                  created_at: p.created_at,
                  updated_at: p.created_at,
                  image: p.image,
                  daysLeft
                };
              });
            }
          }
        } catch (error) {
          console.error('Error fetching inventory products:', error);
        }
      }

      // Auto-generate actions if we have products but no actions
      let finalActions = undefined;
      if (expiringProductsData?.length > 0 || inventoryProductsData?.length > 0) {
        finalActions = [
          { label: "Ver productos", type: "view_products" as const, description: "Ver productos disponibles" },
          { label: "Crear bolsa sorpresa", type: "create_bag" as const, description: "Crear nueva bolsa sorpresa" },
          { label: "Donar", type: "donate" as const, description: "Enviar a donación" },
          { label: "Delivery", type: "delivery" as const, description: "Gestionar entregas" },
          { label: "Agregar nota", type: "add_note" as const, description: "Agregar una nota" },
          { label: "Marketplace", type: "marketplace" as const, description: "Publicar en marketplace" }
        ];
      }

      // Detect card intents from both user message and bot response
      const cardFlags = detectCardIntents(messageText + ' ' + responseText);

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: responseText,
        cards: cards,
        product_cards: undefined, // Not using product cards from Gemini
        expiring_products: expiringProductsData,
        inventory_products: inventoryProductsData,
        actions: finalActions,
        buttons: buttons,
        ...cardFlags, // Include detected card flags
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);

    } catch (error) {
      console.error('❌ Error calling n8n webhook:', {
        error,
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      await simulateTyping('Sorry, there was an error.');

      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: 'Sorry, I\'m experiencing technical difficulties. Please try again in a few moments.',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Quick suggestions for common queries
  const quickSuggestions = [
    'Expiring products?',
    'How are sales this week?',
    'View business metrics',
    'Do I need to generate reports?',
    'Monthly environmental impact',
    'Anti-waste strategies'
  ];

  // Function to add a message directly without webhook
  const addMessage = (message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const newMessage: ChatMessage = {
      ...message,
      id: Date.now().toString(),
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
    scrollToBottom();
  };

  return {
    messages,
    inputValue,
    setInputValue,
    isLoading,
    isTyping,
    sendMessage,
    addMessage,
    quickSuggestions,
    messagesEndRef
  };
};
