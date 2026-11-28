'use strict';

function setFieldError(field, message) {
    const errorBox = document.getElementById(field.id + '_error');
    field.classList.add('invalid');
    field.setAttribute('aria-invalid', 'true');
    if (errorBox) {
        errorBox.textContent = message;
    }
}

function clearFieldError(field) {
    const errorBox = document.getElementById(field.id + '_error');
    field.classList.remove('invalid');
    field.removeAttribute('aria-invalid');
    if (errorBox) {
        errorBox.textContent = '';
    }
}

function showStatus(element, message, type) {
    element.textContent = message;
    element.classList.remove('success', 'error');
    if (type) {
        element.classList.add(type);
    }
}
