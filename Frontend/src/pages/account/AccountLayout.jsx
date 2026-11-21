import { NavLink, Outlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { MapPin, Package, User } from 'lucide-react';
import usePageTitle from '../../hooks/usePageTitle';

const tabs = [
  { to: '/account/orders', label: 'Orders', icon: Package },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/profile', label: 'Profile', icon: User },
];

export default function AccountLayout() {
  usePageTitle('My account');

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight">My account</h1>
      <nav aria-label="Account" className="mt-6 flex gap-1 border-b border-line">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `relative flex items-center gap-2 px-4 py-3 text-sm font-semibold transition ${isActive ? 'text-dye-700' : 'text-mute hover:text-ink'}`
            }
          >
            {({ isActive }) => (
              <>
                <tab.icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
                {isActive && <motion.span layoutId="account-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded bg-madder-500" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}
