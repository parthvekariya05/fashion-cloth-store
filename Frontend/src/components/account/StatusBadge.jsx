import { ORDER_STATUS } from '../../lib/constants';
import Badge from '../ui/Badge';

export default function StatusBadge({ status }) {
  const info = ORDER_STATUS[status] ?? { label: status, tone: 'gray' };
  return <Badge tone={info.tone}>{info.label}</Badge>;
}
