import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface TournamentFiltersProps {
  game: string;
  status: string;
  platform: string;
  fee: string;
  onGameChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  onPlatformChange: (v: string) => void;
  onFeeChange: (v: string) => void;
}

export function TournamentFilters({
  game, status, platform, fee,
  onGameChange, onStatusChange, onPlatformChange, onFeeChange,
}: TournamentFiltersProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <Select value={game} onValueChange={onGameChange}>
        <SelectTrigger className="filter-pill-trigger">
          <SelectValue placeholder="All Games" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Games</SelectItem>
          <SelectItem value="EA SPORTS FC™ 25">FC 25</SelectItem>
          <SelectItem value="EA SPORTS FC™ 26">FC 26</SelectItem>
          <SelectItem value="Tekken 8">Tekken 8</SelectItem>
          <SelectItem value="Valorant 1v1">Valorant</SelectItem>
        </SelectContent>
      </Select>

      <Select value={status} onValueChange={onStatusChange}>
        <SelectTrigger className="filter-pill-trigger">
          <SelectValue placeholder="All Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="open">Open</SelectItem>
          <SelectItem value="started">In Progress</SelectItem>
          <SelectItem value="finalized">Completed</SelectItem>
        </SelectContent>
      </Select>

      <Select value={platform} onValueChange={onPlatformChange}>
        <SelectTrigger className="filter-pill-trigger">
          <SelectValue placeholder="All Platforms" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Platforms</SelectItem>
          <SelectItem value="PlayStation">PlayStation</SelectItem>
          <SelectItem value="PC">PC</SelectItem>
        </SelectContent>
      </Select>

      <Select value={fee} onValueChange={onFeeChange}>
        <SelectTrigger className="filter-pill-trigger">
          <SelectValue placeholder="All Fees" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Fees</SelectItem>
          <SelectItem value="free">Free</SelectItem>
          <SelectItem value="paid">Paid</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
