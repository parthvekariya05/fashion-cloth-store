import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import usePageTitle from '../../hooks/usePageTitle';
import { forgotPasswordSchema } from '../../lib/validation';
import { forgotPassword } from '../../api/authApi';
import { getErrorMessage } from '../../api/client';
import AuthCard from '../../components/ui/AuthCard';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

export default function ForgotPassword() {
  usePageTitle('Forgot password');
  const [sentTo, setSentTo] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    setServerError('');
    try {
      await forgotPassword(email);
      setSentTo(email);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const backToLogin = (
    <Link to="/login" className="font-semibold text-dye-700 underline">
      Back to log in
    </Link>
  );

  if (sentTo) {
    return (
      <AuthCard title="Check your email" aside="A fresh start is one link away." footer={backToLogin}>
        <Alert type="success">
          If an account exists for <strong>{sentTo}</strong>, we have sent a link to reset your password. The link works for 15 minutes.
        </Alert>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="Enter your email and we will send you a reset link." aside="It happens to everyone." footer={backToLogin}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
          Send reset link
        </Button>
      </form>
    </AuthCard>
  );
}
