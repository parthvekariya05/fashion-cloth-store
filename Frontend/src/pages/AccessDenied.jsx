import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle';
import EmptyState from '../components/ui/EmptyState';
import { buttonClasses } from '../components/ui/buttonClasses';

export default function AccessDenied() {
  usePageTitle('Access denied');

  return (
    <EmptyState icon={ShieldAlert} title="Access denied" text="You do not have permission to view this page.">
      <Link to="/" className={buttonClasses({ variant: 'primary' })}>
        Go to home
      </Link>
    </EmptyState>
  );
}
