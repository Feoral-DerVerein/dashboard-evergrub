import { LucideIcon } from "lucide-react";
import { HelpTooltip } from "./HelpTooltip";

interface MetricCardProps {
    icon: LucideIcon;
    value: string;
    label: string;
    trend?: string;
}

export function MetricCard({ icon: Icon, value, label, trend }: MetricCardProps) {
    return (
        <div className="glass-card hover:-translate-y-1 transition-all duration-300 p-3 h-full min-h-20 flex flex-col justify-between  rounded-lg">
            <div className="flex items-center justify-between mb-0.5">
                <div className="flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-muted-foreground text-xs font-medium">{label}</span>
                </div>
                <HelpTooltip kpiName={label} />
            </div>
            <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-semibold text-foreground">{value}</span>
                {trend && <span className="text-emerald-600 text-xs font-medium">+{trend}</span>}
            </div>
        </div>
    );
}
