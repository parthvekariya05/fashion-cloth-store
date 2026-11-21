import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle';
import EmptyState from '../components/ui/EmptyState';
import { buttonClasses } from '../components/ui/buttonClasses';

export default function NotFound() {
  usePageTitle('Page not found');

  return (
    <EmptyState icon={Compass} title="Page not found" text="The page you are looking for does not exist or was moved.">
      <Link to="/" className={buttonClasses({ variant: 'primary' })}>
        Go to home
      </Link>
      <Link to="/shop" className={buttonClasses({ variant: 'secondary' })}>
        Browse clothing
      </Link>
    </EmptyState>
  );
}
