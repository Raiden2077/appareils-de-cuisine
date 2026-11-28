'use strict';


const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё\s'-]*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_PATTERN = /^[+\d\s()-]+$/;
const PRICE_PATTERN = /^\d+$/;

const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 500;

function validateName(value, label) {
    if (value === '') return 'Введите ' + label;
    if (value.length < 2) return 'Слишком коротко: минимум 2 буквы';
    if (!NAME_PATTERN.test(value)) return 'Допустимы только буквы, пробел и дефис';
    return '';
}

function validateEmail(value) {
    if (value === '') return 'Введите адрес электронной почты';
    if (!EMAIL_PATTERN.test(value)) return 'Адрес указан неверно. Пример: name@example.com';
    return '';
}

function validatePhone(value) {
    if (value === '') return 'Введите номер телефона';
    if (!PHONE_CHARS_PATTERN.test(value)) return 'Допустимы только следующие символы: 0-9, +, () и -';
    const digits = value.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 11) return 'Номер должен содержать 10–11 цифр. Пример: +7 900 000-00-00';
    return '';
}

function validateMessage(value) {
    if (value === '') return 'Напишите сообщение';
    if (value.length < MESSAGE_MIN_LENGTH) return 'Сообщение слишком короткое: минимум ' + MESSAGE_MIN_LENGTH + ' символов';
    if (value.length > MESSAGE_MAX_LENGTH) return 'Сообщение слишком длинное: максимум ' + MESSAGE_MAX_LENGTH + ' символов';
    return '';
}

function validateAgreement(isChecked) {
    return isChecked ? '' : 'Необходимо согласие на обработку персональных данных';
}

function validatePrice(value) {
    const compact = value.replace(/\s/g, '');
    if (compact === '') return '';
    if (!PRICE_PATTERN.test(compact)) return 'Введите целое число без букв и знаков';
    return '';
}

function getFieldError(field) {
    const label = field.dataset.label || 'значение';
    const value = field.type === 'checkbox' ? field.checked : field.value.trim();

    switch (field.dataset.validate) {
        case 'name':    return validateName(value, label);
        case 'email':   return validateEmail(value);
        case 'phone':   return validatePhone(value);
        case 'message': return validateMessage(value);
        case 'agree':   return validateAgreement(value);
        case 'price':   return validatePrice(value);
        default:        return '';
    }
}

function validateField(field) {
    const message = getFieldError(field);
    if (message) {
        setFieldError(field, message);
        return false;
    }
    clearFieldError(field);
    return true;
}

function handleFormSubmit(form, fields, statusBox) {
    const results = fields.map(validateField);
    const isValid = results.every(Boolean);

    if (!isValid) {
        const firstInvalid = fields.find((field) => field.classList.contains('invalid'));
        showStatus(statusBox, 'Проверьте поля, отмеченные ошибкой.', 'error');
        firstInvalid.focus();
        return;
    }

    showStatus(statusBox, form.dataset.success, 'success');
    form.reset();
}

function initValidatedForm(form) {
    const fields = Array.from(form.querySelectorAll('[data-validate]'));
    const statusBox = form.querySelector('.form_status');

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        handleFormSubmit(form, fields, statusBox);
    });

    fields.forEach((field) => {
        const checkEvent = field.type === 'checkbox' ? 'change' : 'blur';
        field.addEventListener(checkEvent, () => validateField(field));
        field.addEventListener('input', () => {
            if (field.classList.contains('invalid')) validateField(field);
        });
    });
}

document.querySelectorAll('form[data-validated]').forEach(initValidatedForm);
