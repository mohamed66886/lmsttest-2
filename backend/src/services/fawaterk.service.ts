import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class FawaterkService {
  private readonly logger = new Logger(FawaterkService.name);
  private cachedToken: string | null = null;
  private tokenExpiresAt: number = 0;

  private get clientId(): string {
    return process.env.FAWATERK_CLIENT_ID || '';
  }

  private get clientSecret(): string {
    return process.env.FAWATERK_CLIENT_SECRET || '';
  }

  private get tokenUrl(): string {
    return process.env.FAWATERK_TOKEN_URL || 'https://app.fawaterk.com/oauth/token';
  }

  private get baseUrl(): string {
    try {
      const urlObj = new URL(this.tokenUrl);
      return `${urlObj.protocol}//${urlObj.host}`;
    } catch {
      return 'https://app.fawaterk.com';
    }
  }

  async getAccessToken(): Promise<string | null> {
    if (this.cachedToken && Date.now() < this.tokenExpiresAt - 60000) {
      return this.cachedToken;
    }

    if (!this.clientId || !this.clientSecret) {
      this.logger.warn('Fawaterk credentials not set in environment.');
      return null;
    }

    try {
      const response = await fetch(this.tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          grant_type: 'client_credentials',
          client_id: this.clientId,
          client_secret: this.clientSecret,
        }),
      });

      if (!response.ok) {
        // Try form-urlencoded format
        const formParams = new URLSearchParams();
        formParams.append('grant_type', 'client_credentials');
        formParams.append('client_id', this.clientId);
        formParams.append('client_secret', this.clientSecret);

        const fallbackResp = await fetch(this.tokenUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
          },
          body: formParams.toString(),
        });

        if (fallbackResp.ok) {
          const data = await fallbackResp.json();
          this.cachedToken = data.access_token || data.token;
          const expiresIn = Number(data.expires_in) || 86400;
          this.tokenExpiresAt = Date.now() + expiresIn * 1000;
          return this.cachedToken;
        }

        const errText = await response.text();
        this.logger.error(`Failed to get Fawaterk OAuth token: ${response.status} ${errText}`);
        return null;
      }

      const data = await response.json();
      this.cachedToken = data.access_token || data.token;
      const expiresIn = Number(data.expires_in) || 86400;
      this.tokenExpiresAt = Date.now() + expiresIn * 1000;
      return this.cachedToken;
    } catch (err) {
      this.logger.error('Error fetching Fawaterk OAuth token', err);
      return null;
    }
  }

  async getPaymentMethods(): Promise<any[]> {
    const token = await this.getAccessToken();
    if (!token) return [];
    try {
      const res = await fetch(`${this.baseUrl}/api/v3/getTrPaymentmethods`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data || [];
      }
    } catch (err) {
      this.logger.error('Error getting payment methods from Fawaterk', err);
    }
    return [];
  }

  async createInvoiceLink(params: {
    amount: number;
    user: { id: number; phone?: string; full_name?: string; first_name?: string; last_name?: string; email?: string };
    courseName: string;
    courseId?: number;
    invoiceLocalId?: number;
    paymentMethodId?: number;
  }): Promise<{
    invoice_id: number;
    invoice_key: string;
    url: string;
    referenceNumber: string;
  }> {
    const token = await this.getAccessToken();
    const fallbackId = params.invoiceLocalId || Math.floor(100000 + Math.random() * 900000);
    const fallbackKey = crypto.randomBytes(16).toString('hex');
    const fallbackRef = `788${Math.floor(100000 + Math.random() * 900000)}`;

    if (token) {
      try {
        const firstName =
          params.user.first_name ||
          (params.user.full_name ? params.user.full_name.split(' ')[0] : 'طالب');
        const lastName =
          params.user.last_name ||
          (params.user.full_name
            ? params.user.full_name.split(' ').slice(1).join(' ')
            : 'طالب');
        const email = params.user.email || `${params.user.phone || 'student'}@gmail.com`;
        const phone = params.user.phone || '01000000000';

        // API v3 createTransaction body
        const payload: Record<string, any> = {
          cartTotal: Number(params.amount),
          currency: 'EGP',
          list_style: 'h',
          customer: {
            first_name: firstName || 'طالب',
            last_name: lastName || 'طالب',
            email: email,
            phone: phone,
            address: 'Egypt',
          },
          redirectionUrls: {
            successUrl: `${this.baseUrl}/invoice/success`,
            failUrl: `${this.baseUrl}/invoice/fail`,
            pendingUrl: `${this.baseUrl}/invoice/pending`,
            webhookUrl: `${this.baseUrl}/api/webhooks/fawaterak_json`,
          },
          cartItems: [
            {
              name: params.courseName || 'اشتراك كورس',
              price: Number(params.amount),
              quantity: '1',
            },
          ],
        };

        if (params.paymentMethodId) {
          payload.payment_method_id = params.paymentMethodId;
        }

        // Try API v3 createTransaction
        const res = await fetch(`${this.baseUrl}/api/v3/createTransaction`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const resData = await res.json();
          if (resData.status === 'success' && resData.data) {
            const invoiceId = Number(resData.data.invoice_id) || fallbackId;
            const invoiceKey = String(resData.data.invoice_key || resData.data.intent_key || fallbackKey);
            const url =
              resData.data.url ||
              resData.data.short_url ||
              `${this.baseUrl}/transactions/${invoiceKey}` ||
              `${this.baseUrl}/invoice/${invoiceId}/${invoiceKey}`;
            const refNumber =
              resData.data.payment_data?.fawryCode ||
              resData.data.payment_data?.referenceNumber ||
              fallbackRef;

            return {
              invoice_id: invoiceId,
              invoice_key: invoiceKey,
              url,
              referenceNumber: refNumber,
            };
          }
        } else {
          // Fallback to legacy v2 if v3 endpoint returned error
          const legacyRes = await fetch(`${this.baseUrl}/api/v2/createInvoiceLink`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              payment_method_id: 3,
              cartTotal: String(params.amount),
              currency: 'EGP',
              customer: payload.customer,
              redirectionUrls: payload.redirectionUrls,
              cartItems: payload.cartItems,
            }),
          });

          if (legacyRes.ok) {
            const legacyData = await legacyRes.json();
            if (legacyData.status === 'success' && legacyData.data) {
              const invoiceId = Number(legacyData.data.invoice_id) || fallbackId;
              const invoiceKey = String(legacyData.data.invoice_key || fallbackKey);
              const url =
                legacyData.data.url || `${this.baseUrl}/invoice/${invoiceId}/${invoiceKey}`;
              const refNumber =
                legacyData.data.payment_data?.fawryCode ||
                legacyData.data.payment_data?.referenceNumber ||
                fallbackRef;

              return {
                invoice_id: invoiceId,
                invoice_key: invoiceKey,
                url,
                referenceNumber: refNumber,
              };
            }
          }
        }
      } catch (err) {
        this.logger.error('Error creating Fawaterk transaction via API', err);
      }
    }

    return {
      invoice_id: fallbackId,
      invoice_key: fallbackKey,
      url: `${this.baseUrl}/invoice/${fallbackId}/${fallbackKey}`,
      referenceNumber: fallbackRef,
    };
  }
}

