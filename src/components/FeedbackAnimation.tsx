import React from 'react';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

interface FeedbackAnimationProps {
    type: 'success' | 'error' | 'warning';
    title: string;
    message?: string;
    onComplete?: () => void;
}

export function FeedbackAnimation({ type, title, message, onComplete }: FeedbackAnimationProps) {
    const [confetti, setConfetti] = React.useState<Array<{ id: number; left: number; color: string }>>([]);

    React.useEffect(() => {
        if (type === 'success') {
            // Generate confetti
            const pieces = Array.from({ length: 50 }, (_, i) => ({
                id: i,
                left: Math.random() * 100,
                color: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'][Math.floor(Math.random() * 4)]
            }));
            setConfetti(pieces);

            // Clean up after animation
            const timer = setTimeout(() => {
                setConfetti([]);
                onComplete?.();
            }, 3000);

            return () => clearTimeout(timer);
        } else if (onComplete) {
            const timer = setTimeout(onComplete, 1500);
            return () => clearTimeout(timer);
        }
    }, [type, onComplete]);

    const icons = {
        success: CheckCircle2,
        error: XCircle,
        warning: AlertCircle
    };

    const colors = {
        success: 'text-green-500',
        error: 'text-red-500',
        warning: 'text-orange-500'
    };

    const bgColors = {
        success: 'bg-green-50 border-green-200',
        error: 'bg-red-50 border-red-200',
        warning: 'bg-orange-50 border-orange-200'
    };

    const Icon = icons[type];
    const animationClass = type === 'success' ? 'animate-success success-glow' : type === 'error' ? 'animate-error' : 'animate-spring';

    return (
        <>
            {/* Confetti */}
            {confetti.map(piece => (
                <div
                    key={piece.id}
                    className="confetti"
                    style={{
                        left: `${piece.left}%`,
                        backgroundColor: piece.color,
                        animationDelay: `${Math.random() * 0.5}s`
                    }}
                />
            ))}

            {/* Feedback Card */}
            <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 ${animationClass}`}>
                <div className={`${bgColors[type]} border-2 rounded-2xl p-6 shadow-2xl min-w-[320px] backdrop-blur-sm`}>
                    <div className="flex items-start gap-4">
                        <Icon className={`w-8 h-8 ${colors[type]} flex-shrink-0`} />
                        <div>
                            <h3 className="font-semibold text-lg text-gray-900">{title}</h3>
                            {message && (
                                <p className="text-sm text-gray-600 mt-1">{message}</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

// Hook for easy usage
export function useFeedback() {
    const [feedback, setFeedback] = React.useState<{
        type: 'success' | 'error' | 'warning';
        title: string;
        message?: string;
    } | null>(null);

    const showSuccess = (title: string, message?: string) => {
        setFeedback({ type: 'success', title, message });
    };

    const showError = (title: string, message?: string) => {
        setFeedback({ type: 'error', title, message });
    };

    const showWarning = (title: string, message?: string) => {
        setFeedback({ type: 'warning', title, message });
    };

    return {
        feedback,
        showSuccess,
        showError,
        showWarning,
        FeedbackComponent: feedback ? (
            <FeedbackAnimation
                type={feedback.type}
                title={feedback.title}
                message={feedback.message}
                onComplete={() => setFeedback(null)}
            />
        ) : null
    };
}
