import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Plug, FileText, CreditCard, User, Network, Check, Globe, LifeBuoy } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { storeProfileService } from "@/services/storeProfileService";
import { Button } from "@/components/ui/button";

export function AccountDropdown({ collapsed }: { collapsed?: boolean }) {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const { user, signOut } = useAuth();
    const [storeLogo, setStoreLogo] = useState<string | null>(null);

    useEffect(() => {
        const fetchStoreLogo = async () => {
            if (user?.uid) {
                try {
                    const profile = await storeProfileService.getStoreProfile(user.uid);
                    if (profile?.logoUrl) {
                        setStoreLogo(profile.logoUrl);
                    }
                } catch (error) {
                    console.error('Error fetching store logo:', error);
                }
            }
        };

        fetchStoreLogo();

        // Listen for profile updates
        const handleStorageChange = () => {
            fetchStoreLogo();
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [user?.uid]);

    const languages = [
        { code: 'en', name: 'English' },
        { code: 'es', name: 'Español' },
        { code: 'ca', name: 'Català' },
        { code: 'de', name: 'Deutsch' },
    ];

    const handleLanguageChange = (langCode: string) => {
        i18n.changeLanguage(langCode);
    };

    const handleLogout = async () => {
        await signOut();
        toast.success(t("common.logout") + " successfully");
        navigate("/login");
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full flex items-center justify-start gap-2 p-2 h-auto hover:bg-gray-100 rounded-lg">
                    <Avatar className="h-8 w-8 shrink-0">
                        {storeLogo && <AvatarImage src={storeLogo} alt="Store Logo" />}
                        <AvatarFallback>{user?.displayName?.charAt(0)?.toUpperCase() || 'U'}</AvatarFallback>
                    </Avatar>
                    {!collapsed && (
                        <div className="flex flex-col items-start min-w-0">
                            <span className="text-sm font-medium text-gray-900 truncate max-w-[140px]">{user?.displayName || 'Usuario'}</span>
                            <span className="text-xs text-gray-500 truncate max-w-[140px]">{user?.email}</span>
                        </div>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 mb-2" side="right" sideOffset={10}>
                <DropdownMenuItem asChild>
                    <Link to="/profile" className="flex items-center gap-2 w-full cursor-pointer">
                        <User className="h-4 w-4" />
                        {t("common.profile")}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link to="/integrations" className="flex items-center gap-2 w-full cursor-pointer">
                        <Plug className="h-4 w-4" />
                        {t("sidebar.integrations")}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link to="/developer" className="flex items-center gap-2 w-full cursor-pointer">
                        <Network className="h-4 w-4" />
                        Developers & API
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link to="/docs" className="flex items-center gap-2 w-full cursor-pointer">
                        <FileText className="h-4 w-4" />
                        Documentation
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link to="/billing" className="flex items-center gap-2 w-full cursor-pointer">
                        <CreditCard className="h-4 w-4" />
                        Facturación
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link to="/support" className="flex items-center gap-2 w-full cursor-pointer">
                        <LifeBuoy className="h-4 w-4" />
                        Soporte
                    </Link>
                </DropdownMenuItem>

                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <Globe className="mr-2 h-4 w-4" />
                        <span>{t("common.language")}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        {languages.map((lang) => (
                            <DropdownMenuItem
                                key={lang.code}
                                onClick={() => handleLanguageChange(lang.code)}
                            >
                                <Check
                                    className={`mr-2 h-4 w-4 ${i18n.language === lang.code ? "opacity-100" : "opacity-0"} `}
                                />
                                {lang.name}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600 focus:text-red-600">
                    <LogOut className="h-4 w-4 mr-2" />
                    {t("common.logout")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
