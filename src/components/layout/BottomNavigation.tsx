import { NavLink, useLocation } from "react-router-dom";
import { MessageSquare, BarChart3, Package, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function BottomNavigation() {
    const location = useLocation();
    const { t } = useTranslation();
    const currentPath = location.pathname;

    const navItems = [
        {
            label: "Chat",
            url: "/dashboard",
            icon: MessageSquare,
        },
        {
            label: t("sidebar.performance") || "Datos",
            url: "/kpi",
            icon: BarChart3,
        },
        {
            label: "Inventario",
            url: "/inventory-products",
            icon: Package,
        },
        {
            label: "Perfil",
            url: "/profile",
            icon: User,
        },
    ];

    return (
        <div className="h-16 bg-white border-t border-gray-200 flex items-center justify-around px-2 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
            {navItems.map((item) => {
                const isActive = currentPath === item.url || (item.url !== '/dashboard' && currentPath.startsWith(item.url));
                return (
                    <NavLink
                        key={item.url}
                        to={item.url}
                        className={cn(
                            "flex flex-col items-center justify-center w-full h-full gap-1 active:scale-95 transition-transform",
                            isActive ? "text-primary" : "text-gray-500 hover:text-gray-700"
                        )}
                    >
                        <item.icon
                            className={cn(
                                "w-6 h-6 transition-colors",
                                isActive ? "text-primary fill-current/10" : "text-gray-500"
                            )}
                        />
                        <span className="text-[10px] font-medium leading-none">{item.label}</span>
                    </NavLink>
                );
            })}
        </div>
    );
}
