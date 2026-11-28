'use strict';

const ADDED_LABEL = 'В корзине ✓';
const FEEDBACK_DURATION_MS = 1500;

function readProductFromButton(button) {
    const card = button.closest('.card');
    if (card && card.dataset.id) {
        return {
            id: card.dataset.id,
            name: card.dataset.name,
            price: Number(card.dataset.price),
            img: card.querySelector('img').getAttribute('src'),
        };
    }

    const productBox = button.closest('.product_cost');
    if (productBox && productBox.dataset.id) {
        return {
            id: productBox.dataset.id,
            name: productBox.dataset.name,
            price: Number(productBox.dataset.price),
            img: productBox.dataset.img,
        };
    }
    return null;
}

function getLiveRegion() {
    let region = document.getElementById('cart_live');
    if (!region) {
        region = document.createElement('div');
        region.id = 'cart_live';
        region.className = 'visually_hidden';
        region.setAttribute('role', 'status');
        document.body.append(region);
    }
    return region;
}

function showAddedFeedback(button, product) {
    if (!button.dataset.label) {
        button.dataset.label = button.textContent;
    }
    button.textContent = ADDED_LABEL;
    getLiveRegion().textContent = product.name + ' добавлен в корзину';

    clearTimeout(Number(button.dataset.timer));
    button.dataset.timer = setTimeout(() => {
        button.textContent = button.dataset.label;
    }, FEEDBACK_DURATION_MS);
}

function handleAddToCartClick(event) {
    const button = event.target.closest(
        '.card_cost button, .product_cost button'
    );

    if (!button) return;

    const product = readProductFromButton(button);

    if (!product) {
        console.error('Не удалось получить данные товара');
        return;
    }

    if (
        !product.id ||
        !product.name ||
        !Number.isFinite(product.price) ||
        product.price < 0
    ) {
        console.error('Некорректные данные товара:', product);
        return;
    }

    const saved = addToCart(product);

    if (saved) {
        showAddedFeedback(button, product);
    } else {
        getLiveRegion().textContent =
            'Товар добавлен только временно. ' +
            'Не удалось сохранить корзину.';
    }
}

document.addEventListener('click', handleAddToCartClick);
