import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { geminiService, ChatMessage, ChatSession } from '@/services/geminiService';

interface Message {
    role: 'user' | 'assistant'
    content: string
    timestamp: Date
    component?: {
        type: 'product_card' | 'action_card' | 'chart_card' | 'product_carousel' | 'product_sales_prediction' |
        'money_card' | 'batch_action_card' | 'predictor_card' | 'compliance_card' | 'alert_carousel' |
        'waste_card' | 'dashboard_summary' | 'risk_engine' | 'top_products_card' | 'alerts_card' | 'demand_forecast_card' | 'optimal_pricing_card' | 'audit_route_card' | 'operational_tasks' | 'auto_diagnosis' | 'product_lifecycle_card' | 'inventory_optimizer_card';
        data: any;
    }
}

interface NegentropyChatContextType {
    messages: Message[];
    sessions: ChatSession[];
    currentSessionId: string | null;
    loading: boolean;
    sendMessage: (content: string) => Promise<void>;
    startNewSession: () => void;
    switchSession: (sessionId: string) => Promise<void>;
    isListening: boolean;
    setIsListening: (val: boolean) => void;
    deleteSession: (sessionId: string) => Promise<void>;
}

const NegentropyChatContext = createContext<NegentropyChatContextType | undefined>(undefined);

export const NegentropyChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);

    // Initial load: Fetch Sessions & Load Session from URL or Last Session
    useEffect(() => {
        const initChat = async () => {
            if (!user?.uid) {
                setMessages([]);
                setSessions([]);
                return;
            };

            try {
                const availableSessions = await geminiService.getSessions(user.uid);
                setSessions(availableSessions);

                // Check for sessionId in URL
                const urlParams = new URLSearchParams(window.location.search);
                const urlSessionId = urlParams.get('sessionId');

                if (urlSessionId) {
                    await switchSession(urlSessionId);
                } else if (availableSessions.length > 0) {
                    // Load most recent session
                    const lastSession = availableSessions[0];
                    await switchSession(lastSession.id);
                } else {
                    // Prepare empty state
                    setCurrentSessionId(null);
                    setMessages([]);
                }
            } catch (error) {
                console.error("Error initializing chat:", error);
            }
        };

        initChat();
    }, [user?.uid]);

    const startNewSession = async () => {
        setMessages([]);
        setCurrentSessionId(null);
    };



    const deleteSession = async (sessionId: string) => {
        if (!user?.uid) return;
        try {
            await geminiService.deleteSession(user.uid, sessionId);
            setSessions(prev => prev.filter(s => s.id !== sessionId));

            if (currentSessionId === sessionId) {
                await startNewSession();
            }
        } catch (error) {
            console.error("Error deleting session:", error);
        }
    };

    const switchSession = async (sessionId: string) => {
        if (!user?.uid) return;
        setLoading(true);
        try {
            setCurrentSessionId(sessionId);
            const history = await geminiService.loadSessionMessages(user.uid, sessionId);
            const mappedMessages: Message[] = history.map(msg => ({
                role: msg.role === 'model' ? 'assistant' : 'user',
                content: msg.text,
                timestamp: msg.timestamp instanceof Date ? msg.timestamp : new Date(),
                component: (msg as any).component
            }));
            setMessages(mappedMessages);
        } catch (error) {
            console.error("Error switching session:", error);
            setMessages([]);
        } finally {
            setLoading(false);
        }
    };

    const sendMessage = async (content: string) => {
        if (!content.trim()) return;
        if (!user?.uid) return;

        const userMessage: Message = {
            role: 'user',
            content,
            timestamp: new Date()
        };

        setMessages((prev) => [...prev, userMessage]);
        setLoading(true);

        try {
            // 1. Create session if doesn't exist (First message)
            let activeSessionId = currentSessionId;
            if (!activeSessionId) {
                activeSessionId = await geminiService.createSession(user.uid, content);
                setCurrentSessionId(activeSessionId);
                // Refresh list to show new session in sidebar
                const updatedSessions = await geminiService.getSessions(user.uid);
                setSessions(updatedSessions);
            }

            // 2. Prepare History
            const chatHistory: ChatMessage[] = messages.map(m => ({
                id: m.timestamp.getTime().toString(),
                role: m.role as 'user' | 'model',
                text: m.content,
                timestamp: m.timestamp
            }));

            // 3. Send to Service
            const response = await geminiService.sendMessage(chatHistory, content, user.uid, activeSessionId);

            const assistantMessage: Message = {
                role: 'assistant',
                content: response.text,
                timestamp: new Date(),
                component: response.component
            };

            setMessages((prev) => [...prev, assistantMessage]);

            // Refresh sessions list to update "lastMessage" or sorting
            // Debounce usage/optimization desirable in production, for now simple updates
            // geminiService.getSessions(user.uid).then(setSessions); - skipped to avoid UI flicker/overhead on every msg

        } catch (error) {
            console.error('Negentropy AI error in context:', error);
            const errorMessage: Message = {
                role: 'assistant',
                content: '❌ Lo siento, hubo un error al procesar tu pregunta.',
                timestamp: new Date()
            };
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setLoading(false);
        }
    };


    return (
        <NegentropyChatContext.Provider value={{
            messages,
            sessions,
            currentSessionId,
            loading,
            sendMessage,
            startNewSession,
            switchSession,
            isListening,
            setIsListening,
            deleteSession
        }}>
            {children}
        </NegentropyChatContext.Provider>
    );
};

export const useNegentropyChat = () => {
    const context = useContext(NegentropyChatContext);
    if (context === undefined) {
        throw new Error('useNegentropyChat must be used within an NegentropyChatProvider');
    }
    return context;
};
