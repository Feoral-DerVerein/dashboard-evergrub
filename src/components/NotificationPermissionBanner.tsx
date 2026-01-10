import { useState } from 'react';
import { X, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNotifications } from '@/hooks/useNotifications';

export function NotificationPermissionBanner() {
    const { permission, loading, requestPermission } = useNotifications();
    const [dismissed, setDismissed] = useState(false);

    // Don't show if already granted or denied or dismissed
    if (permission === 'granted' || permission === 'denied' || dismissed) {
        return null;
    }

    return (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-3">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                    <Bell className="w-5 h-5 text-blue-600" />
                    <div>
                        <p className="text-sm font-medium text-blue-900">
                            Activa las notificaciones
                        </p>
                        <p className="text-xs text-blue-700">
                            Recibe alertas cuando productos estén próximos a caducar o el stock esté bajo
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDismissed(true)}
                        className="text-blue-700 hover:text-blue-900 hover:bg-blue-100"
                    >
                        Más tarde
                    </Button>
                    <Button
                        size="sm"
                        onClick={requestPermission}
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        {loading ? 'Activando...' : 'Activar'}
                    </Button>
                    <button
                        onClick={() => setDismissed(true)}
                        className="text-blue-700 hover:text-blue-900 p-1"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
