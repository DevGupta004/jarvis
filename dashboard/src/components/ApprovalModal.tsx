import { motion, AnimatePresence } from 'framer-motion';
import ReactDiffViewer, { DiffMethod } from 'react-diff-viewer-continued';
import type { FixPlan } from '../store/vyomStore.ts';

interface Props {
  plan: FixPlan | null;
  onApprove: (issueKey: string) => void;
  onReject: (issueKey: string) => void;
}

export function ApprovalModal({ plan, onApprove, onReject }: Props) {
  return (
    <AnimatePresence>
      {plan && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)' }}
        >
          <motion.div
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl"
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            style={{ background: '#0f1520', border: '1px solid #00d4ff44', boxShadow: '0 0 60px rgba(0,212,255,0.2)' }}
          >
            {/* Header */}
            <div className="p-5 border-b" style={{ borderColor: '#1a2540' }}>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold px-2 py-1 rounded" style={{ background: '#00d4ff22', color: '#00d4ff' }}>
                  FIX PLAN
                </span>
                <span className="text-lg font-bold" style={{ color: '#00d4ff' }}>{plan.issueKey}</span>
              </div>
              <div className="mt-2 text-base" style={{ color: '#eee' }}>{plan.summary}</div>
              <div className="mt-1 text-sm" style={{ color: '#888' }}>Root cause: {plan.rootCause}</div>
            </div>

            {/* Steps */}
            {plan.steps.length > 0 && (
              <div className="p-5 border-b" style={{ borderColor: '#1a2540' }}>
                <div className="text-xs tracking-widest mb-3" style={{ color: '#ffd70099' }}>STEPS</div>
                <ol className="space-y-1">
                  {plan.steps.map((step, i) => (
                    <li key={step} className="flex gap-3 text-sm" style={{ color: '#ccc' }}>
                      <span style={{ color: '#ffd700', minWidth: 20 }}>{i + 1}.</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* File changes */}
            {plan.fileChanges.length > 0 && (
              <div className="p-5 border-b" style={{ borderColor: '#1a2540' }}>
                <div className="text-xs tracking-widest mb-3" style={{ color: '#ffd70099' }}>
                  FILE CHANGES ({plan.fileChanges.length})
                </div>
                {plan.fileChanges.map((change) => (
                  <div key={change.file} className="mb-4">
                    <div className="text-xs font-bold mb-1" style={{ color: '#00d4ff' }}>{change.file}</div>
                    <div className="text-xs mb-2" style={{ color: '#666' }}>{change.explanation}</div>
                    <div className="rounded overflow-hidden text-xs">
                      <ReactDiffViewer
                        oldValue={change.oldCode}
                        newValue={change.newCode}
                        splitView={false}
                        compareMethod={DiffMethod.WORDS}
                        styles={{
                          variables: {
                            dark: {
                              diffViewerBackground: '#0a0e1a',
                              addedBackground: '#003322',
                              addedColor: '#00ff88',
                              removedBackground: '#330000',
                              removedColor: '#ff6666',
                              wordAddedBackground: '#005533',
                              wordRemovedBackground: '#550000',
                              gutterBackground: '#0f1520',
                              gutterColor: '#444',
                            },
                          },
                        }}
                        useDarkTheme
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="p-5 flex gap-4 justify-end">
              <button
                onClick={() => onReject(plan.issueKey)}
                className="px-6 py-2 rounded text-sm font-bold transition-all hover:opacity-80"
                style={{ background: '#ff444422', color: '#ff4444', border: '1px solid #ff444444' }}
              >
                Reject
              </button>
              <button
                onClick={() => onApprove(plan.issueKey)}
                className="px-6 py-2 rounded text-sm font-bold transition-all hover:opacity-80"
                style={{ background: '#00d4ff22', color: '#00d4ff', border: '1px solid #00d4ff44', boxShadow: '0 0 20px rgba(0,212,255,0.2)' }}
              >
                Approve & Apply
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
