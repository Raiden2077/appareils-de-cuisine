'use strict';

document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('home_products');
    if (!container) return;

    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('Ошибка сети');
        const products = await response.json();

        // Берем первые 6 товаров для витрины главной страницы
        const displayProducts = products.slice(0, 6);
        container.innerHTML = '';

        displayProducts.forEach((product) => {
            const cardHTML = `
                <article class="card" data-id="${product.id}" data-price="${product.price}" data-name="${product.title}">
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
                </article>
            `;
            container.innerHTML += cardHTML;
        });
    } catch (err) {
        console.error('Ошибка загрузки витрины главной страницы:', err);
    }
});