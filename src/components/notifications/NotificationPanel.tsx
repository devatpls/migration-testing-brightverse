import { useNavigate } from 'react-router-dom';
import { Trophy, Swords, Wallet, Megaphone, CheckCheck, Bell } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNotifications, type Notification } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import bellIcon from '@/assets/icon-bell.png';

const typeIcon: Record<string, React.ReactNode> = {
  new_tournament: <Megaphone className="h-4 w-4 text-primary" />,
  match_reminder: <Swords className="h-4 w-4 text-accent-foreground" />,
  match_win: <Trophy className="h-4 w-4 text-primary" />,
  payout_update: <Wallet className="h-4 w-4 text-primary" />,
  tournament_cancelled: <Megaphone className="h-4 w-4 text-destructive" />,
};

function NotificationItem({ notification, onRead, index = 0 }: { notification: Notification; onRead: (id: string, link?: string | null) => void; index?: number }) {
  return (
    <button
      onClick={() => onRead(notification.id, notification.link)}
      className={`w-full text-left px-3 py-2.5 transition-colors hover:bg-muted/60 border-b border-border/10 last:border-0 flex gap-2.5 items-start animate-stagger-in ${
        !notification.is_read ? 'bg-primary/5' : ''
      }`}
      style={{ animationDelay: `${Math.min(index * 70, 500)}ms` }}
    >
      <span className="mt-0.5 flex-shrink-0">{typeIcon[notification.type] ?? <Bell className="h-4 w-4 text-muted-foreground" />}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-foreground truncate">{notification.title}</p>
        <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{notification.message}</p>
        <p className="text-[10px] text-muted-foreground/60 mt-1">
          {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
        </p>
      </div>
      {!notification.is_read && <span className="mt-1.5 h-2 w-2 rounded-full bg-primary flex-shrink-0" />}
    </button>
  );
}

export function NotificationPanel() {
  const { user } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  if (!user) return null;

  const handleRead = (id: string, link?: string | null) => {
    markAsRead(id);
    if (link) navigate(link);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground">
          <img src={bellIcon} alt="Notifications" className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-primary" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 border-border/40">
        <div className="flex items-center justify-between border-b border-border/20 px-3 py-2.5">
          <h4 className="text-xs font-semibold text-foreground">Notifications</h4>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1 text-[11px] text-primary hover:underline"
            >
              <CheckCheck className="h-3 w-3" /> Mark all read
            </button>
          )}
        </div>
        <ScrollArea className="h-80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <img src={bellIcon} alt="" className="h-6 w-6 mb-2 opacity-40" />
              <p className="text-xs">No notifications yet</p>
            </div>
          ) : (
            notifications.map((n, i) => <NotificationItem key={n.id} notification={n} onRead={handleRead} index={i} />)
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
