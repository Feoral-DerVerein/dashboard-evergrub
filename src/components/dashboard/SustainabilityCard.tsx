import { HelpTooltip } from "./HelpTooltip";

interface SustainabilityCardProps {
    label: string;
    value: string;
    subtext: string;
    icon?: string;
    colorScheme?: 'blue' | 'green';
}

export function SustainabilityCard({
    label,
    value,
    subtext,
    icon,
    colorScheme = 'blue'
}: SustainabilityCardProps) {
    return (
        <div className="glass-card hover:-translate-y-1 transition-all duration-300 p-3 h-full min-h-20 flex flex-col justify-between  rounded-lg">
            <div className="flex items-center justify-between mb-0.5">
                <span className="text-muted-foreground text-xs font-medium">{label}</span>
                <HelpTooltip kpiName={label} />
            </div>
            <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-semibold text-foreground">{value}</span>
                <span className="text-emerald-600 text-xs font-medium">{subtext}</span>
            </div>
        </div>
    );
}
