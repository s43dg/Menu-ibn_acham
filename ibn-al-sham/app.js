/**
 * Ibn Al Sham - Digital Menu Application
 * Vanilla JS with smooth animations and scroll-spy navigation
 */

(function () {
    'use strict';

    // === State ===
    let menuData = null;
    let activeCategory = null;
    let isScrolling = false;
    let scrollTimeout = null;

    // === DOM Elements ===
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    // === Init ===
    document.addEventListener('DOMContentLoaded', init);

    async function init() {
        try {
            menuData = await loadMenuData();
            renderCategoryTabs(menuData.categories);
            renderMenuSections(menuData.categories);
            setupEventListeners();
            setupScrollSpy();
            setupIntersectionObserver();
            hideLoader();
        } catch (error) {
            console.error('Failed to initialize menu:', error);
            hideLoader();
            showError();
        }
    }

    // === Data Loading ===
    async function loadMenuData() {
        const response = await fetch('data.json');
        if (!response.ok) throw new Error('Failed to load menu data');
        return response.json();
    }

    // === Rendering ===
    function renderCategoryTabs(categories) {
        const container = $('#category-tabs');
        container.innerHTML = categories.map((cat, index) => `
            <button class="category-tab${index === 0 ? ' active' : ''}" 
                    data-category="${cat.id}"
                    aria-label="Jump to ${cat.name}">
                <span class="tab-icon">${cat.icon}</span>
                <span class="tab-label">${cat.name}</span>
            </button>
        `).join('');
    }

    function renderMenuSections(categories) {
        const container = $('.menu-container');
        container.innerHTML = categories.map(cat => `
            <section class="menu-section" id="section-${cat.id}" data-section="${cat.id}">
                <div class="section-header">
                    <span class="section-icon">${cat.icon}</span>
                    <h2 class="section-title">${cat.name}</h2>
                    <p class="section-title-ar">${cat.nameAr}</p>
                    <span class="section-count">${cat.items.length} ${cat.items.length === 1 ? 'item' : 'items'}</span>
                </div>
                <div class="items-grid">
                    ${cat.items.map((item, i) => renderItemCard(item, i)).join('')}
                </div>
            </section>
        `).join('');
    }

    function renderStars(rating) {
        let html = '';
        for (let i = 1; i <= 5; i++) {
            if (rating >= i) {
                // Full star
                html += '<svg class="star star-full" width="16" height="16" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="var(--gold)" stroke="var(--gold)" stroke-width="1"/></svg>';
            } else if (rating >= i - 0.5) {
                // Half star
                html += '<svg class="star star-half" width="16" height="16" viewBox="0 0 24 24"><defs><linearGradient id="half' + i + '"><stop offset="50%" stop-color="var(--gold)"/><stop offset="50%" stop-color="#E0D6C8"/></linearGradient></defs><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="url(#half' + i + ')" stroke="var(--gold)" stroke-width="1"/></svg>';
            } else {
                // Empty star
                html += '<svg class="star star-empty" width="16" height="16" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#E0D6C8" stroke="#D0C4B0" stroke-width="1"/></svg>';
            }
        }
        return html;
    }

    function renderItemCard(item, index) {
        return `
            <article class="menu-item" 
                     data-item-id="${item.id}" 
                     data-image="${item.image}"
                     data-price="${item.price}"
                     role="button" 
                     tabindex="0" 
                     aria-label="View photo and details for ${item.name}"
                     style="animation-delay: ${index * 0.06}s">
                <div class="item-main">
                    <div class="item-info">
                        <h3 class="item-name">${item.name}</h3>
                        <p class="item-name-ar">${item.nameAr}</p>
                        <p class="item-desc">${item.description}</p>
                        <span class="item-action-hint">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                            View photo
                        </span>
                    </div>
                    <div class="item-rating">
                        ${renderStars(item.rating)}
                    </div>
                </div>
            </article>
        `;
    }

    // === Event Listeners ===
    function setupEventListeners() {
        // Category tab clicks
        $('#category-tabs').addEventListener('click', (e) => {
            const tab = e.target.closest('.category-tab');
            if (!tab) return;

            const categoryId = tab.dataset.category;
            scrollToSection(categoryId);
            setActiveTab(categoryId);
        });

        // Image Modal logic
        const modal = document.querySelector('#image-modal');
        const modalImg = document.querySelector('#modal-img');
        const modalTitle = document.querySelector('#modal-title');
        const modalTitleAr = document.querySelector('#modal-title-ar');
        const modalPrice = document.querySelector('#modal-price');

        // Self-contained branded fallback placeholder SVG
        const fallbackSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="100%" height="100%" fill="%234A0E1C"/><circle cx="300" cy="170" r="60" fill="%23FAF7F2" stroke="%23C9A96E" stroke-width="3"/><text x="300" y="188" font-size="50" text-anchor="middle" fill="%236B1527">🍽️</text><text x="300" y="280" font-size="22" font-family="system-ui,sans-serif" font-weight="600" text-anchor="middle" fill="%23FAF7F2">Ibn Al Sham</text><text x="300" y="310" font-size="16" font-family="system-ui,sans-serif" text-anchor="middle" fill="%23C9A96E">ابن الشام</text></svg>`;

        document.querySelector('.menu-container').addEventListener('click', (e) => {
            const card = e.target.closest('.menu-item');
            if (!card) return;
            
            const itemId = card.dataset.itemId || card.getAttribute('data-item-id');
            const itemNameEl = card.querySelector('.item-name');
            const itemNameArEl = card.querySelector('.item-name-ar');
            const itemName = itemNameEl ? itemNameEl.innerText : '';
            const itemNameAr = itemNameArEl ? itemNameArArText(itemNameArEl) : '';
            const itemPrice = card.dataset.price || '';

            modalTitle.innerText = itemName;
            if (modalTitleAr) modalTitleAr.innerText = itemNameAr;
            if (modalPrice) modalPrice.innerText = itemPrice ? `${itemPrice} DHS` : '';

            // Clean fallback handling:
            // 1. Attempt to load from local images/ folder using the explicit data-image attribute
            // 2. Fallback to web image if local file is missing or corrupted
            // 3. Final fallback to branded SVG so layout never breaks
            const seed = encodeURIComponent(itemName.replace(/\s+/g, '').toLowerCase());
            const webFallback = `https://loremflickr.com/600/400/food,dish?random=${seed}`;

            modalImg.onerror = function () {
                if (this.src.includes('images/') && !this.src.includes('loremflickr.com')) {
                    this.src = webFallback;
                } else if (this.src !== fallbackSvg) {
                    this.src = fallbackSvg;
                }
            };

            modalImg.src = card.dataset.image;
            modal.classList.remove('hidden');
        });

        function itemNameArArText(el) {
            return el ? el.innerText : '';
        }

        // Keyboard trigger (Enter/Space on focused item card)
        document.querySelector('.menu-container').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                const card = e.target.closest('.menu-item');
                if (!card) return;
                e.preventDefault();
                card.click();
            }
        });

        document.querySelector('#close-modal').addEventListener('click', () => modal.classList.add('hidden'));
        document.querySelector('.modal-backdrop').addEventListener('click', () => modal.classList.add('hidden'));
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal) modal.classList.add('hidden');
        });

        // Explore button
        const exploreBtn = $('#explore-btn');
        if (exploreBtn) {
            exploreBtn.addEventListener('click', () => {
                const firstSection = $('.menu-section');
                if (firstSection) {
                    const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height'));
                    const top = firstSection.offsetTop - navHeight;
                    window.scrollTo({ top, behavior: 'smooth' });
                }
            });
        }

        // Back to top
        const backToTop = $('#back-to-top');
        if (backToTop) {
            backToTop.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        // Scroll handler for nav effects
        let lastScroll = 0;
        window.addEventListener('scroll', () => {
            const scrollY = window.scrollY;
            const nav = $('#category-nav');
            const navBrand = $('#nav-brand');
            const backToTop = $('#back-to-top');
            const heroHeight = $('#hero').offsetHeight;

            // Nav shadow
            if (scrollY > 10) {
                nav.classList.add('scrolled');
            } else {
                nav.classList.remove('scrolled');
            }

            // Nav brand visibility
            if (scrollY > heroHeight * 0.5) {
                navBrand.classList.add('visible');
            } else {
                navBrand.classList.remove('visible');
            }

            // Back to top visibility
            if (scrollY > heroHeight) {
                backToTop.classList.add('visible');
            } else {
                backToTop.classList.remove('visible');
            }

            lastScroll = scrollY;
        }, { passive: true });
    }

    // === Scroll Spy ===
    function setupScrollSpy() {
        let ticking = false;

        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    updateActiveSection();
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });
    }

    function updateActiveSection() {
        if (isScrolling) return;

        const sections = $$('.menu-section');
        const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height'));
        const scrollY = window.scrollY + navHeight + 100;

        let currentSection = null;

        sections.forEach(section => {
            const top = section.offsetTop;
            const bottom = top + section.offsetHeight;

            if (scrollY >= top && scrollY < bottom) {
                currentSection = section.dataset.section;
            }
        });

        if (currentSection && currentSection !== activeCategory) {
            setActiveTab(currentSection);
        }
    }

    function setActiveTab(categoryId) {
        activeCategory = categoryId;
        const tabs = $$('.category-tab');

        tabs.forEach(tab => {
            if (tab.dataset.category === categoryId) {
                tab.classList.add('active');
                // Scroll tab into view
                scrollTabIntoView(tab);
            } else {
                tab.classList.remove('active');
            }
        });
    }

    function scrollTabIntoView(tab) {
        const container = $('#category-tabs');
        const containerRect = container.getBoundingClientRect();
        const tabRect = tab.getBoundingClientRect();

        if (tabRect.left < containerRect.left || tabRect.right > containerRect.right) {
            const scrollLeft = tab.offsetLeft - container.offsetWidth / 2 + tab.offsetWidth / 2;
            container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
        }
    }

    function scrollToSection(categoryId) {
        const section = $(`#section-${categoryId}`);
        if (!section) return;

        isScrolling = true;
        const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height'));
        const top = section.offsetTop - navHeight;

        window.scrollTo({ top, behavior: 'smooth' });

        // Reset scrolling flag after animation completes
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            isScrolling = false;
        }, 800);
    }

    // === Intersection Observer for Item Animations ===
    function setupIntersectionObserver() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -40px 0px'
        });

        $$('.menu-item').forEach(item => observer.observe(item));
    }

    // === Loader ===
    function hideLoader() {
        const loader = $('#loader');
        setTimeout(() => {
            loader.classList.add('hidden');
            setTimeout(() => loader.remove(), 600);
        }, 1400);
    }

    // === Error State ===
    function showError() {
        const container = $('.menu-container');
        if (container) {
            container.innerHTML = `
                <div style="text-align: center; padding: 60px 20px;">
                    <p style="font-size: 48px; margin-bottom: 16px;">😔</p>
                    <h2 style="font-family: 'Playfair Display', serif; color: var(--burgundy); margin-bottom: 8px;">
                        Unable to load menu
                    </h2>
                    <p style="color: var(--text-muted); margin-bottom: 24px;">
                        Please refresh the page or try again later.
                    </p>
                    <button onclick="location.reload()" style="
                        padding: 12px 32px;
                        background: var(--burgundy);
                        color: white;
                        border: none;
                        border-radius: 50px;
                        font-family: 'Inter', sans-serif;
                        font-size: 14px;
                        cursor: pointer;
                    ">Retry</button>
                </div>
            `;
        }
    }
})();
