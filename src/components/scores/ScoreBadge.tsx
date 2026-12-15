import { Badge } from '@/components/ui/badge';
import { round1 } from '@/lib/scoring';

// A score as a coloured badge, shared by the Scores and Reports pages.
// 8 and above is green, 6.5 and above gold, 5 and above amber, below 5 red.
export function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-muted-foreground">-</span>;

  const shown = round1(score);
  if (shown >= 8) return <Badge variant="success">{shown}</Badge>;
  if (shown >= 6.5) return <Badge variant="brand">{shown}</Badge>;
  if (shown >= 5) return <Badge variant="warning">{shown}</Badge>;
  return <Badge variant="destructive">{shown}</Badge>;
}
