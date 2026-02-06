import { trackApiCall, logException } from '@/lib/sentryUtils';
import { logger } from '@/lib/sentry';

export interface DashboardApiConfig {
  apiUrl: string;
  apiKey: string;
  enabled: boolean;
}

export interface InsightData {
  type: 'ai_recommendation' | 'smart_bag_suggestion' | 'inventory_alert';
  title: string;
  description: string;
  data: any;
  timestamp: string;
}

export const sendInsightToDashboard = async (insight: InsightData): Promise<boolean> => {
  return trackApiCall('POST', '/api/insights', async () => {
    try {
      // Get API settings from localStorage
      const savedApiSettings = localStorage.getItem('apiSettings');
      if (!savedApiSettings) {
        console.log('No API settings configured');
        return false;
      }

      const apiConfig: DashboardApiConfig = JSON.parse(savedApiSettings);

      if (!apiConfig.enabled || !apiConfig.apiUrl || !apiConfig.apiKey) {
        console.log('API integration not enabled or missing credentials');
        return false;
      }

      const response = await fetch(apiConfig.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`,
          'X-API-Key': apiConfig.apiKey,
        },
        body: JSON.stringify({
          ...insight,
          source: 'wisebite-pos',
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status} ${response.statusText}`);
      }

      logger.info('Insight sent successfully to dashboard API', { insightType: insight.type });
      return true;
    } catch (error) {
      logger.error('Error sending insight to dashboard API', { error: error instanceof Error ? error.message : String(error), insightType: insight.type });
      logException(error as Error, { context: 'sendInsightToDashboard', insightType: insight.type });
      return false;
    }
  }, { insightType: insight.type });
};

export const testApiConnection = async (): Promise<{ success: boolean; message: string }> => {
  return trackApiCall('GET', '/api/health', async () => {
    try {
      const savedApiSettings = localStorage.getItem('apiSettings');
      if (!savedApiSettings) {
        return { success: false, message: 'No API settings configured' };
      }

      const apiConfig: DashboardApiConfig = JSON.parse(savedApiSettings);

      if (!apiConfig.apiUrl || !apiConfig.apiKey) {
        return { success: false, message: 'Missing API URL or API Key' };
      }

      // Test connection with a simple ping
      const response = await fetch(`${apiConfig.apiUrl}/health`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiConfig.apiKey}`,
          'X-API-Key': apiConfig.apiKey,
        },
      });

      if (response.ok) {
        logger.info('API connection test successful');
        return { success: true, message: 'Connection successful' };
      } else {
        logger.warn('API connection test failed', { status: response.status });
        return { success: false, message: `Connection failed: ${response.status}` };
      }
    } catch (error) {
      logger.error('API connection test error', { error: error instanceof Error ? error.message : String(error) });
      logException(error as Error, { context: 'testApiConnection' });
      return { success: false, message: `Connection error: ${(error as Error).message}` };
    }
  });
};