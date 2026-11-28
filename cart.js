'use strict';

const cartEls = {
    list: document.getElementById('cart_items'),
    countHeader: document.getElementById('cart_count_header'),
    countTotal: document.getElementById('cart_count_total'),
    total: document.getElementById('cart_total'),
    buyButton: document.getElementById('cart_buy_button'),
    message: document.getElementById('cart_message'),
};

function formatRub(amount) {
    return amount.toLocaleString('ru-RU') + ' ₽';
}

function createButton(text, action, label, isDisabled) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = action === 'remove' ? 'remove_btn' : 'qty_btn';
    button.dataset.action = action;
    button.textContent = text;
    button.setAttribute('aria-label', label);
    button.disabled = Boolean(isDisabled);
    return button;
}

function createQuantityControls(item) {
    const controls = document.createElement('div');
    controls.className = 'cart_item_controls';

    const quantity = document.createElement('span');
    quantity.className = 'qty_value';
    quantity.textContent = item.qty;
    quantity.setAttribute('aria-label', 'Количество: ' + item.qty);

    controls.append(
        createButton('−', 'dec', 'Уменьшить количество', item.qty <= 1),
        quantity,
        createButton('+', 'inc', 'Увеличить количество', item.qty >= MAX_QUANTITY),
        createButton('Удалить', 'remove', 'Удалить товар из корзины')
    );
    return controls;
}

function createCheckbox(item) {
    const label = document.createElement('label');
    label.className = 'custom_checkbox';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = item.selected !== false;

    const text = document.createElement('span');
    text.className = 'checkbox_text';
    text.textContent = 'Выбрать товар';

    label.append(input, text);
    return label;
}

function createItemInfo(item) {
    const info = document.createElement('div');
    info.className = 'cart_item_info';

    const title = document.createElement('h2');
    title.textContent = item.name;

    const row = document.createElement('div');
    row.className = 'cart_item_img';

    const imageBox = document.createElement('div');
    imageBox.className = 'product_img';
    const image = document.createElement('img');
    image.src = item.img;
    image.alt = item.name;
    imageBox.append(image);

    const cost = document.createElement('p');
    cost.className = 'product_cost';
    cost.textContent = formatRub(item.price * item.qty);

    row.append(imageBox, cost);
    info.append(title, row, createQuantityControls(item));
    return info;
}

function createCartItem(item) {
    const section = document.createElement('section');
    section.className = 'cart_product';
    section.dataset.id = item.id;
    section.append(createCheckbox(item), createItemInfo(item));
    return section;
}

function createEmptyMessage() {
    const box = document.createElement('div');
    box.className = 'cart_empty';

    const text = document.createElement('p');
    text.textContent = 'Корзина пуста. Добавьте товары из каталога.';

    const link = document.createElement('a');
    link.className = 'btn_link';
    link.href = 'catalog.html';
    link.textContent = 'Перейти в каталог';

    box.append(text, link);
    return box;
}

function calculateSelected(items) {
    return items
        .filter((item) => item.selected !== false)
        .reduce((totals, item) => ({
            count: totals.count + item.qty,
            sum: totals.sum + item.price * item.qty,
        }), { count: 0, sum: 0 });
}

function updateSummary(items) {
    const { count, sum } = calculateSelected(items);
    cartEls.countHeader.textContent = count;
    cartEls.countTotal.textContent = count;
    cartEls.total.textContent = formatRub(sum);
    cartEls.buyButton.disabled = count === 0;

    if (items.length > 0 && count === 0) {
        showStatus(cartEls.message, 'Выберите хотя бы один товар, чтобы оформить покупку.', 'error');
    } else {
        showStatus(cartEls.message, '', '');
    }
}

function renderCart() {
    const items = loadCart();
    cartEls.list.textContent = '';

    if (items.length === 0) {
        cartEls.list.append(createEmptyMessage());
    } else {
        items.forEach((item) => cartEls.list.append(createCartItem(item)));
    }
    updateSummary(items);
}

function restoreFocus(id, action) {
    const target = cartEls.list.querySelector('[data-id="' + id + '"] [data-action="' + action + '"]:not(:disabled)');
    if (target) target.focus();
}

function handleListClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = button.closest('.cart_product').dataset.id;
    const action = button.dataset.action;

    if (action === 'inc') changeQuantity(id, 1);
    if (action === 'dec') changeQuantity(id, -1);
    if (action === 'remove') removeFromCart(id);

    renderCart();
    restoreFocus(id, action);
}

function handleListChange(event) {
    if (event.target.type !== 'checkbox') return;
    const id = event.target.closest('.cart_product').dataset.id;
    setItemSelected(id, event.target.checked);
    updateSummary(loadCart());
}

async function handleBuyClick() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || !currentUser.id) {
        alert('Вы не вошли в аккаунт! Переходим на страницу входа...');
        window.location.href = 'user.html';
        return;
    }

    const allItems = loadCart();
    const selectedItems = allItems.filter((item) => item.selected !== false);
    
    if (selectedItems.length === 0) {
        alert('Корзина пуста или не выбран ни один товар!');
        return;
    }


    cartEls.buyButton.disabled = true;
    showStatus(cartEls.message, 'Оформляем заказ...', '');

    try {
        for (const item of selectedItems) {
            const prodId = parseInt(item.id, 10);
            for (let q = 0; q < item.qty; q++) {
                const response = await fetch('/api/orders', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_id: Number(currentUser.id),
                        product_id: prodId
                    })
                });

                if (!response.ok) {
                    const err = await response.json().catch(() => ({}));
                    throw new Error(err.detail || 'Ошибка сервера');
                }
            }
        }

        // Очищаем корзину
        saveCart([]);
        renderCart();

        window.location.href = 'user.html';

    } catch (err) {
        alert('Ошибка при заказе: ' + err.message);
        showStatus(cartEls.message, err.message, 'error');
    } finally {
        cartEls.buyButton.disabled = false;
    }
}

function initCart() {
    if (!cartEls.list) return;
    cartEls.list.addEventListener('click', handleListClick);
    cartEls.list.addEventListener('change', handleListChange);
    cartEls.buyButton.addEventListener('click', handleBuyClick);
    renderCart();
}

initCart();