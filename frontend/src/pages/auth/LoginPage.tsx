import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as yup from 'yup';
import { useAuth } from '../../features/auth/AuthProvider';

type FormValues = {
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
};

const loginSchema = yup.object({
  email: yup
    .string()
    .email('Enter a valid email address.')
    .required('Email is required.'),
  password: yup
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .required('Password is required.'),
});

const registerSchema = loginSchema.shape({
  name: yup.string().trim().required('Name is required.'),
  address: yup.string().trim().required('Address is required.'),
  phone: yup
    .string()
    .matches(/^9\d{9}$/, 'Phone number must be 10 digits starting with 9.')
    .required('Phone number is required.'),
});

export function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState<FormValues>({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setBusy(true);
    try {
      const schema = mode === 'register' ? registerSchema : loginSchema;
      await schema.validate(form, { abortEarly: false });
      if (mode === 'register') {
        await register({
          name: form.name,
          email: form.email,
          password: form.password,
          PhoneNumber: form.phone,
          address: form.address,
        });
        setMode('login');
        setError('Account created. You can now sign in.');
      } else {
        const user = await login({
          email: form.email,
          password: form.password,
        });
        const from = (location.state as { from?: { pathname?: string } } | null)
          ?.from?.pathname;
        void navigate(
          from || (user.role === 'admin' ? '/admin' : '/products'),
          {
            replace: true,
          },
        );
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to complete request.',
      );
      if (caught instanceof yup.ValidationError) {
        const errors: Record<string, string> = {};
        caught.inner.forEach((validationError) => {
          if (validationError.path && !errors[validationError.path]) {
            errors[validationError.path] = validationError.message;
          }
        });
        setFieldErrors(errors);
        setError('');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-black">
        {mode === 'login' ? 'Welcome back' : 'Create your account'}
      </h1>
      <p className="mt-2 text-slate-600">
        {mode === 'login'
          ? 'Sign in to shop and manage your orders.'
          : 'Registration creates a standard customer account.'}
      </p>
      <form
        className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        {mode === 'register' && (
          <>
            <label className="block text-sm font-semibold">
              Name
              <input
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
                onChange={(event) => {
                  setForm({ ...form, name: event.target.value });
                  setFieldErrors({ ...fieldErrors, name: '' });
                }}
                value={form.name}
              />
              {fieldErrors.name && (
                <p className="mt-1 text-sm text-red-700">{fieldErrors.name}</p>
              )}
            </label>
            <label className="block text-sm font-semibold">
              Address
              <input
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
                onChange={(event) => {
                  setForm({ ...form, address: event.target.value });
                  setFieldErrors({ ...fieldErrors, address: '' });
                }}
                value={form.address}
              />
              {fieldErrors.address && (
                <p className="mt-1 text-sm text-red-700">
                  {fieldErrors.address}
                </p>
              )}
            </label>
          </>
        )}
        <label className="block text-sm font-semibold">
          Email
          <input
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
            onChange={(event) => {
              setForm({ ...form, email: event.target.value });
              setFieldErrors({ ...fieldErrors, email: '' });
            }}
            type="email"
            value={form.email}
          />
          {fieldErrors.email && (
            <p className="mt-1 text-sm text-red-700">{fieldErrors.email}</p>
          )}
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
            onChange={(event) => {
              setForm({ ...form, password: event.target.value });
              setFieldErrors({ ...fieldErrors, password: '' });
            }}
            type="password"
            value={form.password}
          />
          {fieldErrors.password && (
            <p className="mt-1 text-sm text-red-700">{fieldErrors.password}</p>
          )}
        </label>
        {mode === 'register' && (
          <label className="block text-sm font-semibold">
            Phone number
            <input
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
              inputMode="numeric"
              maxLength={10}
              onChange={(event) => {
                setForm({
                  ...form,
                  phone: event.target.value.replace(/\D/g, '').slice(0, 10),
                });
                setFieldErrors({ ...fieldErrors, phone: '' });
              }}
              pattern="9[0-9]{9}"
              value={form.phone}
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-sm text-red-700">{fieldErrors.phone}</p>
            )}
          </label>
        )}
        {error && <p className="text-sm text-black">{error}</p>}
        <button
          className="w-full rounded-lg bg-amber-500 px-4 py-2 font-bold text-black disabled:opacity-50"
          disabled={busy}
          type="submit"
        >
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Register'}
        </button>
      </form>
      <button
        className="mt-5 text-sm font-semibold text-black underline"
        onClick={() => {
          setError('');
          setFieldErrors({});
          setMode(mode === 'login' ? 'register' : 'login');
        }}
        type="button"
      >
        {mode === 'login' ? 'Need an account?' : 'Already have an account?'}
      </button>
      <Link className="mt-4 block text-sm text-slate-600 underline" to="/">
        Back to storefront
      </Link>
    </main>
  );
}
