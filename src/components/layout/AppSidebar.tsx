import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
    Scale,
    Plus,
    MessageSquare,
    PanelLeftClose,
    PanelLeft,
    Leaf,
    Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { StoreSelector } from "@/components/layout/StoreSelector";
import { AccountDropdown } from "./AccountDropdown";
import { useNegentropyChat } from "@/context/NegentropyChatContext";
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

interface AppSidebarProps {
    mobileMode?: boolean;
}

export function AppSidebar({ mobileMode = false }: AppSidebarProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const currentPath = location.pathname;
    const [collapsed, setCollapsed] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

    const { sessions, loading: sessionsLoading, startNewSession, switchSession, deleteSession } = useNegentropyChat();

    const handleSwitchSession = async (sessionId: string) => {
        await switchSession(sessionId);
        navigate(`/dashboard?sessionId=${sessionId}`);
    };

    const handleDeleteSession = async (e: React.MouseEvent, sessionId: string) => {
        e.preventDefault();
        e.stopPropagation();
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
        { title: "Sostenibilidad", url: "/sustainability", icon: Leaf },
        { title: t("sidebar.impact_compliance"), url: "/legal", icon: Scale },
    ];

    const toggleCollapse = () => setCollapsed(!collapsed);
    const isCollapsed = mobileMode ? false : collapsed;

    // ── Shared nav item renderer ──────────────────────────────────────────────

    const NavItem = ({ item }: { item: typeof menuItems[0] }) => {
        const isActive = currentPath === item.url ||
            (item.url !== "/dashboard" && currentPath.startsWith(item.url));

        return (
            <NavLink to={item.url}>
                <button
                    className={cn(
                        "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all duration-150",
                        isCollapsed ? "justify-center" : "justify-start",
                        isActive
                            ? "bg-slate-100 text-slate-900"
                            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    )}
                >
                    <item.icon className={cn("shrink-0", isCollapsed ? "w-4.5 h-4.5" : "w-4 h-4")} />
                    {!isCollapsed && <span className="truncate">{item.title}</span>}
                </button>
            </NavLink>
        );
    };

    // ── Mobile ────────────────────────────────────────────────────────────────
    if (mobileMode) {
        return (
            <div className="flex flex-col h-full bg-white">
                {/* Nuevo Chat button */}
                <div className="p-3 pb-1">
                    <button
                        onClick={startNewSession}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-all bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <Plus className="w-3.5 h-3.5 text-slate-400" />
                        Nuevo chat
                    </button>
                </div>
                {/* Navigation */}
                <div className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-2.5 mb-2">
                        Navegación
                    </p>
                    {menuItems.map(item => (
                        <NavItem key={item.url} item={item} />
                    ))}

                    {/* Recent chats */}
                    <div className="mt-5">
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-2.5 mb-2">
                            Recientes
                        </p>
                        <div className="space-y-0.5">
                            {sessionsLoading ? (
                                <p className="px-2.5 text-xs text-slate-400 animate-pulse">Cargando...</p>
                            ) : sessions.length === 0 ? (
                                <p className="px-2.5 text-xs text-slate-400 italic">Sin chats recientes</p>
                            ) : (
                                sessions.map(session => (
                                    <div key={session.id} className="group relative">
                                        <button
                                            onClick={() => handleSwitchSession(session.id)}
                                            className="flex items-center gap-2 px-2.5 py-1.5 text-[13px] text-slate-500 hover:bg-slate-50 rounded-lg transition-colors w-full text-left pr-8"
                                            title={session.title}
                                        >
                                            <MessageSquare className="w-3.5 h-3.5 shrink-0 text-slate-300" />
                                            <span className="truncate">{session.title}</span>
                                        </button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="absolute right-0.5 top-0.5 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-slate-300 hover:text-red-400"
                                            onClick={e => handleDeleteSession(e, session.id)}
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom */}
                <div className="p-3 border-t border-slate-100 space-y-2">
                    <StoreSelector collapsed={false} />
                    <AccountDropdown collapsed={false} />
                </div>
            </div>
        );
    }

    // ── Desktop ───────────────────────────────────────────────────────────────
    return (
        <>
            <div className={cn(
                "flex flex-col h-screen bg-white border-r border-slate-100 transition-all duration-300",
                collapsed ? "w-14" : "w-52"
            )}>
                {/* Header / Toggle */}
                <div className="flex items-center h-14 px-3">
                    {!collapsed && (
                        <div className="flex items-center gap-2 flex-1 pl-1">
                            <img
                                src="/negentropy-v2.png"
                                alt="Negentropy"
                                className="w-7 h-7 object-contain mix-blend-multiply"
                            />
                        </div>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                            "h-7 w-7 text-slate-400 hover:text-slate-700 hover:bg-slate-50",
                            collapsed && "mx-auto"
                        )}
                        onClick={toggleCollapse}
                    >
                        {collapsed
                            ? <PanelLeft className="w-4 h-4" />
                            : <PanelLeftClose className="w-4 h-4" />
                        }
                    </Button>
                </div>

                {/* Nuevo Chat button */}
                <div className="px-2 pb-1">
                    {collapsed ? (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    onClick={startNewSession}
                                    className="w-10 h-9 mx-auto flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition-all"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="right" className="text-xs">Nuevo chat</TooltipContent>
                        </Tooltip>
                    ) : (
                        <button
                            onClick={startNewSession}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all bg-slate-50 border border-slate-100 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            Nuevo chat
                        </button>
                    )}
                </div>

                {/* Navigation */}
                <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
                    {!collapsed && (
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-2.5 mb-2">
                            Navegación
                        </p>
                    )}

                    <TooltipProvider delayDuration={0}>
                        {menuItems.map(item => {
                            const isActive = currentPath === item.url ||
                                (item.url !== "/dashboard" && currentPath.startsWith(item.url));

                            return (
                                <div key={item.url}>
                                    {collapsed ? (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <NavLink to={item.url}>
                                                    <button className={cn(
                                                        "w-full flex items-center justify-center w-10 h-9 rounded-lg transition-all duration-150 mx-auto",
                                                        isActive
                                                            ? "bg-slate-100 text-slate-900"
                                                            : "text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                                                    )}>
                                                        <item.icon className="w-4 h-4" />
                                                    </button>
                                                </NavLink>
                                            </TooltipTrigger>
                                            <TooltipContent side="right" className="text-xs">
                                                {item.title}
                                            </TooltipContent>
                                        </Tooltip>
                                    ) : (
                                        <NavLink to={item.url}>
                                            <button className={cn(
                                                "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all duration-150",
                                                isActive
                                                    ? "bg-slate-100 text-slate-900"
                                                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                                            )}>
                                                <item.icon className="w-4 h-4 shrink-0" />
                                                <span className="truncate">{item.title}</span>
                                            </button>
                                        </NavLink>
                                    )}
                                </div>
                            );
                        })}
                    </TooltipProvider>

                    {/* Recent chats */}
                    {!collapsed && (
                        <div className="mt-4">
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-2.5 mb-2">
                                Recientes
                            </p>
                            <div className="space-y-0.5">
                                {sessionsLoading ? (
                                    <p className="px-2.5 text-xs text-slate-400 animate-pulse">Cargando...</p>
                                ) : sessions.length === 0 ? (
                                    <p className="px-2.5 text-xs text-slate-400 italic">Sin chats recientes</p>
                                ) : (
                                    sessions.map(session => (
                                        <div key={session.id} className="group relative">
                                            <button
                                                onClick={() => handleSwitchSession(session.id)}
                                                className="flex items-center gap-2 px-2.5 py-1.5 text-[12px] text-slate-500 hover:bg-slate-50 rounded-lg transition-colors w-full text-left pr-7"
                                                title={session.title}
                                            >
                                                <MessageSquare className="w-3 h-3 shrink-0 text-slate-300" />
                                                <span className="truncate">{session.title}</span>
                                            </button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute right-0.5 top-0.5 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-slate-300 hover:text-red-400"
                                                onClick={e => handleDeleteSession(e, session.id)}
                                            >
                                                <Trash2 className="w-2.5 h-2.5" />
                                            </Button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Bottom Section */}
                <div className="p-2.5 border-t border-slate-100 space-y-1.5">
                    <StoreSelector collapsed={collapsed} />
                    <AccountDropdown collapsed={collapsed} />
                </div>

                {/* Delete Confirmation Dialog */}
                <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Borrar este chat?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción no se puede deshacer.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setSessionToDelete(null)}>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={confirmDelete} className="bg-red-500 hover:bg-red-600">
                                Borrar
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}
