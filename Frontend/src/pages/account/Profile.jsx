import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { buttonClasses } from '../../components/ui/buttonClasses';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('You are logged out');
    navigate('/');
  };

  const rows = [
    ['Name', user.name],
    ['Email', user.email],
    ['Mobile', user.phone || 'Not added'],
  ];

  return (
    <div className="max-w-xl rounded-3xl bg-white p-6 shadow-soft ring-1 ring-line sm:p-8">
      <div className="flex items-center gap-4">
        <span className="pattern-bandhani grid h-16 w-16 place-items-center rounded-2xl bg-dye-700 font-display text-2xl font-extrabold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="font-display text-2xl font-bold">{user.name}</p>
          <Badge tone={user.role === 'admin' ? 'red' : 'indigo'} className="capitalize">
            {user.role}
          </Badge>
        </div>
      </div>
      <dl className="mt-6 divide-y divide-line text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-3">
            <dt className="text-mute">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/forgot-password" className={buttonClasses({ variant: 'secondary' })}>
          Change password
        </Link>
        <Button variant="danger" onClick={handleLogout}>
          <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
        </Button>
      </div>
    </div>
  );
}
