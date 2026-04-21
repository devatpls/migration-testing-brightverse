import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, History, Shield, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';

interface AuditEntry {
  id: string;
  admin_id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  reason: string | null;
  metadata: unknown;
  created_at: string;
  admin_profile?: { username: string; display_name: string | null } | null;
}

const PAGE_SIZE = 15;

export function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchAuditLog();
  }, []);

  const fetchAuditLog = async () => {
    setIsLoading(true);
    
    const { data, error } = await supabase
      .from('admin_audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      console.error('Failed to fetch audit log:', error);
      setIsLoading(false);
      return;
    }

    // Fetch admin profiles in batch
    const adminIds = [...new Set((data ?? []).map(e => e.admin_id))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, username, display_name')
      .in('user_id', adminIds);

    const profileMap = new Map(
      (profiles ?? []).map(p => [p.user_id, { username: p.username, display_name: p.display_name }])
    );

    setEntries(
      (data ?? []).map(entry => ({
        ...entry,
        admin_profile: profileMap.get(entry.admin_id) ?? null,
      }))
    );
    setIsLoading(false);
  };

  const actionColors: Record<string, string> = {
    APPROVED: 'bg-success/20 text-success',
    REJECTED: 'bg-destructive/20 text-destructive',
    CREATED: 'bg-primary/20 text-primary',
    UPDATED: 'bg-warning/20 text-warning',
    STARTED: 'bg-secondary/20 text-secondary',
    FINALIZED: 'bg-accent/20 text-accent',
  };

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedEntries = entries.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="font-display text-lg flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          Admin Activity Log ({entries.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <div className="text-center py-8">
            <Shield className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No audit entries yet</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {paginatedEntries.map((entry) => (
                <div 
                  key={entry.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50"
                >
                  <div className="flex items-center gap-3">
                    <Badge className={actionColors[entry.action] || 'bg-muted'}>
                      {entry.action}
                    </Badge>
                    <div>
                      <p className="text-sm font-medium">
                        {entry.admin_profile?.display_name ?? entry.admin_profile?.username ?? 'Admin'}
                        <span className="text-muted-foreground font-normal">
                          {' '}performed action on {entry.entity_type.toLowerCase()}
                        </span>
                      </p>
                      {entry.reason && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Reason: {entry.reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(entry.created_at), 'MMM d, h:mm a')}
                  </span>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/40">
                <p className="text-sm text-muted-foreground">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, entries.length)} of {entries.length}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(p => p - 1)}
                    className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(pg => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => setPage(pg)}
                      className={`flex items-center justify-center w-8 h-8 rounded-md text-xs font-display transition-colors ${
                        pg === currentPage
                          ? 'bg-[#076BDD] text-white border border-[#076BDD]'
                          : 'border border-white/10 bg-white/5 text-white hover:bg-white/10'
                      }`}
                    >
                      {pg}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(p => p + 1)}
                    className="flex items-center justify-center w-8 h-8 rounded-md border border-white/10 bg-white/5 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
