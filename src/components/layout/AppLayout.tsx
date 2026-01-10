import { useEffect } from "react";
import { NavLink, Outlet, useLocation, Link } from "react-router-dom";
import { BarChart3, LogOut, Package, Plug, FileText, CreditCard, User, Brain, Scale, Globe, Check, Network, Menu, DollarSign, LifeBuoy } from "lucide-react";

import { OfflineIndicator } from "@/components/OfflineIndicator";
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
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { NegentropyFloatingWidget } from "@/components/ai/NegentropyFloatingWidget";
import { useAuth } from "@/context/AuthContext";
import { KitDigitalFooter } from "@/components/layout/KitDigitalFooter";
import WeatherHeaderWidget from "@/components/widgets/WeatherHeaderWidget";
import VisitorHeaderWidget from "@/components/widgets/VisitorHeaderWidget";
import AlertHeaderWidget from "@/components/widgets/AlertHeaderWidget";
import ActionsHeaderWidget from "@/components/widgets/ActionsHeaderWidget";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { NotificationPermissionBanner } from "@/components/NotificationPermissionBanner";

// Header Navigation Component
function HeaderNavigation() {
  const location = useLocation();
  const { t } = useTranslation();
  const currentPath = location.pathname;

  const menuItems = [
    { title: t("sidebar.performance"), url: "/kpi", icon: BarChart3 },
    { title: t("sidebar.predictive_analytics"), url: "/predictive-analytics", icon: Brain },
    { title: t("sidebar.inventory_products"), url: "/inventory-products", icon: Package },
    { title: t("sidebar.impact_compliance"), url: "/legal", icon: Scale },
  ];

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex items-center gap-1">
        {menuItems.map((item) => (
          <Tooltip key={item.url}>
            <TooltipTrigger asChild>
              <NavLink to={item.url}>
                <Button
                  variant={currentPath === item.url ? "default" : "ghost"}
                  size="sm"
                  className={`h - 9 w - 9 p - 0 ${currentPath === item.url ? "bg-primary text-primary-foreground" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"} `}
                >
                  <item.icon className="h-4 w-4" />
                </Button>
              </NavLink>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{item.title}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}

// Account Dropdown Component
function AccountDropdown() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { signOut } = useAuth();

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
        <Button variant="ghost" size="sm" className="h-9 w-9 p-0 rounded-full">
          <Avatar className="h-8 w-8">
            <AvatarImage src="/lovable-uploads/81d95ee7-5dc6-4639-b0da-bb02c332b8ea.png" />
            <AvatarFallback>U</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 z-50">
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
                  className={`mr - 2 h - 4 w - 4 ${i18n.language === lang.code ? "opacity-100" : "opacity-0"} `}
                />
                {lang.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
          <LogOut className="h-4 w-4 mr-2" />
          {t("common.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const AppLayout = () => {
  const { user } = useAuth();

  useEffect(() => {
    if (user?.uid) {
      // Trigger background sync for all active integrations
      import("@/services/syncManager").then(({ syncManager }) => {
        syncManager.performAutoSync(user.uid);
      });
    }
  }, [user?.uid]);

  return (
    <div className="min-h-screen flex flex-col w-full bg-white">
      {/* Header with Navigation */}
      <header className="h-14 flex items-center justify-between px-4 bg-white sticky top-0 z-50 flex-shrink-0 border-b border-gray-100">
        {/* Left Section: Logo + Navigation */}
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="flex items-center">
            <img
              src="/negentropy-logo.png"
              alt="Negentropy AI"
              className="h-8 w-auto object-contain"
            />
          </Link>
          <HeaderNavigation />
        </div>

        {/* Right Section: Widgets + Account */}
        <div className="flex items-center gap-3">
          <ActionsHeaderWidget />
          <AlertHeaderWidget />
          <VisitorHeaderWidget />
          <WeatherHeaderWidget />
          <AccountDropdown />
        </div>
      </header>

      {/* Notification Permission Banner */}
      <NotificationPermissionBanner />

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      <OfflineIndicator />
    </div>
  );
};

export default AppLayout;