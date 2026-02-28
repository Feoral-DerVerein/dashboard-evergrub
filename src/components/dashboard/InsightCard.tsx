import { HelpTooltip } from "./HelpTooltip";

interface InsightCardProps {
    label: string;
    value: string;
    trend: string;
    icon?: string;
}

export function InsightCard({ label, value, trend, icon }: InsightCardProps) {
    return (
        <div className="glass-card hover:-translate-y-1 transition-all duration-300 p-3 h-full min-h-20 flex flex-col justify-between  rounded-lg">
            <div className="flex items-center justify-between mb-0.5">
                <span className="text-muted-foreground text-xs font-medium">{label}</span>
                <HelpTooltip kpiName={label} />
            </div>
            <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-semibold text-foreground">{value}</span>
                <span className="text-emerald-600 text-xs font-medium">+{trend}</span>
            </div>
        </div>
    );
}
