import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createAddress, updateAddress } from '../../api/addressApi';
import { getErrorMessage, getFieldErrors } from '../../api/client';
import { INDIAN_STATES } from '../../lib/constants';
import { addressSchema } from '../../lib/validation';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';

const FIELDS = ['fullName', 'phone', 'line1', 'line2', 'landmark', 'city', 'state', 'pincode', 'type'];

// Used to add a new address (at checkout or in the account) and to edit one.
export default function AddressForm({ initial, onSaved, onCancel }) {
  const queryClient = useQueryClient();
  const editing = Boolean(initial?._id);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: initial?.fullName ?? '',
      phone: initial?.phone ?? '',
      line1: initial?.line1 ?? '',
      line2: initial?.line2 ?? '',
      landmark: initial?.landmark ?? '',
      city: initial?.city ?? '',
      state: initial?.state ?? '',
      pincode: initial?.pincode ?? '',
      type: initial?.type ?? 'home',
      isDefault: initial?.isDefault ?? false,
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    const body = { ...values };
    if (!editing) {
      if (!body.line2) delete body.line2;
      if (!body.landmark) delete body.landmark;
    }
    try {
      const saved = editing ? await updateAddress(initial._id, body) : await createAddress(body);
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      toast.success(editing ? 'Address updated' : 'Address saved');
      onSaved?.(saved);
    } catch (error) {
      const fieldErrors = Object.entries(getFieldErrors(error)).filter(([field]) => FIELDS.includes(field));
      fieldErrors.forEach(([field, message]) => setError(field, { type: 'server', message }));
      if (fieldErrors.length === 0) setServerError(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 p-5">
      {serverError && <Alert>{serverError}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
        <Input label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" error={errors.phone?.message} {...register('phone')} />
      </div>
      <Input label="House number and street" autoComplete="address-line1" error={errors.line1?.message} {...register('line1')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Area (optional)" autoComplete="address-line2" error={errors.line2?.message} {...register('line2')} />
        <Input label="Landmark (optional)" error={errors.landmark?.message} {...register('landmark')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="City" autoComplete="address-level2" error={errors.city?.message} {...register('city')} />
        <Input label="Pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} error={errors.pincode?.message} {...register('pincode')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="State" error={errors.state?.message} {...register('state')}>
          <option value="">Choose a state</option>
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select label="Address type" {...register('type')}>
          <option value="home">Home</option>
          <option value="work">Work</option>
          <option value="other">Other</option>
        </Select>
      </div>
      {!initial?.isDefault && (
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input type="checkbox" className="h-4 w-4 rounded border-line accent-dye-700" {...register('isDefault')} />
          Make this my default address
        </label>
      )}
      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {editing ? 'Save changes' : 'Save address'}
        </Button>
      </div>
    </form>
  );
}
