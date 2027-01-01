import { useState } from 'react';
import { useHasPermission } from '@auth/model/usePermission.js';
import type {
  CountingAttempt,
  CountingSession,
} from '../api/counting.queries.js';
import { applyAcceptedAttemptToSession } from '../model/counting.forms.js';
import type { CountsSearch } from '../model/counting-search.js';
import { ActiveInventoryCount } from './ActiveInventoryCount.js';
import { CountHistory } from './CountHistory.js';
import { StartCountForm } from './StartCountForm.js';

export interface CountingManagerProps {
  search: CountsSearch;
  onSearchChange: (search: CountsSearch) => void;
}

export function CountingManager({
  search,
  onSearchChange,
}: CountingManagerProps) {
  const canWrite = useHasPermission('counting.write');
  const [activeSession, setActiveSession] = useState<CountingSession | null>(
    null,
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleAttemptRecorded = (attempt: CountingAttempt) => {
    setActiveSession((current) =>
      current ? applyAcceptedAttemptToSession(current, attempt) : current,
    );
  };

  return (
    <>
      {feedback && <p role="status">{feedback}</p>}

      {activeSession ? (
        <ActiveInventoryCount
          key={activeSession.id}
          session={activeSession}
          onAttemptRecorded={handleAttemptRecorded}
          onApproved={() => {
            setActiveSession(null);
            setFeedback('Inventory count approved and adjustments posted.');
          }}
          onCancelled={() => {
            setActiveSession(null);
            setFeedback('Inventory count cancelled.');
          }}
        />
      ) : canWrite ? (
        <StartCountForm
          onStarted={(session) => {
            setFeedback(`Inventory count "${session.name}" started.`);
            setActiveSession(session);
          }}
        />
      ) : (
        <section>
          <h2>Start inventory count</h2>
          <p className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-5 text-ink-600">
            You do not have permission to start or record inventory counts.
          </p>
        </section>
      )}

      <CountHistory search={search} onSearchChange={onSearchChange} />
    </>
  );
}
