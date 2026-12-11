import { useState } from 'react';
import type { FormEvent } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { postJson } from '../api/client.js';

type TeamSummary = { name: string; mascot: string; members: string[] };

export default function Teams() {
  const [reloadKey, setReloadKey] = useState(0);
  const [name, setName] = useState('');
  const [mascot, setMascot] = useState('');
  const [memberIds, setMemberIds] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const members = memberIds.split(',').map((memberId) => memberId.trim()).filter(Boolean);
    try {
      await postJson<{ team: TeamSummary }>('/api/teams', { name, mascot, members });
      setReloadKey((current) => current + 1);
      setName('');
      setMascot('');
      setMemberIds('');
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to add team');
    }
  }

  return (
    <div className="d-grid gap-3">
      <form className="card card-body" onSubmit={handleSubmit}>
        <h2 className="h4">Add team</h2>
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label" htmlFor="team-name">Team name</label>
            <input id="team-name" className="form-control" value={name} onChange={(event) => setName(event.target.value)} required />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="team-mascot">Mascot</label>
            <input id="team-mascot" className="form-control" value={mascot} onChange={(event) => setMascot(event.target.value)} required />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="team-member-ids">Member IDs</label>
            <input id="team-member-ids" className="form-control" value={memberIds} onChange={(event) => setMemberIds(event.target.value)} placeholder="Comma-separated IDs" />
          </div>
        </div>
        {error && <p className="mt-3 mb-0" role="alert">{error}</p>}
        <button className="btn btn-primary mt-3 align-self-start" type="submit">Add team</button>
      </form>
      <CapabilityCard<TeamSummary>
        key={reloadKey}
        title="Teams"
        description="Manage teams and members."
        endpoint="/api/teams"
        responseKey="teams"
        emptyMessage="No teams yet."
        renderItem={(team) => (
          <><strong>{team.name}</strong> · {team.mascot} · {team.members.length} members</>
        )}
      />
    </div>
  );
}
