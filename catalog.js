'use strict';

const catalogEls = {
    grid: document.querySelector('.main_products'),
    searchForm: document.getElementById('catalog_search_form'),
    filterForm: document.getElementById('catalog_filters'),
    toggleButton: document.getElementById('filter_toggle'),
    priceMin: document.getElementById('price_min'),
    priceMax: document.getElementById('price_max'),
    sortSelect: document.getElementById('sort_select'),
    countBox: document.getElementById('catalog_count'),
    emptyBox: document.getElementById('catalog_empty'),
};

function parsePriceField(field) {
    if (!field) return null;
    const compact = field.value.replace(/\s/g, '');
    return compact === '' ? null : Number(compact);
}

function validatePriceRange() {
    if (typeof validateField === 'function') {
        const minOk = validateField(catalogEls.priceMin);
        const maxOk = validateField(catalogEls.priceMax);
        if (!minOk || !maxOk) return false;
    }

    const min = parsePriceField(catalogEls.priceMin);
    const max = parsePriceField(catalogEls.priceMax);
    if (min !== null && max !== null && min > max) {
        if (typeof setFieldError === 'function') {
            setFieldError(catalogEls.priceMax, 'Максимальная цена не может быть меньше минимальной');
        }
        return false;
    }
    return true;
}

function cardMatches(card, query, min, max) {
    const price = Number(card.dataset.price || 0);
    const name = (card.dataset.name || '').toLowerCase();
    const matchesQuery = name.includes(query);
    const matchesMin = min === null || price >= min;
    const matchesMax = max === null || price <= max;
    return matchesQuery && matchesMin && matchesMax;
}

function compareCards(sortMode) {
    return (a, b) => {
        if (sortMode === 'price_asc') return Number(a.dataset.price) - Number(b.dataset.price);
        if (sortMode === 'price_desc') return Number(b.dataset.price) - Number(a.dataset.price);
        return Number(a.dataset.order) - Number(b.dataset.order);
    };
}

function updateCatalogCounter(visible, total) {
    if (catalogEls.countBox) {
        catalogEls.countBox.textContent = 'Найдено: ' + visible + ' из ' + total;
    }
    if (catalogEls.emptyBox) {
        catalogEls.emptyBox.hidden = visible > 0;
    }
}

function applyCatalogFilters() {
    if (!validatePriceRange()) {
        if (typeof showStatus === 'function') {
            showStatus(catalogEls.countBox, 'Исправьте значения цены в фильтре', 'error');
        }
        return;
    }
    if (catalogEls.countBox) {
        catalogEls.countBox.classList.remove('error');
    }

    const searchInput = catalogEls.searchForm ? catalogEls.searchForm.querySelector('input[name="q"]') : null;
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const min = parsePriceField(catalogEls.priceMin);
    const max = parsePriceField(catalogEls.priceMax);
    const cards = Array.from(catalogEls.grid.querySelectorAll('.card'));

    cards.forEach((card) => {
        card.hidden = !cardMatches(card, query, min, max);
    });

    const sortMode = catalogEls.sortSelect ? catalogEls.sortSelect.value : 'default';
    cards.sort(compareCards(sortMode))
         .forEach((card) => catalogEls.grid.appendChild(card));

    const visibleCount = cards.filter((card) => !card.hidden).length;
    updateCatalogCounter(visibleCount, cards.length);
}

function resetCatalogFilters() {
    if (typeof clearFieldError === 'function') {
        clearFieldError(catalogEls.priceMin);
        clearFieldError(catalogEls.priceMax);
    }
    setTimeout(applyCatalogFilters, 0);
}

function toggleFilterPanel() {
    const isHidden = catalogEls.filterForm.hidden;
    catalogEls.filterForm.hidden = !isHidden;
    if (catalogEls.toggleButton) {
        catalogEls.toggleButton.setAttribute('aria-expanded', String(isHidden));
    }
}

function initCatalog() {
    if (!catalogEls.grid) return;

    catalogEls.grid.querySelectorAll('.card').forEach((card, index) => {
        card.dataset.order = index;
    });

    if (catalogEls.searchForm) {
        catalogEls.searchForm.addEventListener('submit', (event) => {
            event.preventDefault();
            applyCatalogFilters();
        });
        catalogEls.searchForm.addEventListener('input', applyCatalogFilters);
    }

    if (catalogEls.filterForm) {
        catalogEls.filterForm.addEventListener('submit', (event) => event.preventDefault());
        catalogEls.filterForm.addEventListener('input', applyCatalogFilters);
        catalogEls.filterForm.addEventListener('change', applyCatalogFilters);
        catalogEls.filterForm.addEventListener('reset', resetCatalogFilters);
    }

    if (catalogEls.toggleButton) {
        catalogEls.toggleButton.addEventListener('click', toggleFilterPanel);
    }

    applyCatalogFilters();
}

async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('Ошибка сети');
        const products = await response.json();

        const container = document.getElementById('products-container');
        if (!container) return;
        container.innerHTML = '';

        for (const product of products) {
            // Название оформлено как кликабельный текст (.product_title), а не как тег <a>
            const cardHTML = `
                <div class="card" data-id="${product.id}" data-name="${product.title}" data-price="${product.price}">
                    <a href="product.html?id=${product.id}" class="card_link">
                        <div class="small_card">
                            <img src="${product.image_url}" alt="${product.title}">
                        </div>
                    </a>
                    <h3 class="product_title" onclick="window.location.href='product.html?id=${product.id}'">${product.title}</h3>
                    <div class="card_cost">
                        <p>${Number(product.price).toLocaleString('ru-RU')} ₽</p>
                        <button type="button">Купить</button>
                    </div>
                </div>
            `;
            container.innerHTML += cardHTML;
        }

        // Инициализируем фильтрацию после вставки товаров
        initCatalog();

    } catch (err) {
        console.error('Ошибка загрузки каталога:', err);
        const container = document.getElementById('products-container');
        if (container) {
            container.innerHTML = '<p style="color:#ff8a80; padding:20px;">Не удалось загрузить товары с сервера.</p>';
        }
    }
}

document.addEventListener('DOMContentLoaded', loadProducts);