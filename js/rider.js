/**
 * GrossHub - Delivery Operations & Rider Panel (Phase 7)
 * Streamlined mobile-friendly dashboard for delivery partners to view assigned orders,
 * call customers, open directions in Google Maps, and confirm order completion.
 */

const RiderPanel = {
  isAuthenticated: false,
  activeRider: "",
  activeTab: "active", // "active" or "completed"

  init() {
    this.checkSession();
    this.initSessionGuard();
    this.setupEventListeners();
  },

  initSessionGuard() {
    if (typeof Store !== 'undefined' && Store.SessionGuard) {
      Store.SessionGuard.init('rider', {
        isAuth: () => {
          const isAdmin = (typeof Store !== 'undefined' && Store.isAdminLoggedIn && Store.isAdminLoggedIn());
          if (isAdmin) return false; // Admin is immune to rider idle timeout
          return this.isAuthenticated || !!Store.getRiderSession();
        },
        onTimeout: (reason) => this.handleTimeout(reason)
      });
    }
  },

  handleTimeout(reason = 'outside') {
    this.isAuthenticated = false;
    Store.clearRiderSession();
    this.showLogin();

    const notice = document.getElementById('riderTimeoutNotice');
    if (notice) {
      notice.style.display = 'flex';
      const descEl = notice.querySelector('div div');
      if (descEl) {
        if (reason === 'outside') {
          descEl.textContent = 'You were away from the rider portal for more than 5 minutes. For security, please re-login.';
        } else {
          descEl.textContent = 'Your session was idle for more than 5 minutes. For security, please re-login.';
        }
      }
    }

    const pwdInput = document.getElementById('riderPasswordInput');
    if (pwdInput) pwdInput.value = '';

    showToast('Rider session timed out after 5 minutes. Please re-login.', 'warning');
  },

  checkSession() {
    // Admin Universal Access Check: Admin can access Rider Portal directly
    const isAdmin = (typeof Store !== 'undefined' && Store.isAdminLoggedIn && Store.isAdminLoggedIn());
    if (isAdmin) {
      this.enterAsAdmin();
      return;
    }

    const session = Store.getRiderSession();
    if (session && session.name) {
      this.isAuthenticated = true;
      this.activeRider = session.name;
      this.activeRiderUsername = session.username || session.id;
      this.showDashboard();
    } else {
      this.showLogin();
    }
  },

  enterAsAdmin() {
    this.isAuthenticated = true;
    this.activeRider = "🏪 Fleet Supervisor (Admin)";
    try {
      localStorage.removeItem('grosshub_rider_left_time');
      localStorage.removeItem('grosshub_rider_last_active');
    } catch(e) {}
    const timeoutNotice = document.getElementById('riderTimeoutNotice');
    if (timeoutNotice) timeoutNotice.style.display = 'none';
    this.showDashboard();
    showToast("Entered Rider Portal with Admin Privileges.", "success");
  },

  showDashboard() {
    const loginView = document.getElementById("riderLoginView");
    const dashView = document.getElementById("riderDashboardView");
    const badge = document.getElementById("riderActiveBadge");
    const logoutBtn = document.getElementById("btnRiderLogout");

    if (loginView) loginView.style.display = "none";
    if (dashView) dashView.style.display = "block";
    if (badge) {
      const displayLabel = this.activeRiderUsername ? `${this.activeRider} (ID: ${this.activeRiderUsername})` : this.activeRider;
      badge.textContent = displayLabel;
      badge.style.display = "inline-flex";
    }
    if (logoutBtn) logoutBtn.style.display = "inline-flex";

    this.renderOrders();
  },

  showLogin() {
    const loginView = document.getElementById("riderLoginView");
    const dashView = document.getElementById("riderDashboardView");
    const logoutBtn = document.getElementById("btnRiderLogout");

    if (loginView) loginView.style.display = "block";
    if (dashView) dashView.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "none";
  },

  handleLogin(riderId, password) {
    const errEl = document.getElementById("riderLoginError");
    if (!riderId || !password) {
      if (errEl) {
        errEl.style.display = "block";
        errEl.textContent = "Please enter both your Rider ID and Password.";
      }
      showToast("Please enter both Rider ID and Password.", "error");
      return;
    }

    // Admin Universal Access: Admin credentials unlock Rider Portal
    const adminPwd = (typeof Store !== 'undefined' && Store.getAdminPassword) ? Store.getAdminPassword() : 'grosshub123';
    if ((password.trim() === adminPwd && riderId.toLowerCase().trim() === 'admin') || (riderId.toLowerCase().trim() === 'admin' && password.trim() === adminPwd)) {
      if (typeof Store !== 'undefined' && Store.setAdminLoggedIn) {
        Store.setAdminLoggedIn(true);
      }
      this.enterAsAdmin();
      return;
    }

    const riders = Store.getRiders() || [];
    const cleanId = riderId.toLowerCase().trim();
    const cleanPhone = riderId.replace(/\D/g, "");

    // Match specifically by assigned username/ID or registered mobile
    const matchedRider = riders.find(r => {
      const rId = (r.id || "").toLowerCase();
      const rUsername = (r.username || "").toLowerCase();
      const rName = (r.name || "").toLowerCase();
      const rPhone = (r.phone || "").replace(/\D/g, "");

      return rUsername === cleanId ||
             rId === cleanId ||
             (cleanPhone && cleanPhone.length >= 10 && rPhone === cleanPhone) ||
             rName === cleanId;
    });

    if (!matchedRider) {
      if (errEl) {
        errEl.style.display = "block";
        errEl.textContent = `Rider ID "${riderId}" is not registered in the delivery fleet. Please contact Store Admin.`;
      }
      showToast("Rider ID not found.", "error");
      return;
    }

    // Check account status
    if (matchedRider.status === "inactive") {
      if (errEl) {
        errEl.style.display = "block";
        errEl.textContent = `Rider account for "${matchedRider.name}" is currently suspended by Store Admin.`;
      }
      showToast("Rider account is inactive.", "error");
      return;
    }

    // Strict individual password check controlled by Admin
    const cleanInputPwd = password.trim();
    const assignedPassword = matchedRider.password || (matchedRider.pin || Store.getRiderPin());

    if (cleanInputPwd !== assignedPassword) {
      if (errEl) {
        errEl.style.display = "block";
        errEl.textContent = `Incorrect password for rider "${matchedRider.name}". Please enter your individual password set by Admin.`;
      }
      showToast("Incorrect rider password.", "error");
      return;
    }

    this.isAuthenticated = true;
    this.activeRider = matchedRider.name;
    this.activeRiderUsername = matchedRider.username || matchedRider.id;
    this.activeRiderId = matchedRider.id;

    Store.setRiderSession({
      id: matchedRider.id,
      username: matchedRider.username || matchedRider.id,
      name: matchedRider.name,
      phone: matchedRider.phone,
      loginTime: new Date().toISOString()
    });

    if (errEl) errEl.style.display = "none";
    const pwdInput = document.getElementById("riderPasswordInput");
    if (pwdInput) pwdInput.value = "";

    if (typeof Store !== 'undefined' && Store.SessionGuard) {
      Store.SessionGuard.recordLogin('rider');
    }
    const timeoutNotice = document.getElementById('riderTimeoutNotice');
    if (timeoutNotice) timeoutNotice.style.display = 'none';

    this.showDashboard();
    showToast(`Welcome back, ${matchedRider.name}! 🛵`, "success");
  },

  togglePasswordVisibility() {
    const pwdInput = document.getElementById("riderPasswordInput");
    const btn = document.getElementById("riderTogglePwdBtn");
    if (!pwdInput) return;
    if (pwdInput.type === "password") {
      pwdInput.type = "text";
      if (btn) btn.textContent = "🙈 Hide";
    } else {
      pwdInput.type = "password";
      if (btn) btn.textContent = "👁️ Show";
    }
  },

  handleLogout() {
    this.isAuthenticated = false;
    Store.clearRiderSession();
    if (typeof Store !== 'undefined' && Store.SessionGuard) {
      Store.SessionGuard.clear('rider');
    }
    const timeoutNotice = document.getElementById('riderTimeoutNotice');
    if (timeoutNotice) timeoutNotice.style.display = 'none';
    this.showLogin();
    showToast("Logged out of Rider Portal.", "info");
  },

  setupEventListeners() {
    const loginForm = document.getElementById("riderLoginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const idInput = document.getElementById("riderIdInput");
        const pwdInput = document.getElementById("riderPasswordInput");
        this.handleLogin(idInput?.value?.trim() || "", pwdInput?.value || "");
      });
    }


  },

  switchTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.rider-tab-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    this.renderOrders();
  },

  renderOrders() {
    const container = document.getElementById('riderOrdersContainer');
    if (!container) return;

    const allOrders = Store.getOrders();
    const isAdmin = (this.activeRider && this.activeRider.includes("Admin"));
    const filtered = allOrders.filter(order => {
      // If Admin supervisor, view all fleet orders
      if (isAdmin) {
        if (this.activeTab === 'active') {
          return order.status !== 'delivered' && order.status !== 'cancelled';
        } else {
          return order.status === 'delivered';
        }
      }

      // Check rider match or unassigned
      const isAssigned = (order.rider === this.activeRider) || (!order.rider || order.rider === 'Pending Assignment');
      
      if (this.activeTab === 'active') {
        return isAssigned && (order.status === 'out_for_delivery' || order.status === 'preparing' || order.status === 'confirmed');
      } else {
        return order.rider === this.activeRider && order.status === 'delivered';
      }
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="rider-empty-state">
          <span class="res-icon">🛵</span>
          <h4>No ${this.activeTab === 'active' ? 'Active' : 'Completed'} Deliveries</h4>
          <p>There are currently no orders assigned to <strong>${this.activeRider}</strong> in this list.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(order => {
      const isPaid = order.paymentStatus.toLowerCase().includes('paid');
      const mapsQuery = (order.customerLat && order.customerLng)
        ? `${order.customerLat},${order.customerLng}`
        : encodeURIComponent(`${order.customer?.address || ''}, Agartala, Tripura`);
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

      let actionButtons = '';
      if (order.status === 'confirmed' || order.status === 'preparing') {
        actionButtons = `
          <button class="btn-rider-action btn-pickup" onclick="RiderPanel.handlePickup('${order.id}')">
            📦 Accept & Pick Up Order
          </button>
        `;
      } else if (order.status === 'out_for_delivery') {
        actionButtons = `
          <button class="btn-rider-action btn-deliver" onclick="RiderPanel.handleDelivered('${order.id}')">
            ✅ Mark Delivered ${isPaid ? '(No Cash)' : `(Collect ₹${order.summary?.grandTotal || 0})`}
          </button>
          <button class="btn-rider-action btn-undeliver" style="background:#fee2e2; color:#991b1b; border:1px solid #fca5a5; margin-top:6px;" onclick="RiderPanel.handleCancelUndelivered('${order.id}')">
            ❌ Undelivered / Cancel Order
          </button>
        `;
      } else if (order.status === 'delivered') {
        actionButtons = `
          <div class="rider-completed-pill">
            ✓ Successfully Delivered at ${(order.statusHistory || []).find(h => h.status === 'delivered')?.time || 'today'}
          </div>
        `;
      }

      return `
        <div class="rider-order-card ${order.status}">
          <div class="roc-top">
            <div>
              <span class="track-badge ${order.status}">${formatStatusLabel(order.status)}</span>
              <strong class="roc-id">${order.id}</strong>
              <span class="roc-time">Slot: ${order.deliverySlot}</span>
            </div>
            <div class="roc-amount-box ${isPaid ? 'paid' : 'cod'}">
              <span class="amount-val">₹${order.summary?.grandTotal || 0}</span>
              <span class="amount-tag">${isPaid ? 'PAID ONLINE' : 'CASH ON DELIVERY'}</span>
            </div>
          </div>

          <div class="roc-customer-block">
            <div class="cust-info">
              <div class="cust-name">👤 ${escapeHTML(order.customer?.name || 'Customer')}</div>
              <div class="cust-addr">📍 ${escapeHTML(order.customer?.address || '')}</div>
              ${order.deliveryDistanceLabel ? `<div style="font-size:0.8rem; color:#047857; margin-top:2px;">🛵 Distance: <strong>${escapeHTML(order.deliveryDistanceLabel)}</strong>${order.deliveryDistanceKm ? ` (~${order.deliveryDistanceKm} km)` : ''}</div>` : ''}
              ${order.customer?.notes ? `<div class="cust-note">⚠️ Note: ${escapeHTML(order.customer.notes)}</div>` : ''}
            </div>
            <div class="cust-quick-actions">
              ${order.customer?.phone ? `
                <a href="tel:${order.customer.phone}" class="btn-rider-tool btn-call">
                  📞 Call
                </a>
                <a href="https://wa.me/91${String(order.customer.phone).replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${order.customer?.name || 'Customer'}! I am your GrossHub delivery partner (${this.activeRider}) with your order #${order.id}. I am heading to your delivery address: ${order.customer?.address || ''}.`)}" target="_blank" class="btn-rider-tool btn-wa" title="Chat with customer on WhatsApp">
                  💬 WhatsApp
                </a>
              ` : ''}
              <a href="${mapsUrl}" target="_blank" class="btn-rider-tool btn-maps">
                🗺️ Maps
              </a>
            </div>
          </div>

          <div class="roc-items-summary">
            <strong>Order Items (${(order.items || []).length}):</strong>
            <ul>
              ${(order.items || []).map(i => `<li>${escapeHTML(i.name)} × <strong>${i.qty}</strong></li>`).join('')}
            </ul>
          </div>

          <div class="roc-footer-action">
            ${actionButtons}
          </div>
        </div>
      `;
    }).join('');
  },

  handlePickup(orderId) {
    Store.updateOrderStatus(orderId, 'out_for_delivery', {
      rider: this.activeRider,
      riderPhone: Store.getConfig().phone1
    }, `Picked up by ${this.activeRider}`);
    showToast(`Order ${orderId} is now Out for Delivery! 🛵`, 'success');
    this.renderOrders();
    // Update admin view if open
    if (typeof AdminPanel !== 'undefined' && AdminPanel.renderOrders) {
      AdminPanel.renderOrders();
      AdminPanel.renderMetrics();
    }
  },

  handleDelivered(orderId) {
    const order = Store.getOrder(orderId);
    if (!order) return;

    const isCOD = !order.paymentStatus.toLowerCase().includes('paid');
    const msg = isCOD 
      ? `Confirm delivery for ${orderId}? Did you collect ₹${order.summary?.grandTotal} in Cash?`
      : `Confirm delivery for ${orderId}?`;

    if (confirm(msg)) {
      Store.updateOrderStatus(orderId, 'delivered', {
        rider: this.activeRider
      }, `Delivered by ${this.activeRider}`);
      showToast(`Order ${orderId} marked as Delivered! 🎉`, 'success');
      this.renderOrders();
      if (typeof AdminPanel !== 'undefined' && AdminPanel.renderOrders) {
        AdminPanel.renderOrders();
        AdminPanel.renderMetrics();
      }
    }
  },

  handleCancelUndelivered(orderId) {
    const reason = prompt(
      `Delivery Issue for Order ${orderId}:\nPlease state why the order could not be delivered:\n(e.g., Customer refused delivery, Customer phone switched off, Doorstep locked, Wrong address)`,
      'Customer refused delivery at doorstep'
    );
    if (reason && reason.trim()) {
      Store.cancelOrder(orderId, reason.trim(), `Rider ${this.activeRider}`);
      showToast(`Order ${orderId} marked cancelled. Reason logged for Admin.`, 'info');
      this.renderOrders();
      if (typeof AdminPanel !== 'undefined' && AdminPanel.renderOrders) {
        AdminPanel.renderOrders();
        AdminPanel.renderMetrics();
      }
    }
  }
};
