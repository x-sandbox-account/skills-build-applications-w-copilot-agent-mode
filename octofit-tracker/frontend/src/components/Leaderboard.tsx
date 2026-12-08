import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => active && setEntries(data.leaderboard))
      .catch((cause: unknown) => active && setError(cause instanceof Error ? cause.message : 'Unexpected error'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals." loading={loading} empty={entries.length === 0} emptyText="No leaderboard scores found." error={error}>
      <ol className="list-group list-group-numbered">
        {entries.map((entry) => (
          <li className="list-group-item d-flex justify-content-between" key={entry.rank}>
            <span>{entry.teamName}</span><strong>{entry.totalPoints}</strong>
          </li>
        ))}
      </ol>
    </CapabilityCard>
  );
}
