'use strict';

async function LoadProductInfo() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');
    const container = document.getElementById('product-info');
    if (!container) return;

    if (!productId) {
        container.innerHTML = '<h2>Товар не выбран</h2>';
        return;
    }

    try {
        const response = await fetch(`/api/products/${productId}`);
        if (!response.ok) {
            container.innerHTML = '<h2>Товар не найден</h2>';
            return;
        }

        const product = await response.json();
        document.title = `${product.title} — Appareils de Cuisine`;

        const cardHTML = `
            <div class="name">
                <h1>${product.title}</h1>
            </div>
            <div class="product_img">
                <img src="${product.image_url}" alt="${product.title}">
                <div class="product_cost" data-id="${product.id}" data-name="${product.title}" data-price="${product.price}" data-img="${product.image_url}">
                    <p>${Number(product.price).toLocaleString('ru-RU')} ₽</p>
                    <button type="button" id="buy-button">Купить</button>
                </div>
            </div>

            <section class="product_specs">
                <h2>Характеристики ${product.title}</h2>
                <p class="product_description">${product.description || 'Описание отсутствует.'}</p>
            </section>
        `;

        container.innerHTML = cardHTML;

    } catch (e) {
        container.innerHTML = '<h2>Ошибка подключения к серверу</h2>';
    }
}

document.addEventListener('DOMContentLoaded', LoadProductInfo);