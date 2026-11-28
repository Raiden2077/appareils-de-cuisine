document.addEventListener("DOMContentLoaded", () => {
    const authContainer = document.getElementById("auth_container");
    const profileContainer = document.getElementById("profile_container");
    const profileName = document.getElementById("profile_name");
    const profileEmail = document.getElementById("profile_email");
    const ordersList = document.getElementById("orders_list");
    const btnLogout = document.getElementById("btn_logout");

    const formLogin = document.getElementById("form_login");
    const formRegister = document.getElementById("form_register");
    const loginStatus = document.getElementById("login_status");
    const regStatus = document.getElementById("reg_status");

    // Проверяем, авторизован ли пользователь
    function checkAuth() {
        const currentUser = JSON.parse(localStorage.getItem("currentUser"));
        if (currentUser && currentUser.id) {
            authContainer.style.display = "none";
            profileContainer.style.display = "block";
            profileName.textContent = currentUser.name || "Пользователь";
            profileEmail.textContent = currentUser.email;
            loadUserOrders(currentUser.id);
        } else {
            authContainer.style.display = "grid";
            profileContainer.style.display = "none";
        }
    }

    // Загрузка заказов пользователя
    async function loadUserOrders(userId) {
        try {
            const response = await fetch(`/api/users/${userId}/orders`);
            if (!response.ok) throw new Error("Не удалось загрузить заказы");
            const orders = await response.json();

            if (!orders || orders.length === 0) {
                ordersList.innerHTML = "<p>У вас пока нет оформленных заказов.</p>";
                return;
            }

            ordersList.innerHTML = orders.map(order => `
                <div class="card" style="margin-bottom: 15px; flex-direction: row; align-items: center; justify-content: space-between;">
                    <div style="display: flex; gap: 20px; align-items: center;">
                        <img src="${order.image_url}" alt="${order.title}" style="width: 80px; height: 80px; object-fit: contain;">
                        <div>
                            <h3 style="font-size: 18px; margin-bottom: 5px;">${order.title}</h3>
                            <p style="font-size: 14px; color: #666;">Дата: ${order.created_at || 'Недавно'}</p>
                            <span style="font-size: 12px; background: #e0d5c1; padding: 2px 8px; border-radius: 4px;">Статус: ${order.status}</span>
                        </div>
                    </div>
                    <div style="font-size: 20px; font-weight: bold; color: #1B3B36;">
                        ${Number(order.price).toLocaleString("ru-RU")} ₽
                    </div>
                </div>
            `).join("");
        } catch (err) {
            ordersList.innerHTML = "<p class='field_error'>Ошибка загрузки заказов.</p>";
        }
    }

    // Обработка логина
    if (formLogin) {
        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();
            loginStatus.textContent = "Вход...";
            loginStatus.className = "form_status";

            const email = document.getElementById("login_email").value.trim();
            const password = document.getElementById("login_password").value;

            try {
                const response = await fetch("/api/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.detail || "Неверный логин или пароль");
                }

                localStorage.setItem("currentUser", JSON.stringify(data));
                loginStatus.textContent = "Успешный вход!";
                loginStatus.classList.add("success");
                checkAuth();
            } catch (err) {
                loginStatus.textContent = err.message;
                loginStatus.classList.add("error");
            }
        });
    }

// Обработка регистрации с защитой от двойного клика
    if (formRegister) {
        formRegister.addEventListener("submit", async (e) => {
            e.preventDefault();

            const submitBtn = formRegister.querySelector('button[type="submit"]');
            if (submitBtn.disabled) return;
            submitBtn.disabled = true; // Блокируем кнопку на время отправки

            regStatus.textContent = "Регистрация...";
            regStatus.className = "form_status";

            const name = document.getElementById("reg_name").value.trim();
            const phone = document.getElementById("reg_phone").value.trim();
            const email = document.getElementById("reg_email").value.trim();
            const password = document.getElementById("reg_password").value;

            try {
                const response = await fetch("/api/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, phone, email, password })
                });

                const text = await response.text();
                let data;
                try {
                    data = JSON.parse(text);
                } catch {
                    throw new Error(`Ошибка сервера (${response.status}): ${text}`);
                }

                if (!response.ok) {
                    throw new Error(data.detail || "Ошибка регистрации");
                }

                regStatus.textContent = "Регистрация успешна! Теперь вы можете войти.";
                regStatus.classList.add("success");
                formRegister.reset();
            } catch (err) {
                regStatus.textContent = err.message;
                regStatus.classList.add("error");
            } finally {
                submitBtn.disabled = false; // Разблокируем кнопку
            }
        });
    }

    // Выход
    if (btnLogout) {
        btnLogout.addEventListener("click", () => {
            localStorage.removeItem("currentUser");
            checkAuth();
        });
    }

    checkAuth();
});