/* ==========================================================================
   KORE Mobile Uttar Pradesh Influencer Marketing Plan — Interactive Engine
   Hydrates window.KORE_DATA, powers all filters, ROI math, modal previews,
   and all 9 Neo-Memphis micro-interactions cleanly with zero dependencies.
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.KORE_DATA || {};
  const WEEK1_STORAGE_KEY = 'kore_up_week1_tasks_v2';

  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(num) {
    const rounded = Math.round(Number(num) || 0);
    const sign = rounded < 0 ? '−' : '';
    return sign + '₹' + Math.abs(rounded).toLocaleString('en-IN');
  }

  function formatLakhs(num) {
    return '₹' + (Number(num || 0) / 100000).toFixed(2) + 'L';
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function hasFinePointer() {
    return Boolean(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  }

  function setCardTone(el, tone) {
    if (!el) return;
    el.classList.remove('m-card--pink', 'm-card--teal', 'm-card--yellow', 'm-card--white');
    if (tone) el.classList.add('m-card--' + tone);
  }

  function triggerSquash(el) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('is-squashing');
    void el.offsetWidth;
    el.classList.add('is-squashing');
    window.clearTimeout(el._squashTimer);
    el._squashTimer = window.setTimeout(() => {
      el.classList.remove('is-squashing');
    }, 260);
  }

  function triggerSkeletonHandoff(hostEl, renderFn) {
    if (!hostEl) {
      renderFn();
      return;
    }
    if (prefersReducedMotion()) {
      renderFn();
      return;
    }
    window.clearTimeout(hostEl._skelTimer);
    hostEl.classList.add('is-skeleton');
    hostEl.setAttribute('aria-busy', 'true');
    hostEl._skelTimer = window.setTimeout(() => {
      renderFn();
      hostEl.classList.remove('is-skeleton');
      hostEl.removeAttribute('aria-busy');
      hostEl.classList.remove('pop-in');
      void hostEl.offsetWidth;
      hostEl.classList.add('pop-in');
    }, 180);
  }

  /* ========================================================================
     1. Scroll Progress & Active Section Nav
     ======================================================================== */
  function initScrollAndNav() {
    const progressEl = qs('#scroll-progress');
    const navLinks = qsa('.nav-links .nav-link');
    const sections = navLinks
      .map((link) => {
        const href = link.getAttribute('href');
        if (!href || !href.startsWith('#')) return null;
        const target = qs(href);
        return target ? { link, target } : null;
      })
      .filter(Boolean);

    let ticking = false;
    function updateOnScroll() {
      ticking = false;
      if (progressEl) {
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        progressEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }

      if (sections.length) {
        const probeY = window.scrollY + 140;
        let activeItem = sections[0];
        for (let i = 0; i < sections.length; i++) {
          if (sections[i].target.offsetTop <= probeY) {
            activeItem = sections[i];
          }
        }
        sections.forEach(({ link }) => {
          const isCurrent = link === activeItem.link;
          link.classList.toggle('is-current', isCurrent);
          if (isCurrent) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      }
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateOnScroll);
      }
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    updateOnScroll();
  }

  /* ========================================================================
     2. Origin-Aware Mobile Menu (#nav-burger + #mobile-menu)
     ======================================================================== */
  function initMobileMenu() {
    const burger = qs('#nav-burger');
    const menu = qs('#mobile-menu');
    if (!burger || !menu) return;

    const links = qsa('.mobile-link', menu);
    let closeTimer = null;

    function updateOrigin() {
      const rect = burger.getBoundingClientRect();
      const ox = Math.round(rect.left + rect.width / 2);
      const oy = Math.max(12, Math.round(rect.top + rect.height / 2 - 70));
      menu.style.setProperty('--menu-origin', ox + 'px ' + oy + 'px');
    }

    function openMenu() {
      window.clearTimeout(closeTimer);
      updateOrigin();
      menu.hidden = false;
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Close menu');
      window.requestAnimationFrame(() => {
        menu.classList.add('is-open');
      });
      if (links[0]) {
        window.setTimeout(() => links[0].focus(), 60);
      }
    }

    function closeMenu(restoreFocus) {
      menu.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Open menu');
      window.clearTimeout(closeTimer);
      const delay = prefersReducedMotion() ? 10 : 340;
      closeTimer = window.setTimeout(() => {
        if (!menu.classList.contains('is-open')) {
          menu.hidden = true;
        }
      }, delay);
      if (restoreFocus) {
        burger.focus();
      }
    }

    burger.addEventListener('click', () => {
      const isOpen = burger.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        closeMenu(false);
      } else {
        openMenu();
      }
    });

    links.forEach((link) => {
      link.addEventListener('click', () => closeMenu(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        e.preventDefault();
        closeMenu(true);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && burger.getAttribute('aria-expanded') === 'true') {
        closeMenu(false);
      }
    });
  }

  /* ========================================================================
     3. Tab Pill Glide & Keyboard Tab Navigation (.mi-tab-rail)
     ======================================================================== */
  const tabRails = [];

  function positionTabPill(rail) {
    if (!rail) return;
    const pill = qs('.tab-glide-pill', rail);
    const activeTab = qs('[role="tab"][aria-selected="true"]', rail);
    if (!pill || !activeTab) return;

    const left = activeTab.offsetLeft;
    const top = activeTab.offsetTop;
    const width = activeTab.offsetWidth;
    const height = activeTab.offsetHeight;

    pill.style.width = width + 'px';
    pill.style.height = height + 'px';
    pill.style.transform = 'translate(' + left + 'px, ' + top + 'px)';
    pill.classList.add('is-ready');
  }

  function initTabRails() {
    qsa('.mi-tab-rail').forEach((rail) => {
      tabRails.push(rail);
      const tabs = qsa('[role="tab"]', rail);
      tabs.forEach((tab, idx) => {
        tab.addEventListener('keydown', (e) => {
          let nextIdx = -1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIdx = (idx + 1) % tabs.length;
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIdx = (idx - 1 + tabs.length) % tabs.length;
          } else if (e.key === 'Home') {
            nextIdx = 0;
          } else if (e.key === 'End') {
            nextIdx = tabs.length - 1;
          }
          if (nextIdx >= 0) {
            e.preventDefault();
            tabs[nextIdx].focus();
            tabs[nextIdx].click();
          }
        });
      });
      positionTabPill(rail);
    });

    window.addEventListener('resize', () => {
      tabRails.forEach(positionTabPill);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        tabRails.forEach(positionTabPill);
      }).catch(() => {});
    }
  }

  /* ========================================================================
     4. Micro-Interactions: Magnetic Lead, Velocity Tilt & Search Expand
     ======================================================================== */
  function initMagneticLead() {
    if (!hasFinePointer() || prefersReducedMotion()) return;
    qsa('.mi-magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        const mx = Math.max(-8, Math.min(8, dx * 8));
        const my = Math.max(-6, Math.min(6, dy * 6));
        btn.style.setProperty('--mag-x', mx.toFixed(2) + 'px');
        btn.style.setProperty('--mag-y', my.toFixed(2) + 'px');
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      });
    });
  }

  function initVelocityTilt() {
    if (!hasFinePointer() || prefersReducedMotion()) return;
    const stateMap = new WeakMap();

    function resetCard(card) {
      card.style.setProperty('--vt-rx', '0deg');
      card.style.setProperty('--vt-ry', '0deg');
      card.style.setProperty('--vt-rz', '0deg');
    }

    document.addEventListener('pointermove', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('.mi-velocity-tilt') : null;
      if (!card) return;
      const now = performance.now();
      const prev = stateMap.get(card) || { x: e.clientX, y: e.clientY, t: now, timer: 0 };
      const dt = Math.max(8, now - prev.t);
      const vx = ((e.clientX - prev.x) / dt) * 16;
      const vy = ((e.clientY - prev.y) / dt) * 16;

      const ry = Math.max(-5, Math.min(5, vx * 0.45));
      const rx = Math.max(-5, Math.min(5, -vy * 0.45));
      const rz = Math.max(-3, Math.min(3, vx * 0.18));

      card.style.setProperty('--vt-rx', rx.toFixed(2) + 'deg');
      card.style.setProperty('--vt-ry', ry.toFixed(2) + 'deg');
      card.style.setProperty('--vt-rz', rz.toFixed(2) + 'deg');

      window.clearTimeout(prev.timer);
      const timer = window.setTimeout(() => resetCard(card), 120);
      stateMap.set(card, { x: e.clientX, y: e.clientY, t: now, timer });
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('.mi-velocity-tilt') : null;
      if (!card) return;
      if (!e.relatedTarget || !card.contains(e.relatedTarget)) {
        const st = stateMap.get(card);
        if (st) window.clearTimeout(st.timer);
        resetCard(card);
      }
    });
  }

  function initSearchExpand(wrapId, inputId, clearId, onInputCallback) {
    const wrap = qs('#' + wrapId);
    const input = qs('#' + inputId);
    const clearBtn = qs('#' + clearId);
    if (!wrap || !input) return;

    function syncState() {
      const hasVal = input.value.trim().length > 0;
      const isFocused = document.activeElement === input;
      wrap.classList.toggle('is-expanded', isFocused || hasVal);
      wrap.classList.toggle('has-value', hasVal);
      if (clearBtn) {
        clearBtn.hidden = !hasVal;
      }
    }

    input.addEventListener('focus', syncState);
    input.addEventListener('blur', syncState);
    input.addEventListener('input', () => {
      syncState();
      if (onInputCallback) onInputCallback();
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        syncState();
        if (onInputCallback) onInputCallback();
        input.focus();
      });
    }

    syncState();
  }

  /* ========================================================================
     5. Section 01: #brief Vanity ROAS vs Profit-First Toggle
     ======================================================================== */
  function initBriefToggle() {
    const buttons = qsa('[data-reality-tab]');
    const eqPanel = qs('#roas-eq-panel');
    const noteEl = qs('#roas-note');
    if (!buttons.length || !eqPanel || !noteEl) return;

    const views = {
      vanity: {
        html:
          '<div class="roas-box fill-teal"><strong>₹24L</strong><span>phone sales</span></div>' +
          '<span class="roas-op" aria-hidden="true">→</span>' +
          '<div class="roas-box fill-yellow"><strong>8x</strong><span>ROAS headline</span></div>' +
          '<span class="roas-op" aria-hidden="true">→</span>' +
          '<div class="roas-box fill-pink"><strong>₹3L</strong><span>agency cash</span></div>' +
          '<span class="roas-op" aria-hidden="true">=</span>' +
          '<div class="roas-result fill-pink"><div class="roas-big">A headline, not a business (−₹72K loss).</div></div>',
        note: "At KORE's 9.5% handset margin, ₹24L phone sales earn ₹2.28L gross profit — spending ₹3L cash on an agency turns an '8x ROAS' headline into a −₹72,000 cash loss."
      },
      profit: {
        html:
          '<div class="roas-box fill-teal"><strong>₹2.28L</strong><span>9.5% phone GM</span></div>' +
          '<span class="roas-op" aria-hidden="true">+</span>' +
          '<div class="roas-box fill-yellow"><strong>+₹22.8K</strong><span>EROK attach (27%)</span></div>' +
          '<span class="roas-op" aria-hidden="true">−</span>' +
          '<div class="roas-box fill-pink"><strong>₹2.08L</strong><span>Pilot cash</span></div>' +
          '<span class="roas-op" aria-hidden="true">=</span>' +
          '<div class="roas-result fill-teal"><div class="roas-big">+₹43.1K net store surplus (1.21x cash).</div></div>',
        note: "Manvendra's filter: cut agency fat by 76.7%, pay campus creators in EROK stock (₹900 store cost vs ₹2,500+ cash), lock 24%–28% brand partner support, and attach EROK gear (+₹650/unit)."
      }
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-reality-tab');
        const view = views[key];
        if (!view) return;
        triggerSquash(btn);
        buttons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        eqPanel.innerHTML = view.html;
        eqPanel.classList.remove('pop-in');
        void eqPanel.offsetWidth;
        eqPanel.classList.add('pop-in');
        noteEl.textContent = view.note;
      });
    });
  }

  /* ========================================================================
     6. Section 02: #audit Funnel Toggle, Tabs & Creator Launch Checklist
     ======================================================================== */
  function initAuditSection() {
    // 4-Stage Funnel Diagnostic Switch (Baseline Leaks vs Month-1 Target)
    const funnelGrid = qs('#audit-funnel-grid');
    const funnelBtns = qsa('[data-funnel-mode]');
    const funnelData = DATA.auditFunnel || {};

    function renderFunnelMode(mode) {
      if (!funnelGrid) return;
      const stages = Array.isArray(funnelData[mode]) ? funnelData[mode] : (funnelData.baseline || []);
      if (!stages.length) return;
      funnelGrid.innerHTML = stages.map((st) => {
        const toneClass = st.tone ? 'm-card--' + escapeHtml(st.tone) : 'm-card--white';
        const statusChip = st.tone === 'white' ? 'm-chip--ink' : 'm-chip--white';
        return (
          '<article class="m-card ' + toneClass + ' funnel-stage m-hover pop-in">' +
            '<div class="funnel-stage-top">' +
              '<span class="funnel-step-tag">' + escapeHtml(st.step) + ' · ' + escapeHtml(st.stage) + '</span>' +
              '<span class="m-chip ' + statusChip + '">' + escapeHtml(st.status) + '</span>' +
            '</div>' +
            '<div class="funnel-stage-metric tabular">' + escapeHtml(st.metric) + '</div>' +
            '<p class="funnel-stage-copy">' + escapeHtml(st.detail) + '</p>' +
            '<div class="funnel-stage-foot"><span>' + escapeHtml(st.foot) + '</span></div>' +
          '</article>'
        );
      }).join('');
    }

    if (funnelGrid && funnelBtns.length) {
      funnelBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-funnel-mode') || 'baseline';
          triggerSquash(btn);
          funnelBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
          renderFunnelMode(mode);
        });
      });
      renderFunnelMode('baseline');
    }

    // 3 Creator Audit Tabs
    const tablist = qs('#audit-tablist');
    const host = qs('#audit-evidence-host');
    const listEl = qs('#audit-list');
    const imgEl = qs('#audit-img');
    const capEl = qs('#audit-cap');
    const beforeValEl = qs('#audit-before-val');
    const afterValEl = qs('#audit-after-val');

    const tabsData = Array.isArray(DATA.auditTabs) ? DATA.auditTabs : [];
    if (tablist && host && listEl && tabsData.length) {
      const buttons = qsa('[data-audit-key]', tablist);

      function renderAuditTab(key) {
        const item = tabsData.find((t) => t.id === key) || tabsData[0];
        if (!item) return;

        const cardsHtml = (item.cards || []).map((c) => {
          const toneClass = c.tone ? 'm-card--' + escapeHtml(c.tone) : 'm-card--white';
          return (
            '<article class="m-card ' + toneClass + ' audit-row m-hover">' +
              '<div class="audit-row-head">' +
                '<h3 class="h4">' + escapeHtml(c.title) + '</h3>' +
                '<span class="m-chip m-chip--ink audit-status">' + escapeHtml(c.status) + '</span>' +
              '</div>' +
              '<p class="audit-detail">' + escapeHtml(c.detail) + '</p>' +
            '</article>'
          );
        }).join('');

        const summaryHtml = item.fixTitle
          ? '<article class="m-card m-card--white audit-row audit-row--unlock m-hover">' +
              '<div class="audit-row-head">' +
                '<h3 class="h4">' + escapeHtml(item.fixTitle) + '</h3>' +
                '<span class="m-chip m-chip--yellow audit-status">WEEK 1 UNLOCK</span>' +
              '</div>' +
              '<p class="audit-detail">' + escapeHtml(item.fixSummary) + '</p>' +
            '</article>'
          : '';

        listEl.innerHTML = cardsHtml + summaryHtml;
        if (imgEl) {
          imgEl.src = item.img;
          imgEl.alt = item.alt || item.label || 'Creator gap audit evidence';
        }
        if (capEl) capEl.textContent = item.cap || '';
        if (beforeValEl) beforeValEl.textContent = item.beforeMetric || '';
        if (afterValEl) afterValEl.textContent = item.afterMetric || '';
      }

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-audit-key');
          buttons.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
          host.setAttribute('aria-labelledby', btn.id);
          positionTabPill(tablist);
          triggerSkeletonHandoff(host, () => renderAuditTab(key));
        });
      });

      renderAuditTab('channels');
    }

    // Week-1 Creator Launch Checklist (6 items + readiness meter)
    const checklistEl = qs('#week1-checklist');
    const badgeEl = qs('#fix-progress-badge');
    const barEl = qs('#audit-readiness-bar');
    const fillEl = qs('#audit-readiness-fill');
    const tasks = Array.isArray(DATA.week1Tasks) ? DATA.week1Tasks : [];

    if (checklistEl && tasks.length) {
      let savedState = {};
      try {
        const raw = window.localStorage.getItem(WEEK1_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') savedState = parsed;
        }
      } catch (err) {
        savedState = {};
      }

      function saveChecklist() {
        try {
          window.localStorage.setItem(WEEK1_STORAGE_KEY, JSON.stringify(savedState));
        } catch (err) {
          // Safe no-op when storage is unavailable
        }
      }

      function updateBadge() {
        const doneCount = tasks.filter((t) => Boolean(savedState[t.id])).length;
        const pct = Math.round((doneCount / tasks.length) * 100);
        if (badgeEl) {
          badgeEl.textContent = doneCount + ' / ' + tasks.length + ' Ready';
          badgeEl.classList.toggle('m-chip--teal', doneCount === tasks.length);
          badgeEl.classList.toggle('m-chip--yellow', doneCount !== tasks.length);
        }
        if (fillEl) {
          fillEl.style.width = pct + '%';
          fillEl.classList.toggle('has-progress', pct > 0 && pct < 100);
        }
        if (barEl) barEl.setAttribute('aria-valuenow', String(pct));
      }

      checklistEl.innerHTML = tasks.map((t) => {
        const checked = Boolean(savedState[t.id]);
        return (
          '<label class="check-item mi-squash' + (checked ? ' done' : '') + '" data-mi="toggle-squash">' +
            '<input type="checkbox" data-task-id="' + escapeHtml(t.id) + '"' + (checked ? ' checked' : '') + '>' +
            '<span class="check-item-text">' + escapeHtml(t.text) + '</span>' +
          '</label>'
        );
      }).join('');

      qsa('input[type="checkbox"]', checklistEl).forEach((cb) => {
        cb.addEventListener('change', () => {
          const id = cb.getAttribute('data-task-id');
          const row = cb.closest('.check-item');
          savedState[id] = cb.checked;
          if (row) {
            row.classList.toggle('done', cb.checked);
            triggerSquash(row);
          }
          saveChecklist();
          updateBadge();
        });
      });

      updateBadge();
    }
  }

  /* ========================================================================
     7. Section 03: #rivals Benchmark Tabs
     ======================================================================== */
  function initRivalsSection() {
    const tablist = qs('#rival-tablist');
    const host = qs('#rival-detail-host');
    const imgEl = qs('#rival-img');
    const capEl = qs('#rival-cap');
    const detailEl = qs('#rival-detail');
    const rivals = Array.isArray(DATA.rivals) ? DATA.rivals : [];
    if (!tablist || !host || !detailEl || !rivals.length) return;

    const buttons = qsa('[data-comp-key]', tablist);

    function renderRival(key) {
      const rival = rivals.find((r) => r.id === key) || rivals[0];
      if (!rival) return;
      if (imgEl) {
        imgEl.src = rival.img;
        imgEl.alt = rival.alt || rival.label;
      }
      if (capEl) {
        capEl.textContent = rival.cap || '';
      }
      setCardTone(detailEl, rival.tone || 'pink');
      const fieldsHtml = (rival.fields || []).map((f) =>
        '<div class="rival-field"><h4>' + escapeHtml(f.heading) + '</h4><p>' + escapeHtml(f.text) + '</p></div>'
      ).join('');
      detailEl.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px">' +
          '<span class="m-chip m-chip--ink">' + escapeHtml(rival.badge) + '</span>' +
          '<span class="m-chip">UP benchmark</span>' +
        '</div>' +
        '<h3 class="display h3" style="margin-top:12px">' + escapeHtml(rival.label) + '</h3>' +
        '<div class="rival-fields">' + fieldsHtml + '</div>';
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-comp-key');
        buttons.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
        positionTabPill(tablist);
        triggerSkeletonHandoff(host, () => renderRival(key));
      });
    });

    renderRival('kore');
  }

  /* ========================================================================
     8. Section 05: #creators Shortlists & 29-Creator CRM Directory
     ======================================================================== */
  function initCreatorsSection() {
    const creators = Array.isArray(DATA.creators) ? DATA.creators : [];
    const clusters = Array.isArray(DATA.clusters) ? DATA.clusters : [];

    // Cluster Shortlist Tabs
    const tablist = qs('#creator-cluster-tablist');
    const host = qs('#creator-cluster-host');
    const contentEl = qs('#creator-cluster-content');
    const photoImg = host ? qs('.creator-photo img', host) : null;

    if (tablist && host && contentEl && clusters.length) {
      const buttons = qsa('[data-creator-cluster]', tablist);

      function renderClusterShortlist(clusterId) {
        const cluster = clusters.find((c) => c.id === clusterId) || clusters[0];
        if (!cluster) return;
        const matched = creators.filter((c) => c.cluster === cluster.name);
        const topPick = matched.slice(0, 4);

        setCardTone(host, cluster.tone || 'teal');
        if (photoImg && cluster.img) {
          photoImg.src = cluster.img;
          photoImg.alt = cluster.alt || cluster.name;
        }

        const listHtml = topPick.map((cr) =>
          '<div class="creator-person">' +
            '<strong>' + escapeHtml(cr.name) + '</strong>' +
            '<a class="creator-tag" href="' + escapeHtml(cr.profileUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(cr.audience) + ' · ' + escapeHtml(cr.tier) + ' ↗</a>' +
            '<span>' + escapeHtml(cr.platform) + ' · ' + escapeHtml(cr.city) + '</span>' +
          '</div>'
        ).join('');

        contentEl.innerHTML =
          '<span class="m-chip m-chip--ink">' + escapeHtml(cluster.storeCount) + ' stores · ' + escapeHtml(cluster.name) + ' Shortlist (' + matched.length + ' creators)</span>' +
          '<h3 class="display h3" style="margin:10px 0 0">' + escapeHtml(cluster.cities) + '</h3>' +
          '<div class="creator-list">' + listHtml + '</div>' +
          '<p class="creator-mapped"><strong>Cluster play:</strong> ' + escapeHtml(cluster.loop) + '</p>';
      }

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.getAttribute('data-creator-cluster');
          buttons.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
          host.setAttribute('aria-labelledby', btn.id);
          positionTabPill(tablist);
          triggerSkeletonHandoff(host, () => renderClusterShortlist(cid));
        });
      });

      renderClusterShortlist('braj');
    }

    // 29-Creator Search & CRM Table
    const tbody = qs('#creator-table-body');
    const countBadge = qs('#creator-count-badge');
    const searchInput = qs('#cr-search');
    const citySelect = qs('#cr-city');
    const tierSelect = qs('#cr-tier');
    const barterCheck = qs('#cr-barter-only');

    if (!tbody) return;

    function filterAndRenderCreators() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const cityVal = citySelect ? citySelect.value : 'ALL';
      const tierVal = tierSelect ? tierSelect.value : 'ALL';
      const barterOnly = Boolean(barterCheck && barterCheck.checked);

      const filtered = creators.filter((c) => {
        if (q) {
          const hay = [c.name, c.handle, c.city, c.cluster, c.niche, c.store, c.code, c.angle, c.sourceTag].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (cityVal !== 'ALL') {
          if (!String(c.city || '').toLowerCase().includes(cityVal.toLowerCase())) return false;
        }
        if (tierVal !== 'ALL') {
          if (!String(c.tier || '').toLowerCase().includes(tierVal.toLowerCase())) return false;
        }
        if (barterOnly) {
          const b = String(c.barter || '').toLowerCase();
          if (!b.includes('yes') && !b.includes('erok') && !b.includes('barter')) return false;
        }
        return true;
      });

      if (countBadge) {
        countBadge.textContent = 'Showing ' + filtered.length + ' of ' + creators.length + ' Creators';
      }

      if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px">No creators match those filters — clear search or select All Tiers.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map((c) => {
        const isResearched = String(c.sourceTag || '').toLowerCase().includes('researched');
        const sourceBadge = isResearched
          ? '<span class="tag-ok" style="margin-top:4px">' + escapeHtml(c.sourceTag) + '</span>'
          : '<span class="tag-warn" style="margin-top:4px">' + escapeHtml(c.sourceTag || 'Vetted CRM') + '</span>';
        const barterClass = String(c.barter || '').toLowerCase().includes('yes') ? 'tag-ok' : 'tag-warn';

        return (
          '<tr>' +
            '<td>' +
              '<strong>' + escapeHtml(c.name) + '</strong><br>' +
              '<a class="m-link" href="' + escapeHtml(c.profileUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(c.handle) + ' ↗</a><br>' +
              sourceBadge +
            '</td>' +
            '<td><strong>' + escapeHtml(c.city) + '</strong><br><span style="font-size:0.8rem">' + escapeHtml(c.niche) + '</span></td>' +
            '<td><span class="tag-warn">' + escapeHtml(c.tier) + '</span><br><span class="tabular">' + escapeHtml(c.audience) + '</span><br><span style="font-size:0.75rem">' + escapeHtml(c.platform) + '</span></td>' +
            '<td class="tabular">' + formatINR(c.rate) + '</td>' +
            '<td><span class="' + barterClass + '">' + escapeHtml(c.barter) + '</span></td>' +
            '<td><strong>' + escapeHtml(c.store) + '</strong><br><span class="creator-tag" style="margin-top:4px">' + escapeHtml(c.code) + '</span></td>' +
            '<td>' + escapeHtml(c.angle) + '<br><span style="font-size:0.75rem;opacity:0.8">' + escapeHtml(c.status) + '</span></td>' +
          '</tr>'
        );
      }).join('');
    }

    initSearchExpand('cr-search-wrap', 'cr-search', 'cr-search-clear', filterAndRenderCreators);
    if (citySelect) citySelect.addEventListener('change', filterAndRenderCreators);
    if (tierSelect) tierSelect.addEventListener('change', filterAndRenderCreators);
    if (barterCheck) {
      barterCheck.addEventListener('change', () => {
        triggerSquash(barterCheck.closest('.mi-squash'));
        filterAndRenderCreators();
      });
    }

    filterAndRenderCreators();
  }

  /* ========================================================================
     9. Section 06: #geography Clusters & 65-Store Directory
     ======================================================================== */
  function initGeographySection() {
    const stores = Array.isArray(DATA.stores) ? DATA.stores : [];
    const clusters = Array.isArray(DATA.clusters) ? DATA.clusters : [];

    const clusterListEl = qs('#geo-cluster-list');
    const detailHost = qs('#geo-detail-host');
    const detailContent = qs('#geo-detail-content');

    const tbody = qs('#store-table-body');
    const countBadge = qs('#store-count-badge');
    const searchInput = qs('#store-search');
    const clusterSelect = qs('#store-cluster');
    const brandSelect = qs('#store-brand');
    const tierSelect = qs('#store-tier');
    const anchorCheck = qs('#store-anchor-only');
    const resetBtn = qs('#reset-cluster-btn');

    function renderClusterCard(clusterId) {
      if (!detailHost || !detailContent || !clusters.length) return;
      const cl = clusters.find((c) => c.id === clusterId) || clusters[0];
      if (!cl) return;
      setCardTone(detailHost, cl.tone || 'teal');
      detailContent.innerHTML =
        '<div class="geo-detail-top">' +
          '<div><span class="eyebrow">Cluster</span><h3 class="display h3">' + escapeHtml(cl.name) + '</h3></div>' +
          '<span class="m-chip m-chip--ink">' + escapeHtml(cl.storeCount) + ' stores</span>' +
        '</div>' +
        '<div class="geo-photo" style="margin-top:12px">' +
          '<img src="' + escapeHtml(cl.img) + '" alt="' + escapeHtml(cl.alt || cl.name) + '" loading="lazy">' +
        '</div>' +
        '<p class="geo-cities" style="margin-top:12px">' + escapeHtml(cl.cities) + '</p>' +
        '<div class="geo-loop" style="margin-top:12px"><span>Weekend loop</span>' + escapeHtml(cl.loop) + '</div>' +
        '<p class="geo-note" style="margin-top:12px">' + escapeHtml(cl.note) + '</p>';
    }

    function filterAndRenderStores() {
      if (!tbody) return;
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const clusterVal = clusterSelect ? clusterSelect.value : 'ALL';
      const brandVal = brandSelect ? brandSelect.value : 'ALL';
      const tierVal = tierSelect ? tierSelect.value : 'ALL';
      const anchorOnly = Boolean(anchorCheck && anchorCheck.checked);

      const filtered = stores.filter((s) => {
        if (q) {
          const hay = [s.name, s.brand, s.city, s.rawCity, s.cluster, s.phone, s.email, s.action].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (clusterVal !== 'ALL' && s.cluster !== clusterVal) return false;
        if (brandVal !== 'ALL' && s.brand !== brandVal) return false;
        if (tierVal !== 'ALL' && s.tier !== tierVal) return false;
        if (anchorOnly && s.tier !== 'Tier A') return false;
        return true;
      });

      if (countBadge) {
        countBadge.textContent = 'Showing ' + filtered.length + ' of ' + stores.length + ' Stores';
      }

      if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px">No stores match those filters — click "Show All 65" to reset.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map((s) => {
        const trackBadge = s.tier === 'Tier A'
          ? '<span class="tag-ok">M1 WEEKLY HUB</span>'
          : (s.tier === 'Tier B'
            ? '<span class="creator-tag">M2 BI-WEEKLY</span>'
            : '<span class="tag-warn">M3 BARTER DROP</span>');
        const brandTone = s.brand === 'EROK' ? 'tag-warn' : (s.brand === 'TEK EASY' ? 'tag-ok' : 'creator-tag');

        return (
          '<tr>' +
            '<td class="tabular">' + escapeHtml(s.id) + '</td>' +
            '<td><strong>' + escapeHtml(s.name) + '</strong><br><span style="font-size:0.75rem;opacity:0.8">' + escapeHtml(s.tierFull) + '</span></td>' +
            '<td><span class="' + brandTone + '">' + escapeHtml(s.brand) + '</span></td>' +
            '<td><strong>' + escapeHtml(s.city) + '</strong><br><span style="font-size:0.75rem">' + escapeHtml(s.cluster) + '</span></td>' +
            '<td class="tabular">' + escapeHtml(s.phone) + '</td>' +
            '<td>' + trackBadge + '</td>' +
            '<td>' + escapeHtml(s.action) + '</td>' +
          '</tr>'
        );
      }).join('');
    }

    if (clusterListEl) {
      const clusterBtns = qsa('[data-cluster-id]', clusterListEl);
      clusterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.getAttribute('data-cluster-id');
          clusterBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
          triggerSkeletonHandoff(detailHost, () => renderClusterCard(cid));
          const cl = clusters.find((c) => c.id === cid);
          if (cl && clusterSelect) {
            clusterSelect.value = cl.name;
            filterAndRenderStores();
          }
        });
      });
      renderClusterCard('braj');
    }

    initSearchExpand('store-search-wrap', 'store-search', 'store-search-clear', filterAndRenderStores);
    if (clusterSelect) clusterSelect.addEventListener('change', filterAndRenderStores);
    if (brandSelect) brandSelect.addEventListener('change', filterAndRenderStores);
    if (tierSelect) tierSelect.addEventListener('change', filterAndRenderStores);
    if (anchorCheck) {
      anchorCheck.addEventListener('change', () => {
        triggerSquash(anchorCheck.closest('.mi-squash'));
        filterAndRenderStores();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (searchInput) {
          searchInput.value = '';
          const wrap = qs('#store-search-wrap');
          const clearBtn = qs('#store-search-clear');
          if (wrap) wrap.classList.remove('is-expanded', 'has-value');
          if (clearBtn) clearBtn.hidden = true;
        }
        if (clusterSelect) clusterSelect.value = 'ALL';
        if (brandSelect) brandSelect.value = 'ALL';
        if (tierSelect) tierSelect.value = 'ALL';
        if (anchorCheck) anchorCheck.checked = false;
        filterAndRenderStores();
      });
    }

    filterAndRenderStores();
  }

  /* ========================================================================
     10. Section 07: #playbook (5 Hooks)
     ======================================================================== */
  function initPlaybookSection() {
    const tablist = qs('#pillar-tablist');
    const host = qs('#pillar-panel-host');
    const contentEl = qs('#pillar-panel-content');
    const pillars = Array.isArray(DATA.pillars) ? DATA.pillars : [];
    if (!tablist || !host || !contentEl || !pillars.length) return;

    const buttons = qsa('[data-pillar-id]', tablist);

    function renderPillar(id) {
      const p = pillars.find((item) => item.id === id) || pillars[0];
      if (!p) return;
      setCardTone(host, p.tone || 'pink');
      const chipsHtml = (p.chips || []).map((ch, idx) =>
        '<span class="m-chip' + (idx === 0 ? ' m-chip--yellow' : '') + '">' + escapeHtml(ch) + '</span>'
      ).join('');

      contentEl.innerHTML =
        '<div class="pillar-copy">' +
          '<span class="m-chip m-chip--ink">Pillar ' + escapeHtml(p.num) + ' / 05 · ' + escapeHtml(p.duration) + '</span>' +
          '<h3 class="display h3">' + escapeHtml(p.title) + '</h3>' +
          '<blockquote class="pillar-hook"><span>Hook · 0–3 sec</span>' + escapeHtml(p.hook) + '</blockquote>' +
          '<p class="pillar-proof"><strong>Proof shot:</strong> ' + escapeHtml(p.proof) + '</p>' +
          '<p class="pillar-why"><strong>Why it works:</strong> ' + escapeHtml(p.why) + '</p>' +
          '<div class="pillar-chips">' + chipsHtml + '</div>' +
        '</div>' +
        '<div class="pillar-media">' +
          '<div class="media-frame media-frame--phone">' +
            '<img src="' + escapeHtml(p.img) + '" alt="' + escapeHtml(p.alt || p.title) + '" loading="lazy">' +
          '</div>' +
        '</div>';
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-pillar-id');
        buttons.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
        host.setAttribute('aria-labelledby', btn.id);
        positionTabPill(tablist);
        triggerSkeletonHandoff(host, () => renderPillar(pid));
      });
    });

    renderPillar('emi');
  }

  /* ========================================================================
     11. Shared Accessible Lightbox Modal (#media-modal)
     ======================================================================== */
  const modalController = (function () {
    let lastFocused = null;
    let initialized = false;
    let activeCleanup = null;

    function getEls() {
      return {
        modal: qs('#media-modal'),
        closeBtn: qs('#media-modal-close'),
        pillEl: qs('#media-modal-pill'),
        titleEl: qs('#media-modal-title'),
        bodyEl: qs('#media-modal-body'),
        extLink: qs('#media-modal-external')
      };
    }

    function runCleanup() {
      if (typeof activeCleanup === 'function') {
        try { activeCleanup(); } catch (err) {}
        activeCleanup = null;
      }
    }

    function close() {
      runCleanup();
      const { modal, bodyEl, extLink } = getEls();
      if (!modal || modal.hidden) return;
      modal.hidden = true;
      if (bodyEl) bodyEl.innerHTML = '';
      if (extLink) {
        extLink.hidden = true;
        extLink.removeAttribute('href');
      }
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
      lastFocused = null;
    }

    function ensureInit() {
      if (initialized) return;
      initialized = true;
      const { modal, closeBtn } = getEls();
      if (!modal) return;

      if (closeBtn) {
        closeBtn.addEventListener('click', close);
      }
      modal.addEventListener('click', (e) => {
        if (e.target === modal) close();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.hidden) {
          e.preventDefault();
          close();
        }
      });
    }

    function open({ pill, title, bodyHtml, externalUrl, externalLabel, onClose }) {
      ensureInit();
      runCleanup();
      activeCleanup = typeof onClose === 'function' ? onClose : null;
      const { modal, closeBtn, pillEl, titleEl, bodyEl, extLink } = getEls();
      if (!modal) return;
      lastFocused = document.activeElement;
      if (pillEl) pillEl.textContent = pill || 'PREVIEW';
      if (titleEl) titleEl.textContent = title || 'Preview';
      if (bodyEl) bodyEl.innerHTML = bodyHtml || '';
      if (extLink) {
        if (externalUrl) {
          extLink.href = externalUrl;
          extLink.textContent = externalLabel || 'Watch on YouTube ↗';
          extLink.hidden = false;
        } else {
          extLink.hidden = true;
        }
      }
      modal.hidden = false;
      if (closeBtn) closeBtn.focus();
    }

    return { open, close };
  })();

  /* ========================================================================
     12. Section 08: #city-studio 14 Mockups Filter + Lightbox
     ======================================================================== */
  function initMockupsGallery() {
    const grid = qs('#creatives-grid');
    const catBtns = qsa('[data-mock-cat]');
    const mockups = Array.isArray(DATA.mockups) ? DATA.mockups : [];
    if (!grid || !mockups.length) return;

    function fillToCardClass(fill) {
      if (fill === 'fill-pink') return 'm-card--pink';
      if (fill === 'fill-teal') return 'm-card--teal';
      if (fill === 'fill-yellow') return 'm-card--yellow';
      return 'm-card--white';
    }

    function renderMockups(cat) {
      const items = cat === 'ALL' ? mockups : mockups.filter((m) => m.cat === cat);
      grid.innerHTML = items.map((m) =>
        '<button type="button" class="m-card ' + fillToCardClass(m.fill) + ' mockup-card mi-velocity-tilt" data-mi="velocity-tilt" data-mock-id="' + escapeHtml(m.id) + '">' +
          '<img class="mockup-thumb" src="' + escapeHtml(m.img) + '" alt="' + escapeHtml(m.title) + '" loading="lazy">' +
          '<div>' +
            '<span class="m-chip m-chip--ink" style="margin-bottom:8px">' + escapeHtml(m.pill) + '</span>' +
            '<h4 class="display h4" style="margin:0 0 6px">' + escapeHtml(m.title) + '</h4>' +
            '<p style="margin:0;font-size:var(--text-xs);font-weight:700;line-height:1.4">' + escapeHtml(m.hook) + '</p>' +
          '</div>' +
          '<span class="m-chip m-chip--white" style="width:100%;justify-content:space-between">' +
            '<span>' + escapeHtml(m.code) + '</span><span>Inspect →</span>' +
          '</span>' +
        '</button>'
      ).join('');
    }

    grid.addEventListener('click', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('[data-mock-id]') : null;
      if (!card) return;
      const id = Number(card.getAttribute('data-mock-id'));
      const m = mockups.find((item) => item.id === id);
      if (!m) return;

      const bodyHtml =
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;align-items:start">' +
          '<div class="m-card" style="padding:10px"><img src="' + escapeHtml(m.img) + '" alt="' + escapeHtml(m.title) + '" style="width:100%;max-height:520px;object-fit:contain;border-radius:6px"></div>' +
          '<div style="display:grid;gap:12px">' +
            '<div class="m-card m-card--yellow" style="padding:14px"><span class="eyebrow">0–3s Creator Hook</span><p style="margin:6px 0 0;font-weight:800">' + escapeHtml(m.hook) + '</p></div>' +
            '<div class="m-card m-card--white" style="padding:14px"><span class="eyebrow">Store CTA &amp; Distribution</span><p style="margin:6px 0 0">' + escapeHtml(m.cta) + '</p></div>' +
            '<div class="m-card m-card--teal" style="padding:14px"><span class="eyebrow">Why It Converts UP</span><p style="margin:6px 0 0">' + escapeHtml(m.why) + '</p></div>' +
            '<span class="m-chip m-chip--ink">Tracking &amp; Compliance: ' + escapeHtml(m.code) + '</span>' +
          '</div>' +
        '</div>';

      modalController.open({
        pill: m.pill,
        title: m.title,
        bodyHtml,
        externalUrl: null
      });
    });

    catBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-mock-cat') || 'ALL';
        catBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        renderMockups(cat);
      });
    });

    renderMockups('ALL');
  }

  /* ========================================================================
     13. Section 09: #o2o 4-Step Loop
     ======================================================================== */
  function initO2OSection() {
    const tablist = qs('#o2o-tablist');
    const host = qs('#o2o-panel-host');
    const contentEl = qs('#o2o-panel-content');
    const steps = Array.isArray(DATA.o2oSteps) ? DATA.o2oSteps : [];
    if (!tablist || !host || !contentEl || !steps.length) return;

    const buttons = qsa('[data-o2o-id]', tablist);

    function renderStep(id) {
      const s = steps.find((item) => item.id === id) || steps[0];
      if (!s) return;
      setCardTone(host, s.tone || 'pink');
      const chipsHtml = (s.chips || []).map((ch, idx) =>
        '<span class="m-chip' + (idx === 0 ? ' m-chip--yellow' : '') + '">' + escapeHtml(ch) + '</span>'
      ).join('');

      contentEl.innerHTML =
        '<div class="o2o-copy">' +
          '<span class="m-chip m-chip--ink">Step ' + escapeHtml(s.num) + ' / 04 · ' + escapeHtml(s.timing) + '</span>' +
          '<h3 class="display h3">' + escapeHtml(s.title) + '</h3>' +
          '<p class="o2o-body">' + escapeHtml(s.headline) + '</p>' +
          '<p class="o2o-detail">' + escapeHtml(s.detail) + '</p>' +
          '<div class="pillar-chips">' + chipsHtml + '</div>' +
        '</div>' +
        '<div class="o2o-media">' +
          '<div class="media-frame">' +
            '<img src="' + escapeHtml(s.img) + '" alt="' + escapeHtml(s.alt || s.title) + '" loading="lazy">' +
          '</div>' +
        '</div>';
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.getAttribute('data-o2o-id');
        buttons.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
        host.setAttribute('aria-labelledby', btn.id);
        positionTabPill(tablist);
        triggerSkeletonHandoff(host, () => renderStep(sid));
      });
    });

    renderStep('reel');
  }

  /* ========================================================================
     14. Section 10: #examples 21st.dev Strategy Reels + 16 Video Benchmarks
     ======================================================================== */
  function initExamplesSection() {
    const grid = qs('#examples-grid');
    const countBadge = qs('#examples-count-badge');
    const catBtns = qsa('[data-video-cat]');
    const examples = Array.isArray(DATA.videoExamples) ? DATA.videoExamples : [];
    if (!grid || !examples.length) return;

    let activeCat = 'ALL';

    function renderExamples() {
      const list = activeCat === 'ALL'
        ? examples
        : examples.filter((ex) => ex.cat === activeCat);

      if (countBadge) {
        countBadge.textContent = 'Showing ' + list.length + ' of ' + examples.length + ' Videos';
      }

      grid.innerHTML = list.map((ex) => {
        const linkLabel = ex.is21stReel ? 'Open in 21st.dev ↗' : 'Watch on YouTube ↗';
        const ariaVerb = ex.is21stReel ? 'Play interactive 21st.dev Reel ' : 'Play ';
        return (
          '<article class="m-card m-card--clip example-card mi-velocity-tilt" data-mi="velocity-tilt" data-example-id="' + escapeHtml(ex.id) + '">' +
            '<div class="example-media">' +
              '<button type="button" class="example-play" data-play-example="' + escapeHtml(ex.id) + '" aria-label="' + ariaVerb + escapeHtml(ex.title) + ' by ' + escapeHtml(ex.handle) + '">' +
                '<img src="' + escapeHtml(ex.thumb) + '" alt="' + escapeHtml(ex.title) + '" loading="lazy">' +
                '<span class="example-play-tag">' + escapeHtml(ex.tag) + '</span>' +
                '<span class="example-play-btn" aria-hidden="true">' +
                  '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"></polygon></svg>' +
                '</span>' +
              '</button>' +
            '</div>' +
            '<div class="example-body">' +
              '<div class="example-tags">' +
                '<span class="m-chip m-chip--ink">' + escapeHtml(ex.kind) + '</span>' +
                '<span class="example-stat">' + escapeHtml(ex.viewsText) + ' · ' + escapeHtml(ex.dateText) + '</span>' +
              '</div>' +
              '<h3 class="display example-title">' + escapeHtml(ex.title) + '</h3>' +
              '<p class="example-channel">' + escapeHtml(ex.channel) + ' (' + escapeHtml(ex.handle) + ')</p>' +
              '<p class="example-hook"><strong>Strategy Fit:</strong> ' + escapeHtml(ex.hookForUp) + '</p>' +
              '<div class="example-foot">' +
                '<span class="example-pillar">' + escapeHtml(ex.pillarLabel) + '</span>' +
                '<a class="m-link example-link" href="' + escapeHtml(ex.url) + '" target="_blank" rel="noopener noreferrer">' + linkLabel + '</a>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    if (catBtns.length) {
      catBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCat = btn.getAttribute('data-video-cat') || 'ALL';
          triggerSquash(btn);
          catBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
          renderExamples();
        });
      });
    }

    grid.addEventListener('click', (e) => {
      const playBtn = e.target && e.target.closest ? e.target.closest('[data-play-example]') : null;
      if (!playBtn) return;
      const id = Number(playBtn.getAttribute('data-play-example'));
      const ex = examples.find((item) => item.id === id);
      if (!ex) return;

      if (ex.is21stReel && Array.isArray(ex.frames) && ex.frames.length) {
        const frames = ex.frames;
        let curIdx = 0;
        let playing = !prefersReducedMotion();
        let timer = null;

        const barsHtml = frames.map((f, i) =>
          '<button type="button" class="reel-bar' + (i === 0 ? ' is-active' : '') + '" data-reel-idx="' + i + '" aria-label="Jump to ' + escapeHtml(f.label) + '"><span class="reel-bar-fill"></span></button>'
        ).join('');

        const scenesHtml = frames.map((f, i) =>
          '<button type="button" class="reel-scene-btn' + (i === 0 ? ' is-active' : '') + '" data-reel-idx="' + i + '">' +
            '<span><strong>' + escapeHtml(f.label) + '</strong><br><span style="font-size:0.75rem;font-weight:700">' + escapeHtml(f.note) + '</span></span>' +
            '<span class="m-chip m-chip--ink" style="flex:none">' + escapeHtml(f.block) + '</span>' +
          '</button>'
        ).join('');

        const bodyHtml =
          '<div class="reel-player-layout">' +
            '<div class="reel-phone-stage">' +
              '<div class="reel-bars">' + barsHtml + '</div>' +
              '<div class="reel-viewport">' +
                '<img id="reel-stage-img" src="' + escapeHtml(frames[0].img) + '" alt="' + escapeHtml(frames[0].label) + '">' +
              '</div>' +
              '<div class="reel-controls">' +
                '<button type="button" id="reel-prev-btn" class="m-btn m-btn--sm m-btn--white">← Prev</button>' +
                '<button type="button" id="reel-play-btn" class="m-btn m-btn--sm m-btn--yellow">' + (playing ? 'Pause' : 'Play') + '</button>' +
                '<button type="button" id="reel-next-btn" class="m-btn m-btn--sm m-btn--white">Next →</button>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
                '<span class="m-chip m-chip--ink">' + escapeHtml(ex.handle) + '</span>' +
                '<span class="m-chip m-chip--teal">' + escapeHtml(ex.viewsText) + '</span>' +
                '<span class="m-chip m-chip--yellow">' + escapeHtml(ex.pillarLabel) + '</span>' +
              '</div>' +
              '<div class="m-card m-card--white" style="padding:14px;margin-top:12px">' +
                '<span class="eyebrow">21st.dev Strategy Blueprint</span>' +
                '<p style="margin:6px 0 0;font-weight:700;font-size:0.9rem">' + escapeHtml(ex.hookForUp) + '</p>' +
              '</div>' +
              '<div class="reel-scene-list" id="reel-scene-list">' + scenesHtml + '</div>' +
            '</div>' +
          '</div>';

        modalController.open({
          pill: ex.tag + ' · ' + ex.viewsText,
          title: ex.title,
          bodyHtml,
          externalUrl: ex.url,
          externalLabel: 'Open in 21st.dev Editor ↗',
          onClose: () => {
            window.clearInterval(timer);
            timer = null;
          }
        });

        function showFrame(nextIdx) {
          curIdx = (nextIdx + frames.length) % frames.length;
          const imgEl = qs('#reel-stage-img');
          const f = frames[curIdx];
          if (imgEl && f) {
            imgEl.src = f.img;
            imgEl.alt = f.label;
          }
          qsa('.reel-bar').forEach((b, i) => {
            b.classList.toggle('is-done', i < curIdx);
            b.classList.toggle('is-active', i === curIdx);
          });
          qsa('.reel-scene-btn').forEach((b, i) => {
            b.classList.toggle('is-active', i === curIdx);
          });
        }

        function resetTimer() {
          window.clearInterval(timer);
          if (playing) {
            timer = window.setInterval(() => showFrame(curIdx + 1), 2400);
          }
        }

        qsa('[data-reel-idx]').forEach((el) => {
          el.addEventListener('click', () => {
            showFrame(Number(el.getAttribute('data-reel-idx')));
            resetTimer();
          });
        });

        const prevBtn = qs('#reel-prev-btn');
        const nextBtn = qs('#reel-next-btn');
        const toggleBtn = qs('#reel-play-btn');
        if (prevBtn) prevBtn.addEventListener('click', () => { showFrame(curIdx - 1); resetTimer(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { showFrame(curIdx + 1); resetTimer(); });
        if (toggleBtn) {
          toggleBtn.addEventListener('click', () => {
            playing = !playing;
            toggleBtn.textContent = playing ? 'Pause' : 'Play';
            resetTimer();
          });
        }

        resetTimer();
        return;
      }

      const bodyHtml =
        '<div class="modal-embed-wrap">' +
          '<iframe src="' + escapeHtml(ex.embedUrl) + '" title="' + escapeHtml(ex.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        '</div>' +
        '<div style="display:grid;gap:10px;margin-top:14px">' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
            '<span class="m-chip m-chip--ink">' + escapeHtml(ex.handle) + '</span>' +
            '<span class="m-chip m-chip--teal">' + escapeHtml(ex.viewsText) + '</span>' +
            '<span class="m-chip m-chip--yellow">' + escapeHtml(ex.pillarLabel) + '</span>' +
          '</div>' +
          '<div class="m-card m-card--white" style="padding:14px">' +
            '<span class="eyebrow">Copy for UP Playbook</span>' +
            '<p style="margin:6px 0 0;font-weight:700">' + escapeHtml(ex.hookForUp) + '</p>' +
          '</div>' +
        '</div>';

      modalController.open({
        pill: ex.tag + ' · ' + ex.viewsText,
        title: ex.title,
        bodyHtml,
        externalUrl: ex.url,
        externalLabel: 'Watch on YouTube ↗'
      });
    });

    renderExamples();
  }

  /* ========================================================================
     15. Section 12: #money Option-A ROI Simulator + Hold-to-Confirm
     ======================================================================== */
  function initMoneySimulator() {
    const presets = DATA.budgetPresets || {};
    const presetBtns = qsa('[data-preset]');
    const tierChip = qs('#calc-tier-chip');
    const coopInput = qs('#coop');
    const coopVal = qs('#coop-val');
    const ordersInput = qs('#orders');
    const ordersVal = qs('#orders-val');
    const profitInput = qs('#profit');
    const profitVal = qs('#profit-val');
    const resetBtn = qs('#reset-calc-btn');
    const receiptHost = qs('#receipt-host');
    const activityBarsHost = qs('#activity-bars');

    if (!presetBtns.length || !coopInput || !ordersInput || !profitInput || !presets.pilot) return;

    let activePresetKey = 'pilot';

    function renderSimulator() {
      const preset = presets[activePresetKey] || presets.pilot;
      const coopPct = Number(coopInput.value);
      const orders = Number(ordersInput.value);
      const profitPerOrder = Number(profitInput.value);

      if (coopVal) coopVal.textContent = coopPct + '%';
      if (ordersVal) ordersVal.textContent = String(orders);
      if (profitVal) profitVal.textContent = formatINR(profitPerOrder);

      const isDefaultProfitInputs =
        orders === preset.defaultOrders && profitPerOrder === preset.defaultProfitPerOrder;
      const storeProfit = isDefaultProfitInputs
        ? preset.exactStoreProfit
        : Math.round(orders * profitPerOrder);

      const partnerSupport = Math.round(preset.activityValue * (coopPct / 100));
      const cashNeeded = preset.activityValue + preset.gst - partnerSupport;
      const realCost = cashNeeded + preset.erokStockCost;
      const netSurplus = storeProfit - realCost;
      const roiCash = cashNeeded > 0 ? (storeProfit / cashNeeded) : 0;
      const roiReal = realCost > 0 ? (storeProfit / realCost) : 0;
      const breakEvenOrders = profitPerOrder > 0 ? Math.ceil(realCost / profitPerOrder) : 0;
      const isWorkbookExact = isDefaultProfitInputs && coopPct === preset.defaultCoopPct;

      if (tierChip) {
        tierChip.textContent = preset.name + ' · ' + preset.phaseLabel;
      }

      if (receiptHost) {
        const linesHtml = (preset.lines || []).map((ln) =>
          '<div class="receipt-row"><span>' + escapeHtml(ln.label) + '</span><span>' + formatINR(ln.amount) + '</span></div>'
        ).join('');

        receiptHost.innerHTML =
          '<div class="receipt-head">' +
            '<div>' +
              '<span class="eyebrow" style="color:var(--yellow)">Live receipt</span>' +
              '<h3 class="display h3">' + escapeHtml(preset.name) + ' · ' + escapeHtml(preset.phaseLabel) + '</h3>' +
            '</div>' +
            '<span class="m-chip m-chip--yellow">' + (isWorkbookExact ? 'Workbook exact' : 'Custom mix') + '</span>' +
          '</div>' +
          '<div class="receipt-list">' +
            linesHtml +
            '<div class="receipt-row"><span>GST on taxable lines</span><span>' + formatINR(preset.gst) + '</span></div>' +
            '<div class="receipt-row"><span>Brand partner support (' + coopPct + '%)</span><span>−' + formatINR(partnerSupport) + '</span></div>' +
          '</div>' +
          '<div class="receipt-total">' +
            '<div>' +
              '<div class="label">Cash needed</div>' +
              '<div class="big">' + formatINR(cashNeeded) + '</div>' +
            '</div>' +
            '<div style="text-align:right">' +
              '<div class="label">Total real cost</div>' +
              '<div style="font-family:var(--font-display-stack);font-size:1.3rem;font-weight:800;line-height:1.1">' + formatINR(realCost) + '</div>' +
              '<div style="font-size:var(--text-xs);font-weight:700">incl. ' + formatINR(preset.erokStockCost) + ' EROK stock (' + escapeHtml(preset.erokUnits) + 'u)</div>' +
            '</div>' +
          '</div>' +
          '<div class="receipt-kpis">' +
            '<div class="receipt-kpi"><strong>' + formatINR(storeProfit) + '</strong><span>Store profit (' + orders + ' orders)</span></div>' +
            '<div class="receipt-kpi"><strong>' + (netSurplus >= 0 ? '+' : '') + formatINR(netSurplus) + '</strong><span>Net surplus after EROK stock</span></div>' +
            '<div class="receipt-kpi"><strong>' + roiCash.toFixed(2) + 'x</strong><span>Profit per ₹1 cash · ' + roiReal.toFixed(2) + 'x on real cost</span></div>' +
            '<div class="receipt-kpi"><strong>' + breakEvenOrders + '</strong><span>Orders needed to break even</span></div>' +
          '</div>' +
          '<p class="receipt-note">Cash = activity (' + formatINR(preset.activityValue) + ') + GST − brand partner support. Real cost adds free EROK stock at ₹900/unit.</p>';
      }

      if (activityBarsHost) {
        const dynamicBreakdown = [
          { label: 'Activity Value', amount: preset.activityValue, tone: 'yellow' },
          { label: '18% GST (Taxable)', amount: preset.gst, tone: 'white' },
          { label: 'OEM Co-Op (' + coopPct + '%)', amount: partnerSupport, tone: 'white' },
          { label: 'Actual Cash', amount: cashNeeded, tone: 'pink' },
          { label: 'EROK Stock (' + preset.erokUnits + 'u)', amount: preset.erokStockCost, tone: 'yellow' },
          { label: 'Store Profit', amount: storeProfit, tone: 'teal' }
        ];
        const maxAmt = Math.max(1, ...dynamicBreakdown.map((b) => Math.abs(b.amount)));

        const barsHtml = dynamicBreakdown.map((b) => {
          const pct = Math.max(8, Math.round((Math.abs(b.amount) / maxAmt) * 100));
          return (
            '<div class="m-bar-row">' +
              '<div class="m-bar-label">' + escapeHtml(b.label) + '</div>' +
              '<div class="m-bar-track"><div class="m-bar-fill fill-' + escapeHtml(b.tone) + '" style="width:' + pct + '%">' + formatINR(b.amount) + '</div></div>' +
            '</div>'
          );
        }).join('');

        activityBarsHost.innerHTML =
          '<div>' +
            '<span class="eyebrow">Where the activity value goes</span>' +
            '<h3 class="display h3" style="margin-top:6px">' + escapeHtml(preset.name) + ' · ' + formatLakhs(preset.activityValue) + '</h3>' +
            '<p style="margin-top:8px">Transparent activity, GST, OEM co-op credit, actual cash, EROK stock, and projected store profit.</p>' +
          '</div>' +
          '<div class="m-bar-chart" role="img" aria-label="Activity value and profit breakdown">' + barsHtml + '</div>';
      }
    }

    function applyPreset(key) {
      const preset = presets[key] || presets.pilot;
      activePresetKey = preset.key || key;
      presetBtns.forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('data-preset') === activePresetKey ? 'true' : 'false'));
      coopInput.value = String(preset.defaultCoopPct);
      ordersInput.value = String(preset.defaultOrders);
      profitInput.value = String(preset.defaultProfitPerOrder);
      renderSimulator();
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyPreset(btn.getAttribute('data-preset'));
      });
    });

    [coopInput, ordersInput, profitInput].forEach((input) => {
      input.addEventListener('input', renderSimulator);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => applyPreset(activePresetKey));
    }

    // Hold to Confirm (#hold-lock-pilot)
    const holdBtn = qs('#hold-lock-pilot');
    const holdStatus = qs('#hold-confirm-status');
    if (holdBtn) {
      const labelEl = qs('.hold-label', holdBtn);
      let holdRaf = 0;
      let holdStart = 0;
      let isHolding = false;
      const HOLD_MS = 900;

      function setProgress(ratio) {
        const clamped = Math.max(0, Math.min(1, ratio));
        holdBtn.style.setProperty('--hold-progress', clamped.toFixed(3));
        holdBtn.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
      }

      function unlockHold() {
        holdBtn.setAttribute('data-confirmed', 'false');
        setProgress(0);
        if (labelEl) labelEl.textContent = 'Hold to Lock M1 Pilot Budget';
        if (holdStatus) {
          holdStatus.textContent = 'Press & hold button (or Space/Enter) for 0.9s to lock this budget tier for Day-1 approval.';
        }
      }

      function confirmHold() {
        isHolding = false;
        window.cancelAnimationFrame(holdRaf);
        holdBtn.setAttribute('data-confirmed', 'true');
        setProgress(1);
        const preset = presets[activePresetKey] || presets.pilot;
        const coopPct = Number(coopInput.value);
        const orders = Number(ordersInput.value);
        const cashNeeded = preset.activityValue + preset.gst - Math.round(preset.activityValue * (coopPct / 100));
        if (labelEl) labelEl.textContent = 'Budget Locked ✓ (Click to Reset)';
        if (holdStatus) {
          holdStatus.textContent = 'Locked: ' + preset.name + ' (' + formatINR(cashNeeded) + ' cash · ' + orders + ' target orders) ready for Day-1 sign-off.';
        }
      }

      function tickHold(now) {
        if (!isHolding) return;
        const elapsed = now - holdStart;
        const ratio = elapsed / HOLD_MS;
        setProgress(ratio);
        if (ratio >= 1) {
          confirmHold();
        } else {
          holdRaf = window.requestAnimationFrame(tickHold);
        }
      }

      function startHold() {
        if (holdBtn.getAttribute('data-confirmed') === 'true') return;
        if (isHolding) return;
        isHolding = true;
        holdStart = performance.now();
        if (prefersReducedMotion()) {
          confirmHold();
          return;
        }
        holdRaf = window.requestAnimationFrame(tickHold);
      }

      function cancelHold() {
        if (!isHolding) return;
        isHolding = false;
        window.cancelAnimationFrame(holdRaf);
        if (holdBtn.getAttribute('data-confirmed') !== 'true') {
          setProgress(0);
        }
      }

      holdBtn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (holdBtn.getAttribute('data-confirmed') === 'true') {
          unlockHold();
          return;
        }
        startHold();
      });
      holdBtn.addEventListener('pointerup', cancelHold);
      holdBtn.addEventListener('pointercancel', cancelHold);
      holdBtn.addEventListener('pointerleave', cancelHold);

      holdBtn.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (holdBtn.getAttribute('data-confirmed') === 'true') {
            if (!e.repeat) unlockHold();
            return;
          }
          startHold();
        }
      });
      holdBtn.addEventListener('keyup', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          cancelHold();
        }
      });
    }

    applyPreset('pilot');
  }

  /* ========================================================================
     16. Section 13: #roadmap 90-Day Gates & 12-Week Execution Table
     ======================================================================== */
  function initRoadmapSection() {
    const tablist = qs('#roadmap-tablist');
    const host = qs('#roadmap-panel-host');
    const contentEl = qs('#roadmap-panel-content');
    const barsEl = qs('#roadmap-phase-bars');
    const phases = DATA.roadmapPhases || {};

    if (tablist && host && contentEl && phases.d30) {
      const buttons = qsa('[data-roadmap-phase]', tablist);
      const phaseOrder = ['d30', 'd60', 'd90'];

      function renderPhase(phaseKey) {
        const p = phases[phaseKey] || phases.d30;
        if (!p) return;
        setCardTone(host, p.tone || 'pink');

        const actionsHtml = (p.actions || []).map((a) => '<li>' + escapeHtml(a) + '</li>').join('');
        const targetsHtml = (p.targets || []).map((t) =>
          '<div class="roadmap-target"><span>' + escapeHtml(t.label) + '</span><strong>' + escapeHtml(t.value) + '</strong></div>'
        ).join('');

        contentEl.innerHTML =
          '<span class="m-chip m-chip--ink">' + escapeHtml(p.daysLabel) + '</span>' +
          '<h3 class="display h3" style="margin-top:10px">' + escapeHtml(p.title) + '</h3>' +
          '<p class="roadmap-summary" style="margin-top:8px">' + escapeHtml(p.summary) + '</p>' +
          '<ul class="roadmap-actions" style="margin-top:12px">' + actionsHtml + '</ul>' +
          '<div class="roadmap-targets" style="margin-top:14px">' + targetsHtml + '</div>';

        if (barsEl) {
          const maxProfit = Math.max(1, ...phaseOrder.map((k) => (phases[k] ? phases[k].cumProfit : 0)));
          barsEl.innerHTML = phaseOrder.map((k, idx) => {
            const item = phases[k];
            if (!item) return '';
            const cashH = Math.max(10, Math.round((item.cumCash / maxProfit) * 100));
            const profH = Math.max(12, Math.round((item.cumProfit / maxProfit) * 100));
            const isActive = k === phaseKey;
            const dayNum = idx === 0 ? 'Day 30' : (idx === 1 ? 'Day 60' : 'Day 90');
            return (
              '<div class="phase-bar-group">' +
                '<div class="phase-bar-pair">' +
                  '<div class="phase-bar phase-bar--cash" style="height:' + cashH + '%;' + (isActive ? 'outline:3px solid var(--ink)' : 'opacity:0.8') + '"><span class="phase-bar-value">' + formatLakhs(item.cumCash) + '</span></div>' +
                  '<div class="phase-bar phase-bar--profit" style="height:' + profH + '%;' + (isActive ? 'outline:3px solid var(--ink)' : 'opacity:0.8') + '"><span class="phase-bar-value">' + formatLakhs(item.cumProfit) + '</span></div>' +
                '</div>' +
                '<span class="phase-bar-label">' + dayNum + (isActive ? ' ★' : '') + '</span>' +
              '</div>'
            );
          }).join('');
        }
      }

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const pk = btn.getAttribute('data-roadmap-phase');
          buttons.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
          host.setAttribute('aria-labelledby', btn.id);
          positionTabPill(tablist);
          triggerSkeletonHandoff(host, () => renderPhase(pk));
        });
      });

      renderPhase('d30');
    }

    // 12-Week Execution Filter Table
    const tbody = qs('#roadmap-table-body');
    const weekBtns = qsa('[data-week-phase]');
    const weeks = Array.isArray(DATA.roadmapWeeks) ? DATA.roadmapWeeks : [];

    if (tbody && weeks.length) {
      function renderWeeks(phaseFilter) {
        const filtered = phaseFilter === 'ALL'
          ? weeks
          : weeks.filter((w) => String(w.phase || '').startsWith(phaseFilter));

        tbody.innerHTML = filtered.map((w) =>
          '<tr>' +
            '<td><strong>' + escapeHtml(w.week) + '</strong></td>' +
            '<td><span class="tag-warn">' + escapeHtml(w.phase) + '</span><br><span style="font-size:0.8rem">' + escapeHtml(w.clusters) + '</span></td>' +
            '<td>' + escapeHtml(w.actions) + '</td>' +
            '<td><strong>' + escapeHtml(w.deliverables) + '</strong><br><span style="font-size:0.75rem;opacity:0.85">Owner: ' + escapeHtml(w.owner) + '</span></td>' +
            '<td><span class="tag-ok">' + escapeHtml(w.gate) + '</span></td>' +
          '</tr>'
        ).join('');
      }

      weekBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const pf = btn.getAttribute('data-week-phase') || 'ALL';
          weekBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
          renderWeeks(pf);
        });
      });

      renderWeeks('ALL');
    }
  }

  /* ========================================================================
     17. Section 17: #launch Button-to-Progress (#btn-prepare-brief)
     ======================================================================== */
  function initLaunchButton() {
    const btn = qs('#btn-prepare-brief');
    const summary = qs('#brief-pack-summary');
    if (!btn) return;

    const labelSpan = qs('span', btn) || btn;
    let timer = 0;

    btn.addEventListener('click', () => {
      const state = btn.getAttribute('data-state') || 'idle';
      if (state === 'progress') return;
      if (state === 'done') {
        if (summary) summary.hidden = false;
        return;
      }

      if (prefersReducedMotion()) {
        btn.setAttribute('data-state', 'done');
        btn.style.setProperty('--btn-progress', '100%');
        labelSpan.textContent = 'Day-1 Brief Pack Ready ✓';
        if (summary) summary.hidden = false;
        return;
      }

      btn.setAttribute('data-state', 'progress');
      btn.setAttribute('aria-busy', 'true');
      labelSpan.textContent = 'Packaging 65 Store Codes & 29 Briefs…';
      const duration = 900;
      const start = performance.now();

      function step(now) {
        const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
        btn.style.setProperty('--btn-progress', pct + '%');
        if (pct < 100) {
          timer = window.requestAnimationFrame(step);
        } else {
          window.cancelAnimationFrame(timer);
          btn.setAttribute('data-state', 'done');
          btn.removeAttribute('aria-busy');
          labelSpan.textContent = 'Day-1 Brief Pack Ready ✓';
          if (summary) {
            summary.hidden = false;
            summary.classList.remove('pop-in');
            void summary.offsetWidth;
            summary.classList.add('pop-in');
          }
        }
      }

      timer = window.requestAnimationFrame(step);
    });
  }

  /* ========================================================================
     Bootstrap on DOMContentLoaded
     ======================================================================== */
  function boot() {
    initScrollAndNav();
    initMobileMenu();
    initMagneticLead();
    initVelocityTilt();
    initBriefToggle();
    initAuditSection();
    initRivalsSection();
    initCreatorsSection();
    initGeographySection();
    initPlaybookSection();
    initMockupsGallery();
    initO2OSection();
    initExamplesSection();
    initMoneySimulator();
    initRoadmapSection();
    initLaunchButton();
    initTabRails();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
