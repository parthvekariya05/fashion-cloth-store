import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import usePageTitle from '../../hooks/usePageTitle';
import { resetPasswordSchema } from '../../lib/validation';
import { resetPassword } from '../../api/authApi';
import { getErrorMessage } from '../../api/client';
import AuthCard from '../../components/ui/AuthCard';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const TOKEN_FORMAT = /^[a-f0-9]{64}$/;

export default function ResetPassword() {
  usePageTitle('Reset password');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: '', confirmPassword: '' } });

  const requestNew = (
    <Link to="/forgot-password" className="font-semibold text-dye-700 underline">
      Request a new link
    </Link>
  );

  if (!TOKEN_FORMAT.test(token)) {
    return (
      <AuthCard title="Reset link is not valid" aside="Let us send you a new one." footer={requestNew}>
        <Alert>This reset link is incomplete or invalid. Please request a new one.</Alert>
      </AuthCard>
    );
  }

  const onSubmit = async ({ password }) => {
    setServerError('');
    try {
      await resetPassword(token, password);
      toast.success('Password updated. Please log in.');
      navigate('/login', { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <AuthCard title="Choose a new password" subtitle="You will be logged out on all other devices." aside="Pick something only you know." footer={requestNew}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" error={errors.password?.message} {...register('password')} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
          Update password
        </Button>
      </form>
    </AuthCard>
  );
}
