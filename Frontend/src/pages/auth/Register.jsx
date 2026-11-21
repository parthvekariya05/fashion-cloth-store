import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import usePageTitle from '../../hooks/usePageTitle';
import { registerSchema } from '../../lib/validation';
import { getErrorMessage, getFieldErrors } from '../../api/client';
import AuthCard from '../../components/ui/AuthCard';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const FIELDS = ['name', 'email', 'phone', 'password'];

export default function Register() {
  usePageTitle('Create account');
  const { user, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async ({ confirmPassword: _confirm, phone, ...rest }) => {
    setServerError('');
    try {
      const created = await registerUser(phone ? { ...rest, phone } : rest); // phone is optional
      toast.success(`Welcome, ${created.name.split(' ')[0]}! Your account is ready.`);
      navigate('/', { replace: true });
    } catch (error) {
      const fieldErrors = Object.entries(getFieldErrors(error)).filter(([field]) => FIELDS.includes(field));
      fieldErrors.forEach(([field, message]) => setError(field, { type: 'server', message }));
      if (fieldErrors.length === 0) setServerError(getErrorMessage(error));
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="It takes less than a minute."
      aside="Clothes for the whole family, one account."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-dye-700 underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <Input label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Input label="Phone (optional)" type="tel" inputMode="numeric" autoComplete="tel" hint="10 digits" error={errors.phone?.message} {...register('phone')} />
        <Input label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" error={errors.password?.message} {...register('password')} />
        <Input label="Confirm password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
