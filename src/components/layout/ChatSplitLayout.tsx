import React from "react";
import { NegentropyChatPanel } from "../ai/NegentropyChatPanel";
import { cn } from "@/lib/utils";

interface ChatSplitLayoutProps {
    children: React.ReactNode;
    className?: string;
    rightPanelClassName?: string;
}

export const ChatSplitLayout: React.FC<ChatSplitLayoutProps> = ({
    children,
    className,
    rightPanelClassName
}) => {
    return (
        <div className={cn("flex flex-col md:flex-row bg-transparent", className)} style={{ height: 'calc(100vh - 0px)', overflow: 'hidden' }}>
            {/* Left: Chat Panel */}
            <div className="w-full md:w-[420px] lg:w-[460px] h-full border-r border-slate-200/50 bg-white/80 backdrop-blur-xl shadow-lg z-10 shrink-0 overflow-hidden">
                <NegentropyChatPanel />
            </div>

            {/* Right: Main Content */}
            <div className={cn("flex-1 h-full overflow-y-auto relative z-0", rightPanelClassName)}
                style={{ background: 'transparent' }}>
                {children}
            </div>
        </div>
    );
};
