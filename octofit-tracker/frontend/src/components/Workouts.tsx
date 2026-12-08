import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type WorkoutSuggestion = {
  _id?: string;
  title: string;
  focus: string;
  duration?: number;
  difficulty?: string;
  reason: string;
};

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<WorkoutSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const userEmail = encodeURIComponent('mona@example.com');
    getJson<{ suggestions: WorkoutSuggestion[] }>(`/api/workouts/suggestions/${userEmail}`)
      .then((data) => active && setSuggestions(data.suggestions))
      .catch((cause: unknown) => active && setError(cause instanceof Error ? cause.message : 'Unexpected error'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." loading={loading} empty={suggestions.length === 0} emptyText="No workout suggestions found." error={error}>
      <div className="row g-3">
        {suggestions.map((suggestion, index) => (
          <div className="col-md-6" key={suggestion._id ?? index}>
            <article className="border rounded p-3 h-100">
              <h3 className="h5">{suggestion.title}</h3>
              <p className="mb-1">{suggestion.reason}</p>
              <p className="mb-0 text-muted">{suggestion.focus}{suggestion.duration ? ` - ${suggestion.duration} minutes` : ''}</p>
            </article>
          </div>
        ))}
      </div>
    </CapabilityCard>
  );
}
