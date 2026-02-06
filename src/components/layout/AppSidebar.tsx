import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    BarChart3,
    Brain,
    Package,
    Scale,
    Plus,
    MessageSquare,
    PanelLeftClose,
    PanelLeft,
    CloudSun,
    Users,
    Bell,
    ClipboardList,

} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { StoreSelector } from "@/components/layout/StoreSelector";
import { Trash2, Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AccountDropdown } from "./AccountDropdown";
import { useNegentropyChat } from "@/context/NegentropyChatContext";
import { Input } from "@/components/ui/input";
import { weatherService } from "@/services/weatherService";
import { useEffect } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { AINotificationsPanel } from "@/components/notifications/AINotificationsPanel";
import { AIAlertsService } from "@/services/aiAlertsService";

interface AppSidebarProps {
    mobileMode?: boolean;
}

export function AppSidebar({ mobileMode = false }: AppSidebarProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { user } = useAuth();
    const currentPath = location.pathname;
    const [collapsed, setCollapsed] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

    // Weather state
    const [weather, setWeather] = useState<{ temp: number; condition: string } | null>(null);

    // Notification state
    const [notificationsPanelOpen, setNotificationsPanelOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Fetch real weather data
    useEffect(() => {
        const fetchWeather = async () => {
            try {
                const data = await weatherService.getCurrentWeather();
                if (data) {
                    const impact = weatherService.analyzeImpact(data.weatherCode);
                    setWeather({
                        temp: Math.round(data.temperature),
                        condition: impact.condition
                    });
                }
            } catch (error) {
                console.error('Failed to fetch weather:', error);
            }
        };

        fetchWeather();
        // Refresh every 30 minutes
        const interval = setInterval(fetchWeather, 30 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    // Fetch notification count
    useEffect(() => {
        const fetchNotificationCount = async () => {
            if (user?.uid) {
                const count = await AIAlertsService.getUnreadCount(user.uid);
                setUnreadCount(count);
            }
        };

        fetchNotificationCount();
        // Poll every 30 seconds
        const interval = setInterval(fetchNotificationCount, 30000);
        return () => clearInterval(interval);
    }, [user?.uid, notificationsPanelOpen]);

    // Use Context instead of local state
    const { sessions, loading: sessionsLoading, startNewSession, switchSession, deleteSession } = useNegentropyChat();

    const handleNewChat = () => {
        startNewSession();
        navigate('/dashboard');
    };

    const handleSwitchSession = async (sessionId: string) => {
        await switchSession(sessionId);
        navigate(`/dashboard?sessionId=${sessionId}`);
    };

    const handleDeleteSession = async (e: React.MouseEvent, sessionId: string) => {
        e.preventDefault();
        e.stopPropagation();

        // Open dialog instead of using confirm()
        setSessionToDelete(sessionId);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (sessionToDelete) {
            await deleteSession(sessionToDelete);
            setDeleteDialogOpen(false);
            setSessionToDelete(null);
        }
    };

    const menuItems = [
        { title: "Chat", url: "/dashboard", icon: LayoutDashboard },
        { title: t("sidebar.performance"), url: "/kpi", icon: BarChart3 },
        { title: t("sidebar.predictive_analytics"), url: "/predictive-analytics", icon: Brain },
        { title: t("sidebar.inventory_products"), url: "/inventory-products", icon: Package },

        { title: "Tareas Operativas", url: "/operational-tasks", icon: ClipboardList },
        { title: t("sidebar.impact_compliance"), url: "/legal", icon: Scale },
    ];

    const toggleCollapse = () => setCollapsed(!collapsed);

    // Always expanded in mobile mode
    const isCollapsed = mobileMode ? false : collapsed;

    // Mobile specific styles
    if (mobileMode) {
        return (
            <div className="flex flex-col h-full bg-gray-50">
                {/* Mobile Search Bar */}
                <div className="p-4 pb-2 pr-12">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Buscar chats..."
                            className="bg-gray-200/50 border-0 focus-visible:ring-1 pl-9 h-9"
                        />
                    </div>
                </div>

                {/* Navigation Links */}
                <div className="flex-1 overflow-y-auto py-2 px-3 space-y-1">
                    <div className="space-y-1">
                        {menuItems.map((item) => (
                            <NavLink key={item.url} to={item.url}>
                                <Button
                                    variant="ghost"
                                    className={cn(
                                        "w-full justify-start gap-3 h-10 mb-1 font-normal",
                                        currentPath === item.url ? "bg-gray-200 text-gray-900 font-medium" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                    )}
                                >
                                    <item.icon className="w-5 h-5 text-gray-500" />
                                    <span className="truncate text-base">{item.title}</span>
                                </Button>
                            </NavLink>
                        ))}
                    </div>

                    {/* Chat History Section */}
                    <div className="mt-6">
                        <div className="px-2 text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider flex justify-between items-center group">
                            <span>Recientes</span>
                        </div>
                        <div className="space-y-1">
                            {sessionsLoading ? (
                                <div className="px-2 text-xs text-gray-400 animate-pulse">Cargando...</div>
                            ) : sessions.length === 0 ? (
                                <div className="px-2 text-xs text-gray-400 italic">No hay chats recientes</div>
                            ) : (
                                sessions.map(session => (
                                    <div key={session.id} className="group relative">
                                        <button
                                            onClick={() => handleSwitchSession(session.id)}
                                            className="flex items-center gap-3 px-2 py-3 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors truncate pr-8 w-full text-left"
                                            title={session.title}
                                        >
                                            <span className="truncate">{session.title}</span>
                                        </button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="absolute right-1 top-1 h-8 w-8 text-gray-400 hover:text-red-500"
                                            onClick={(e) => handleDeleteSession(e, session.id)}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom Section */}
                <div className="p-4 border-t border-gray-200 space-y-3">
                    <StoreSelector collapsed={false} />
                    <AccountDropdown collapsed={false} />
                </div>
            </div>
        );
    }

    return (
        <>
            <AINotificationsPanel
                open={notificationsPanelOpen}
                onOpenChange={setNotificationsPanelOpen}
            />

            <div className={cn(
                "flex flex-col h-screen bg-gray-50 border-r border-gray-200 transition-all duration-300",
                collapsed ? "w-16" : "w-56"
            )}>
                {/* Sidebar Header / Toggle */}
                <div className="flex items-center justify-between p-4 h-14">
                    {!collapsed && (
                        <div className="flex items-center gap-2 font-semibold text-gray-700 pl-2">
                            <img src="/negentropy-v2.png" alt="Negentropy" className="w-8 h-8 object-contain mix-blend-multiply" />
                        </div>
                    )}
                    <Button variant="ghost" size="icon" className="ml-auto h-8 w-8 text-gray-400 hover:text-gray-700" onClick={toggleCollapse}>
                        {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
                    </Button>
                </div>

                <div className={cn("px-3 mb-2 flex gap-2", collapsed ? "flex-col" : "flex-row")}>
                    {weather && (
                        <div className={cn(
                            "flex items-center gap-2 bg-white border border-gray-200 rounded-md p-1.5 shadow-sm text-gray-600",
                            collapsed ? "justify-center w-full h-8 p-0" : "flex-1 justify-start px-2.5"
                        )}>
                            <CloudSun className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                            {!collapsed && (
                                <span className="text-[11px] font-medium text-gray-700">{weather.temp}°C</span>
                            )}
                        </div>
                    )}

                    <button
                        onClick={() => setNotificationsPanelOpen(true)}
                        className={cn(
                            "relative flex items-center justify-center bg-white border border-gray-200 rounded-md shadow-sm hover:border-purple-200 transition-all group h-8",
                            collapsed ? "w-full" : "w-8 shrink-0",
                            !weather && !collapsed && "w-full"
                        )}
                        title="Alertas IA"
                    >
                        <Bell className="w-3.5 h-3.5 text-purple-600 group-hover:scale-110 transition-transform" />
                        {unreadCount > 0 && (
                            <Badge
                                className="absolute -top-1 -right-1 h-3 min-w-[12px] px-0.5 flex items-center justify-center text-[8px] bg-red-500 hover:bg-red-500"
                            >
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </Badge>
                        )}
                    </button>
                </div>



                {/* New Chat / Action Button */}
                <div className="px-3 mb-4">
                    <Button
                        variant="outline"
                        className={cn(
                            "w-full justify-start gap-2 bg-white hover:bg-gray-100 text-gray-700 border-gray-200 shadow-sm",
                            collapsed ? "px-2 justify-center" : "px-3"
                        )}
                        onClick={handleNewChat}
                    >
                        <Plus className="w-4 h-4 shrink-0" />
                        {!collapsed && <span>Nuevo Chat</span>}
                    </Button>
                </div>

                {/* Navigation Links */}
                <div className="flex-1 overflow-y-auto py-2 px-3 space-y-1">
                    {!collapsed && <div className="px-2 text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">Proyectos</div>}

                    <TooltipProvider delayDuration={0}>
                        {menuItems.map((item) => (
                            <div key={item.url}>
                                {collapsed ? (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <NavLink to={item.url}>
                                                <Button
                                                    variant="ghost"
                                                    className={cn(
                                                        "w-full justify-center h-9 mb-1",
                                                        currentPath === item.url ? "bg-gray-200 text-gray-900" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                                    )}
                                                >
                                                    <item.icon className="w-4 h-4" />
                                                </Button>
                                            </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">
                                            {item.title}
                                        </TooltipContent>
                                    </Tooltip>
                                ) : (
                                    <NavLink to={item.url}>
                                        <Button
                                            variant="ghost"
                                            className={cn(
                                                "w-full justify-start gap-3 h-9 mb-0.5 font-normal px-3",
                                                currentPath === item.url ? "bg-gray-200 text-gray-900 font-medium" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                            )}
                                        >
                                            <item.icon className="w-3.5 h-3.5 text-gray-500" />
                                            <span className="truncate text-[13px]">{item.title}</span>
                                        </Button>
                                    </NavLink>
                                )}
                            </div>
                        ))}
                    </TooltipProvider>

                    {/* Chat History Section */}
                    {!collapsed && (
                        <div className="mt-2">
                            <div className="px-2 text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider flex justify-between items-center group">
                                <span>Recientes</span>
                            </div>
                            <div className="space-y-1">
                                {sessionsLoading ? (
                                    <div className="px-2 text-xs text-gray-400 animate-pulse">Cargando...</div>
                                ) : sessions.length === 0 ? (
                                    <div className="px-2 text-xs text-gray-400 italic">No hay chats recientes</div>
                                ) : (
                                    sessions.map(session => (
                                        <div key={session.id} className="group relative">
                                            <button
                                                onClick={() => handleSwitchSession(session.id)}
                                                className="flex items-center gap-2.5 px-2 py-1.5 text-[13px] text-gray-600 hover:bg-gray-100 rounded-md transition-colors truncate pr-8 w-full text-left"
                                                title={session.title}
                                            >
                                                <MessageSquare className="w-3.5 h-3.5 shrink-0 text-gray-400" />
                                                <span className="truncate">{session.title}</span>
                                            </button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute right-1 top-0.5 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-500"
                                                onClick={(e) => handleDeleteSession(e, session.id)}
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </Button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Bottom Section (Store & User) */}
                <div className="p-3 border-t border-gray-200 space-y-2">
                    <div className={cn("flex justify-center", !collapsed && "justify-start w-full")}>
                        <StoreSelector collapsed={collapsed} />
                    </div>
                    <AccountDropdown collapsed={collapsed} />
                </div>

                {/* Delete Confirmation Dialog */}
                <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Borrar este chat?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción no se puede deshacer. Se eliminará permanentemente el historial de conversación.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setSessionToDelete(null)}>
                                Cancelar
                            </AlertDialogCancel>
                            <AlertDialogAction
                                onClick={confirmDelete}
                                className="bg-red-500 hover:bg-red-600"
                            >
                                Borrar
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}
