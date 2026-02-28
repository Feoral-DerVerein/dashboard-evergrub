import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { useAuth } from "@/context/AuthContext";
import { NotificationPermissionBanner } from "@/components/NotificationPermissionBanner";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { StoreSelector } from "@/components/layout/StoreSelector";
import { AccountDropdown } from "@/components/layout/AccountDropdown";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNegentropyChat } from "@/context/NegentropyChatContext";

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
    <div className="flex w-full h-screen overflow-hidden bg-transparent">
      {/* Desktop/Tablet Sidebar - Hidden on Mobile */}
      <aside className="hidden md:block h-full flex-shrink-0">
        <AppSidebar />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative overflow-hidden">

        {/* Mobile Header - ChatGPT Style */}
        <header className="md:hidden h-14 flex items-center justify-between px-3 bg-white flex-shrink-0 z-20 relative">

          {/* Left: Sidebar Toggle (Hamburger) */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-ml-2">
                <Menu className="h-6 w-6 text-gray-700" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-[300px]">
              <AppSidebar mobileMode={true} />
            </SheetContent>
          </Sheet>

          {/* Center: Branding (Absolutely Centered) */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
            <img src="/negentropy-v2.png" alt="Logo" className="h-6 w-6 object-contain mix-blend-multiply" />
          </div>

        </header>

        {/* Minimalist Desktop Header (Optional/Hidden if Sidebar covers it) 
            Since Sidebar has StoreSelector and Profile, we might not need a header on Desktop 
            unless it's for breadcrumbs or other tools. 
            For now, we keep it clean or remove it. 
            The previous header was effectively empty for Desktop.
        */}

        {/* Notification Banner */}
        <NotificationPermissionBanner />

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden relative h-full">
          <Outlet />
        </main>
      </div>

      <OfflineIndicator />
    </div>
  );
};

export default AppLayout;