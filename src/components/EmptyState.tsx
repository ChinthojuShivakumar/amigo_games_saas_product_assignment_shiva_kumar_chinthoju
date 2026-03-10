import { Inbox } from 'lucide-react';

interface Props {
  title?: string;
  description?: string;
}

export default function EmptyState({ title = 'No data found', description = 'Try adjusting your filters.' }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center animate-slide-in">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted mb-4">
        <Inbox className="h-7 w-7 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
    </div>
  );
}
