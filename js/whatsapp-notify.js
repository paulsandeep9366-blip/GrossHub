/**
 * GrossHub - Automated WhatsApp Notification Engine
 * Sends instant order notifications to the Store Admin on WhatsApp
 * via CallMeBot Free API, Custom Webhook, and 1-Tap Direct WhatsApp.
 */

const WhatsAppNotifier = {
  STORAGE_KEY: 'grosshub_whatsapp_settings',
  LOGS_KEY: 'grosshub_whatsapp_logs',
  NOTIFIED_KEY: 'grosshub_whatsapp_notified',

  getDefaultConfig() {
    return {
      enabled: true,
      targetPhone: '919862272399',
      callMeBotApiKey: '',
      webhookUrl: '',
      autoOpenDirectWa: false,
      soundAlert: true
    };
  },

  cleanPhoneNumber(phone) {
    let clean = String(phone || '').replace(/\D/g, '');
    if (clean.length === 10) clean = '91' + clean;
    return clean;
  },

  getConfig() {
    try {
      const defaults = this.getDefaultConfig();
      let storeSettings = null;
      if (typeof Store !== 'undefined' && typeof Store.getConfig === 'function') {
        const storeCfg = Store.getConfig();
        if (storeCfg) {
          if (storeCfg.whatsappNotifications && typeof storeCfg.whatsappNotifications === 'object') {
            storeSettings = { ...storeCfg.whatsappNotifications };
          }
          if (storeCfg.whatsappNumber && (!storeSettings || !storeSettings.targetPhone)) {
            storeSettings = storeSettings || {};
            storeSettings.targetPhone = storeCfg.whatsappNumber;
          }
        }
      }
      const stored = localStorage.getItem(this.STORAGE_KEY);
      const localSettings = stored ? JSON.parse(stored) : null;

      const merged = Object.assign({}, defaults, localSettings || {}, storeSettings || {});
      // If local settings explicitly hold a non-empty key/webhook and storeSettings is empty, preserve local
      if (localSettings) {
        if (!merged.callMeBotApiKey && localSettings.callMeBotApiKey) {
          merged.callMeBotApiKey = localSettings.callMeBotApiKey;
        }
        if (!merged.webhookUrl && localSettings.webhookUrl) {
          merged.webhookUrl = localSettings.webhookUrl;
        }
        if (!merged.targetPhone && localSettings.targetPhone) {
          merged.targetPhone = localSettings.targetPhone;
        }
      }
      merged.targetPhone = this.cleanPhoneNumber(merged.targetPhone || defaults.targetPhone);
      merged.callMeBotApiKey = String(merged.callMeBotApiKey || '').trim();
      merged.webhookUrl = String(merged.webhookUrl || '').trim();
      // Never auto-open WhatsApp popup on customer storefront
      merged.autoOpenDirectWa = false;
      return merged;
    } catch (e) {
      console.warn('[WhatsAppNotifier] Error reading config:', e);
    }
    return this.getDefaultConfig();
  },

  saveConfig(newConfig) {
    try {
      const current = this.getConfig();
      const merged = Object.assign({}, current, newConfig);
      merged.targetPhone = this.cleanPhoneNumber(merged.targetPhone || '919862272399');
      merged.callMeBotApiKey = String(merged.callMeBotApiKey || '').trim();
      merged.webhookUrl = String(merged.webhookUrl || '').trim();
      merged.autoOpenDirectWa = false;
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(merged));

      // Sync across all devices via Store (localStorage + Firestore)
      if (typeof Store !== 'undefined' && typeof Store.saveConfig === 'function') {
        Store.saveConfig({
          whatsappNumber: merged.targetPhone,
          whatsappNotifications: merged
        });
      }
      return merged;
    } catch (e) {
      console.error('[WhatsAppNotifier] Error saving config:', e);
      return this.getDefaultConfig();
    }
  },

  _getNotifiedMap() {
    try {
      const raw = localStorage.getItem(this.NOTIFIED_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  },

  hasNotified(orderId, eventType = 'placed') {
    if (!orderId) return false;
    const map = this._getNotifiedMap();
    return !!map[`${orderId}:${eventType}`];
  },

  markNotified(orderId, eventType = 'placed') {
    if (!orderId) return;
    try {
      const map = this._getNotifiedMap();
      map[`${orderId}:${eventType}`] = Date.now();
      const keys = Object.keys(map);
      if (keys.length > 200) {
        keys
          .sort((a, b) => map[a] - map[b])
          .slice(0, keys.length - 200)
          .forEach(k => delete map[k]);
      }
      localStorage.setItem(this.NOTIFIED_KEY, JSON.stringify(map));
    } catch (e) {}
  },

  getLogs() {
    try {
      const logs = localStorage.getItem(this.LOGS_KEY);
      return logs ? JSON.parse(logs) : [];
    } catch (e) {
      return [];
    }
  },

  addLog(entry) {
    try {
      const logs = this.getLogs();
      logs.unshift({
        id: 'WAL-' + Date.now(),
        timestamp: new Date().toISOString(),
        ...entry
      });
      if (logs.length > 50) logs.length = 50;
      localStorage.setItem(this.LOGS_KEY, JSON.stringify(logs));
    } catch (e) {}
  },

  formatOrderMessage(order) {
    const cust = order.customer || {};
    const items = order.items || [];
    const summary = order.summary || {};
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    const dateStr = now.toLocaleDateString([], { day: '2-digit', month: 'short' });

    const itemsText = items.map((item, idx) => {
      const unit = item.unit ? ` (${item.unit})` : '';
      return `${idx + 1}. *${item.name}* × ${item.qty}${unit} — ₹${(item.price || 0) * (item.qty || 1)}`;
    }).join('\n');

    const addressParts = [
      cust.address,
      cust.houseNo ? `House: ${cust.houseNo}` : '',
      cust.landmark ? `Landmark: ${cust.landmark}` : ''
    ].filter(Boolean).join(', ');

    const mapLink = order.customerLat && order.customerLng 
      ? `https://maps.google.com/?q=${order.customerLat},${order.customerLng}`
      : `https://maps.google.com/?q=Battala,Agartala`;

    const deliveryFeeText = summary.deliveryCharge === 0 ? 'FREE' : `₹${summary.deliveryCharge}`;
    const couponText = summary.couponDiscount > 0 ? `
🏷️ *Discount (${order.couponCode || 'Promo'}):* -₹${summary.couponDiscount}` : '';

    return `🚨 *NEW GROSSHUB ORDER RECEIVED!*
━━━━━━━━━━━━━━━━━━━
🆔 *Order ID:* #${order.id}
⏰ *Time:* ${dateStr}, ${timeStr}
━━━━━━━━━━━━━━━━━━━
👤 *CUSTOMER DETAILS:*
• *Name:* ${cust.name || 'Customer'}
• *Phone:* +${cust.phone || 'N/A'}
• *Address:* ${addressParts || 'Battala, Agartala'}
• *Delivery Slot:* ${order.deliverySlot || 'Instant (30-45 mins)'}
• *Distance:* ${order.deliveryDistanceLabel || (order.deliveryDistanceKm ? order.deliveryDistanceKm + ' km' : 'Local')}
• 📍 *GPS Map:* ${mapLink}

📦 *ITEMS ORDERED (${summary.itemCount || items.length}):*
${itemsText}
━━━━━━━━━━━━━━━━━━━
💰 *PAYMENT SUMMARY:*
• *Subtotal:* ₹${summary.subtotal || 0}
• *Delivery Fee:* ${deliveryFeeText}${couponText}
• ⭐ *GRAND TOTAL:* ₹${summary.grandTotal || 0}
• *Payment Mode:* ${order.paymentMethod || 'Cash on Delivery'}
━━━━━━━━━━━━━━━━━━━
🏪 *Manage in Admin Center:*
${(typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) ? 'http://localhost:8080/admin' : 'https://grosshub.in/admin/'}

_GrossHub Express • Battala, Agartala_`;
  },

  getDirectWhatsAppUrl(order, phone = null) {
    const cfg = this.getConfig();
    const target = phone || cfg.targetPhone || '919862272399';
    const text = this.formatOrderMessage(order);
    return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
  },

  formatCustomerConfirmationMessage(order) {
    const cust = order.customer || {};
    const items = order.items || [];
    const summary = order.summary || {};
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    const itemsText = items.map((item, idx) => {
      const unit = item.unit ? ` (${item.unit})` : '';
      return `${idx + 1}. *${item.name}* × ${item.qty}${unit} — ₹${(item.price || 0) * (item.qty || 1)}`;
    }).join('\n');

    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const baseUrl = isLocal ? 'http://localhost:8080' : 'https://grosshub.in';
    const trackUrl = `${baseUrl}/customer.html?track=${encodeURIComponent(order.id)}`;

    return `✅ *GROSSHUB ORDER CONFIRMED!* 🎉
━━━━━━━━━━━━━━━━━━━
Hi *${cust.name || 'Valued Customer'}*,
Your order *#${order.id}* is *CONFIRMED* and being prepared for express delivery!

⏰ *Confirmed At:* ${timeStr}
📍 *Delivery To:* ${cust.address || 'Battala, Agartala'}
🕒 *Delivery Slot:* ${order.deliverySlot || 'Instant (30-45 mins)'}

📦 *ITEMS IN YOUR ORDER (${summary.itemCount || items.length}):*
${itemsText}
━━━━━━━━━━━━━━━━━━━
💰 *PAYMENT SUMMARY:*
• Total: *₹${summary.grandTotal || 0}*
• Mode: ${order.paymentMethod || 'Cash on Delivery'}

🛵 *LIVE TRACKING:*
Track your delivery partner live on the map:
${trackUrl}

_GrossHub Express • Battala, Agartala • Support: +91 9862272399_`;
  },

  getCustomerConfirmationWhatsAppUrl(order) {
    const cust = order.customer || {};
    const rawPhone = String(cust.phone || '').replace(/\D/g, '');
    const cleanPhone = rawPhone.length === 10 ? '91' + rawPhone : rawPhone;
    const text = this.formatCustomerConfirmationMessage(order);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  },

  async sendCustomerConfirmation(order) {
    const directUrl = this.getCustomerConfirmationWhatsAppUrl(order);
    try {
      window.open(directUrl, '_blank');
      return { success: true, directUrl };
    } catch (e) {
      console.warn('[WhatsAppNotifier] Popup blocked:', e);
      return { success: false, directUrl };
    }
  },

  formatOrderConfirmedAdminMessage(order) {
    const cust = order.customer || {};
    const summary = order.summary || {};
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    return `✅ *ORDER CONFIRMED — #${order.id}*
━━━━━━━━━━━━━━━━━━━
Order *#${order.id}* has been *CONFIRMED* and scheduled for preparation.
👤 *Customer:* ${cust.name || 'Customer'} (+91 ${cust.phone || ''})
📍 *Address:* ${cust.address || 'Battala, Agartala'}
💰 *Grand Total:* ₹${summary.grandTotal || 0} (${order.paymentMethod || 'COD'})
🛵 *Rider Assigned:* ${order.rider || 'Unassigned'}
⏰ *Timestamp:* ${timeStr}

_GrossHub Dispatch Center • Battala_`;
  },

  async sendOrderConfirmedNotification(order) {
    const cfg = this.getConfig();
    if (!cfg.enabled) return { skipped: true, reason: 'disabled' };
    if (!order || !order.id) return { skipped: true, reason: 'missing_order' };
    if (this.hasNotified(order.id, 'confirmed')) {
      return { skipped: true, reason: 'already_notified' };
    }

    const message = this.formatOrderConfirmedAdminMessage(order);
    const targetPhone = this.cleanPhoneNumber(cfg.targetPhone || '919862272399');
    const results = {
      orderId: order.id,
      event: 'order.confirmed',
      targetPhone,
      callMeBot: null,
      webhook: null,
      configured: !!(cfg.callMeBotApiKey || cfg.webhookUrl)
    };

    // 1. Chime sound
    if (cfg.soundAlert) this.playChime();

    // 2. Automated CallMeBot dispatch to Admin
    if (cfg.callMeBotApiKey) {
      results.callMeBot = await this.dispatchCallMeBot(targetPhone, message, cfg.callMeBotApiKey);
    }

    // 3. Webhook dispatch
    if (cfg.webhookUrl) {
      try {
        results.webhook = await this.dispatchWebhook(cfg.webhookUrl, order, message, 'order.confirmed');
      } catch (e) {
        console.warn('[WhatsAppNotifier] Webhook dispatch error:', e);
        results.webhook = { success: false, error: e.message };
      }
    }

    this.addLog({
      orderId: order.id,
      event: 'confirmed',
      amount: order.summary ? order.summary.grandTotal : 0,
      targetPhone,
      status: results.configured
        ? ((results.callMeBot?.success || results.webhook?.success) ? 'sent' : 'failed')
        : 'missing_key',
      hasCallMeBot: !!cfg.callMeBotApiKey,
      callMeBotResult: results.callMeBot ? results.callMeBot.success : null,
      hasWebhook: !!cfg.webhookUrl,
      webhookResult: results.webhook ? results.webhook.success : null
    });

    if (results.callMeBot?.success || results.webhook?.success) {
      this.markNotified(order.id, 'confirmed');
    }

    return results;
  },

  async sendOrderNotification(order) {
    const cfg = this.getConfig();
    if (!cfg.enabled) {
      console.log('[WhatsAppNotifier] Notifications disabled in settings.');
      return { skipped: true, reason: 'disabled' };
    }
    if (!order || !order.id) return { skipped: true, reason: 'missing_order' };
    if (this.hasNotified(order.id, 'placed')) {
      console.log('[WhatsAppNotifier] Already notified for order:', order.id);
      return { skipped: true, reason: 'already_notified' };
    }

    const message = this.formatOrderMessage(order);
    const targetPhone = this.cleanPhoneNumber(cfg.targetPhone || '919862272399');
    const results = {
      orderId: order.id,
      event: 'order.placed',
      targetPhone: targetPhone,
      callMeBot: null,
      webhook: null,
      configured: !!(cfg.callMeBotApiKey || cfg.webhookUrl),
      directLink: this.getDirectWhatsAppUrl(order, targetPhone)
    };

    // 1. Play sound chime if enabled
    if (cfg.soundAlert) {
      this.playChime();
    }

    // 2. Dispatch via CallMeBot if API key configured
    if (cfg.callMeBotApiKey) {
      try {
        results.callMeBot = await this.dispatchCallMeBot(targetPhone, message, cfg.callMeBotApiKey);
      } catch (e) {
        console.warn('[WhatsAppNotifier] CallMeBot dispatch error:', e);
        results.callMeBot = { success: false, error: e.message };
      }
    }

    // 3. Dispatch via custom Webhook if configured
    if (cfg.webhookUrl) {
      try {
        results.webhook = await this.dispatchWebhook(cfg.webhookUrl, order, message, 'order.placed');
      } catch (e) {
        console.warn('[WhatsAppNotifier] Webhook dispatch error:', e);
        results.webhook = { success: false, error: e.message };
      }
    }

    const sentOk = !!(results.callMeBot?.success || results.webhook?.success);

    // 4. Log notification event honestly
    this.addLog({
      orderId: order.id,
      event: 'placed',
      amount: order.summary ? order.summary.grandTotal : 0,
      targetPhone: targetPhone,
      status: results.configured ? (sentOk ? 'sent' : 'failed') : 'missing_key',
      hasCallMeBot: !!cfg.callMeBotApiKey,
      callMeBotResult: results.callMeBot ? results.callMeBot.success : null,
      hasWebhook: !!cfg.webhookUrl,
      webhookResult: results.webhook ? results.webhook.success : null
    });

    if (sentOk) {
      this.markNotified(order.id, 'placed');
    } else if (!results.configured) {
      console.warn('[WhatsAppNotifier] No CallMeBot API key or Webhook URL configured — cannot send silent WhatsApp alert.');
    }

    return results;
  },

  async dispatchCallMeBot(phone, text, apiKey) {
    const cleanPhone = this.cleanPhoneNumber(phone);
    const cleanKey = String(apiKey || '').trim();
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'Invalid target WhatsApp phone number.' };
    }
    if (!cleanKey) {
      return { success: false, error: 'CallMeBot API key is empty.' };
    }

    const encodedText = encodeURIComponent(text);
    const isLocalServer = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    if (isLocalServer) {
      try {
        const proxyUrl = `/api/notify-whatsapp?phone=${encodeURIComponent(cleanPhone)}&apikey=${encodeURIComponent(cleanKey)}&text=${encodedText}`;
        const resp = await fetch(proxyUrl);
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data.ok) {
          const bodyText = String(data.response || '');
          if (/invalid|error|not registered|wrong/i.test(bodyText)) {
            return { success: false, via: 'local-proxy', error: bodyText.replace(/<[^>]*>/g, ' ').trim() };
          }
          return { success: true, via: 'local-proxy', verified: true, data };
        }
        return { success: false, via: 'local-proxy', error: data.error || `HTTP ${resp.status}` };
      } catch (e) {
        console.warn('[WhatsAppNotifier] Local proxy attempt failed, falling back to direct:', e);
      }
    }

    // CallMeBot does not send CORS headers, so browsers send a single blind GET request
    // (never fire both Image AND fetch, or every message gets delivered twice).
    const directUrl = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(cleanPhone)}&text=${encodedText}&apikey=${encodeURIComponent(cleanKey)}`;

    try {
      await fetch(directUrl, { mode: 'no-cors', cache: 'no-cache' });
      return { success: true, via: 'callmebot-direct', verified: false };
    } catch (e) {
      console.warn('[WhatsAppNotifier] Direct fetch failed:', e);
      return { success: false, via: 'callmebot-direct', error: e.message || 'Network error' };
    }
  },

  async dispatchWebhook(url, order, message, eventName = 'order.placed') {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: eventName,
        timestamp: new Date().toISOString(),
        orderId: order.id,
        order: order,
        formattedMessage: message
      })
    });
    return { success: resp.ok, status: resp.status };
  },

  async sendTestAlert(overrides = null) {
    const baseCfg = this.getConfig();
    const cfg = overrides ? Object.assign({}, baseCfg, overrides) : baseCfg;
    const phone = this.cleanPhoneNumber(cfg.targetPhone || '919862272399');
    const apiKey = String(cfg.callMeBotApiKey || '').trim();
    const webhookUrl = String(cfg.webhookUrl || '').trim();
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    const testMsg = `🔔 *GROSSHUB WHATSAPP ALERTS VERIFIED!*
━━━━━━━━━━━━━━━━━━━
✅ Connection to *+${phone}* is working!
⏰ *Test Timestamp:* ${timeStr}
🏪 *Store:* GrossHub Agartala (Battala)
━━━━━━━━━━━━━━━━━━━
Whenever a customer places an order on your storefront, an instant itemized notification with customer address, items, and total amount will be sent here automatically! 🚀`;

    if (apiKey) {
      const res = await this.dispatchCallMeBot(phone, testMsg, apiKey);
      this.addLog({
        orderId: 'TEST-ALERT',
        event: 'test',
        amount: 0,
        targetPhone: phone,
        status: res.success ? 'sent' : 'failed',
        hasCallMeBot: true,
        callMeBotResult: res.success,
        error: res.error || null
      });
      return { success: res.success, method: res.via || 'callmebot', verified: !!res.verified, error: res.error, details: res };
    } else if (webhookUrl) {
      const res = await this.dispatchWebhook(webhookUrl, { id: 'TEST-ORDER' }, testMsg, 'order.test');
      this.addLog({
        orderId: 'TEST-ALERT',
        event: 'test',
        amount: 0,
        targetPhone: phone,
        status: res.success ? 'sent' : 'failed',
        hasWebhook: true,
        webhookResult: res.success,
        error: res.success ? null : `Webhook HTTP ${res.status}`
      });
      return { success: res.success, method: 'webhook', verified: true, error: res.success ? null : `Webhook returned HTTP ${res.status}`, details: res };
    } else {
      this.addLog({
        orderId: 'TEST-ALERT',
        event: 'test',
        amount: 0,
        targetPhone: phone,
        status: 'missing_key',
        error: 'No CallMeBot API key or Webhook URL configured'
      });
      const directUrl = `https://wa.me/${phone}?text=${encodeURIComponent(testMsg)}`;
      return {
        success: false,
        method: 'not_configured',
        error: 'No CallMeBot API Key or Webhook URL entered yet. Automated alerts cannot be sent without one.',
        directUrl
      };
    }
  },

  playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (e) {}
  }
};

if (typeof window !== 'undefined') {
  window.WhatsAppNotifier = WhatsAppNotifier;
}
