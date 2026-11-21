import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteAddress, listAddresses, updateAddress } from '../../api/addressApi';
import { getErrorMessage } from '../../api/client';
import AddressForm from '../../components/account/AddressForm';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Overlay from '../../components/ui/Overlay';
import Skeleton from '../../components/ui/Skeleton';

export default function Addresses() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['addresses'], queryFn: listAddresses });
  const [editing, setEditing] = useState(null); // an address, or {} for a new one
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['addresses'] });

  const makeDefault = async (address) => {
    try {
      await updateAddress(address._id, { isDefault: true });
      await refresh();
      toast.success('Default address changed');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteAddress(deleting._id);
      await refresh();
      toast.success('Address deleted');
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <Skeleton className="h-40 rounded-3xl" />;
  if (isError) return <Alert>{getErrorMessage(error)}</Alert>;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Saved addresses</h2>
        <Button size="sm" onClick={() => setEditing({})}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add address
        </Button>
      </div>

      {data.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" text="Add an address to check out faster next time.">
          <Button onClick={() => setEditing({})}>Add your first address</Button>
        </EmptyState>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {data.map((a) => (
              <motion.li
                key={a._id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className="flex flex-col rounded-3xl bg-white p-5 shadow-soft ring-1 ring-line"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-lg font-bold">{a.fullName}</p>
                  <div className="flex gap-1.5">
                    {a.isDefault && <Badge tone="green">Default</Badge>}
                    <Badge tone="indigo" className="capitalize">
                      {a.type}
                    </Badge>
                  </div>
                </div>
                <address className="mt-2 flex-1 text-sm not-italic leading-relaxed text-mute">
                  {a.line1}
                  {a.line2 ? `, ${a.line2}` : ''}
                  {a.landmark ? `, ${a.landmark}` : ''}
                  <br />
                  {a.city}, {a.state} - {a.pincode}
                  <br />
                  Mobile: {a.phone}
                </address>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-line pt-3">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(a)}>
                    <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(a)}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                  </Button>
                  {!a.isDefault && (
                    <Button size="sm" variant="ghost" className="ml-auto" onClick={() => makeDefault(a)}>
                      Make default
                    </Button>
                  )}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Overlay open={editing !== null} onClose={() => setEditing(null)} title={editing?._id ? 'Edit address' : 'Add an address'} width="max-w-2xl">
        {editing !== null && <AddressForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => setEditing(null)} />}
      </Overlay>

      <Overlay open={deleting !== null} onClose={() => setDeleting(null)} title="Delete this address?">
        <div className="space-y-5 p-5">
          <p className="text-sm text-mute">Orders you already placed keep their own copy of the address.</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button variant="accent" loading={busy} onClick={remove}>
              Delete
            </Button>
          </div>
        </div>
      </Overlay>
    </div>
  );
}
