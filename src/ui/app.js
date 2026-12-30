/**
 * DSİ YAPIM İHALELERİ TEKLİF ANALİZ VE SINIR DEĞER HESAPLAMA SİSTEMİ
 * Resmi Kurumsal Arayüz ve Hesaplama Kontrolcüsü (app.js)
 */

const App = {
  db: null,
  selectedCompetitorId: null,
  competitorRegionFilter: 'ALL',
  competitorBranchFilter: 'ALL',
  selectedRegionalAnalysisId: 'DSI-20',
  selectedRegionalBranchFilter: 'ALL',
  forcedParticipation: {},
  lastSimResult: null,
  lastObservedSyncTimestamp: '',
  syncPollTimer: null,

  async init() {
    await this.loadDatabase();
    this.populateStaticDropdowns();
    this.initManualFormDefaults();
    this.refreshAllViews();
    this.runStandaloneKikCalc();
    this.initOfficialSyncPolling();

    window.addEventListener('resize', () => {
      if (this.lastSimResult) {
        this.drawStrategyChart(this.lastSimResult);
      }
    });
  },

  // =========================================================================
  // 1. VERİTABANI YÜKLEME, KAYDETME VE SHA-256 BÜTÜNLÜK ÖZETİ
  // =========================================================================
  async loadDatabase() {
    try {
      ['dsi_ihale_verified_db_v1', 'dsi_ihale_official_kik_db_v2'].forEach(k => localStorage.removeItem(k));
    } catch (_) {}

    const sources = [
      async () => {
        const resp = await fetch('/api/db', { cache: 'no-store' });
        return resp.ok ? resp.json() : null;
      },
      async () => JSON.parse(localStorage.getItem('dsi_ihale_official_kik_db_v2_1') || 'null')
    ];
    for (const read of sources) {
      try {
        const data = await read();
        if (!data || !Array.isArray(data.competitors) || !Array.isArray(data.tenders)) continue;
        await this.useDatabase(data);
        return;
      } catch (_) {}
    }

    this.db = createInitialVerifiedDatabase();
    await this.saveDatabase();
  },

  // Güncel sürümü olduğu gibi kullanır; eski sürümde kullanıcının eklediği kayıtları yeni veritabanına taşır.
  async useDatabase(data) {
    if (data.metadata?.version === DATABASE_VERSION) {
      this.db = data;
      localStorage.setItem('dsi_ihale_official_kik_db_v2_1', JSON.stringify(this.db));
      await this.updateDatabaseHash();
    } else {
      this.db = migrateLegacyDatabase(data);
      await this.saveDatabase();
    }
  },

  async reloadDatabaseFromServer() {
    try {
      const resp = await fetch('/api/db', { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        if (data && Array.isArray(data.competitors) && Array.isArray(data.tenders)) {
          await this.useDatabase(data);
          this.refreshAllViews();
        }
      }
    } catch (_) {}
  },

  async saveDatabase() {
    this.db.metadata = this.db.metadata || {};
    this.db.metadata.version = DATABASE_VERSION;
    this.db.metadata.lastUpdated = new Date().toISOString();

    localStorage.setItem('dsi_ihale_official_kik_db_v2_1', JSON.stringify(this.db));

    try {
      await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.db, null, 2)
      });
    } catch (_) {}

    await this.updateDatabaseHash();
  },

  async updateDatabaseHash() {
    const el = document.getElementById('dbHashDisplay');
    if (!el || !this.db) return;

    const payload = JSON.stringify({
      competitors: this.db.competitors,
      tenders: this.db.tenders
    });

    try {
      if (window.crypto && window.crypto.subtle) {
        const msgBuffer = new TextEncoder().encode(payload);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        this.db.metadata.integrityHash = hashHex;
        el.textContent = hashHex.slice(0, 24) + '...' + hashHex.slice(-8);
        return;
      }
    } catch (_) {}

    let h = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      h ^= payload.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    el.textContent = 'SHA256-YEREL-' + (h >>> 0).toString(16).toUpperCase();
  },

  getActiveVerifiedTenders() {
    if (!this.db || !Array.isArray(this.db.tenders)) return [];
    const includeSecondary = this.db.metadata?.includeSecondarySources !== false;
    return this.db.tenders.filter(t =>
      t.verificationStatus !== 'PENDING_REVIEW' &&
      (includeSecondary || t.verificationStatus !== 'SECONDARY_SOURCE'));
  },

  toggleSecondarySources(checked) {
    if (!this.db) return;
    this.db.metadata.includeSecondarySources = Boolean(checked);
    this.saveDatabase();
    this.refreshAllViews();
  },

  sourceBadge(tender) {
    const level = VERIFICATION_LEVELS[tender.verificationStatus] || VERIFICATION_LEVELS.PENDING_REVIEW;
    return `<span class="badge ${level.badge}" style="font-size:10.5px;">${level.label}</span>`;
  },

  // Kazanan bilinmiyorsa ilk teklif sahibini kazanan gibi göstermez.
  winnerCellHtml(t) {
    if (!t.winnerCompetitorId) return '<span class="badge badge-blue">Kazanan bilinmiyor</span>';
    const amount = tenderWinnerAmount(t);
    const disc = tenderWinnerDiscountPct(t);
    const detail = amount === null
      ? 'Tutar bilinmiyor'
      : this.formatTL(amount) + (disc === null ? '' : ' • ' + this.formatDiscountText(disc));
    return `<span class="badge badge-verified">${this.escapeHtml(this.getCompetitorName(t.winnerCompetitorId))}</span>
      <div style="font-size:11.5px; color:#15803d; margin-top:3px; font-weight:700;">${detail}</div>`;
  },

  sdCellHtml(t) {
    const disc = tenderSdDiscountPct(t);
    const sub = disc === null ? '' : `<div style="font-size:11.5px; color:var(--text-muted);">${this.formatDiscountText(disc)}</div>`;
    return `<div style="font-weight:700; color:#b45309;">${this.formatTL(t.reportedBoundaryValue)}</div>${sub}`;
  },

  noteHtml(t) {
    return t.dataNote ? `<div style="font-size:11px; color:#92400e; margin-top:2px;">${this.escapeHtml(t.dataNote)}</div>` : '';
  },

  // =========================================================================
  // 2. SEKME VE GÖRÜNÜM YÖNETİMİ
  // =========================================================================
  switchTab(tabId, btnEl) {
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(tabId);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');

    if (tabId === 'tab-simulator') {
      this.runMonteCarloSimulation();
    }
  },

  switchDataSubtab(subId) {
    const ids = ['sub-manual', 'sub-smart', 'sub-csv'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = (id === subId) ? 'block' : 'none';
    });

    const btnMap = {
      'sub-manual': 'btnSubManual',
      'sub-smart': 'btnSubSmart',
      'sub-csv': 'btnSubCsv'
    };
    Object.entries(btnMap).forEach(([id, btnId]) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.className = (id === subId) ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      }
    });
  },

  populateStaticDropdowns() {
    const regionSelects = ['simRegion', 'tFormRegion', 'regionalTabSelect'];
    regionSelects.forEach(selId => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      sel.innerHTML = DSI_REGIONS.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
      sel.value = (selId === 'regionalTabSelect') ? 'DSI-20' : 'DSI-11';
    });

    const compFilterSel = document.getElementById('competitorRegionFilterSelect');
    if (compFilterSel) {
      compFilterSel.innerHTML = `<option value="ALL">Tüm DSİ Bölgeleri (Tümü)</option>` +
        DSI_REGIONS.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
      compFilterSel.value = 'ALL';
    }

    this.populateSimBranches();
    this.populateCompetitorBranchFilter();

    const groupSelects = ['simWorkGroup', 'tFormWorkGroup'];
    groupSelects.forEach(selId => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      sel.innerHTML = DSI_WORK_GROUPS.map(g => `<option value="${g.code}">${g.name}</option>`).join('');
      sel.value = 'A/III';
    });

    if (typeof OFFICIAL_SOURCE_TYPES !== 'undefined') {
      const sourceSelects = ['newCompSourceType', 'tFormSourceType'];
      sourceSelects.forEach(selId => {
        const sel = document.getElementById(selId);
        if (!sel) return;
        sel.innerHTML = OFFICIAL_SOURCE_TYPES.map(s => `<option value="${s.code}">${s.label}</option>`).join('');
      });
    }
  },

  refreshAllViews() {
    const chk = document.getElementById('toggleSecondarySources');
    if (chk && this.db) {
      chk.checked = this.db.metadata?.includeSecondarySources !== false;
    }

    this.renderDashboard();
    this.renderSimulatorCompetitorToggles();
    this.runMonteCarloSimulation();
    this.renderCompetitorsTab();
    this.renderRegionalAnalysisTab();
    this.renderDatacenterTable();
    this.previewManualTenderMath();
  },

  formatDate(value) {
    return value ? this.escapeHtml(value) : 'Tarih bilinmiyor';
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  normalizeWebsiteUrl(rawUrl) {
    if (!rawUrl) return '';
    const trimmed = String(rawUrl).trim();
    if (!trimmed) return '';
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : ('https://' + trimmed.replace(/^\/+/, ''));
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      return parsed.href;
    } catch (_) {
      return '';
    }
  },

  extractDomainLabel(rawUrl) {
    try {
      const parsed = new URL(this.normalizeWebsiteUrl(rawUrl));
      return parsed.hostname.replace(/^www\./i, '');
    } catch (_) {
      return String(rawUrl || '');
    }
  },

  getCompetitorWebsites(comp) {
    if (!comp) return [];
    const list = [];
    if (Array.isArray(comp.partnerWebsites)) {
      for (const pw of comp.partnerWebsites) {
        const clean = this.normalizeWebsiteUrl(pw && pw.url);
        if (clean && !list.some(x => x.url === clean)) {
          list.push({ name: (pw && pw.name) || comp.shortName || comp.name, url: clean });
        }
      }
    }
    const primary = this.normalizeWebsiteUrl(comp.website);
    if (primary && !list.some(x => x.url === primary)) {
      list.unshift({ name: comp.websiteOwner || comp.shortName || comp.name, url: primary });
    }
    return list;
  },

  openExternalUrl(rawUrl) {
    const clean = this.normalizeWebsiteUrl(rawUrl);
    if (!clean) {
      alert('Geçerli bir internet adresi (http:// veya https://) bulunamadı.');
      return false;
    }

    // Masaüstü arka plan sunucusu üzerinden Google Chrome ile aç; sunucuya ulaşılamazsa tarayıcıda yeni sekme aç
    const openViaDesktopApi = async () => {
      try {
        const resp = await fetch('/api/open-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: clean })
        });
        if (resp.ok) {
          const data = await resp.json().catch(() => null);
          if (data && data.ok) return true;
        }
      } catch (_) {}
      return false;
    };

    openViaDesktopApi().then(opened => {
      if (!opened) {
        const link = document.createElement('a');
        link.href = clean;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    });
    return false;
  },

  renderWebsiteButtonsHtml(comp, stopCardClick = false) {
    const sites = this.getCompetitorWebsites(comp);
    if (sites.length === 0) return '';
    const stopExpr = stopCardClick ? 'event.stopPropagation(); ' : '';
    return sites.map(s => {
      const domain = this.extractDomainLabel(s.url);
      const safeUrl = this.escapeHtml(s.url);
      const safeTitle = this.escapeHtml(`${s.name} — Google Chrome ile aç (${s.url})`);
      return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" onclick="${stopExpr}return App.openExternalUrl(this.href);" class="btn btn-secondary btn-sm" style="font-size:11px; padding:2px 8px; text-decoration:none; background:#f0f9ff; color:#0369a1; border-color:#7dd3fc;" title="${safeTitle}">🌐 ${this.escapeHtml(domain)}</a>`;
    }).join(' ');
  },

  async updateCompetitorWebsite(compId) {
    if (!this.db) return;
    const comp = this.db.competitors.find(c => c.id === compId);
    const input = document.getElementById('detailCompWebsiteInput');
    if (!comp || !input) return;
    const raw = input.value.trim();
    if (!raw) {
      comp.website = '';
      comp.websiteOwner = '';
      comp.partnerWebsites = [];
    } else {
      const normalized = this.normalizeWebsiteUrl(raw);
      if (!normalized) {
        alert('Geçerli bir web adresi giriniz (Örn: https://www.firma.com.tr)');
        return;
      }
      comp.website = normalized;
      comp.websiteOwner = comp.shortName || comp.name;
      comp.partnerWebsites = [{ name: comp.websiteOwner, url: normalized }];
    }
    await this.saveDatabase();
    this.refreshAllViews();
  },

  formatTL(num) {
    if (num === null || num === undefined || num === '' || isNaN(num)) return 'Bilinmiyor';
    return Math.round(Number(num)).toLocaleString('tr-TR') + ' TL';
  },

  formatNumber(num, digits = 2) {
    return Number(num).toFixed(digits).replace('.', ',');
  },

  formatMillionsTL(num) {
    if (!num || isNaN(num)) return 'Bilinmiyor';
    return this.formatNumber(Number(num) / 1_000_000) + ' Milyon TL';
  },

  formatDiscountText(discPct) {
    if (discPct === null || discPct === undefined || isNaN(discPct)) return 'Bilinmiyor';
    const val = Number(discPct);
    if (val >= 0) return `%${this.formatNumber(val)} İndirim`;
    return `YM +%${this.formatNumber(Math.abs(val))} Üzeri`;
  },

  formatSignedPct(pct) {
    if (pct === null || pct === undefined || isNaN(pct)) return 'Bilinmiyor';
    const val = Number(pct);
    return (val >= 0 ? '+%' : '-%') + this.formatNumber(Math.abs(val));
  },

  formatBand(band) {
    return band ? `%${this.formatNumber(band[0])} – %${this.formatNumber(band[1])}` : 'Veri yetersiz';
  },

  archetypeBadge(code) {
    return { BOUNDARY_HUNTER: 'badge-verified', AGGRESSIVE: 'badge-rose', CONSERVATIVE: 'badge-amber' }[code] || 'badge-blue';
  },

  populateSimBranches() {
    const branchSel = document.getElementById('simBranch');
    if (!branchSel) return;
    const regionId = document.getElementById('simRegion')?.value || 'DSI-11';
    const branches = (typeof DSI_BRANCHES !== 'undefined' ? DSI_BRANCHES : [])
      .filter(b => b.regionId === regionId);
    branchSel.innerHTML = `<option value="ALL">Tüm Şubeler (Bölge Genelinde)</option>` +
      branches.map(b => `<option value="${b.id}">${b.code} — ${b.city} (${b.name.split('Şube')[0].trim()})</option>`).join('');
    branchSel.value = 'ALL';
  },

  onSimRegionChanged() {
    this.populateSimBranches();
    this.onSimParamsChanged();
    this.runMonteCarloSimulation();
  },

  populateCompetitorBranchFilter() {
    const sel = document.getElementById('competitorBranchFilterSelect');
    if (!sel || typeof DSI_BRANCHES === 'undefined') return;
    const regFilter = this.competitorRegionFilter || 'ALL';
    const list = regFilter === 'ALL'
      ? DSI_BRANCHES
      : DSI_BRANCHES.filter(b => b.regionId === regFilter);
    sel.innerHTML = `<option value="ALL">Tüm DSİ Şubeleri (Tümü)</option>` +
      list.map(b => `<option value="${b.id}">${b.code} (${b.city})</option>`).join('');
    if (this.competitorBranchFilter && list.some(b => b.id === this.competitorBranchFilter)) {
      sel.value = this.competitorBranchFilter;
    } else {
      sel.value = 'ALL';
      this.competitorBranchFilter = 'ALL';
    }
  },

  getRegionName(regionId) {
    const r = DSI_REGIONS.find(x => x.id === regionId);
    return r ? r.name : regionId;
  },

  getBranchName(subeId) {
    if (!subeId || subeId === 'ALL' || typeof DSI_BRANCHES === 'undefined') return '';
    const b = DSI_BRANCHES.find(x => x.id === subeId);
    return b ? b.name : subeId;
  },

  getCompetitorName(compId) {
    if (!this.db) return compId;
    const c = this.db.competitors.find(x => x.id === compId);
    return c ? (c.shortName || c.name) : compId;
  },

  // =========================================================================
  // 3. BÖLÜM 1: GENEL ÖZET VE İHALE ARŞİVİ
  // =========================================================================
  renderDashboard() {
    const tenders = this.getActiveVerifiedTenders();
    const competitors = this.db?.competitors || [];
    const countOf = status => tenders.filter(t => t.verificationStatus === status).length;
    const setText = (id, text) => { document.getElementById(id).textContent = text; };
    const pctText = v => (v === null ? 'Bilinmiyor' : `%${this.formatNumber(v)}`);

    const profiles = CompetitorPredictionEngine.analyzeAll(competitors, tenders);
    const summary = RegionalAnalysisEngine.summarizeTenders(tenders);

    setText('kpiVerifiedTenders', tenders.length);
    setText('kpiVerifiedSub', `${countOf('VERIFIED_EKAP')} EKAP / KİK sayfasından, ${countOf('SECONDARY_SOURCE')} ikincil kaynaktan`);
    setText('kpiCompetitorCount', competitors.length);
    setText('kpiActiveSignalsSub', `${profiles.filter(p => p.isSufficient).length} firmanın tahmine yetecek kaydı var`);
    setText('kpiAvgBoundaryDiscount', pctText(summary.avgSdDiscountPct));
    setText('kpiAvgBoundarySub', `Sınır değeri ve yaklaşık maliyeti bilinen ${summary.sdSampleCount} ihale`);
    setText('kpiAvgWinnerDiscount', pctText(summary.avgWinnerDiscountPct));
    setText('kpiAvgMarginAboveSD', `Kazanan bedeli bilinen ${summary.winnerSampleCount} ihale`);

    document.getElementById('dashboardTendersBody').innerHTML = tenders.length === 0
      ? '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:20px;">Gösterilecek ihale kaydı yok. 5. bölümden ihale ekleyebilirsiniz.</td></tr>'
      : [...tenders].sort((a, b) => new Date(b.date) - new Date(a.date)).map(t => `
          <tr>
            <td>
              <div style="font-weight:700; color:#1d4ed8;">İKN: ${this.escapeHtml(t.ikn)}</div>
              <div style="font-size:11.5px; color:var(--text-muted);">${this.formatDate(t.date)}</div>
              ${t.kikDecisionNo ? `<div style="font-size:11px; color:#15803d; font-weight:700;">KİK: ${this.escapeHtml(t.kikDecisionNo)}</div>` : ''}
              ${this.sourceBadge(t)}
            </td>
            <td>
              <div style="font-weight:600; color:var(--text-primary);">${this.escapeHtml(t.title)}</div>
              <div style="font-size:11.5px; color:var(--text-muted);">${this.getRegionName(t.regionId)}${t.subeName ? ` • <strong style="color:#1e40af;">${this.escapeHtml(t.subeName)}</strong>` : ''} • İş Grubu: ${this.escapeHtml(t.workGroup || 'Bilinmiyor')}</div>
              <div style="font-size:11px; color:#1e40af; margin-top:2px;">Kaynak: ${this.escapeHtml(t.verificationSource || 'Belirtilmedi')}</div>
              ${this.noteHtml(t)}
            </td>
            <td style="font-weight:600;">${this.formatTL(t.approxCost)}</td>
            <td>${this.sdCellHtml(t)}</td>
            <td>${this.winnerCellHtml(t)}</td>
          </tr>
        `).join('');

    document.getElementById('dashboardCompetitorsBody').innerHTML = [...profiles]
      .sort((a, b) => (b.verifiedTenderCount - a.verifiedTenderCount) || (b.winCount - a.winCount))
      .map(p => `
        <tr style="cursor:pointer;" onclick="App.openCompetitorDetailFromDashboard('${p.competitorId}')" title="Firma detaylarını görmek için tıklayınız">
          <td>
            <div style="font-weight:700; color:var(--corp-navy);">${this.escapeHtml(p.shortName)}</div>
            <div style="font-size:11.5px; color:var(--text-muted);">${p.hqCity ? this.escapeHtml(p.hqCity) : 'Merkez bilinmiyor'}</div>
          </td>
          <td><strong>${p.verifiedTenderCount}</strong> (${p.winCount} kazanılan)</td>
          <td><span class="badge ${this.archetypeBadge(p.archetypeCode)}">${p.archetype}</span></td>
          <td style="font-weight:700; color:#1d4ed8;">${this.formatDiscountText(p.historicalMeanDiscountPct)}</td>
        </tr>
      `).join('');
  },

  openCompetitorDetailFromDashboard(compId) {
    this.selectedCompetitorId = compId;
    const btn = document.querySelector('[data-tab="tab-competitors"]');
    this.switchTab('tab-competitors', btn);
    this.renderCompetitorsTab();
  },

  // =========================================================================
  // 4. BÖLÜM 2: YENİ İHALE TEKLİF VE SINIR DEĞER HESAPLAMA
  // =========================================================================
  onSimWorkGroupChanged() {
    const wgCode = document.getElementById('simWorkGroup').value;
    const wg = DSI_WORK_GROUPS.find(g => g.code === wgCode);
    if (wg) {
      document.getElementById('simNCoeff').value = wg.defaultN.toFixed(2);
    }
    this.onSimParamsChanged();
  },

  onSimParamsChanged() {
    const adtaNote = document.getElementById('simAdtaNote');
    if (adtaNote) {
      adtaNote.style.display = document.getElementById('simEvalMode').value === 'ADTA_EXPLAIN' ? 'block' : 'none';
    }

    const baseYM = Number(document.getElementById('simApproxCost').value || 250000000);
    const spread = Number(document.getElementById('simYmSpread').value || 2.5);
    const lowM = ((baseYM * (1 - spread / 100)) / 1_000_000).toFixed(1);
    const highM = ((baseYM * (1 + spread / 100)) / 1_000_000).toFixed(1);
    const rangePreview = document.getElementById('simYmRangePreview');
    if (rangePreview) {
      rangePreview.textContent = `${lowM} Milyon TL — ${highM} Milyon TL`;
    }

    this.renderSimulatorCompetitorToggles();
  },

  getTargetTenderConfigFromUI() {
    return {
      title: document.getElementById('simTitle')?.value || 'Hedef DSİ İhalesi',
      regionId: document.getElementById('simRegion')?.value || 'DSI-05',
      subeId: document.getElementById('simBranch')?.value || 'ALL',
      workGroup: document.getElementById('simWorkGroup')?.value || 'A/III',
      approxCost: Number(document.getElementById('simApproxCost')?.value || 250000000),
      nCoeff: Number(document.getElementById('simNCoeff')?.value || 1.00),
      ymUncertaintyPct: Number(document.getElementById('simYmSpread')?.value ?? 2.5),
      expectedBidCount: Number(document.getElementById('simBidCount')?.value || 20)
    };
  },

  renderSimulatorCompetitorToggles() {
    const container = document.getElementById('simCompetitorToggles');
    if (!container || !this.db) return;

    const target = this.getTargetTenderConfigFromUI();
    const tenders = this.getActiveVerifiedTenders();
    container.innerHTML = CompetitorPredictionEngine.analyzeAll(this.db.competitors, tenders, target)
      .sort((a, b) => (b.targetBranchCount - a.targetBranchCount) || (b.targetRegionCount - a.targetRegionCount) ||
        (b.verifiedTenderCount - a.verifiedTenderCount))
      .map(p => `
        <label style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:8px 10px; background:#f8fafc; border:1px solid var(--border-color); border-radius:6px; margin-bottom:6px; cursor:pointer;">
          <div>
            <div style="font-size:12.5px; font-weight:700; color:var(--corp-navy);">${this.escapeHtml(p.shortName)}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:400;">
              Bu bölgede ${p.targetRegionCount} kayıt, toplam ${p.verifiedTenderCount} •
              ${p.isSufficient ? 'Beklenen ' + this.formatDiscountText(p.expectedDiscountPct) : 'Tahmin için veri yetersiz'}
            </div>
          </div>
          <input type="checkbox" style="width:auto;" ${this.forcedParticipation[p.competitorId] ? 'checked' : ''}
            onchange="App.setForcedParticipation('${p.competitorId}', this.checked)">
        </label>
      `).join('');
  },

  setForcedParticipation(compId, willJoin) {
    this.forcedParticipation[compId] = Boolean(willJoin);
    this.runMonteCarloSimulation();
  },

  runMonteCarloSimulation() {
    if (!this.db) return;
    this.onSimParamsChanged();

    const target = this.getTargetTenderConfigFromUI();
    const tenders = this.getActiveVerifiedTenders();
    const result = MonteCarloTenderSimulator.runSimulation({
      estimatedYM: target.approxCost,
      ymUncertaintyPct: target.ymUncertaintyPct,
      nCoeff: target.nCoeff,
      expectedBidCount: target.expectedBidCount,
      iterations: 25000,
      marketModel: BidMarketModel.fromTenders(tenders, target.workGroup, target.expectedBidCount),
      namedCompetitors: this.db.competitors
        .filter(c => this.forcedParticipation[c.id])
        .map(c => CompetitorPredictionEngine.analyzeCompetitor(c, tenders, target))
    });

    const basis = document.getElementById('simBasisNote');
    document.getElementById('simResults').style.display = result.valid ? '' : 'none';
    this.lastSimResult = result.valid ? result : null;
    if (!result.valid) {
      basis.textContent = result.error;
      return;
    }

    const mk = result.market;
    basis.textContent = `Bu sonuç bir tahmindir. Teklif dağılımı, bütün teklifleri bilinen ${mk.tenderCount} DSİ ihalesindeki ${mk.bidCount} tekliften alındı` +
      (mk.workGroup ? ` (yalnız ${mk.workGroup} iş grubu). ` : ' (bütün iş grupları). ') +
      (mk.adjustedForBidCount ? `Bu listelere göre ${mk.adjustedForBidCount} teklifli ihalede ortalama indirim` : 'Ortalama indirim') +
      ` %${this.formatNumber(mk.meanDiscountPct, 1)}; listelerde ihale başına ${mk.minBidCount}–${mk.maxBidCount} teklif.` +
      (mk.halfLifeMonths ? ' Yakın tarihli ihaleler daha çok sayıldı.' : '') +
      (mk.tenderCount < 10 ? ' Örnek az olduğu için aralıklar geniştir.' : '') +
      ' Kazanma olasılıkları geçmiş ihalelerin sonuçlarına göre ayarlandı; 2025–2026 sınamasında program ortalama %15 gösterirken gerçekleşen %13 oldu.';

    const setText = (id, text) => { document.getElementById(id).textContent = text; };
    for (const [key, id] of [['safe', 'Safe'], ['optimal', 'Opt'], ['aggressive', 'Agg']]) {
      const rec = result.recommendations[key];
      setText(`res${id}Price`, this.formatTL(rec.bidAmount));
      setText(`res${id}Kirim`, this.formatDiscountText(rec.discountPct));
      setText(`res${id}Win`, `%${this.formatNumber(rec.winProbPct, 1)}`);
      setText(`res${id}Risk`, `%${this.formatNumber(rec.belowSdRiskPct, 1)}`);
    }

    const [rangeFrom, rangeTo] = result.optimalRangePct;
    setText('resOptDesc', `Kazanma olasılığının en yüksek olduğu aralığın ortası. %${this.formatNumber(rangeFrom, 1)}–%${this.formatNumber(rangeTo, 1)} indirim arasında olasılık birbirine yakın.`);

    const b = result.boundaryStats;
    setText('resSdBadge', `N = ${this.formatNumber(result.nCoeff)} • ${result.rivalCount + 1} teklif`);
    setText('resSdP15', this.formatTL(b.p15));
    setText('resSdP15Kirim', this.formatDiscountText(b.p85DiscountPct));
    setText('resSdMean', this.formatTL(b.mean));
    setText('resSdMeanKirim', this.formatDiscountText(b.meanDiscountPct));
    setText('resSdP85', this.formatTL(b.p85));
    setText('resSdP85Kirim', this.formatDiscountText(b.p15DiscountPct));

    this.drawStrategyChart(result);

    document.getElementById('simCompetitorResultsBody').innerHTML = result.namedResults.length === 0
      ? '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:14px;">Katılacağını işaretlediğiniz firma yok; bütün rakip teklifler genel dağılımla üretildi.</td></tr>'
      : result.namedResults.map(p => `
        <tr>
          <td style="font-weight:700; color:var(--corp-navy);">${this.escapeHtml(p.shortName)}</td>
          <td>${p.isSufficient ? `Kendi geçmişi (${p.pricedTenderCount} ihale)` : 'Genel dağılım (firma verisi yetersiz)'}</td>
          <td style="font-weight:700; color:#b45309;">${this.formatDiscountText(p.simulatedMeanDiscountPct)}</td>
          <td>${this.formatMillionsTL(p.simulatedBidRange[0])} – ${this.formatMillionsTL(p.simulatedBidRange[1])}</td>
          <td style="font-weight:700;">%${this.formatNumber(p.simulatedWinProbPct, 1)}</td>
        </tr>
      `).join('');
  },

  drawStrategyChart(simResult) {
    const canvas = document.getElementById('strategyChartCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(320, rect.width - 24);
    const height = 240;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const padLeft = 52;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 36;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const curve = simResult.strategyCurve;
    if (!curve || curve.length === 0) return;

    const minD = curve[0].discountPct;
    const maxD = curve[curve.length - 1].discountPct;

    const xOf = d => padLeft + ((d - minD) / (maxD - minD)) * plotW;
    const yOf = pct => padTop + plotH - (Math.min(100, Math.max(0, pct)) / 100) * plotH;

    // Yatay Kılavuz Çizgileri (Açık Kurumsal Tema)
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#475569';
    ctx.font = '600 11px Segoe UI, sans-serif';

    for (let p = 0; p <= 100; p += 25) {
      const y = yOf(p);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.fillText(`%${p}`, 10, y + 4);
    }

    // X Ekseni İndirim Oranı Etiketleri
    for (let d = 0; d <= 50; d += 10) {
      if (d < minD || d > maxD) continue;
      const x = xOf(d);
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + plotH);
      ctx.stroke();
      ctx.fillText(`%${d} İndirim`, x - 28, height - 10);
    }

    // 1. Sınır Değer Altı Elenme Riski Eğrisi (Koyu Kırmızı)
    ctx.beginPath();
    curve.forEach((pt, idx) => {
      const x = xOf(pt.discountPct);
      const y = yOf(pt.belowSdRiskPct);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 2. Kazanma Olasılığı Eğrisi (Kurumsal Yeşil)
    ctx.beginPath();
    curve.forEach((pt, idx) => {
      const x = xOf(pt.discountPct);
      const y = yOf(pt.winProbPct);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.lineTo(xOf(curve[curve.length - 1].discountPct), padTop + plotH);
    ctx.lineTo(xOf(curve[0].discountPct), padTop + plotH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
    grad.addColorStop(0, 'rgba(21, 128, 61, 0.22)');
    grad.addColorStop(1, 'rgba(21, 128, 61, 0.02)');
    ctx.fillStyle = grad;
    ctx.fill();

    // 3. Önerilen İdeal Teklif Noktası İşaretçisi
    const opt = simResult.recommendations.optimal;
    if (opt) {
      const ox = xOf(opt.discountPct);
      const oy = yOf(opt.winProbPct);

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ox, padTop);
      ctx.lineTo(ox, padTop + plotH);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#15803d';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.fillStyle = '#0f2942';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      const label = `Önerilen: ${this.formatDiscountText(opt.discountPct)} (%${this.formatNumber(opt.winProbPct, 1)})`;
      const textX = Math.min(width - 340, Math.max(padLeft + 8, ox - 120));
      ctx.fillText(label, textX, padTop + 15);
    }
  },

  // =========================================================================
  // 5. BÖLÜM 3: RAKİP FİRMA (İSTEKLİ) KAYITLARI VE ANALİZİ
  // =========================================================================
  toggleNewCompetitorBox() {
    const box = document.getElementById('newCompetitorBox');
    if (!box) return;
    box.style.display = (box.style.display === 'none') ? 'block' : 'none';
  },

  saveNewCompetitor() {
    const name = document.getElementById('newCompName').value.trim();
    const shortName = document.getElementById('newCompShort').value.trim() || name;
    const taxId = document.getElementById('newCompTax').value.trim() || null;
    const hqCity = document.getElementById('newCompCity').value.trim() || null;
    const groupsRaw = document.getElementById('newCompGroups').value;
    const sourceTypeCode = document.getElementById('newCompSourceType')?.value || 'IKINCIL_KAYNAK';
    const sourceRef = document.getElementById('newCompSource').value.trim();
    const rawWebsite = document.getElementById('newCompWebsite')?.value || '';
    const website = this.normalizeWebsiteUrl(rawWebsite);

    if (rawWebsite.trim() && !website) {
      alert('Geçerli bir internet sayfası adresi giriniz (Örn: https://www.firma.com.tr).');
      return;
    }

    if (!name) {
      alert('Lütfen firmanın resmi ticaret ünvanını giriniz.');
      return;
    }

    if (!sourceRef) {
      alert('Lütfen bilginin kaynağını yazınız (İKN, KİK karar numarası, Ticaret Sicil Gazetesi sayısı veya haberin adı ve tarihi).');
      return;
    }

    const srcObj = (typeof OFFICIAL_SOURCE_TYPES !== 'undefined')
      ? OFFICIAL_SOURCE_TYPES.find(s => s.code === sourceTypeCode)
      : null;
    const fullOfficialSource = `${srcObj ? srcObj.label : 'Kaynak'} — ${sourceRef}`;

    const newId = 'COMP-' + String(Date.now()).slice(-5);
    const workGroups = groupsRaw.split(',').map(s => s.trim()).filter(Boolean);

    const newComp = {
      id: newId,
      name,
      shortName,
      taxId,
      hqCity,
      primaryRegions: [],
      workGroups,
      officialSourceType: sourceTypeCode,
      verificationSource: fullOfficialSource,
      website,
      websiteOwner: website ? shortName : '',
      partnerWebsites: website ? [{ name: shortName, url: website }] : [],
      signals: []
    };

    const webInput = document.getElementById('newCompWebsite');
    if (webInput) webInput.value = '';

    this.db.competitors.push(newComp);
    this.selectedCompetitorId = newId;
    this.saveDatabase();
    this.toggleNewCompetitorBox();
    this.refreshAllViews();
  },

  onCompetitorRegionFilterChanged(regionId) {
    this.competitorRegionFilter = regionId || 'ALL';
    this.competitorBranchFilter = 'ALL';
    this.populateCompetitorBranchFilter();
    this.renderCompetitorsTab();
  },

  onCompetitorBranchFilterChanged(branchId) {
    this.competitorBranchFilter = branchId || 'ALL';
    this.renderCompetitorsTab();
  },

  onCompetitorFilterOrSortChanged() {
    this.renderCompetitorsTab();
  },

  renderCompetitorsTab() {
    if (!this.db || !this.db.competitors.length) return;

    const tenders = this.getActiveVerifiedTenders();
    const listContainer = document.getElementById('competitorListContainer');
    const searchVal = (document.getElementById('competitorSearchInput')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const originFilter = document.getElementById('competitorOriginFilter')?.value || 'ALL';
    const sortMode = document.getElementById('competitorSortSelect')?.value || 'TENDERS_DESC';

    const officialTenderIds = new Set(tenders.filter(t => t.verificationStatus === 'VERIFIED_EKAP').map(t => t.id));
    const profiles = CompetitorPredictionEngine.analyzeAll(this.db.competitors, tenders);
    const enriched = this.db.competitors.map((c, i) => {
      const prof = profiles[i];
      const isDsiWeb = c.discoveredFromDsi === true || c.officialSourceType === 'DSI_WEB_SEARCH';
      const hasWebsite = this.getCompetitorWebsites(c).length > 0;
      const isOfficial = prof.history.some(h => officialTenderIds.has(h.tenderId));
      return { comp: c, prof, isDsiWeb, hasWebsite, isOfficial };
    });

    // Birleşik Rakip KPI Kartlarını Güncelle
    const kpiTotal = document.getElementById('compKpiTotal');
    const kpiKik = document.getElementById('compKpiKik');
    const kpiDsi = document.getElementById('compKpiDsi');
    const kpiWeb = document.getElementById('compKpiWebsites');
    if (kpiTotal) kpiTotal.textContent = enriched.length;
    if (kpiKik) kpiKik.textContent = enriched.filter(x => x.isOfficial).length;
    if (kpiDsi) kpiDsi.textContent = enriched.filter(x => x.isDsiWeb).length;
    if (kpiWeb) kpiWeb.textContent = enriched.filter(x => x.hasWebsite).length;

    let filtered = (this.competitorRegionFilter && this.competitorRegionFilter !== 'ALL')
      ? enriched.filter(x => (x.prof.allActiveRegions || []).includes(this.competitorRegionFilter))
      : enriched;

    if (this.competitorBranchFilter && this.competitorBranchFilter !== 'ALL') {
      filtered = filtered.filter(x => (x.prof.allActiveBranches || []).includes(this.competitorBranchFilter));
    }

    if (originFilter === 'DSI_WEB') {
      filtered = filtered.filter(x => x.isDsiWeb);
    } else if (originFilter === 'KIK_EKAP') {
      filtered = filtered.filter(x => x.isOfficial);
    } else if (originFilter === 'HAS_WEBSITE') {
      filtered = filtered.filter(x => x.hasWebsite);
    }

    if (searchVal) {
      filtered = filtered.filter(x => {
        const hay = [
          x.comp.name,
          x.comp.shortName,
          x.comp.hqCity,
          x.comp.taxId,
          x.comp.website,
          x.comp.dsiProjectTitle,
          x.comp.verificationSource
        ].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
        return hay.includes(searchVal);
      });
    }

    filtered.sort((a, b) => {
      if (sortMode === 'NAME_ASC') {
        return (a.comp.shortName || a.comp.name).localeCompare(b.comp.shortName || b.comp.name, 'tr-TR');
      }
      if (sortMode === 'DISCOUNT_DESC') {
        return (b.prof.historicalMeanDiscountPct ?? -999) - (a.prof.historicalMeanDiscountPct ?? -999);
      }
      // TENDERS_DESC
      if ((b.prof.verifiedTenderCount || 0) !== (a.prof.verifiedTenderCount || 0)) {
        return (b.prof.verifiedTenderCount || 0) - (a.prof.verifiedTenderCount || 0);
      }
      return (b.prof.winCount || 0) - (a.prof.winCount || 0);
    });

    const countBadge = document.getElementById('competitorListCountBadge');
    if (countBadge) {
      countBadge.textContent = `${filtered.length} / ${enriched.length} Firma`;
    }

    if (filtered.length > 0 && !filtered.some(x => x.comp.id === this.selectedCompetitorId)) {
      this.selectedCompetitorId = filtered[0].comp.id;
    } else if (!this.selectedCompetitorId && this.db.competitors.length > 0) {
      this.selectedCompetitorId = this.db.competitors[0].id;
    }

    if (filtered.length === 0) {
      const filterDesc = this.competitorBranchFilter !== 'ALL'
        ? this.getBranchName(this.competitorBranchFilter)
        : this.getRegionName(this.competitorRegionFilter);
      listContainer.innerHTML = `
        <div style="padding:18px; text-align:center; color:var(--text-muted); border:1px dashed var(--border-color); border-radius:6px;">
          Seçilen filtreler (${this.escapeHtml(filterDesc)}) için kayıtlı rakip firma bulunmamaktadır.
          <div style="margin-top:8px;">
            <button class="btn btn-secondary btn-sm" onclick="document.getElementById('competitorSearchInput').value=''; document.getElementById('competitorOriginFilter').value='ALL'; document.getElementById('competitorRegionFilterSelect').value='ALL'; App.onCompetitorRegionFilterChanged('ALL');">
              Filtreleri Temizle ve Tüm Firmaları Göster
            </button>
          </div>
        </div>
      `;
    } else {
      listContainer.innerHTML = filtered.map(({ comp: c, prof, isDsiWeb, isOfficial }) => {
        const isSelected = c.id === this.selectedCompetitorId;
        const originBadge = isOfficial
          ? '<span class="badge badge-verified" style="font-size:10px; padding:1px 6px;">EKAP / KİK</span>'
          : `<span class="badge badge-amber" style="font-size:10px; padding:1px 6px;">${isDsiWeb ? 'DSİ sayfası + ikincil' : 'İkincil kaynak'}</span>`;

        const regionBadges = (prof.regionalBreakdown || [])
          .slice(0, 4)
          .map(rb => `<span class="badge ${rb.winCount > 0 ? 'badge-verified' : 'badge-blue'}" style="font-size:10px; padding:1px 6px;">${rb.regionId} (${rb.city || rb.regionName.split('(')[0].trim()})</span>`)
          .join(' ');
        const branchBadges = (prof.branchBreakdown || [])
          .slice(0, 2)
          .map(bb => `<span class="badge badge-blue" style="font-size:10px; padding:1px 5px; background:#f0f9ff; color:#0369a1; border-color:#bae6fd;">${bb.subeCode}</span>`)
          .join(' ');

        const dsiLinkUrl = this.normalizeWebsiteUrl(c.dsiSourceUrl);
        const dsiSourcePill = dsiLinkUrl
          ? `<a href="${this.escapeHtml(dsiLinkUrl)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation(); return App.openExternalUrl(this.href);" class="btn btn-secondary btn-sm" style="font-size:10.5px; padding:2px 7px; text-decoration:none; background:#ecfdf5; color:#047857; border-color:#a7f3d0;" title="DSİ Bölge Resmi Sayfasını Chrome'da Aç">🏛 DSİ Sayfası</a>`
          : '';

        return `
          <div onclick="App.selectCompetitor('${c.id}')"
            style="padding:10px 12px; border-radius:6px; cursor:pointer; transition:all 0.15s;
            background:${isSelected ? '#eff6ff' : '#ffffff'};
            border:${isSelected ? '2px solid #1d4ed8' : '1px solid var(--border-color)'};">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
              <div>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <strong style="font-size:13.5px; color:var(--corp-navy);">${this.escapeHtml(c.shortName || c.name)}</strong>
                  ${originBadge}
                </div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${this.escapeHtml(c.name)}</div>
              </div>
              <span class="badge badge-blue" style="white-space:nowrap;">${prof.historicalMeanDiscountPct === null ? 'İndirim bilinmiyor' : 'Ort. ' + this.formatDiscountText(prof.historicalMeanDiscountPct)}</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:5px;">
              Merkez: ${this.escapeHtml(c.hqCity || 'Bilinmiyor')} • Gruplar: ${this.escapeHtml((c.workGroups || []).join(', ') || '-')}
            </div>
            <div style="margin-top:5px; display:flex; flex-wrap:wrap; gap:4px; align-items:center;">
              ${regionBadges || '<span style="font-size:11px; color:var(--text-muted);">Bölge Belirtilmedi</span>'}
              ${branchBadges}
              ${this.renderWebsiteButtonsHtml(c, true)}
              ${dsiSourcePill}
            </div>
            <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--text-muted); margin-top:5px;">
              <span>İhale: <strong style="color:#15803d;">${prof.verifiedTenderCount}</strong> (Kazanılan: ${prof.winCount})</span>
              <span>${prof.isSufficient ? '' : 'Tahmin için veri yetersiz'}</span>
            </div>
          </div>
        `;
      }).join('');
    }

    this.renderSelectedCompetitorDetail();
  },

  async inspectCompetitorWebsite(inputId = 'globalWebsiteInspectInput', compId = null, fillNewCompForm = false) {
    const inputEl = document.getElementById(inputId);
    const resultEl = document.getElementById(compId ? 'detailWebsiteInspectResult' : 'globalWebsiteInspectResult');
    const rawUrl = (inputEl?.value || '').trim();
    const normalized = this.normalizeWebsiteUrl(rawUrl);
    if (!normalized) {
      alert('Lütfen geçerli bir internet sayfası linki giriniz (Örn: https://www.firmaadi.com.tr).');
      return;
    }

    if (resultEl) {
      resultEl.style.display = 'block';
      resultEl.innerHTML = `<div style="padding:10px; font-size:12.5px; color:#1e40af; background:#eff6ff; border:1px solid #bfdbfe; border-radius:6px;">⏳ <strong>${this.escapeHtml(normalized)}</strong> kurumsal sayfası taranıyor (Hakkımızda / Projeler / İletişim alt sayfaları dahil)...</div>`;
    }

    try {
      const resp = await fetch('/api/competitor/inspect-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalized, competitorId: compId })
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data || !data.ok) {
        const errMsg = (data && data.error) ? data.error : 'Web sayfası sorgulanırken bağlantı hatası oluştu.';
        if (resultEl) {
          resultEl.style.display = 'block';
          resultEl.innerHTML = `<div style="padding:10px; font-size:12.5px; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:6px;">⚠️ <strong>Sorgulama Tamamlanamadı:</strong> ${this.escapeHtml(errMsg)}</div>`;
        } else {
          alert(errMsg);
        }
        return;
      }

      const p = data.profile || {};
      if (fillNewCompForm) {
        const nameEl = document.getElementById('newCompName');
        const shortEl = document.getElementById('newCompShort');
        const cityEl = document.getElementById('newCompCity');
        const srcEl = document.getElementById('newCompSource');
        if (nameEl && !nameEl.value.trim() && p.detectedCompanyName) nameEl.value = p.detectedCompanyName;
        if (shortEl && !shortEl.value.trim() && p.detectedCompanyName) shortEl.value = p.detectedCompanyName;
        if (cityEl && p.detectedCity) cityEl.value = p.detectedCity;
        if (srcEl && !srcEl.value.trim()) srcEl.value = `Firma Web Sitesi (${p.domain || normalized})`;
      }

      if (compId && data.updatedCompetitorId) {
        await this.reloadDatabaseFromServer();
      }

      const targetResult = document.getElementById(compId ? 'detailWebsiteInspectResult' : 'globalWebsiteInspectResult');
      if (targetResult) {
        const kwHtml = (p.sectorKeywords || []).length > 0
          ? p.sectorKeywords.map(k => `<span class="badge badge-blue" style="font-size:10.5px;">${this.escapeHtml(k)}</span>`).join(' ')
          : '<span style="color:var(--text-muted); font-size:11.5px;">Belirgin su/altyapı etiketi saptanmadı</span>';
        const projHtml = (p.projectMentions || []).length > 0
          ? `<ul style="margin:6px 0 0 18px; font-size:12px;">${p.projectMentions.map(pm => `<li>${this.escapeHtml(pm)}</li>`).join('')}</ul>`
          : '<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Web sitesi metninde doğrudan proje başlığı eşleşmedi.</div>';

        const matchedLocal = (this.db?.competitors || []).find(c =>
          this.getCompetitorWebsites(c).some(w => this.extractDomainLabel(w.url) === this.extractDomainLabel(p.url))
        );

        targetResult.style.display = 'block';
        targetResult.innerHTML = `
          <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:6px; padding:12px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="color:#14532d; font-size:14px;">✅ ${this.escapeHtml(p.detectedCompanyName || p.title || p.domain)}</strong>
                <div style="font-size:12px; color:#166534; margin-top:2px;">
                  Sayfa Başlığı: ${this.escapeHtml(p.title || '-')} • İl: <strong>${this.escapeHtml(p.detectedCity || 'Belirtilmedi')}</strong> • Taranan Alt Sayfa: ${p.subpagesScanned || 0}
                </div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <a href="${this.escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" onclick="return App.openExternalUrl(this.href);" class="btn btn-secondary btn-sm" style="font-size:11px; text-decoration:none;">Chrome'da Aç</a>
                ${matchedLocal ? `<button class="btn btn-primary btn-sm" style="font-size:11px;" onclick="App.selectCompetitor('${matchedLocal.id}')">Kayıtlı Rakibi Aç (${this.escapeHtml(matchedLocal.shortName)})</button>` : `<button class="btn btn-emerald btn-sm" style="font-size:11px;" onclick="App.prefillCompetitorFromInspect('${this.escapeHtml(p.url)}', '${this.escapeHtml(p.detectedCompanyName || '')}', '${this.escapeHtml(p.detectedCity || '')}')">+ Yeni Rakip Formuna Aktar</button>`}
              </div>
            </div>
            <div style="font-size:12px; margin-top:8px; color:var(--text-primary);">
              <strong>İletişim:</strong> ${(p.phones || []).join(', ') || 'Telefon bulunamadı'} | <strong>E-posta:</strong> ${(p.emails || []).join(', ') || 'E-posta bulunamadı'}
            </div>
            <div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:4px; align-items:center;">
              <strong style="font-size:11.5px;">Su/İnşaat Alanları:</strong> ${kwHtml}
            </div>
            <div style="margin-top:6px;">
              <strong style="font-size:11.5px;">Web Sitesinde Tespit Edilen Proje / Referans İzleri:</strong>
              ${projHtml}
            </div>
          </div>
        `;
      }
    } catch (err) {
      if (resultEl) {
        resultEl.style.display = 'block';
        resultEl.innerHTML = `<div style="padding:10px; font-size:12.5px; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:6px;">⚠️ Sunucuya ulaşılamadı: ${this.escapeHtml(err?.message || 'Bilinmeyen hata')}</div>`;
      }
    }
  },

  prefillCompetitorFromInspect(url, firmName, city) {
    const box = document.getElementById('newCompetitorBox');
    if (box && box.style.display === 'none') this.toggleNewCompetitorBox();
    const nEl = document.getElementById('newCompName');
    const sEl = document.getElementById('newCompShort');
    const cEl = document.getElementById('newCompCity');
    const wEl = document.getElementById('newCompWebsite');
    const srcEl = document.getElementById('newCompSource');
    if (nEl && firmName) nEl.value = firmName;
    if (sEl && firmName) sEl.value = firmName;
    if (cEl && city) cEl.value = city;
    if (wEl && url) wEl.value = url;
    if (srcEl && !srcEl.value.trim()) srcEl.value = `Firma Kurumsal Web Sitesi (${this.extractDomainLabel(url)})`;
    box?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },

  selectCompetitor(compId) {
    this.selectedCompetitorId = compId;
    this.renderCompetitorsTab();
  },

  renderSelectedCompetitorDetail() {
    const container = document.getElementById('competitorDetailContent');
    if (!container || !this.db) return;

    const comp = this.db.competitors.find(c => c.id === this.selectedCompetitorId);
    if (!comp) return;

    const tenders = this.getActiveVerifiedTenders();
    const prof = CompetitorPredictionEngine.analyzeCompetitor(comp, tenders);

    const signalOptionsHtml = SIGNAL_TYPES.map(st =>
      `<option value="${st.code}">${st.label} (varsayılan etki: ${this.formatSignedPct(st.discountShift)} indirim)</option>`
    ).join('');

    const officialSourceOptionsHtml = (typeof OFFICIAL_SOURCE_TYPES !== 'undefined')
      ? OFFICIAL_SOURCE_TYPES.map(s => `<option value="${s.code}">${s.label}</option>`).join('')
      : `<option value="KIK_KARAR">Kamu İhale Kurulu (KİK) Resmi Uyuşmazlık Kararı (kik.gov.tr)</option>`;

    const signalsListHtml = (comp.signals || []).length === 0
      ? `<div style="color:var(--text-muted); font-size:12.5px; padding:8px 0;">Bu firma için kayıtlı durum bilgisi yok.</div>`
      : (comp.signals || []).map(s => {
          const meta = SIGNAL_TYPES.find(x => x.code === s.type);
          const shift = s.customDiscountShift ?? (meta ? meta.discountShift : 0);
          return `
            <div style="padding:10px 12px; border-radius:6px; background:#f8fafc; border:1px solid var(--border-color); margin-bottom:8px;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                <div>
                  <span class="badge ${shift >= 0 ? 'badge-rose' : 'badge-amber'}">
                    ${meta ? meta.label : s.type} ${s.verified === false ? '(hesaba katılmaz)' : `(varsayılan etki: ${this.formatSignedPct(shift)} indirim)`}
                  </span>
                  <div style="font-size:13px; color:var(--text-primary); margin-top:5px;">${this.escapeHtml(s.note)}</div>
                  <div style="font-size:11.5px; color:#1e40af; margin-top:3px;">
                    Kaynak: <strong>${this.escapeHtml(s.source)}</strong> • Bölge: <strong>${this.getRegionName(s.regionId)}</strong> • Tarih: ${s.date}
                  </div>
                </div>
                <button class="btn btn-danger btn-sm" onclick="App.deleteCompetitorSignal('${comp.id}', '${s.id}')">Kaldır</button>
              </div>
            </div>
          `;
        }).join('');

    const regionalBreakdownHtml = (prof.regionalBreakdown || []).length === 0
      ? `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Kayıtlı bölge faaliyeti bulunmamaktadır.</td></tr>`
      : (prof.regionalBreakdown || []).map(rb => `
          <tr>
            <td>
              <strong style="color:var(--corp-navy);">${rb.regionName}</strong>
            </td>
            <td>
              <span class="badge ${rb.winCount > 0 ? 'badge-verified' : 'badge-blue'}">${rb.dominanceStatus}</span>
            </td>
            <td><strong>${rb.tenderCount}</strong> İhale (<strong>${rb.winCount}</strong> Kazanılan)</td>
            <td>
              <strong style="color:#b45309;">${this.formatDiscountText(rb.avgDiscountPct)}</strong>
              <div style="font-size:11px; color:var(--text-muted);">SD Farkı: ${this.formatSignedPct(rb.avgRelToSdPct)}</div>
            </td>
            <td>
              <span style="font-weight:700;">${rb.wonVolumeTL > 0 ? this.formatTL(rb.wonVolumeTL) : (rb.totalBidVolumeTL > 0 ? this.formatTL(rb.totalBidVolumeTL) : '-')}</span>
              <div style="margin-top:3px;">
                <button class="btn btn-secondary btn-sm" style="padding:2px 7px; font-size:11px;" onclick="App.openRegionFromCompetitor('${rb.regionId}')">Bölge Analizine Git</button>
              </div>
            </td>
          </tr>
        `).join('');

    const branchBreakdownHtml = (prof.branchBreakdown || []).length === 0
      ? `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Kayıtlı DSİ şube faaliyeti bulunmamaktadır.</td></tr>`
      : (prof.branchBreakdown || []).map(bb => `
          <tr>
            <td>
              <strong style="color:var(--corp-navy);">${bb.subeName}</strong>
              <div style="font-size:11px; color:var(--text-muted);">${bb.regionId} • Merkez: ${bb.city}</div>
            </td>
            <td><span class="badge ${bb.winCount > 0 ? 'badge-verified' : 'badge-blue'}">${bb.branchStatus}</span></td>
            <td><strong>${bb.tenderCount}</strong> İhale (<strong>${bb.winCount}</strong> Kazanılan)</td>
            <td><strong style="color:#b45309;">${this.formatDiscountText(bb.avgDiscountPct)}</strong></td>
            <td>
              <button class="btn btn-secondary btn-sm" style="padding:2px 7px; font-size:11px;" onclick="App.openRegionFromCompetitor('${bb.regionId}', '${bb.subeId}')">Şubeyi İncele</button>
            </td>
          </tr>
        `).join('');

    const historyHtml = prof.history.length === 0
      ? `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Bu firmanın kayıtlı ihale teklifi bulunmamaktadır.</td></tr>`
      : prof.history.map(h => `
          <tr>
            <td>
              <strong style="color:#1d4ed8;">İKN: ${this.escapeHtml(h.ikn)}</strong>
              <div style="font-size:11.5px; color:var(--text-muted);">${this.formatDate(h.date)}</div>
            </td>
            <td>
              <div style="font-weight:600;">${this.escapeHtml(h.title)}</div>
              <div style="font-size:11px; color:#1e40af; font-weight:600;">${this.getRegionName(h.regionId)}${h.subeName ? ` • ${h.subeName}` : ''}</div>
            </td>
            <td style="font-weight:600;">${this.formatTL(h.bidAmount)}</td>
            <td><strong style="color:#b45309;">${this.formatDiscountText(h.discountPct)}</strong></td>
            <td>
              <span class="badge ${h.isWinner ? 'badge-verified' : (h.belowSD ? 'badge-rose' : 'badge-blue')}">
                ${h.isWinner ? 'İhaleyi kazandı' : (h.relToSdPct === null ? 'Katıldı' : (h.belowSD ? 'Sınır değerin altında' : `Sınır değerin %${this.formatNumber(h.relToSdPct)} üzerinde`))}
              </span>
            </td>
          </tr>
        `).join('');

    const dsiLinkClean = this.normalizeWebsiteUrl(comp.dsiSourceUrl);
    const webSourceClean = this.normalizeWebsiteUrl(comp.webSearchSource);
    const wp = comp.websiteProfile;
    const savedProfileHtml = wp ? `
      <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:6px; padding:10px 12px; margin-bottom:10px; font-size:12px;">
        <strong>🌐 Kayıtlı Web Profili (${this.escapeHtml(wp.domain || '')} — ${this.escapeHtml(wp.inspectedAt || '')}):</strong>
        ${wp.detectedCompanyName ? `<div>Ünvan: <strong>${this.escapeHtml(wp.detectedCompanyName)}</strong>${wp.detectedCity ? ` (${this.escapeHtml(wp.detectedCity)})` : ''}</div>` : ''}
        <div>İletişim: ${(wp.phones || []).join(', ') || '-'} | E-posta: ${(wp.emails || []).join(', ') || '-'}</div>
        ${(wp.sectorKeywords || []).length ? `<div style="margin-top:4px;">Alanlar: ${wp.sectorKeywords.map(k => `<span class="badge badge-blue" style="font-size:10px; margin-right:3px;">${this.escapeHtml(k)}</span>`).join('')}</div>` : ''}
      </div>
    ` : '';

    container.innerHTML = `
      <div class="card-header" style="flex-wrap:wrap; gap:10px;">
        <div>
          <div class="card-title">${this.escapeHtml(comp.name)}</div>
          <div style="font-size:12px; color:#1e40af; font-weight:600; margin-top:2px;">
            Kaynak: ${this.escapeHtml(comp.verificationSource || 'Belirtilmedi')}
          </div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
            Merkez: ${this.escapeHtml(comp.hqCity || 'Bilinmiyor')} • Vergi no: ${this.escapeHtml(comp.taxId || 'Bilinmiyor')} • Teklif eğilimi: <strong style="color:#1d4ed8;">${this.escapeHtml(prof.archetype)}</strong>
          </div>
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:6px;">
            ${this.renderWebsiteButtonsHtml(comp, false) || '<span style="font-size:11.5px; color:var(--text-muted);">Kayıtlı kurumsal web sayfası henüz eklenmedi</span>'}
            ${dsiLinkClean ? `<a href="${this.escapeHtml(dsiLinkClean)}" target="_blank" rel="noopener noreferrer" onclick="return App.openExternalUrl(this.href);" class="btn btn-secondary btn-sm" style="font-size:11px; padding:2px 8px; text-decoration:none; background:#ecfdf5; color:#047857; border-color:#a7f3d0;">🏛 DSİ Bölge Sayfası</a>` : ''}
            ${webSourceClean ? `<a href="${this.escapeHtml(webSourceClean)}" target="_blank" rel="noopener noreferrer" onclick="return App.openExternalUrl(this.href);" class="btn btn-secondary btn-sm" style="font-size:11px; padding:2px 8px; text-decoration:none;">🔗 Kaynak sayfa</a>` : ''}
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" onclick="App.openOfficialKikDecisionsPortal()">KİK Kurul Kararı Sorgula</button>
          <button class="btn btn-secondary btn-sm" onclick="App.openOfficialEkapPortal()">EKAP İhale Sorgula</button>
        </div>
      </div>

      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; background:#f8fafc; border:1px solid var(--border-color); padding:8px 12px; border-radius:6px; margin-bottom:10px;">
        <span style="font-size:12px; font-weight:700; color:var(--corp-navy);">🌐 Firma İnternet Sayfası:</span>
        <input type="url" id="detailCompWebsiteInput" value="${this.escapeHtml(comp.website || '')}" placeholder="https://www.firmaadi.com.tr" style="flex:1 1 220px; min-width:170px; padding:5px 9px; font-size:12px;">
        <button class="btn btn-secondary btn-sm" onclick="App.updateCompetitorWebsite('${comp.id}')">Web Sitesini Kaydet</button>
        <button class="btn btn-primary btn-sm" onclick="App.inspectCompetitorWebsite('detailCompWebsiteInput', '${comp.id}')">🔍 Sitesinden Bilgileri Sorgula</button>
      </div>
      <div id="detailWebsiteInspectResult" style="display:none; margin-bottom:10px;"></div>
      ${savedProfileHtml}

      ${comp.notes ? `<div style="background:#f0fdf4; border:1px solid #86efac; color:#14532d; padding:10px 12px; border-radius:6px; font-size:12.5px; margin-bottom:14px;"><strong>Not (ikincil kaynak):</strong> ${this.escapeHtml(comp.notes)}</div>` : ''}

      <div class="form-row-3" style="margin-bottom:14px;">
        <div style="background:#f8fafc; padding:12px; border-radius:6px; border:1px solid var(--border-color);">
          <div style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">Geçmiş ortalama indirimi</div>
          <div style="font-size:19px; font-weight:800; color:var(--corp-navy); margin-top:2px;">${this.formatDiscountText(prof.historicalMeanDiscountPct)}</div>
          <div style="font-size:11.5px; color:var(--text-muted);">${prof.pricedTenderCount} ihaleden${prof.historicalStdDiscountPct === null ? '' : `, standart sapma ${this.formatNumber(prof.historicalStdDiscountPct)} puan`}</div>
        </div>
        <div style="background:#f8fafc; padding:12px; border-radius:6px; border:1px solid var(--border-color);">
          <div style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">Sınır değere göre farkı</div>
          <div style="font-size:19px; font-weight:800; color:#15803d; margin-top:2px;">${this.formatSignedPct(prof.relToSdMeanPct)}</div>
          <div style="font-size:11.5px; color:var(--text-muted);">Sınır değeri bilinen ${prof.sdTenderCount} ihaleden</div>
        </div>
        <div style="background:#eff6ff; padding:12px; border-radius:6px; border:1px solid #93c5fd;">
          <div style="font-size:11.5px; color:#1e40af; font-weight:700;">Sonraki ihale için beklenen indirim</div>
          <div style="font-size:19px; font-weight:800; color:#1d4ed8; margin-top:2px;">${prof.isSufficient ? this.formatDiscountText(prof.expectedDiscountPct) : 'Veri yetersiz'}</div>
          <div style="font-size:11.5px; color:var(--text-secondary);">${prof.isSufficient
            ? `Durum bilgisi etkisi: ${this.formatSignedPct(prof.signalDiscountShift)}`
            : `En az ${MIN_RECORDS_FOR_ESTIMATE} teklif kaydı gerekir`}</div>
        </div>
      </div>

      <div style="margin-bottom:16px;">
        <div style="font-size:13.5px; font-weight:700; margin-bottom:8px; color:var(--corp-navy);">
          Firmanın İş Yaptığı DSİ Bölge Müdürlükleri ve Bölgesel Teklif Analizi
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>DSİ Bölge Müdürlüğü</th>
                <th>Bölgedeki Konumu</th>
                <th>İhale / Kazanma</th>
                <th>Bölge Ort. İndirimi</th>
                <th>Sözleşme / Teklif Hacmi</th>
              </tr>
            </thead>
            <tbody>${regionalBreakdownHtml}</tbody>
          </table>
        </div>
      </div>

      <div style="margin-bottom:16px;">
        <div style="font-size:13.5px; font-weight:700; margin-bottom:8px; color:var(--corp-navy);">
          Firmanın İş Yaptığı DSİ Şube Müdürlükleri Kırılımı
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>DSİ Şube Müdürlüğü</th>
                <th>Şubedeki Konumu</th>
                <th>İhale / Kazanma</th>
                <th>Şube Ort. İndirimi</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>${branchBreakdownHtml}</tbody>
          </table>
        </div>
      </div>

      <div style="margin-top:16px; margin-bottom:16px;">
        <div style="font-size:13.5px; font-weight:700; margin-bottom:8px; color:var(--corp-navy);">
          Firmanın durum bilgileri
        </div>
        ${signalsListHtml}

        <div style="background:#f8fafc; padding:14px; border-radius:6px; border:1px solid var(--border-color); margin-top:10px;">
          <div style="font-size:12.5px; font-weight:700; color:var(--corp-navy); margin-bottom:8px;">+ Yeni durum bilgisi ekle</div>
          <div class="form-row-2">
            <div class="form-group">
              <label>Durum Türü</label>
              <select id="newSigType">${signalOptionsHtml}</select>
            </div>
            <div class="form-group">
              <label>Kaynak türü *</label>
              <select id="newSigSourceType">${officialSourceOptionsHtml}</select>
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label>Belge / İKN / KİK karar no *</label>
              <input type="text" id="newSigSource" placeholder="Örn: KİK Karar No: 2024/UY.II-553 veya İKN: 2023/1241906">
            </div>
            <div class="form-group">
              <label>Açıklama *</label>
              <input type="text" id="newSigNote" placeholder="Örn: İKN 2023/1241906 ihalesinde sözleşme imzalandı">
            </div>
          </div>
          <p style="font-size:11.5px; color:var(--text-muted); margin-bottom:8px;">Etki puanları varsayımdır, geçmiş verilerden hesaplanmadı. 12 aydan eski bilgiler hesaba katılmaz.</p>
          <button class="btn btn-primary btn-sm" onclick="App.addCompetitorSignal('${comp.id}')">
            Durum Bilgisini Kaydet
          </button>
        </div>
      </div>

      <div>
        <div style="font-size:13.5px; font-weight:700; margin-bottom:8px; color:var(--corp-navy);">Firmanın kayıtlı DSİ ihaleleri</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>İKN ve Tarih</th>
                <th>DSİ İhale Adı ve Bölgesi</th>
                <th>Teklif Tutarı</th>
                <th>İndirim (%)</th>
                <th>Sonuç</th>
              </tr>
            </thead>
            <tbody>${historyHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  },

  openRegionFromCompetitor(regionId, subeId) {
    this.selectedRegionalAnalysisId = regionId;
    this.selectedRegionalBranchFilter = subeId || 'ALL';
    const btn = document.querySelector('[data-tab="tab-regional"]');
    this.switchTab('tab-regional', btn);
    this.renderRegionalAnalysisTab();
  },

  // =========================================================================
  // 5.B. BÖLÜM 4: DSİ BÖLGE VE ŞUBE MÜDÜRLÜKLERİNE GÖRE RAKİP ANALİZİ
  // =========================================================================
  selectRegionalAnalysisRegion(regionId) {
    if (!regionId) return;
    this.selectedRegionalAnalysisId = regionId;
    this.selectedRegionalBranchFilter = 'ALL';
    this.renderRegionalAnalysisTab();
  },

  selectRegionalBranchFilter(subeId) {
    this.selectedRegionalBranchFilter = (this.selectedRegionalBranchFilter === subeId || !subeId) ? 'ALL' : subeId;
    this.renderRegionalAnalysisTab();
  },

  openSimulatorForSelectedRegion(regionIdOverride, subeIdOverride) {
    const regId = regionIdOverride || this.selectedRegionalAnalysisId || 'DSI-20';
    const simRegSel = document.getElementById('simRegion');
    if (simRegSel) {
      simRegSel.value = regId;
      this.populateSimBranches();
    }
    const simBranchSel = document.getElementById('simBranch');
    if (simBranchSel && subeIdOverride && subeIdOverride !== 'ALL') {
      simBranchSel.value = subeIdOverride;
    }
    const simTitle = document.getElementById('simTitle');
    if (simTitle) {
      const bName = (subeIdOverride && subeIdOverride !== 'ALL') ? this.getBranchName(subeIdOverride) : this.getRegionName(regId);
      simTitle.value = `${bName} Yeni Yapım İhalesi`;
    }
    const btn = document.querySelector('[data-tab="tab-simulator"]');
    this.switchTab('tab-simulator', btn);
    this.runMonteCarloSimulation();
  },

  renderRegionalAnalysisTab() {
    if (!this.db || typeof RegionalAnalysisEngine === 'undefined') return;

    const tenders = this.getActiveVerifiedTenders();
    const regSummary = RegionalAnalysisEngine.analyzeAllRegions(this.db.competitors, tenders);

    // 1. Üst KPI Kartlarını Güncelle
    const elActiveCount = document.getElementById('regKpiActiveCount');
    if (elActiveCount) {
      elActiveCount.textContent = `${regSummary.activeRegionCount} Bölge / ${regSummary.activeBranchCount || 0} Şube`;
    }
    const elActiveSub = document.getElementById('regKpiActiveSub');
    if (elActiveSub) {
      elActiveSub.textContent = `${tenders.length} ihale, ${this.db.competitors.length} firma`;
    }

    for (const [id, reg] of [['regKpiHighDisc', regSummary.highestDiscountRegion], ['regKpiLowDisc', regSummary.lowestDiscountRegion]]) {
      const el = document.getElementById(id);
      const sub = document.getElementById(id + 'Sub');
      if (!el || !sub) continue;
      el.textContent = reg ? `${reg.regionId}: ${this.formatDiscountText(reg.avgWinnerDiscountPct)}` : 'Veri yetersiz';
      sub.textContent = reg ? `${reg.regionName}, kazananı bilinen ${reg.winnerSampleCount} ihale` : '';
    }

    const elMultiComp = document.getElementById('regKpiMultiComp');
    const elMultiCompSub = document.getElementById('regKpiMultiCompSub');
    if (elMultiComp) {
      elMultiComp.textContent = `${regSummary.multiRegionCompetitorCount} Firma`;
      if (elMultiCompSub) {
        const names = regSummary.multiRegionCompetitors.map(c => c.shortName).join(', ');
        elMultiCompSub.textContent = names || 'Birden fazla DSİ bölgesinde iş yapan firmalar';
      }
    }

    // 2. Seçili Bölgeyi Belirle
    if (!this.selectedRegionalAnalysisId && regSummary.activeRegions.length > 0) {
      this.selectedRegionalAnalysisId = regSummary.activeRegions[0].regionId;
    }

    const regSelect = document.getElementById('regionalTabSelect');
    if (regSelect) {
      regSelect.value = this.selectedRegionalAnalysisId;
    }

    // 3. Hızlı Bölge Butonlarını Oluştur (Aktif bölgeler öncelikli)
    const quickBtnsContainer = document.getElementById('regionalQuickButtons');
    if (quickBtnsContainer) {
      quickBtnsContainer.innerHTML = regSummary.activeRegions.map(r => {
        const isSel = r.regionId === this.selectedRegionalAnalysisId;
        return `
          <button class="btn ${isSel ? 'btn-primary' : 'btn-secondary'} btn-sm"
            onclick="App.selectRegionalAnalysisRegion('${r.regionId}')">
            ${r.regionName} (${r.competitorCount} Rakip • ${r.tenderCount} İhale)
          </button>
        `;
      }).join('');
    }

    // 4. Seçili Bölge Detay Raporunu Oluştur
    const selectedReg = regSummary.allRegions.find(r => r.regionId === this.selectedRegionalAnalysisId)
      || regSummary.activeRegions[0]
      || regSummary.allRegions[0];

    if (selectedReg) {
      const adviceBox = document.getElementById('regionalStrategicAdviceBox');
      if (adviceBox) {
        adviceBox.innerHTML = `
          <div style="font-size:15px; font-weight:800; color:var(--corp-navy); margin-bottom:6px;">${selectedReg.regionName}</div>
          <div style="font-size:13px; color:var(--text-primary); line-height:1.65;">${this.escapeHtml(selectedReg.summaryText)}</div>
          <div style="font-size:13px; margin-top:6px;">Görülen sınır değer indirimi aralığı: <strong>${this.formatBand(selectedReg.observedSdBand)}</strong></div>
        `;
      }

      const branchReports = selectedReg.branchReports || [];
      const activeBranchFilter = (this.selectedRegionalBranchFilter && this.selectedRegionalBranchFilter !== 'ALL' &&
        branchReports.some(br => br.subeId === this.selectedRegionalBranchFilter))
        ? this.selectedRegionalBranchFilter
        : 'ALL';

      const branchTitle = document.getElementById('regionalBranchTableTitle');
      if (branchTitle) {
        const activeBranchesCnt = branchReports.filter(b => b.isActive).length;
        branchTitle.textContent = `${selectedReg.regionName} Bağlı DSİ Şube Müdürlükleri (${branchReports.length} Şube • ${activeBranchesCnt} şubede kayıt var)`;
      }

      const branchFilterBadge = document.getElementById('regionalBranchFilterBadge');
      if (branchFilterBadge) {
        branchFilterBadge.innerHTML = activeBranchFilter !== 'ALL'
          ? `<span class="badge badge-verified">Seçili Şube: ${this.getBranchName(activeBranchFilter)}</span>
             <button class="btn btn-secondary btn-sm" onclick="App.selectRegionalBranchFilter('ALL')">Tüm Şubeleri Göster</button>`
          : `<span style="font-size:11.5px; color:var(--text-muted);">Şubeye tıklayarak aşağıdaki rakip ve ihale listesini şube bazında süzebilirsiniz</span>`;
      }

      const branchTbody = document.getElementById('regionalBranchesTableBody');
      if (branchTbody) {
        if (branchReports.length === 0) {
          branchTbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:12px;">Bu bölge için tanımlı şube müdürlüğü bulunmamaktadır.</td></tr>`;
        } else {
          const sortedBranches = [...branchReports].sort((a, b) => (b.tenderCount - a.tenderCount) || (b.competitorCount - a.competitorCount));
          branchTbody.innerHTML = sortedBranches.map(br => {
            const isSelBr = br.subeId === activeBranchFilter;
            const compPills = br.competitors.length > 0
              ? br.competitors.slice(0, 4).map(c =>
                  `<span class="badge ${c.winCount > 0 ? 'badge-verified' : 'badge-blue'}" style="margin:1px; font-size:10.5px;">${c.shortName}</span>`
                ).join(' ') + (br.competitors.length > 4 ? ` <span style="font-size:11px; color:var(--text-muted);">+${br.competitors.length - 4}</span>` : '')
              : `<span style="font-size:11.5px; color:var(--text-muted);">Kayıt yok</span>`;

            return `
              <tr style="${isSelBr ? 'background:#dbeafe;' : ''}">
                <td>
                  <strong style="color:var(--corp-navy);">${br.subeName}</strong>
                  <div style="font-size:11px; color:var(--text-muted);">Şube Kodu: ${br.subeCode}</div>
                </td>
                <td>${br.city}</td>
                <td><strong>${br.tenderCount}</strong> ihale</td>
                <td style="max-width:260px;">${compPills}</td>
                <td>
                  ${br.avgSdDiscountPct === null ? '<span style="color:var(--text-muted);">Bilinmiyor</span>' : `<strong style="color:#b45309;">%${this.formatNumber(br.avgSdDiscountPct)}</strong> (${br.sdSampleCount} ihale)`}
                </td>
                <td>
                  ${br.avgWinnerDiscountPct === null ? '<span style="color:var(--text-muted);">Bilinmiyor</span>' : `<strong style="color:#15803d;">${this.formatDiscountText(br.avgWinnerDiscountPct)}</strong> (${br.winnerSampleCount} ihale)`}
                </td>
                <td>
                  <div style="display:flex; gap:5px;">
                    <button class="btn ${isSelBr ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="App.selectRegionalBranchFilter('${br.subeId}')">
                      ${isSelBr ? 'Filtre Aktif' : 'Şubeyi Süz'}
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="App.openSimulatorForSelectedRegion('${selectedReg.regionId}', '${br.subeId}')">Teklif Hesapla</button>
                  </div>
                </td>
              </tr>
            `;
          }).join('');
        }
      }

      const activeBranchReport = activeBranchFilter !== 'ALL'
        ? branchReports.find(br => br.subeId === activeBranchFilter)
        : null;

      const filteredRegComps = activeBranchReport
        ? selectedReg.competitors.filter(c => activeBranchReport.competitors.some(bc => bc.competitorId === c.competitorId))
        : selectedReg.competitors;

      const filteredRegTenders = activeBranchFilter !== 'ALL'
        ? selectedReg.tenders.filter(t => t.subeId === activeBranchFilter)
        : selectedReg.tenders;

      const compTitle = document.getElementById('regionalCompTableTitle');
      if (compTitle) {
        const unitLabel = activeBranchReport ? activeBranchReport.subeName : selectedReg.regionName;
        compTitle.textContent = `${unitLabel} Alanında İş Yapan Rakip Firmalar (${filteredRegComps.length} Firma)`;
      }

      const compTbody = document.getElementById('regionalCompetitorsTableBody');
      if (compTbody) {
        if (filteredRegComps.length === 0) {
          compTbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:16px;">Seçilen birim için henüz kayıtlı rakip firma bulunmamaktadır.</td></tr>`;
        } else {
          compTbody.innerHTML = filteredRegComps.map(c => `
            <tr>
              <td>
                <div style="font-weight:700; color:var(--corp-navy);">${c.competitorName}</div>
                <div style="font-size:11.5px; color:var(--text-muted);">Merkez: ${c.hqCity || 'Bilinmiyor'} • İş Grupları: ${(c.workGroups || []).join(', ')}</div>
              </td>
              <td>
                <span class="badge ${c.regionWinCount > 0 ? 'badge-verified' : 'badge-blue'}">${c.dominanceStatus}</span>
              </td>
              <td>
                <strong>${c.regionTenderCount}</strong> İhale<br>
                <span style="color:#15803d; font-weight:700;">${c.regionWinCount} Kazanılan Sözleşme</span>
              </td>
              <td>
                <div style="font-weight:800; color:#b45309; font-size:14px;">${this.formatDiscountText(c.regionAvgDiscountPct)}</div>
                <div style="font-size:11px; color:var(--text-muted);">SD Farkı: ${this.formatSignedPct(c.regionAvgRelToSdPct)}</div>
              </td>
              <td style="font-weight:700;">
                ${c.regionWonVolumeTL > 0 ? this.formatTL(c.regionWonVolumeTL) : (c.regionTotalBidVolumeTL > 0 ? this.formatTL(c.regionTotalBidVolumeTL) : '-')}
              </td>
              <td>
                <button class="btn btn-secondary btn-sm" onclick="App.openCompetitorDetailFromDashboard('${c.competitorId}')">
                  Firma Detayı
                </button>
              </td>
            </tr>
          `).join('');
        }
      }

      const tenderTitle = document.getElementById('regionalTenderTableTitle');
      if (tenderTitle) {
        const unitLabel = activeBranchReport ? activeBranchReport.subeName : selectedReg.regionName;
        tenderTitle.textContent = `${unitLabel} ihale kayıtları (${filteredRegTenders.length})`;
      }

      const tenderTbody = document.getElementById('regionalTendersTableBody');
      if (tenderTbody) {
        if (filteredRegTenders.length === 0) {
          tenderTbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:16px;">Seçilen birim için kayıtlı ihale bulunmamaktadır.</td></tr>`;
        } else {
          tenderTbody.innerHTML = filteredRegTenders.map(t => {
            return `
              <tr>
                <td>
                  <strong style="color:#1d4ed8;">İKN: ${this.escapeHtml(t.ikn)}</strong>
                  <div style="font-size:11px; color:var(--text-muted);">${this.formatDate(t.date)}</div>
                  ${this.sourceBadge(t)}
                  ${t.kikDecisionNo ? `<div style="font-size:10.5px; color:#15803d; font-weight:700;">KİK: ${t.kikDecisionNo}</div>` : ''}
                </td>
                <td>
                  <div style="font-weight:600;">${this.escapeHtml(t.title)}</div>
                  <div style="font-size:11px; color:var(--text-muted);">${t.subeName ? `<strong style="color:#1e40af;">${this.escapeHtml(t.subeName)}</strong> • ` : ''}İş Grubu: ${this.escapeHtml(t.workGroup || 'Bilinmiyor')}</div>
                </td>
                <td style="font-weight:600;">${this.formatTL(t.approxCost)}</td>
                <td>${this.sdCellHtml(t)}</td>
                <td>${this.winnerCellHtml(t)}</td>
              </tr>
            `;
          }).join('');
        }
      }
    }

    // 5. Tüm DSİ Bölgeleri Karşılaştırma Matrisini Doldur
    const matrixBody = document.getElementById('allRegionsMatrixBody');
    if (matrixBody) {
      matrixBody.innerHTML = regSummary.activeRegions.map(r => {
        const shown = r.competitors.slice(0, 12);
        const compBadges = shown.map(c =>
          `<span class="badge ${c.regionWinCount > 0 ? 'badge-verified' : 'badge-blue'}" style="margin:2px; cursor:pointer;" onclick="App.openCompetitorDetailFromDashboard('${c.competitorId}')" title="Ort. Teklif: ${this.formatDiscountText(c.regionAvgDiscountPct)}">${this.escapeHtml(c.shortName)} (${this.formatDiscountText(c.regionAvgDiscountPct)})</span>`
        ).join(' ') + (r.competitors.length > shown.length
          ? `<span style="font-size:11.5px; color:var(--text-muted);"> ve ${r.competitors.length - shown.length} firma daha</span>` : '');

        return `
          <tr style="${r.regionId === this.selectedRegionalAnalysisId ? 'background:#eff6ff;' : ''}">
            <td>
              <strong style="color:var(--corp-navy); font-size:13.5px;">${r.regionName}</strong>
              <div style="font-size:11.5px; color:var(--text-muted);">Merkez: ${r.city}</div>
            </td>
            <td style="max-width:340px;">
              ${compBadges || '<span style="color:var(--text-muted); font-size:12px;">Kayıtlı Rakip Yok</span>'}
            </td>
            <td>
              <strong>${r.tenderCount} ihale</strong>
              <div style="font-size:11.5px; color:var(--text-muted);">Toplam YM: ${this.formatMillionsTL(r.totalApproxCostTL)}</div>
            </td>
            <td>
              <strong style="color:#b45309; font-size:14px;">${this.formatDiscountText(r.avgSdDiscountPct)}</strong>
              <div style="font-size:11.5px; color:var(--text-muted);">${r.sdSampleCount} ihale</div>
            </td>
            <td>
              <strong style="color:#1d4ed8; font-size:14px;">${this.formatDiscountText(r.avgWinnerDiscountPct)}</strong>
              <div style="font-size:11.5px; color:var(--text-muted);">${r.winnerSampleCount} ihale</div>
            </td>
            <td style="font-weight:700;">${this.formatBand(r.observedSdBand)}</td>
            <td>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-primary btn-sm" onclick="App.selectRegionalAnalysisRegion('${r.regionId}')">Bölgeyi İncele</button>
                <button class="btn btn-secondary btn-sm" onclick="App.openSimulatorForSelectedRegion('${r.regionId}')">Teklif Hesapla</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }
  },

  addCompetitorSignal(compId) {
    const comp = this.db.competitors.find(c => c.id === compId);
    if (!comp) return;

    const type = document.getElementById('newSigType').value;
    const sourceTypeCode = document.getElementById('newSigSourceType')?.value || 'IKINCIL_KAYNAK';
    const sourceRef = document.getElementById('newSigSource').value.trim();
    const note = document.getElementById('newSigNote').value.trim();

    if (!sourceRef || !note) {
      alert('Lütfen kaynağı (belge, İKN veya KİK karar numarası) ve açıklamayı yazınız.');
      return;
    }

    const srcObj = (typeof OFFICIAL_SOURCE_TYPES !== 'undefined')
      ? OFFICIAL_SOURCE_TYPES.find(s => s.code === sourceTypeCode)
      : null;
    const fullSource = `${srcObj ? srcObj.label : 'Kaynak'} (${sourceRef})`;

    const meta = SIGNAL_TYPES.find(s => s.code === type);
    comp.signals = comp.signals || [];
    comp.signals.push({
      id: 'SIG-' + String(Date.now()).slice(-6),
      type,
      regionId: (comp.primaryRegions && comp.primaryRegions[0]) || null,
      date: new Date().toISOString().slice(0, 10),
      officialSourceType: sourceTypeCode,
      source: fullSource,
      verified: true,
      note,
      customDiscountShift: meta ? meta.discountShift : 0
    });

    this.saveDatabase();
    this.refreshAllViews();
  },

  deleteCompetitorSignal(compId, sigId) {
    const comp = this.db.competitors.find(c => c.id === compId);
    if (!comp || !comp.signals) return;
    comp.signals = comp.signals.filter(s => s.id !== sigId);
    this.saveDatabase();
    this.refreshAllViews();
  },

  // =========================================================================
  // 6. BÖLÜM 4: İHALE TUTANAĞI VE VERİ GİRİŞ MERKEZİ
  // =========================================================================
  initManualFormDefaults() {
    const container = document.getElementById('tFormBidsContainer');
    if (!container) return;
    container.innerHTML = '';

    this.addManualBidRow();
    this.addManualBidRow();
  },

  addManualBidRow(selectedCompId = '', amountVal = '') {
    const container = document.getElementById('tFormBidsContainer');
    if (!container || !this.db) return;

    const row = document.createElement('div');
    row.className = 'manual-bid-row';
    row.style.cssText = 'display:grid; grid-template-columns: 1fr 1fr auto; gap:10px; align-items:center;';

    const compOptions = this.db.competitors.map(c =>
      `<option value="${c.id}" ${c.id === selectedCompId ? 'selected' : ''}>${this.escapeHtml(c.name)}</option>`
    ).join('');

    row.innerHTML = `
      <select class="bid-comp-select" onchange="App.previewManualTenderMath()">
        <option value="">Firma seçiniz</option>
        ${compOptions}
      </select>
      <input type="number" class="bid-amount-input" placeholder="Teklif Tutarı (TL)" value="${amountVal}" step="100000" oninput="App.previewManualTenderMath()">
      <button class="btn btn-danger btn-sm" onclick="this.parentElement.remove(); App.previewManualTenderMath();">Satırı Sil</button>
    `;

    container.appendChild(row);
    this.previewManualTenderMath();
  },

  collectManualFormBids() {
    const rows = document.querySelectorAll('#tFormBidsContainer .manual-bid-row');
    const bids = [];
    rows.forEach(r => {
      const compId = r.querySelector('.bid-comp-select')?.value;
      const amount = Number(r.querySelector('.bid-amount-input')?.value || 0);
      if (compId && amount > 0) {
        bids.push({ competitorId: compId, amount, isValid: true });
      }
    });
    return bids;
  },

  previewManualTenderMath() {
    const sdInput = document.getElementById('tFormCalculatedSD');
    const auditBox = document.getElementById('tFormMathAuditBox');
    const winnerSelect = document.getElementById('tFormWinner');
    if (!sdInput || !auditBox || !winnerSelect) return;

    const ym = knownAmount(document.getElementById('tFormYM').value);
    const nCoeff = Number(document.getElementById('tFormN').value || 1.00);
    const bids = this.collectManualFormBids();

    const previousWinner = winnerSelect.value;
    winnerSelect.innerHTML = '<option value="">Bilinmiyor</option>' + bids.map(b =>
      `<option value="${b.competitorId}">${this.escapeHtml(this.getCompetitorName(b.competitorId))}</option>`).join('');
    winnerSelect.value = bids.some(b => b.competitorId === previousWinner) ? previousWinner : '';

    if (!document.getElementById('tFormListComplete').checked) {
      sdInput.value = 'Hesaplanmadı';
      auditBox.textContent = 'Sınır değer bütün tekliflere bağlıdır. Tekliflerin tamamını girdiyseniz ilgili kutuyu işaretleyiniz; aksi halde hesaplanmaz.';
      return;
    }

    const calc = KikBoundaryEngine.calculateBoundaryValue(ym, bids.map(b => b.amount), nCoeff);
    if (!calc.valid) {
      sdInput.value = 'Hesaplanamadı';
      auditBox.textContent = calc.error;
      return;
    }

    sdInput.value = `${this.formatTL(calc.boundaryValue)} (${this.formatDiscountText(calc.boundaryDiscountPct)})`;
    const reported = knownAmount(document.getElementById('tFormReportedSD').value);
    const diff = reported ? (Math.abs(reported - calc.boundaryValue) / reported) * 100 : null;
    const diffText = diff === null ? '' : `<div style="margin-top:4px;">Açıklanan sınır değerle fark: <strong>%${this.formatNumber(diff, 3)}</strong>${
      diff > 0.01 ? '. Teklifleri, yaklaşık maliyeti ve N katsayısını kontrol ediniz.' : ' (uyumlu)'}</div>`;
    auditBox.innerHTML = `<div>C = <strong>${calc.C.toFixed(3)}</strong> | K = <strong>${calc.K.toFixed(3)}</strong> | N = <strong>${calc.nCoeff.toFixed(2)}</strong>
      | 1. ortalama: <strong>${this.formatTL(calc.mean1)}</strong> | 2. ortalama: <strong>${this.formatTL(calc.mean2)}</strong></div>${diffText}`;
  },

  saveManualTender() {
    const value = id => document.getElementById(id).value.trim();
    const ikn = value('tFormIkn');
    const title = value('tFormTitle');
    const date = value('tFormDate');
    const sourceRef = value('tFormSource');
    const sourceTypeCode = value('tFormSourceType');
    const regionId = value('tFormRegion');
    const approxCost = knownAmount(value('tFormYM'));
    const nCoeff = Number(value('tFormN')) || null;
    const listComplete = document.getElementById('tFormListComplete').checked;
    const bids = this.collectManualFormBids();

    if (!/^\d{4}\/\d{4,8}$/.test(ikn) || !title || !date || bids.length === 0) {
      alert('Lütfen İKN (YYYY/NNNNNN), ihale tarihi, ihale adı ve en az bir teklif giriniz.');
      return;
    }
    if (!sourceRef) {
      alert('Lütfen bilginin kaynağını yazınız (KİK karar no, EKAP ilanı veya haberin adı ve tarihi).');
      return;
    }
    if (this.db.tenders.some(t => t.ikn === ikn)) {
      alert(`${ikn} zaten kayıtlı. Değiştirmek için önce aşağıdaki listeden eski kaydı siliniz.`);
      return;
    }

    const reportedSd = knownAmount(value('tFormReportedSD'));
    const calc = listComplete && !reportedSd
      ? KikBoundaryEngine.calculateBoundaryValue(approxCost, bids.map(b => b.amount), nCoeff || 1.00)
      : null;
    const calculatedSd = calc?.valid ? Math.round(calc.boundaryValue * 100) / 100 : null;
    const srcObj = OFFICIAL_SOURCE_TYPES.find(s => s.code === sourceTypeCode);
    const branch = inferDsiBranch(regionId, title);

    this.db.tenders.unshift({
      id: 'T-' + ikn.replace(/[^0-9]/g, '') + '-' + String(Date.now()).slice(-3),
      ikn,
      title,
      regionId,
      subeId: branch ? branch.id : null,
      subeName: branch ? branch.name : null,
      workGroup: value('tFormWorkGroup'),
      date,
      approxCost,
      nCoeff,
      reportedBoundaryValue: reportedSd || calculatedSd,
      bidListComplete: listComplete,
      ...(calculatedSd ? { dataNote: 'Sınır değer açıklanmadı; girilen tekliflerden hesaplandı.' } : {}),
      verificationStatus: sourceTypeCode === 'IKINCIL_KAYNAK' ? 'SECONDARY_SOURCE' : 'VERIFIED_MANUAL',
      officialSourceType: sourceTypeCode,
      verificationSource: `${srcObj ? srcObj.label : 'Kaynak'} — ${sourceRef}`,
      winnerCompetitorId: value('tFormWinner') || null,
      bids
    });
    this.saveDatabase();

    ['tFormIkn', 'tFormTitle', 'tFormYM', 'tFormReportedSD', 'tFormSource'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('tFormListComplete').checked = false;
    this.initManualFormDefaults();
    this.refreshAllViews();
    alert(`${ikn} kaydedildi.`);
  },

  loadSampleEkapText() {
    document.getElementById('smartParserInput').value = `DSİ 11. Bölge Müdürlüğü (Edirne)
İhale Kayıt No: 2023/1241906
İhalenin Adı: Kırklareli-Kofçaz Kula 2 Göleti ve İletim Hattı İnşaatı
Yaklaşık Maliyet: 571.315.757,00 TL
Sınır Değer: 407.516.472 TL
1. Ilgazlar İnşaat Tic. ve San. A.Ş. & SMH Grup İnşaat İş Ortaklığı : 394.693.577 TL
2. Erkilet İnşaat San. ve Tic. A.Ş. & Baran Yapı İnşaat İş Ortaklığı : 414.319.878,75 TL`;
  },

  openOfficialEkapPortal() {
    this.openExternalUrl('https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html');
  },

  openOfficialKikDecisionsPortal() {
    this.openExternalUrl('https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararSorgu.aspx');
  },

  runSmartParser() {
    const raw = document.getElementById('smartParserInput').value.trim();
    if (!raw) {
      alert('Lütfen okunacak metni kutuya yapıştırınız.');
      return;
    }

    const parsed = EkapSmartParser.parseText(raw);
    if (parsed.ikn) document.getElementById('tFormIkn').value = parsed.ikn;
    if (parsed.title) document.getElementById('tFormTitle').value = parsed.title;
    if (parsed.regionId) document.getElementById('tFormRegion').value = parsed.regionId;
    if (parsed.workGroup) document.getElementById('tFormWorkGroup').value = parsed.workGroup;
    if (parsed.approxCost > 0) document.getElementById('tFormYM').value = parsed.approxCost;
    if (parsed.nCoeff > 0) document.getElementById('tFormN').value = parsed.nCoeff;
    document.getElementById('tFormReportedSD').value = parsed.reportedBoundaryValue || '';
    if (parsed.ikn) {
      document.getElementById('tFormSource').value = `Yapıştırılan metin (İKN: ${parsed.ikn})`;
    }

    if (parsed.bids && parsed.bids.length > 0) {
      const container = document.getElementById('tFormBidsContainer');
      container.innerHTML = '';

      parsed.bids.forEach(pb => {
        const comp = this.findOrCreateCompetitorByName(pb.competitorName, `Yapıştırılan metin (İKN: ${parsed.ikn || 'belirtilmedi'})`);
        this.addManualBidRow(comp.id, pb.amount);
      });
    }

    this.switchDataSubtab('sub-manual');
    this.previewManualTenderMath();
  },

  // Yalnızca tam ad eşleşmesini kabul eder; benzer adlı iki firmanın kayıtlarını karıştırmaz.
  // Tam unvan, kısa addan önce gelir. Çok satırlı aktarımda dizin bir kez kurulup her satırda kullanılır.
  buildCompetitorNameIndex() {
    const norm = v => String(v || '').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9çğıöşü]+/g, ' ').trim();
    const byName = new Map();
    for (const field of ['name', 'shortName']) {
      for (const c of this.db.competitors) {
        const key = norm(c[field]);
        if (key && !byName.has(key)) byName.set(key, c);
      }
    }
    return { norm, byName, ids: new Set(this.db.competitors.map(c => c.id)) };
  },

  findOrCreateCompetitorByName(rawName, source, index = this.buildCompetitorNameIndex()) {
    const key = index.norm(rawName);
    let comp = index.byName.get(key);
    if (!comp) {
      let n = Date.now() % 100000;
      while (index.ids.has('COMP-' + n)) n++;
      comp = {
        id: 'COMP-' + n,
        name: rawName.trim(),
        shortName: rawName.trim(),
        taxId: null,
        hqCity: null,
        primaryRegions: [],
        workGroups: [],
        officialSourceType: 'IKINCIL_KAYNAK',
        verificationSource: source,
        signals: []
      };
      this.db.competitors.push(comp);
      index.byName.set(key, comp);
      index.ids.add(comp.id);
    }
    return comp;
  },

  renderDatacenterTable() {
    const tbody = document.getElementById('datacenterTendersBody');
    if (!tbody || !this.db) return;

    const statusView = {
      MATCH: ['badge-verified', 'Hesapla aynı'],
      MISMATCH: ['badge-rose', 'Hesapla farklı'],
      NOT_CHECKABLE: ['badge-blue', 'Sınanamadı']
    };
    // Hesaba girmeyen (inceleme bekleyen) kayıtlar da burada görünür.
    tbody.innerHTML = this.db.tenders.map(t => {
      const audit = KikBoundaryEngine.verifyTenderMath(t);
      const [badge, label] = statusView[audit.status];
      const url = this.normalizeWebsiteUrl(t.officialSourceUrl);
      return `
        <tr>
          <td>
            <strong style="color:#1d4ed8;">${this.escapeHtml(t.ikn)}</strong>
            ${t.kikDecisionNo ? `<div style="font-size:11px; color:#15803d; font-weight:700;">${this.escapeHtml(t.kikDecisionNo)}</div>` : ''}
          </td>
          <td>${this.formatDate(t.date)}</td>
          <td>
            <div style="font-weight:600;">${this.escapeHtml(t.title)}</div>
            <div style="font-size:11.5px; color:var(--text-muted);">${this.getRegionName(t.regionId)} • ${this.bidCountText(t)}</div>
            ${this.bidListHtml(t)}
            ${this.noteHtml(t)}
          </td>
          <td>${this.escapeHtml(t.workGroup || 'Bilinmiyor')}<div style="font-size:11px; color:var(--text-muted);">N: ${t.nCoeff ? this.formatNumber(t.nCoeff) : 'bilinmiyor'}</div></td>
          <td style="font-weight:600;">${this.formatTL(t.approxCost)}</td>
          <td>${this.sdCellHtml(t)}</td>
          <td>
            <span class="badge ${badge}">${label}</span>
            <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${this.escapeHtml(audit.message)}</div>
          </td>
          <td>
            ${this.sourceBadge(t)}
            <div style="font-size:11.5px; color:#1e40af; margin:4px 0;">${this.escapeHtml(t.verificationSource || 'Kaynak belirtilmedi')}</div>
            ${url ? `<a href="${this.escapeHtml(url)}" target="_blank" rel="noopener" onclick="return App.openExternalUrl(this.href);" class="btn btn-secondary btn-sm" style="text-decoration:none;">Kaynağı Aç</a>` : ''}
            <button class="btn btn-danger btn-sm" onclick="App.deleteTender('${this.escapeHtml(t.id)}')">Kaydı Sil</button>
          </td>
        </tr>
      `;
    }).join('');
  },

  /** Bülten uzun listelerin yalnız en düşük tekliflerini yayımlıyor; toplam sayı totalBids alanındadır. */
  bidCountText(t) {
    const known = (t.allBidAmounts || t.bids || []).length;
    return t.totalBids > known ? `${t.totalBids} tekliften ${known} tanesi kayıtlı` : `${known} teklif kayıtlı`;
  },

  /** Teklifler satır açılınca yazılır; yüzlerce ihalede tabloyu ağırlaştırmaz. */
  bidListHtml(t) {
    if ((t.bids || []).length < 2 && !(t.allBidAmounts || []).length) return '';
    return `<details style="margin-top:4px; font-size:12px;" ontoggle="App.fillBidList(this, '${this.escapeHtml(t.id)}')">
              <summary style="cursor:pointer; color:#1d4ed8;">Teklifleri göster</summary><div></div></details>`;
  },

  getBidderName(bid) {
    return bid.competitorId ? this.getCompetitorName(bid.competitorId) : (bid.bidderName || 'Bilinmiyor');
  },

  fillBidList(details, tenderId) {
    const box = details.querySelector('div');
    const t = this.db?.tenders.find(x => x.id === tenderId);
    if (!details.open || !t || box.innerHTML) return;
    const ym = knownAmount(t.approxCost);
    const listed = t.bids || [];
    const rows = [...listed, ...(t.allBidAmounts || []).filter(a => !listed.some(b => b.amount === a)).map(amount => ({ amount }))]
      .sort((a, b) => (a.amount || 0) - (b.amount || 0));
    box.innerHTML = `<table class="bid-list"><thead><tr><th>Firma</th><th>Teklif</th><th>İndirim</th></tr></thead><tbody>${rows.map(b => `
      <tr><td>${this.escapeHtml(this.getBidderName(b))}${b.competitorId && b.competitorId === t.winnerCompetitorId ? ' (sözleşme)' : ''}${b.isValid === false ? ' (değerlendirme dışı)' : ''}</td>
      <td>${this.formatTL(b.amount)}</td><td>${ym ? this.formatDiscountText((ym - b.amount) / ym * 100) : '-'}</td></tr>`).join('')}</tbody></table>`;
  },

  deleteTender(tenderId) {
    if (!this.db) return;
    const tender = this.db.tenders.find(t => t.id === tenderId);
    if (!tender) return;
    // Otomatik tarama, silinen kaydı yeniden eklemesin.
    this.db.metadata.ignoredIkns = [...new Set([...(this.db.metadata.ignoredIkns || []), tender.ikn])];
    this.db.tenders = this.db.tenders.filter(t => t !== tender);
    this.saveDatabase();
    this.refreshAllViews();
  },

  // =========================================================================
  // 7. CSV VE JSON YEDEKLEME / İÇE-DIŞA AKTARIM
  // =========================================================================
  // Dışa aktarılan dosya aynı sütunlarla geri yüklenebilir. Bilinmeyen değerler boş bırakılır.
  csvColumns: ['IKN', 'Tarih', 'Ihale_Adi', 'Bolge_Kodu', 'Is_Grubu', 'Yaklasik_Maliyet', 'N_Katsayisi', 'Sinir_Deger_TL', 'Firma_Adi', 'Teklif_TL', 'Kazanan'],

  downloadCsvTemplate() {
    const tender = '2023/1241906;2023-11-23;Kırklareli-Kofçaz Kula 2 Göleti ve İletim Hattı İnşaatı;DSI-11;A/I;571315757;;407516472';
    const rows = [
      tender + ';Ilgazlar İnşaat Tic. ve San. A.Ş. & SMH Grup İnşaat İş Ortaklığı;394693577;E',
      tender + ';Erkilet İnşaat San. ve Tic. A.Ş. & Baran Yapı İnşaat İş Ortaklığı;414319878,75;H'
    ];
    this.triggerDownload('\uFEFF' + [this.csvColumns.join(';'), ...rows].join('\n'), 'DSI_Ihale_Aktarim_Sablonu.csv', 'text/csv;charset=utf-8;');
  },

  exportTendersCsv() {
    this.triggerDownload('\uFEFF' + this.buildTendersCsv(), 'DSI_Ihaleleri.csv', 'text/csv;charset=utf-8;');
  },

  buildTendersCsv() {
    const cell = v => String(v ?? '').replace(/[;"\r\n]+/g, ' ');
    const money = v => (v === null || v === undefined ? '' : String(v).replace('.', ','));
    const nameById = new Map(this.db.competitors.map(c => [c.id, c.name]));
    const lines = [[...this.csvColumns, 'Kaynak_Duzeyi', 'Kaynak'].join(';')];
    this.getActiveVerifiedTenders().forEach(t => {
      ((t.bids || []).length > 0 ? t.bids : [null]).forEach(b => lines.push([
        t.ikn, t.date, t.title, t.regionId, t.workGroup, money(t.approxCost), money(t.nCoeff), money(t.reportedBoundaryValue),
        b ? (nameById.get(b.competitorId) || b.bidderName || b.competitorId || 'Bilinmiyor') : '',
        b ? money(b.amount) : '',
        b && t.winnerCompetitorId ? (b.competitorId === t.winnerCompetitorId ? 'E' : 'H') : '',
        VERIFICATION_LEVELS[t.verificationStatus]?.label,
        t.verificationSource
      ].map(cell).join(';')));
    });
    return lines.join('\n');
  },

  importCsvFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target.result;
      const message = this.importTendersFromCsv(text);
      event.target.value = '';
      alert(message);
    };
    reader.readAsText(file, 'UTF-8');
  },

  importTendersFromCsv(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const header = (lines[0] || '').split(';').map(h => h.trim());
    const missing = ['IKN', 'Ihale_Adi', 'Bolge_Kodu', 'Firma_Adi', 'Teklif_TL'].filter(h => !header.includes(h));
    if (missing.length > 0) return `Dosyada şu sütunlar yok: ${missing.join(', ')}. Örnek şablonu kullanınız.`;

    const amount = v => knownAmount(EkapSmartParser.parseTurkishNumber(v));
    const known = new Set(this.db.tenders.map(t => t.ikn));
    const nameIndex = this.buildCompetitorNameIndex();
    const grouped = new Map();
    let skipped = 0;
    for (const line of lines.slice(1)) {
      const cols = line.split(';').map(c => c.replace(/^"|"$/g, '').trim());
      const row = Object.fromEntries(header.map((h, i) => [h, cols[i] || '']));
      const bid = amount(row.Teklif_TL);
      if (!/^\d{4}\/\d{4,8}$/.test(row.IKN) || !row.Firma_Adi || !bid || known.has(row.IKN)) {
        skipped++;
        continue;
      }
      if (!grouped.has(row.IKN)) {
        grouped.set(row.IKN, {
          id: 'T-CSV-' + row.IKN.replace('/', '-'),
          ikn: row.IKN,
          title: row.Ihale_Adi,
          regionId: row.Bolge_Kodu,
          workGroup: row.Is_Grubu || 'A/III',
          date: row.Tarih || null,
          approxCost: amount(row.Yaklasik_Maliyet),
          nCoeff: Number((row.N_Katsayisi || '').replace(',', '.')) || null,
          reportedBoundaryValue: amount(row.Sinir_Deger_TL),
          verificationStatus: 'VERIFIED_MANUAL',
          officialSourceType: 'IKINCIL_KAYNAK',
          verificationSource: 'CSV dosyasından aktarıldı' + (row.Kaynak ? ` — ${row.Kaynak}` : ''),
          winnerCompetitorId: null,
          bids: []
        });
      }
      const tender = grouped.get(row.IKN);
      if (row.Firma_Adi === 'Bilinmiyor') {
        tender.bids.push({ competitorId: null, amount: bid, isValid: true });
        continue;
      }
      const comp = this.findOrCreateCompetitorByName(row.Firma_Adi, 'CSV dosyasından aktarıldı', nameIndex);
      tender.bids.push({ competitorId: comp.id, amount: bid, isValid: true });
      if (row.Kazanan === 'E') tender.winnerCompetitorId = comp.id;
    }
    this.db.tenders.unshift(...grouped.values());
    this.saveDatabase();
    this.refreshAllViews();
    return `${grouped.size} ihale aktarıldı.` + (skipped > 0 ? ` ${skipped} satır atlandı (zaten kayıtlı veya eksik bilgi).` : '');
  },

  exportDatabaseJson() {
    if (!this.db) return;
    const jsonStr = JSON.stringify(this.db, null, 2);
    this.triggerDownload(jsonStr, `DSI_Ihale_Sistemi_Yedek_${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  },

  importDatabaseJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async e => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed && Array.isArray(parsed.competitors) && Array.isArray(parsed.tenders)) {
          await this.useDatabase(parsed);
          await this.saveDatabase();
          this.refreshAllViews();
          alert('Yedek yüklendi.');
        } else {
          alert('Geçersiz yedek dosyası formatı.');
        }
      } catch (err) {
        alert('Dosya okunamadı: ' + err.message);
      }
    };
    reader.readAsText(file, 'UTF-8');
  },

  triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  // =========================================================================
  // 8. BÖLÜM 5: RESMİ KİK 45.1.1 SINIR DEĞER HESAPLAMA CETVELİ
  // =========================================================================
  runStandaloneKikCalc() {
    const ym = Number(document.getElementById('calcYM')?.value || 0);
    const nCoeff = Number(document.getElementById('calcN')?.value || 1.00);
    const rawBids = document.getElementById('calcBidsText')?.value || '';
    const out = document.getElementById('standaloneKikOutput');
    if (!out) return;

    const bids = rawBids
      .split(/\r?\n/)
      .map(s => EkapSmartParser.parseTurkishNumber(s))
      .filter(v => v !== null && v > 0);

    const calc = KikBoundaryEngine.calculateBoundaryValue(ym, bids, nCoeff);
    if (!calc.valid) {
      out.innerHTML = `<div style="color:#b91c1c; padding:12px; font-weight:600;">Uyarı: ${calc.error}</div>`;
      return;
    }

    const sortedBids = [...bids].sort((a, b) => a - b);
    const sd = calc.boundaryValue;

    out.innerHTML = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
        <div style="background:#eff6ff; padding:14px; border-radius:6px; border:2px solid #2563eb;">
          <div style="font-size:11.5px; color:#1e40af; font-weight:800;">HESAPLANAN SINIR DEĞER (SD)</div>
          <div style="font-size:22px; font-weight:800; color:#0f2942; margin-top:4px;">${this.formatTL(sd)}</div>
          <div style="font-size:12.5px; color:#15803d; font-weight:700;">Yaklaşık Maliyete Göre İndirim: %${calc.boundaryDiscountPct.toFixed(2)}</div>
        </div>
        <div style="background:#f8fafc; padding:14px; border-radius:6px; border:1px solid var(--border-color);">
          <div style="font-size:11.5px; color:var(--text-secondary); font-weight:700;">TEBLİĞ KATSAYILARI (3 BASAMAK YUVARLAMALI)</div>
          <div style="font-size:15px; font-weight:800; color:#b45309; margin-top:6px;">
            C = ${calc.C.toFixed(3)} &nbsp;|&nbsp; K = ${calc.K.toFixed(3)} &nbsp;|&nbsp; N = ${calc.nCoeff.toFixed(2)}
          </div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
            Formül: SD = (K × T_ort,2) / (C × N)
          </div>
        </div>
      </div>

      <div style="font-size:12.5px; line-height:1.75; background:#f8fafc; padding:12px 14px; border-radius:6px; border:1px solid var(--border-color); margin-bottom:14px;">
        <div><strong>1. Aşama (%40 – %120 YM Aralığı Kontrolü):</strong> [${this.formatTL(calc.lowerLimit)} – ${this.formatTL(calc.upperLimit)}] aralığında <strong>${calc.stage1Count}</strong> adet geçerli teklif bulundu.</div>
        <div><strong>1. Aritmetik Ortalama (T_ort,1):</strong> ${this.formatTL(calc.mean1)} &nbsp;|&nbsp; <strong>Standart Sapma (σ):</strong> ${this.formatTL(calc.stdDev)}</div>
        <div><strong>2. Aşama (T_ort,1 ± σ Aralığı):</strong> Standart sapma aralığında kalan <strong>${calc.stage2Count}</strong> teklifin ortalaması: <strong>T_ort,2 = ${this.formatTL(calc.mean2)}</strong></div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Sıra</th>
              <th>Teklif Tutarı</th>
              <th>İndirim Oranı (%)</th>
              <th>Değerlendirme Sonucu (4734 Md. 38)</th>
            </tr>
          </thead>
          <tbody>
            ${sortedBids.map((b, i) => {
              const disc = ((ym - b) / ym) * 100;
              const isBelow = b < sd;
              const isWinner = !isBelow && (i === 0 || sortedBids[i - 1] < sd);
              return `
                <tr>
                  <td>${i + 1}. Teklif</td>
                  <td style="font-weight:700;">${this.formatTL(b)}</td>
                  <td>%${disc.toFixed(2)}</td>
                  <td>
                    <span class="badge ${isWinner ? 'badge-verified' : (isBelow ? 'badge-rose' : 'badge-blue')}">
                      ${isWinner ? '1. Sıra — En Avantajlı Geçerli Teklif' : (isBelow ? 'Sınır Değerin Altında (Elendi)' : 'Geçerli Teklif')}
                    </span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  },

  // =========================================================================
  // 9. BÖLÜM 6: PERİYODİK RESMİ VERİ TOPLAMA VE OTOMATİK SENKRONİZASYON
  // =========================================================================
  initOfficialSyncPolling() {
    this.pollOfficialSyncStatus();
    if (this.syncPollTimer) clearInterval(this.syncPollTimer);
    this.syncPollTimer = setInterval(() => {
      this.pollOfficialSyncStatus();
    }, 5000);
  },

  async pollOfficialSyncStatus() {
    try {
      const resp = await fetch('/api/sync/status', { cache: 'no-store' });
      if (!resp.ok) return;
      const status = await resp.json();

      // Eğer arka planda yeni bir senkronizasyon tamamlandıysa veritabanını sunucudan tazele
      if (status.lastSyncTime && status.lastSyncTime !== this.lastObservedSyncTimestamp) {
        this.lastObservedSyncTimestamp = status.lastSyncTime;
        await this.reloadDatabaseFromServer();
      }

      this.renderOfficialSyncPanel(status);
    } catch (_) {}
  },

  async triggerOfficialSyncNow() {
    const btnTop = document.getElementById('btnTopbarSyncNow');
    const btnMain = document.getElementById('btnSyncRunMain');
    if (btnTop) {
      btnTop.disabled = true;
      btnTop.textContent = 'Resmi Kaynaklar Taranıyor...';
    }
    if (btnMain) {
      btnMain.disabled = true;
      btnMain.textContent = 'Resmi KİK & DSİ Kaynakları Taranıyor...';
    }

    const ctrl = new AbortController();
    const timeoutId = setTimeout(() => ctrl.abort(), 90000);

    try {
      const resp = await fetch('/api/sync/run', { method: 'POST', signal: ctrl.signal });
      const rawText = await resp.text();
      let status = null;
      try {
        status = JSON.parse(rawText);
      } catch (_) {
        throw new Error(`Sunucudan geçersiz yanıt alındı (HTTP ${resp.status}).`);
      }

      if (!resp.ok || status?.ok === false) {
        throw new Error(status?.error || `HTTP ${resp.status} tarama hatası`);
      }

      this.lastObservedSyncTimestamp = status.lastSyncTime || '';
      await this.reloadDatabaseFromServer();
      this.renderOfficialSyncPanel(status);
    } catch (err) {
      const msg = err?.name === 'AbortError'
        ? 'Tarama zaman aşımına uğradı (90 sn). Arka plan taraması devam ediyor olabilir.'
        : (err?.message || 'Bilinmeyen bağlantı hatası');
      const elScans = document.getElementById('syncKpiTotalScans');
      if (elScans) {
        elScans.textContent = `Tarama uyarısı: ${msg}`;
        elScans.style.color = '#b91c1c';
      }
      console.warn('Resmi kaynak taraması uyarısı:', msg);
    } finally {
      clearTimeout(timeoutId);
      if (btnTop) {
        btnTop.disabled = false;
        btnTop.textContent = '↻ Resmi Kaynakları Şimdi Tara';
      }
      if (btnMain) {
        btnMain.disabled = false;
        btnMain.textContent = '↻ Şimdi Resmi Kaynakları Tara ve Veritabanını Güncelle';
      }
    }
  },

  async saveOfficialSyncConfig() {
    const autoEl = document.getElementById('syncAutoEnabledSelect');
    const intEl = document.getElementById('syncIntervalSelect');
    if (!autoEl || !intEl) return;

    const autoSyncEnabled = autoEl.value === 'true';
    const intervalMinutes = Number(intEl.value) || 30;

    try {
      const resp = await fetch('/api/sync/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoSyncEnabled, intervalMinutes })
      });
      if (resp.ok) {
        const status = await resp.json();
        this.renderOfficialSyncPanel(status);
      }
    } catch (_) {}
  },

  fillSampleOfficialUrl(url) {
    const inp = document.getElementById('syncDirectUrlInput');
    if (inp) inp.value = url;
  },

  async fetchSingleOfficialUrl() {
    const inp = document.getElementById('syncDirectUrlInput');
    const url = inp ? inp.value.trim() : '';
    if (!url) {
      alert('Lütfen geçerli bir resmi EKAP (ekap.kik.gov.tr) veya DSİ (dsi.gov.tr) bağlantısı giriniz.');
      return;
    }

    try {
      const resp = await fetch('/api/sync/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      if (resp.ok) {
        const status = await resp.json();
        if (status.ok === false && status.error) {
          alert(status.error);
          return;
        }
        this.lastObservedSyncTimestamp = status.lastSyncTime || '';
        await this.reloadDatabaseFromServer();
        this.renderOfficialSyncPanel(status);
        alert('Bağlantı tarandı. Eklenen veya güncellenen kayıtlar aşağıdaki günlükte yazıyor.');
      }
    } catch (err) {
      alert('Bağlantı çekilirken hata oluştu: ' + err.message);
    }
  },

  renderOfficialSyncPanel(status) {
    if (!status) return;

    // Topbar güncellemesi
    const topText = document.getElementById('verifiedStatusText');
    if (topText) {
      const compCount = this.db?.competitors?.length || 0;
      const tendCount = this.db?.tenders?.length || 0;
      if (status.isRunning) {
        topText.textContent = 'Resmi KİK & DSİ Kaynakları Taranıyor...';
      } else if (status.lastSyncTime) {
        const shortTime = status.lastSyncTime.split(' ')[1] || status.lastSyncTime;
        topText.textContent = `${tendCount} ihale, ${compCount} firma • Son tarama: ${shortTime}`;
      }
    }

    // KPI Kartları
    const elStatus = document.getElementById('syncKpiStatus');
    const elLast = document.getElementById('syncKpiLastTime');
    const elInterval = document.getElementById('syncKpiInterval');
    const elNext = document.getElementById('syncKpiNextTime');
    const elAdded = document.getElementById('syncKpiAddedCounts');
    const elScans = document.getElementById('syncKpiTotalScans');
    const elEndpoints = document.getElementById('syncKpiEndpoints');

    if (elStatus) {
      elStatus.textContent = status.isRunning
        ? 'Resmi Kaynaklar Taranıyor...'
        : (status.autoSyncEnabled ? 'Otomatik Tarama Aktif' : 'Manuel Mod (Duraklatıldı)');
      elStatus.style.color = status.autoSyncEnabled ? '#15803d' : '#b45309';
    }
    if (elLast) {
      elLast.textContent = status.lastSyncTime
        ? `Son Tarama: ${status.lastSyncTime}`
        : 'Son Tarama: Başlatılıyor...';
    }
    if (elInterval) {
      elInterval.textContent = status.autoSyncEnabled
        ? `Her ${status.intervalMinutes} Dakikada Bir`
        : 'Otomatik Tarama Kapalı';
    }
    if (elNext) {
      elNext.textContent = status.nextSyncTime
        ? `Sonraki Kontrol: ${status.nextSyncTime}`
        : 'Sonraki Kontrol: Manuel tetikleme bekleniyor';
    }
    if (elAdded) {
      elAdded.textContent = `+${status.totalNewTendersAdded || 0} Yeni İhale / +${status.totalNewCompetitorsAdded || 0} Yeni Firma`;
    }
    if (elScans) {
      elScans.textContent = `Toplam Gerçekleşen Tarama: ${status.totalScansRun || 0} (${status.lastSyncStatus || 'Hazır'})`;
      elScans.style.color = '';
    }
    if (elEndpoints) {
      elEndpoints.textContent = `${(status.monitoredEndpointCount || 10) + 27} Resmi Uç Nokta`;
    }

    const autoSel = document.getElementById('syncAutoEnabledSelect');
    if (autoSel && document.activeElement !== autoSel) {
      autoSel.value = status.autoSyncEnabled ? 'true' : 'false';
    }
    const intSel = document.getElementById('syncIntervalSelect');
    if (intSel && document.activeElement !== intSel) {
      intSel.value = String(status.intervalMinutes || 30);
    }

    // Resmi Kaynak Sağlık Tablosu
    const healthBody = document.getElementById('syncSourceHealthBody');
    if (healthBody && Array.isArray(status.sourceHealth)) {
      if (status.sourceHealth.length === 0) {
        healthBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:14px;">İlk resmi kaynak taraması yürütülüyor...</td></tr>`;
      } else {
        healthBody.innerHTML = status.sourceHealth.map(h => `
          <tr>
            <td>
              <div style="font-weight:700; color:var(--corp-navy);">${this.escapeHtml(h.sourceName)}</div>
              <div style="font-size:11px; color:var(--text-muted); font-family:monospace;">${this.escapeHtml(h.endpointUrl)}</div>
            </td>
            <td>
              <span class="badge ${h.httpCode === 200 ? 'badge-verified' : 'badge-amber'}">
                ${this.escapeHtml(h.status)}
              </span>
            </td>
            <td style="font-family:monospace; font-size:12px;">${this.escapeHtml(h.lastChecked)}</td>
            <td style="font-weight:700; color:#1d4ed8;">${h.itemsFound} kayıt</td>
          </tr>
        `).join('');
      }
    }

    // DSİ Bölge Müdürlükleri ve Kamu İhale Duyuru Radarı
    const annBody = document.getElementById('syncAnnouncementsBody');
    if (annBody && Array.isArray(status.discoveredAnnouncements)) {
      if (status.discoveredAnnouncements.length === 0) {
        annBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:14px;">Resmi DSİ ve KİK duyuruları taranıyor...</td></tr>`;
      } else {
        annBody.innerHTML = status.discoveredAnnouncements.map(a => `
          <tr>
            <td style="white-space:nowrap;">
              <div style="font-weight:700; font-size:11.5px;">${this.escapeHtml(a.date)}</div>
              <span class="badge badge-blue" style="font-size:10px;">${this.escapeHtml(a.regionId)}</span>
            </td>
            <td style="font-size:12px; font-weight:600; color:var(--corp-navy);">
              ${this.escapeHtml(a.source)}
            </td>
            <td style="font-size:12px;">
              ${this.escapeHtml(a.title)}
            </td>
            <td>
              <a href="${this.escapeHtml(a.url)}" target="_blank" rel="noopener" onclick="App.openExternalUrl('${this.escapeHtml(a.url)}'); return false;" class="btn btn-secondary btn-sm" style="font-size:11px; padding:3px 8px; text-decoration:none;">
                Resmi Sayfa
              </a>
            </td>
          </tr>
        `).join('');
      }
    }

    // Gerçek Zamanlı Senkronizasyon Günlüğü
    const logsBody = document.getElementById('syncLogsBody');
    if (logsBody && Array.isArray(status.recentLogs)) {
      if (status.recentLogs.length === 0) {
        logsBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:14px;">Henüz senkronizasyon kaydı yok.</td></tr>`;
      } else {
        logsBody.innerHTML = status.recentLogs.map(l => {
          const badgeCls = l.level === 'SUCCESS' ? 'badge-verified' : (l.level === 'ERROR' ? 'badge-rose' : (l.level === 'WARN' ? 'badge-amber' : 'badge-blue'));
          return `
            <tr>
              <td style="font-family:monospace; font-size:11.5px; white-space:nowrap;">${this.escapeHtml(l.timestamp)}</td>
              <td>
                <span class="badge ${badgeCls}" style="font-size:10.5px;">${this.escapeHtml(l.source)}</span>
              </td>
              <td style="font-size:12px;">
                ${this.escapeHtml(l.message)}
              </td>
            </tr>
          `;
        }).join('');
      }
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  App.init();
});
