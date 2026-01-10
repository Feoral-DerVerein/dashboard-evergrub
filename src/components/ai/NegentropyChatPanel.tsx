import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, User, Sparkles, TrendingUp, AlertCircle, Mic, FileText, Image as ImageIcon, File } from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChatProductCard } from '@/components/chat/ChatProductCard';
import { ChatActionCard } from '@/components/chat/ChatActionCard';
import { ChatChartCard } from '@/components/chat/ChatChartCard';
import { toast } from 'sonner'
import { useNegentropyChat } from '@/context/NegentropyChatContext'
import { storageService } from '@/services/storageService'
import { useAuth } from '@/context/AuthContext'

interface NegentropyChatPanelProps {
    className?: string
}

export function NegentropyChatPanel({ className }: NegentropyChatPanelProps) {
    const { t } = useTranslation();
    const { messages, loading, sendMessage, isListening, setIsListening } = useNegentropyChat();
    const { user } = useAuth();
    const [input, setInput] = useState('')
    const scrollAreaRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
        }
    }, [messages, loading])

    const handleSend = async () => {
        if (!input.trim() || loading) return
        const content = input;
        setInput('')
        await sendMessage(content);
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        toast.info(`Subiendo ${file.name}...`);
        try {
            const path = `chat-uploads/${user.uid}/${Date.now()}_${file.name}`;
            const url = await storageService.uploadFile(path, file);

            await sendMessage(`[Archivo subido: ${file.name}](${url})`);
            toast.success("Archivo subido correctamente");
        } catch (error) {
            console.error("Error uploading chat file:", error);
            toast.error("Error al subir el archivo");
        } finally {
            // Reset input so same file can be selected again if needed
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleFileClick = (acceptType: string) => {
        if (fileInputRef.current) {
            fileInputRef.current.accept = acceptType;
            fileInputRef.current.click();
        }
    };

    const handleMicClick = () => {
        if ('webkitSpeechRecognition' in window) {
            const SpeechRecognition = (window as any).webkitSpeechRecognition;
            const recognition = new SpeechRecognition();

            recognition.lang = 'es-ES';
            recognition.continuous = false;
            recognition.interimResults = false;

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setInput((prev) => prev + (prev ? ' ' : '') + transcript);
            };

            recognition.onerror = (event: any) => {
                console.error('Speech recognition error', event.error);
                setIsListening(false);
                toast.error('Error al escuchar. Intenta de nuevo.');
            };

            recognition.start();
        } else {
            toast.error('Tu navegador no soporta entrada de voz.');
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const isChatStarted = messages.length > 0;

    return (
        <Card className={`flex flex-col border-none shadow-none bg-transparent relative ${className || 'h-[calc(100vh-100px)]'}`}>
            {/* Welcome Screen - ChatGPT Style */}
            {!isChatStarted && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 z-10 animate-in fade-in duration-700 slide-in-from-bottom-10">

                    <div className="mb-12 flex flex-col items-center gap-4">
                        <div className="h-20 w-20 bg-white rounded-full flex items-center justify-center mb-4">
                            <img
                                src="/negentropy-chat-logo.png"
                                alt="Negentropy AI"
                                className="h-12 w-12 object-contain"
                            />
                        </div>
                        <h2 className="text-2xl font-semibold text-gray-800">{t('chat.welcome_screen.title')}</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
                        {/* Column 1: Predicciones */}
                        <div className="flex flex-col items-center gap-4">
                            <div className="flex flex-col items-center gap-2 mb-2">
                                <Sparkles className="h-6 w-6 text-purple-500" />
                                <h3 className="font-medium text-gray-900">{t('chat.welcome_screen.predictions.title')}</h3>
                            </div>
                            <div className="flex flex-col gap-3 w-full">
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.predictions.q1'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.predictions.q1')}"
                                </button>
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.predictions.q2'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.predictions.q2')}"
                                </button>
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.predictions.q3'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.predictions.q3')}"
                                </button>
                            </div>
                        </div>

                        {/* Column 2: Inventario */}
                        <div className="flex flex-col items-center gap-4">
                            <div className="flex flex-col items-center gap-2 mb-2">
                                <div className="h-6 w-6 flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                                </div>
                                <h3 className="font-medium text-gray-900">{t('chat.welcome_screen.inventory.title')}</h3>
                            </div>
                            <div className="flex flex-col gap-3 w-full">
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.inventory.q1'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.inventory.q1')}"
                                </button>
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.inventory.q2'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.inventory.q2')}"
                                </button>
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.inventory.q3'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.inventory.q3')}"
                                </button>
                            </div>
                        </div>

                        {/* Column 3: Análisis */}
                        <div className="flex flex-col items-center gap-4">
                            <div className="flex flex-col items-center gap-2 mb-2">
                                <TrendingUp className="h-6 w-6 text-green-500" />
                                <h3 className="font-medium text-gray-900">{t('chat.welcome_screen.analysis.title')}</h3>
                            </div>
                            <div className="flex flex-col gap-3 w-full">
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.analysis.q1'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.analysis.q1')}"
                                </button>
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.analysis.q2'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.analysis.q2')}"
                                </button>
                                <button
                                    onClick={() => setInput(t('chat.welcome_screen.analysis.q3'))}
                                    className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-sm text-gray-600 text-center transition-colors border border-gray-100"
                                >
                                    "{t('chat.welcome_screen.analysis.q3')}"
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <CardContent className={`flex-1 flex flex-col p-0 transition-all duration-500 ease-in-out ${isChatStarted ? 'justify-end' : 'justify-center items-center'}`}>

                {/* Messages Area */}
                {isChatStarted && (
                    <ScrollArea className="flex-1 w-full p-4 overflow-y-auto" ref={scrollAreaRef}>
                        <div className="space-y-6 pb-4">
                            {messages.map((message, index) => (
                                <div
                                    key={index}
                                    className={`flex gap-4 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                                >
                                    <div
                                        className={`flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full ${message.role === 'user'
                                            ? 'bg-gray-200'
                                            : 'bg-white border border-gray-100'
                                            }`}
                                    >
                                        {message.role === 'user' ? (
                                            <User className="h-4 w-4 text-gray-700" />
                                        ) : (
                                            <img
                                                src="/negentropy-chat-logo.png"
                                                alt="AI"
                                                className="h-5 w-auto object-contain"
                                            />
                                        )}
                                    </div>
                                    <div className={`flex flex-col gap-1 max-w-[80%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                                        <div className={`prose text-sm leading-relaxed ${message.role === 'user' ? 'text-gray-900 bg-gray-100 px-4 py-2 rounded-2xl' : 'text-gray-800'}`}>
                                            <div className="whitespace-pre-wrap font-medium">
                                                {message.content}
                                            </div>
                                            {/* Render Generative UI Components */}
                                            {message.component && message.component.type === 'product_card' && (
                                                <div className="mt-2 text-left">
                                                    <ChatProductCard product={message.component.data} />
                                                </div>
                                            )}
                                            {message.component && message.component.type === 'action_card' && (
                                                <div className="mt-2 text-left">
                                                    <ChatActionCard
                                                        action={message.component.data}
                                                        onExecute={async () => {
                                                            const { actionExecutorService } = await import('@/services/actionExecutorService');
                                                            if (user) {
                                                                await actionExecutorService.executeAction(message.component!.data, user.uid);
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            )}
                                            {message.component && message.component.type === 'chart_card' && (
                                                <div className="mt-2 text-left w-full">
                                                    <ChatChartCard
                                                        chartData={message.component.data}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {loading && (
                                <div className="flex gap-4">
                                    <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full bg-green-600">
                                        <Sparkles className="h-4 w-4 text-white animate-pulse" />
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-500">
                                        <div className="flex gap-1">
                                            <div className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                            <div className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                            <div className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                )}

                {/* Greeting - Only when chat hasn't started - REMOVED (Replaced by dynamic header logo) */}

                {/* Input Area */}
                <div className={`w-full max-w-3xl px-4 ${isChatStarted ? 'mb-4' : 'mb-0'}`}>
                    <div className="relative flex items-center bg-gray-100 rounded-full p-2 transition-all">

                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            onChange={handleFileUpload}
                        />

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 ml-1 text-gray-400 hover:text-gray-600 rounded-full"
                                    disabled={loading}
                                >
                                    <span className="text-lg font-light">+</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" side="top">
                                <DropdownMenuItem onClick={() => handleFileClick("application/pdf")}>
                                    <FileText className="mr-2 h-4 w-4" />
                                    <span>Documento PDF</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleFileClick("image/*")}>
                                    <ImageIcon className="mr-2 h-4 w-4" />
                                    <span>Imagen</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <input
                            placeholder="¿En qué te puedo ayudar hoy?"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={handleKeyPress}
                            disabled={loading}
                            className="flex-1 bg-transparent border-none outline-none text-gray-700 placeholder:text-gray-400 h-10 px-4 text-base w-full focus:ring-0"
                        />

                        <div className="flex items-center gap-1 pr-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={handleMicClick}
                                className={`h-8 w-8 rounded-full transition-all duration-300 relative ${isListening ? 'text-red-500' : 'text-gray-400 hover:text-gray-600'}`}
                            >
                                {isListening && (
                                    <>
                                        <div className="voice-wave" />
                                        <div className="voice-wave voice-wave-delayed" />
                                    </>
                                )}
                                <Mic className={`h-4 w-4 z-10 ${isListening ? 'fill-current' : ''}`} />
                            </Button>

                            <Button
                                onClick={handleSend}
                                disabled={loading || !input.trim()}
                                size="icon"
                                className={`h-8 w-8 rounded-full transition-all duration-200 ${input.trim() ? 'bg-black text-white hover:bg-gray-800' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                            >
                                {loading ? <div className="h-3 w-3 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Send className="h-4 w-4" />}
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
