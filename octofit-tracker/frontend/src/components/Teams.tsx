import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = {
  _id?: string;
  name: string;
  mascot?: string;
  members: string[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => active && setTeams(data.teams))
      .catch((cause: unknown) => active && setError(cause instanceof Error ? cause.message : 'Unexpected error'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members." loading={loading} empty={teams.length === 0} emptyText="No teams found." error={error}>
      <ul className="list-group">
        {teams.map((team, index) => (
          <li className="list-group-item" key={team._id ?? index}>
            <strong>{team.name}</strong>{team.mascot ? ` - ${team.mascot}` : ''}
            {team.members.length > 0 && <div>{team.members.join(', ')}</div>}
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
