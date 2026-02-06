export type PlanType = 'professional';

export type SubscriptionStatus =
    | 'active'
    | 'canceled'
    | 'past_due'
    | 'trialing'
    | 'incomplete'
    | 'incomplete_expired';

export interface Subscription {
    plan: PlanType;
    status: SubscriptionStatus;
    stripe_customer_id?: string;
    stripe_subscription_id?: string;
    current_period_start?: Date;
    current_period_end?: Date;
    cancel_at_period_end?: boolean;
    trial_end?: Date;
    created_at?: Date;
}

export interface ApiUsage {
    api_calls_today: number;
    last_reset: Date;
    total_calls_month: number;
}

export interface PlanFeatures {
    name: string;
    price: number;
    priceId: string;
    features: string[];
    limits: {
        api_calls_per_day: number;
    };
    recommended?: boolean;
}

export const PLAN_FEATURES: Record<PlanType, PlanFeatures> = {
    professional: {
        name: 'Professional',
        price: 70,
        priceId: 'price_1SnQwmQyF7hOdF07V2hEIJaO', // ✅ Real Stripe Price ID
        features: [
            '✅ Productos ilimitados',
            '✅ Donaciones ilimitadas',
            '🤖 30 consultas AI/día',
            '📊 Forecasting con IA (Google TimesFM)',
            '💬 Asistente Aladdin (Gemini)',
            '🔔 Push notifications',
            '🔄 Integración Square',
            '📄 PDFs compliance',
            '📧 Soporte email',
            '🎁 14 días de prueba gratis'
        ],
        limits: {
            api_calls_per_day: 30
        },
        recommended: true
    }
};

export type Feature =
    | 'ai_forecasting'
    | 'ai_assistant'
    | 'push_notifications'
    | 'square_integration'
    | 'pdf_reports'
    | 'unlimited_products'
    | 'unlimited_donations';

export const PROFESSIONAL_FEATURES: Feature[] = [
    'ai_forecasting',
    'ai_assistant',
    'push_notifications',
    'square_integration',
    'pdf_reports',
    'unlimited_products',
    'unlimited_donations'
];

// Daily API call limit
export const API_CALLS_LIMIT = 30;
