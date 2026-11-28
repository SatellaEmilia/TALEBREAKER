"use client";

import { useId, useState } from 'react';
import { ArrowRight, CircleAlert } from 'lucide-react';
import './coop.css';

const emailPattern = /^[^@\s\p{Cc}]+@[^@\s\p{Cc}]+\.[^@\s\p{Cc}]+$/u;
const fallbackError = ['The server is unavailable. Try again.', 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้ง'];
const errors = {
  name_required: ['Enter a display name.', 'กรอกชื่อที่แสดง'],
  email_required: ['Enter your email address.', 'กรอกอีเมลของคุณ'],
  password_required: ['Enter a password.', 'กรอกรหัสผ่าน'],
  account_exists: ['That email already has an account. Sign in to continue.', 'อีเมลนี้มีบัญชีแล้ว โปรดเข้าสู่ระบบ'],
  invalid_login: ['Email or password is incorrect.', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'],
  invalid_email: ['Enter a valid email address.', 'กรอกอีเมลให้ถูกต้อง'],
  invalid_name: ['Enter a display name between 2 and 24 characters.', 'กรอกชื่อที่แสดง 2 ถึง 24 ตัวอักษร'],
  invalid_password: ['Use a password between 4 and 128 characters.', 'ใช้รหัสผ่าน 4 ถึง 128 ตัวอักษร'],
  guest_in_room: ['Leave your current room or use another browser to sign in.', 'ออกจากห้องปัจจุบันหรือใช้เบราว์เซอร์อื่นเพื่อเข้าสู่ระบบ'],
  guest_session_active: ['End your guest session before signing in or creating an account.', 'จบเซสชันผู้เล่นชั่วคราวก่อนเข้าสู่ระบบหรือสร้างบัญชี'],
  rate_limited: ['Too many attempts. Try again in a few minutes.', 'ลองหลายครั้งเกินไป กรุณารอสักครู่'],
  service_unavailable: fallbackError,
  service_error: fallbackError,
};

export function playerErrorText(error, t) {
  if (Object.hasOwn(errors, error.code)) return t(...errors[error.code]);
  return error.status && error.message ? error.message : t(...fallbackError);
}

export async function playerRequest(path, body, signal) {
  const response = await fetch('/api/coop' + path, {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    ...(body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || '');
    error.status = response.status;
    error.code = data?.code;
    error.room = data?.room;
    error.boss = data?.boss;
    throw error;
  }
  if (!data || typeof data !== 'object') throw new Error('Invalid server response');
  return data;
}

export function Button({ children, variant = '', type = 'button', ...props }) {
  return <button type={type} className={`coop-button ${variant}`} {...props}>{children}</button>;
}

export function Field({ label, help, issue, ...props }) {
  const id = useId();
  const errorId = issue ? `${id}-error` : undefined;
  const helpId = help ? `${id}-help` : undefined;
  const descriptions = [errorId, helpId].filter(Boolean).join(' ');
  return <div className="coop-field-group">
    <label htmlFor={id}>{label}</label>
    <input id={id} required aria-invalid={issue ? true : undefined} aria-describedby={descriptions || undefined} {...props} />
    {issue && <small id={errorId} className="coop-field-error" role="alert"><CircleAlert size={14} aria-hidden="true" />{issue}</small>}
    {help && <small id={helpId}>{help}</small>}
  </div>;
}

function validateField(field, value) {
  const entered = typeof value === 'string' ? value : '';
  const text = field === 'password' ? entered : entered.trim();
  switch (field) {
    case 'name': {
      if (!text) return 'name_required';
      const length = Array.from(text).length;
      if (length < 2 || length > 24 || /[\p{Cc}\p{Cf}]/u.test(text)) return 'invalid_name';
      break;
    }
    case 'email':
      if (!text) return 'email_required';
      if (text.length > 254 || !emailPattern.test(text)) return 'invalid_email';
      break;
    case 'password':
      if (!text) return 'password_required';
      if (text.length < 4 || text.length > 128) return 'invalid_password';
      break;
  }
  return null;
}

export function focusField(form, name) {
  const field = form.elements.namedItem(name);
  requestAnimationFrame(() => {
    if (field?.isConnected) field.focus();
  });
}

export function AuthForm({ onSubmit, busy, t, clearError, label = t('Player access', 'การเข้าเล่นเกม') }) {
  const [mode, setMode] = useState('guest');
  const [issues, setIssues] = useState({});
  const guest = mode === 'guest';
  const register = mode === 'register';
  const fieldIssue = name => issues[name] ? t(...errors[issues[name]]) : undefined;

  function changeMode(value) {
    setMode(value);
    setIssues({});
    clearError?.();
  }

  function updateField(event) {
    const { name, value } = event.target;
    if (issues[name]) setIssues(current => ({ ...current, [name]: validateField(name, value) }));
  }

  function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const fields = guest ? ['name'] : register ? ['name', 'email', 'password'] : ['email', 'password'];
    const credentials = Object.fromEntries(fields.map(field => [field, data.get(field)]));
    const invalid = fields.map(field => [field, validateField(field, credentials[field])]).filter(([, issue]) => issue);
    setIssues(Object.fromEntries(invalid));
    if (invalid.length) {
      clearError?.();
      focusField(form, invalid[0][0]);
      return;
    }
    if (!guest) form.elements.password.value = '';
    onSubmit(mode, credentials);
  }

  return <section className="coop-panel" aria-label={label}>
    <div className="coop-tabs" role="group" aria-label={t('Account options', 'ตัวเลือกบัญชี')}>
      <button type="button" aria-pressed={guest} disabled={busy} onClick={() => changeMode('guest')}>{t('Guest', 'ผู้เล่นชั่วคราว')}</button>
      <button type="button" aria-pressed={mode === 'login'} disabled={busy} onClick={() => changeMode('login')}>{t('Sign in', 'เข้าสู่ระบบ')}</button>
      <button type="button" aria-pressed={register} disabled={busy} onClick={() => changeMode('register')}>{t('Create account', 'สร้างบัญชี')}</button>
    </div>
    <form className="coop-form" key={mode} noValidate onSubmit={submit} onChange={updateField}>
      {(guest || register) && <Field name="name" label={t('Display name', 'ชื่อที่แสดง')} autoComplete="nickname" issue={fieldIssue('name')} />}
      {!guest && <>
        <Field name="email" type="email" label={t('Email', 'อีเมล')} autoComplete="username" issue={fieldIssue('email')} />
        <Field name="password" type="password" label={t('Password', 'รหัสผ่าน')} autoComplete={register ? 'new-password' : 'current-password'} issue={fieldIssue('password')}
          help={register && !issues.password ? t('Use at least 4 characters.', 'ใช้อย่างน้อย 4 ตัวอักษร') : undefined} />
      </>}
      <Button type="submit" variant="primary" disabled={busy}>{guest ? t('Play as guest', 'เล่นแบบผู้เล่นชั่วคราว') : register ? t('Create account', 'สร้างบัญชี') : t('Sign in', 'เข้าสู่ระบบ')}<ArrowRight /></Button>
      {guest && <small>{t('Your guest session stays in this browser.', 'เซสชันผู้เล่นชั่วคราวจะอยู่ในเบราว์เซอร์นี้')}</small>}
    </form>
  </section>;
}
