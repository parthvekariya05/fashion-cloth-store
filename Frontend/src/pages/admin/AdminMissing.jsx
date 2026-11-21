import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import { buttonClasses } from '../../components/ui/buttonClasses';

export default function AdminMissing() {
  return (
    <EmptyState icon={Compass} title="Admin page not found" text="That admin page does not exist.">
      <Link to="/admin" className={buttonClasses({ variant: 'primary' })}>
        Back to the dashboard
      </Link>
    </EmptyState>
  );
}
