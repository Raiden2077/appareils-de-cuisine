'use strict';

const CART_STORAGE_KEY = 'appareils_cart';
const MAX_QUANTITY = 99;

let memoryCart = [];

function isValidCartItem(item) {
    return item
        && (typeof item.id === 'string' || typeof item.id === 'number')
        && typeof item.name === 'string'
        && Number.isFinite(item.price)
        && Number.isInteger(item.qty)
        && item.qty >= 1;
}

function loadCart() {
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw === null) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return memoryCart;
        return parsed.filter(isValidCartItem);
    } catch (error) {
        return memoryCart;
    }
}

function saveCart(items) {
    memoryCart = items;
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
        updateCartBadge();
        return true;
    } catch (error) {
        return false;
    }
}

function addToCart(product) {
    const items = loadCart();
    const prodId = String(product.id);
    const existing = items.find((item) => String(item.id) === prodId);
    
    if (existing) {
        existing.qty = Math.min(existing.qty + 1, MAX_QUANTITY);
        existing.selected = true;
    } else {
        items.push({
            id: prodId,
            name: product.name,
            price: Number(product.price),
            img: product.img,
            qty: 1,
            selected: true,
        });
    }
    return saveCart(items);
}

function changeQuantity(id, delta) {
    const items = loadCart();
    const item = items.find((entry) => String(entry.id) === String(id));
    if (!item) return;
    item.qty = Math.min(Math.max(item.qty + delta, 1), MAX_QUANTITY);
    saveCart(items);
}

function removeFromCart(id) {
    saveCart(loadCart().filter((item) => String(item.id) !== String(id)));
}

function setItemSelected(id, isSelected) {
    const items = loadCart();
    const item = items.find((entry) => String(entry.id) === String(id));
    if (!item) return;
    item.selected = isSelected;
    saveCart(items);
}

function getCartCount() {
    return loadCart().reduce((sum, item) => sum + item.qty, 0);
}

function updateCartBadge() {
    const link = document.querySelector('.icons a[href="cart.html"]');
    if (!link) return;

    let badge = link.querySelector('.cart_badge');
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'cart_badge';
        badge.setAttribute('aria-hidden', 'true');
        link.append(badge);
    }

    const count = getCartCount();
    badge.textContent = count > MAX_QUANTITY ? MAX_QUANTITY + '+' : count;
    badge.hidden = count === 0;
    link.setAttribute('aria-label', count ? 'Корзина, товаров: ' + count : 'Корзина');
}

window.addEventListener('storage', updateCartBadge);
document.addEventListener('DOMContentLoaded', updateCartBadge);
updateCartBadge();