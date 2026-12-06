import { AuditPanel } from './AuditPanel'
import { KnowledgePanel } from './KnowledgePanel'
import { LedgerPanel } from './LedgerPanel'
import { useWorkbench } from '../state/store'
import type { RightTab } from '../types'

const TABS: { id: RightTab; label: string }[] = [
  { id: 'knowledge', label: '知识检索' },
  { id: 'ledger', label: '生产台账' },
  { id: 'audit', label: '审计与复盘' },
]

export function RightPanel() {
  const tab = useWorkbench((s) => s.rightTab)
  const setRightTab = useWorkbench((s) => s.setRightTab)

  return (
    <aside className="right-panel">
      <div className="tabs" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? 'is-on' : ''}
            onClick={() => setRightTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === 'knowledge' && <KnowledgePanel />}
      {tab === 'ledger' && <LedgerPanel />}
      {tab === 'audit' && <AuditPanel />}
    </aside>
  )
}
