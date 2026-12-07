import { Pencil, Trash2 } from 'lucide-react';
import { IconButton } from '../common/Button.jsx';
import { Toggle } from '../common/Fields.jsx';
import { SeverityTag } from '../common/ui.jsx';
import { DETECTION_TYPE_LABEL, PRODUCT_CONTEXT_LABEL } from '../../engine/constants.js';
import { formatDate } from '../../utils/format.js';
import { describeCondition } from './ruleForm.js';

function Context({ rule }) {
  if (!rule.appliesTo?.length) return null;
  return (
    <span className="mt-1 block text-xs text-subtle">
      Only for: {rule.appliesTo.map((c) => PRODUCT_CONTEXT_LABEL[c] || c).join(', ')}
    </span>
  );
}

export function RuleTable({ rules, onEdit, onDelete, onToggle }) {
  return (
    <>
      {/* Desktop: full table */}
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Compliance rules</caption>
          <thead className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
            <tr>
              <th scope="col" className="w-12 px-4 py-3 font-medium">No.</th>
              <th scope="col" className="px-3 py-3 font-medium">Rule ID</th>
              <th scope="col" className="px-3 py-3 font-medium">Rule name</th>
              <th scope="col" className="px-3 py-3 font-medium">Category</th>
              <th scope="col" className="px-3 py-3 font-medium">Description</th>
              <th scope="col" className="px-3 py-3 font-medium">Severity</th>
              <th scope="col" className="px-3 py-3 font-medium">Status</th>
              <th scope="col" className="px-3 py-3 font-medium">Last updated</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rules.map((rule, i) => (
              <tr key={rule.id} className={`align-top hover:bg-navy-50/40 ${rule.active === false ? 'bg-canvas/50' : ''}`}>
                <td className="num px-4 py-3.5 text-subtle">{i + 1}</td>
                <td className="num whitespace-nowrap px-3 py-3.5 font-semibold text-navy-800">{rule.id}</td>
                <td className="min-w-44 px-3 py-3.5">
                  <span className={`block font-medium ${rule.active === false ? 'text-subtle' : 'text-ink'}`}>{rule.name}</span>
                  <span className="mt-0.5 block text-xs text-subtle">
                    {DETECTION_TYPE_LABEL[rule.detectionType]} · {describeCondition(rule)}
                  </span>
                </td>
                <td className="px-3 py-3.5 text-ink-2">{rule.category}</td>
                <td className="max-w-sm px-3 py-3.5 text-ink-2">
                  <span className="line-clamp-2" title={rule.description}>
                    {rule.description}
                  </span>
                  <Context rule={rule} />
                </td>
                <td className="px-3 py-3.5">
                  <SeverityTag severity={rule.severity} />
                </td>
                <td className="px-3 py-1.5">
                  <div className="flex items-center gap-2">
                    <Toggle size="sm" checked={rule.active !== false} onChange={(v) => onToggle(rule, v)} label={`${rule.name} active`} />
                    <span className="hidden text-xs text-subtle 2xl:inline">{rule.active === false ? 'Inactive' : 'Active'}</span>
                  </div>
                </td>
                <td className="num whitespace-nowrap px-3 py-3.5 text-ink-2">{formatDate(rule.updatedAt)}</td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-1">
                    <IconButton icon={Pencil} label={`Edit ${rule.id}`} size="sm" onClick={() => onEdit(rule)} />
                    <IconButton icon={Trash2} label={`Delete ${rule.id}`} size="sm" variant="danger-ghost" onClick={() => onDelete(rule)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tablet and mobile: one card per rule */}
      <ul className="divide-y divide-line xl:hidden">
        {rules.map((rule, i) => (
          <li key={rule.id} className={`px-4 py-4 sm:px-5 ${rule.active === false ? 'bg-canvas/50' : ''}`}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="num text-xs font-semibold text-navy-800">
                  <span className="text-subtle">{i + 1}.</span> {rule.id} · <span className="font-normal text-subtle">{rule.category}</span>
                </p>
                <p className={`mt-1 font-medium ${rule.active === false ? 'text-subtle' : 'text-ink'}`}>{rule.name}</p>
                <p className="mt-1 line-clamp-2 text-sm text-ink-2">{rule.description}</p>
                <Context rule={rule} />
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-subtle">
                  <SeverityTag severity={rule.severity} />
                  <span>{DETECTION_TYPE_LABEL[rule.detectionType]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="num">Updated {formatDate(rule.updatedAt)}</span>
                </div>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Toggle size="sm" checked={rule.active !== false} onChange={(v) => onToggle(rule, v)} label={`${rule.name} active`} />
                <span className="text-xs text-subtle">{rule.active === false ? 'Inactive' : 'Active'}</span>
              </div>
              <div className="flex gap-1">
                <IconButton icon={Pencil} label={`Edit ${rule.id}`} size="sm" onClick={() => onEdit(rule)} />
                <IconButton icon={Trash2} label={`Delete ${rule.id}`} size="sm" variant="danger-ghost" onClick={() => onDelete(rule)} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
