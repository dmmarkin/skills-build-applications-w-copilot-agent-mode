import { useState } from 'react';
import type { FormEvent } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { postJson } from '../api/client.js';

type ActivitySummary = { type: string; minutes: number; points: number };

export default function Activities() {
  const [reloadKey, setReloadKey] = useState(0);
  const [userId, setUserId] = useState('');
  const [teamId, setTeamId] = useState('');
  const [type, setType] = useState('run');
  const [minutes, setMinutes] = useState('30');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      await postJson<{ activity: ActivitySummary }>('/api/activities', {
        userId,
        teamId,
        type,
        minutes: Number(minutes),
      });
      setReloadKey((current) => current + 1);
      setUserId('');
      setTeamId('');
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to add activity');
    }
  }

  return (
    <div className="d-grid gap-3">
      <form className="card card-body" onSubmit={handleSubmit}>
        <h2 className="h4">Add activity</h2>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label" htmlFor="activity-user-id">User ID</label>
            <input id="activity-user-id" className="form-control" value={userId} onChange={(event) => setUserId(event.target.value)} required />
          </div>
          <div className="col-md-6">
            <label className="form-label" htmlFor="activity-team-id">Team ID</label>
            <input id="activity-team-id" className="form-control" value={teamId} onChange={(event) => setTeamId(event.target.value)} required />
          </div>
          <div className="col-md-6">
            <label className="form-label" htmlFor="activity-type">Activity type</label>
            <select id="activity-type" className="form-select" value={type} onChange={(event) => setType(event.target.value)}>
              <option value="run">Run</option>
              <option value="cycle">Cycle</option>
              <option value="strength">Strength</option>
              <option value="walk">Walk</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label" htmlFor="activity-minutes">Minutes</label>
            <input id="activity-minutes" className="form-control" type="number" min="1" value={minutes} onChange={(event) => setMinutes(event.target.value)} required />
          </div>
        </div>
        {error && <p className="mt-3 mb-0" role="alert">{error}</p>}
        <button className="btn btn-primary mt-3 align-self-start" type="submit">Add activity</button>
      </form>
      <CapabilityCard<ActivitySummary>
        key={reloadKey}
        title="Activities"
        description="Track student activity minutes and points."
        endpoint="/api/activities"
        responseKey="activities"
        emptyMessage="No activities yet."
        renderItem={(activity) => (
          <><strong>{activity.type}</strong> · {activity.minutes} min · {activity.points} points</>
        )}
      />
    </div>
  );
}
