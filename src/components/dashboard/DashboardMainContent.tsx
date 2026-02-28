import React from 'react';
import { DailyBriefing } from './DailyBriefing';

interface DashboardMainContentProps {
    onAction: (action: string) => void;
}

export function DashboardMainContent({ onAction }: DashboardMainContentProps) {
    return (
        <div className="flex-1 h-full overflow-y-auto p-6 lg:p-10">
            <DailyBriefing onAction={onAction} />
        </div>
    );
}
