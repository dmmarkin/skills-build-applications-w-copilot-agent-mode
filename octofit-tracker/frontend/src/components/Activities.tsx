import { CapabilityCard } from './CapabilityCard.js';

type ActivitySummary = { type: string; minutes: number; points: number };

export default function Activities() {
  return (
    <CapabilityCard<ActivitySummary>
      title="Activities"
      description="Track student activity minutes and points."
      endpoint="/api/activities"
      responseKey="activities"
      emptyMessage="No activities yet."
      renderItem={(activity) => (
        <><strong>{activity.type}</strong> · {activity.minutes} min · {activity.points} points</>
      )}
    />
  );
}
