'use strict';

const CBR_URL = 'https://www.cbr-xml-daily.ru/daily_json.js';
const REQUEST_TIMEOUT_MS = 8000;

const currencyEls = {
    select: document.getElementById('currency_select'),
    status: document.getElementById('currency_status'),
    retryButton: document.getElementById('currency_retry'),
};

let cachedRates = null;
let latestRequestId = 0;

async function fetchRates() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
        const response = await fetch(CBR_URL, { signal: controller.signal });
        if (!response.ok) {
            throw new Error('HTTP ' + response.status);
        }
        const data = await response.json();
        if (!data.Valute) {
            throw new Error('Неожиданный формат ответа');
        }
        return data;
    } finally {
        clearTimeout(timer);
    }
}
function getRubPerUnit(data, code) {
    const item = data.Valute[code];
    if (!item) {
        throw new Error('Нет курса для ' + code);
    }
    return item.Value / item.Nominal;
}

function formatMoney(amount, currencyCode) {
    return new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency: currencyCode,
        maximumFractionDigits: 0,
    }).format(amount);
}

function renderPrices(currencyCode, rubPerUnit) {
    document.querySelectorAll('.main_products .card').forEach((card) => {
        const priceBox = card.querySelector('.card_cost p');
        if (!priceBox.dataset.originalText) {
            priceBox.dataset.originalText = priceBox.textContent;
        }
        if (currencyCode === 'RUB') {
            priceBox.textContent = priceBox.dataset.originalText;
        } else {
            priceBox.textContent = formatMoney(Number(card.dataset.price) / rubPerUnit, currencyCode);
        }
    });
}

function showLoading() {
    currencyEls.status.classList.remove('success', 'error');
    currencyEls.status.textContent = '';
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');
    currencyEls.status.append(spinner, 'Загружаем курс валют…');
    currencyEls.status.setAttribute('aria-busy', 'true');
    currencyEls.select.disabled = true;
}

function hideLoading() {
    currencyEls.status.removeAttribute('aria-busy');
    currencyEls.select.disabled = false;
}

function formatRateDate(isoDate) {
    return new Date(isoDate).toLocaleDateString('ru-RU');
}

function showRatesError() {
    const reason = navigator.onLine
        ? 'Сервис курсов сейчас недоступен.'
        : 'Нет подключения к интернету.';
    showStatus(currencyEls.status, reason + ' Цены показаны в рублях.', 'error');
    currencyEls.retryButton.hidden = false;
}

async function handleCurrencyChange() {
    const currencyCode = currencyEls.select.value;
    const requestId = ++latestRequestId;
    currencyEls.retryButton.hidden = true;

    if (currencyCode === 'RUB') {
        renderPrices('RUB');
        showStatus(currencyEls.status, 'Цены указаны в рублях.', '');
        return;
    }

    showLoading();
    try {
        const data = cachedRates || await fetchRates();
        if (requestId !== latestRequestId) return;

        const rubPerUnit = getRubPerUnit(data, currencyCode);
        cachedRates = data;
        renderPrices(currencyCode, rubPerUnit);
        showStatus(
            currencyEls.status,
            'Курс ЦБ РФ на ' + formatRateDate(data.Date) + ': 1 ' + currencyCode + ' = ' +
                rubPerUnit.toFixed(2).replace('.', ',') + ' ₽',
            'success'
        );
    } catch (error) {
        if (requestId !== latestRequestId) return;
        currencyEls.select.value = 'RUB';
        renderPrices('RUB');
        showRatesError();
    } finally {
        if (requestId === latestRequestId) hideLoading();
    }
}

function initCurrency() {
    if (!currencyEls.select) return;
    let lastRequestedCode = 'RUB';

    currencyEls.select.addEventListener('change', () => {
        lastRequestedCode = currencyEls.select.value;
        handleCurrencyChange();
    });

    currencyEls.retryButton.addEventListener('click', () => {
        currencyEls.select.value = lastRequestedCode;
        handleCurrencyChange();
    });
}

initCurrency();
