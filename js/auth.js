"use strict";
// Paddy Pet Shop - Auth Form Validation (auth.ts)
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// Helper to get toast safely
function getToast() {
    return window.toast;
}
// 2. Class for Authentication Form Validation
class FormValidator {
    constructor(formId) {
        this.formId = formId;
        this.formElement = document.getElementById(formId);
        if (this.formElement) {
            this.setupRealtimeValidation();
            this.formElement.addEventListener('submit', (e) => this.handleSubmit(e));
        }
    }
    // Set up listeners for instant feedback as user types
    setupRealtimeValidation() {
        if (!this.formElement)
            return;
        const inputs = this.formElement.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                this.validateField(input);
            });
            input.addEventListener('blur', () => {
                this.validateField(input);
            });
        });
    }
    // Validate individual fields and show custom messages
    validateField(input) {
        const id = input.id;
        const value = input.value.trim();
        let isValid = true;
        let errorMessage = '';
        switch (id) {
            case 'reg-name':
                if (value.length < 2) {
                    isValid = false;
                    errorMessage = 'Họ và tên phải có ít nhất 2 ký tự';
                }
                break;
            case 'reg-email':
            case 'login-email':
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    isValid = false;
                    errorMessage = 'Địa chỉ email không hợp lệ (ví dụ: name@example.com)';
                }
                break;
            case 'reg-phone':
                const phoneRegex = /^(03|05|07|08|09)\d{8}$/;
                if (!phoneRegex.test(value)) {
                    isValid = false;
                    errorMessage = 'Số điện thoại gồm 10 chữ số và bắt đầu bằng 03, 05, 07, 08, 09';
                }
                break;
            case 'reg-password':
                if (value.length < 6) {
                    isValid = false;
                    errorMessage = 'Mật khẩu phải chứa ít nhất 6 ký tự';
                }
                break;
            case 'reg-confirm-password':
                const passInput = document.getElementById('reg-password');
                if (passInput && value !== passInput.value) {
                    isValid = false;
                    errorMessage = 'Xác nhận mật khẩu không trùng khớp';
                }
                break;
            case 'login-password':
                if (value.length === 0) {
                    isValid = false;
                    errorMessage = 'Mật khẩu không được để trống';
                }
                break;
            case 'reg-terms':
                if (!input.checked) {
                    isValid = false;
                    errorMessage = 'Bạn cần đồng ý với điều khoản sử dụng';
                }
                break;
        }
        this.setFieldError(input, isValid, errorMessage);
        return isValid;
    }
    // Toggle CSS classes and error message container
    setFieldError(input, isValid, message) {
        const group = input.closest('.form-group');
        if (!group)
            return;
        let errorSpan = group.querySelector('.error-msg');
        if (!errorSpan) {
            errorSpan = document.createElement('span');
            errorSpan.className = 'error-msg';
            errorSpan.style.color = '#ef4444';
            errorSpan.style.fontSize = '12px';
            errorSpan.style.marginTop = '4px';
            errorSpan.style.display = 'block';
            group.appendChild(errorSpan);
        }
        if (isValid) {
            input.style.borderColor = '#10b981'; // Green border for success
            errorSpan.textContent = '';
            errorSpan.style.display = 'none';
        }
        else {
            input.style.borderColor = '#ef4444'; // Red border for error
            errorSpan.textContent = message;
            errorSpan.style.display = 'block';
        }
    }
    // Handle final form submit
    handleSubmit(e) {
        e.preventDefault();
        if (!this.formElement)
            return;
        const inputs = this.formElement.querySelectorAll('input');
        let isFormValid = true;
        inputs.forEach(input => {
            const isFieldValid = this.validateField(input);
            if (!isFieldValid) {
                isFormValid = false;
            }
        });
        if (!isFormValid) {
            getToast().show("Vui lòng kiểm tra lại thông tin biểu mẫu!", "error");
            return;
        }
        // Processing forms
        if (this.formId === 'register-form') {
            this.processRegister();
        }
        else if (this.formId === 'login-form') {
            this.processLogin();
        }
    }
    // Sign up a new user account
    processRegister() {
        return __awaiter(this, void 0, void 0, function* () {
            const nameInput = document.getElementById('reg-name');
            const emailInput = document.getElementById('reg-email');
            const phoneInput = document.getElementById('reg-phone');
            const passInput = document.getElementById('reg-password');
            try {
                const response = yield fetch('http://localhost:5000/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        fullName: nameInput.value.trim(),
                        email: emailInput.value.trim().toLowerCase(),
                        phone: phoneInput.value.trim(),
                        password: passInput.value
                    })
                });
                const result = yield response.json();
                if (!result.success) {
                    getToast().show(result.message, "error");
                    emailInput.style.borderColor = '#ef4444';
                    return;
                }
                getToast().show("Đăng ký tài khoản thành công!", "success");
                // Auto redirect to login page after 1.5 seconds
                setTimeout(() => {
                    window.location.href = 'dangnhap.html';
                }, 1500);
            }
            catch (error) {
                console.error("Lỗi đăng ký:", error);
                getToast().show("Lỗi kết nối máy chủ!", "error");
            }
        });
    }
    // Sign in an existing user
    processLogin() {
        return __awaiter(this, void 0, void 0, function* () {
            const emailInput = document.getElementById('login-email');
            const passInput = document.getElementById('login-password');
            const emailVal = emailInput.value.trim().toLowerCase();
            const passVal = passInput.value;
            try {
                const response = yield fetch('http://localhost:5000/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: emailVal, password: passVal })
                });
                const result = yield response.json();
                if (!result.success) {
                    getToast().show(result.message, "error");
                    return;
                }
                // Success! Set session
                localStorage.setItem('currentUser', JSON.stringify(result.user));
                if (result.token) {
                    window.authToken.set(result.token);
                }
                getToast().show(`Xin chào ${result.user.fullName}, Đăng nhập thành công!`, "success");
                // Phân quyền: nếu roleId là 1 thì vào trang Admin, 2 vào trang chủ
                setTimeout(() => {
                    if (result.user.roleId === "1") {
                        window.location.href = 'admin.html';
                    }
                    else {
                        window.location.href = 'trangchu.html';
                    }
                }, 1500);
            }
            catch (error) {
                console.error("Lỗi đăng nhập:", error);
                getToast().show("Lỗi kết nối máy chủ!", "error");
            }
        });
    }
}
// 3. Initialize Forms on load
document.addEventListener('DOMContentLoaded', () => {
    // Password toggler behavior (show/hide password)
    const togglers = document.querySelectorAll('.password-toggle');
    togglers.forEach(btn => {
        btn.addEventListener('click', () => {
            var _a;
            const input = (_a = btn.parentElement) === null || _a === void 0 ? void 0 : _a.querySelector('input');
            if (input) {
                const icon = btn.querySelector('i');
                if (input.type === 'password') {
                    input.type = 'text';
                    if (icon) {
                        icon.className = 'fa-regular fa-eye-slash';
                    }
                }
                else {
                    input.type = 'password';
                    if (icon) {
                        icon.className = 'fa-regular fa-eye';
                    }
                }
            }
        });
    });
    // Initialize Validators
    new FormValidator('login-form');
    new FormValidator('register-form');
});
