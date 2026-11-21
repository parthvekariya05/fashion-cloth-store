import { Fragment, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ScrollText } from 'lucide-react';
import { listAuditLogs } from '../../api/adminApi';
import { getErrorMessage } from '../../api/client';
import { formatDateTime } from '../../lib/format';
import AdminPage from '../../components/admin/AdminPage';
import { row, shell, table, td, th } from '../../components/admin/tableClasses';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';

const ENTITIES = ['product', 'variant', 'order', 'brand', 'category', 'image', 'system'];

const tone = (action) =>
  /create|upload/.test(action) ? 'green' : /archive|cancel/.test(action) ? 'red' : /stock|status|markPaid|resync/.test(action) ? 'amber' : 'indigo';

function Details({ log }) {
  return (
    <div className="grid gap-4 p-4 sm:grid-cols-2">
      {['before', 'after'].map((part) => (
        <div key={part}>
          <p className="mb-1 text-xs font-semibold text-mute">{part === 'before' ? 'Before' : 'After'}</p>
          <pre className="max-h-64 overflow-auto rounded-xl bg-dye-950 p-3 text-xs leading-relaxed text-dye-100">{log[part] ? JSON.stringify(log[part], null, 2) : 'Nothing recorded'}</pre>
        </div>
      ))}
      <p className="text-xs text-mute sm:col-span-2">From IP address {log.ip || 'unknown'}</p>
    </div>
  );
}

export default function AuditLog() {
  const [entity, setEntity] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const params = { page, limit: 20, ...(entity && { entity }) };
  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ['admin', 'audit', params],
    queryFn: () => listAuditLogs(params),
    placeholderData: keepPreviousData,
  });

  return (
    <AdminPage
      title="Audit log"
      subtitle="Every change an admin makes is recorded here."
      actions={
        <Select hideLabel label="Filter by area" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); setOpen(null); }} className="w-48">
          <option value="">All areas</option>
          {ENTITIES.map((e) => (
            <option key={e} value={e} className="capitalize">
              {e}
            </option>
          ))}
        </Select>
      }
    >
      {isLoading ? (
        <Skeleton className="h-64 rounded-3xl" />
      ) : isError ? (
        <Alert>{getErrorMessage(error)}</Alert>
      ) : data.logs.length === 0 ? (
        <EmptyState icon={ScrollText} title="Nothing recorded yet" text="Admin changes will appear here." />
      ) : (
        <>
          <div className={`${shell} transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
            <table className={table}>
              <thead>
                <tr>
                  <th className={th}>When</th>
                  <th className={th}>Admin</th>
                  <th className={th}>Action</th>
                  <th className={th}>Area</th>
                  <th className={`${th} text-right`}>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.logs.map((log) => {
                  const expanded = open === log._id;
                  return (
                    <Fragment key={log._id}>
                      <tr className={row}>
                        <td className={`${td} whitespace-nowrap text-mute`}>{formatDateTime(log.createdAt)}</td>
                        <td className={td}>
                          <p className="font-semibold">{log.adminId?.name ?? 'Unknown'}</p>
                          <p className="text-xs text-mute">{log.adminId?.email}</p>
                        </td>
                        <td className={td}>
                          <Badge tone={tone(log.action)}>{log.action}</Badge>
                        </td>
                        <td className={`${td} capitalize text-mute`}>{log.entity}</td>
                        <td className={`${td} text-right`}>
                          <button type="button" aria-expanded={expanded} aria-label={`${expanded ? 'Hide' : 'Show'} details of ${log.action}`} onClick={() => setOpen(expanded ? null : log._id)} className="grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-dye-100 hover:text-ink">
                            <ChevronDown className={`h-4 w-4 transition ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                      <AnimatePresence initial={false}>
                        {expanded && (
                          <tr>
                            <td colSpan={5} className="bg-dye-50/50 p-0">
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                <Details log={log} />
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onPage={(n) => { setPage(n); setOpen(null); }} />
        </>
      )}
    </AdminPage>
  );
}
