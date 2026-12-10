import { useTranslation } from 'react-i18next';
import { cn } from '@/crd/lib/utils';

export type MyTaskRow = { id: string; name?: string; spaceName?: string; href?: string };

type MyTasksBlockProps = {
  tasks: MyTaskRow[];
  hasMore: boolean;
  loadingMore?: boolean;
  onShowMore: () => void;
  className?: string;
};

/** The viewer's open assigned tasks, in the order given; nothing is rendered when there are none. */
export function MyTasksBlock({ tasks, hasMore, loadingMore = false, onShowMore, className }: MyTasksBlockProps) {
  const { t } = useTranslation('crd-dashboard');
  if (tasks.length === 0) return null;
  return (
    <section aria-labelledby="dashboard-my-tasks" className={cn('space-y-4', className)}>
      <h2 id="dashboard-my-tasks" className="text-section-title">
        {t('myTasks.title')}
      </h2>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {tasks.map(task => {
          const content = (
            <>
              <span className="block text-body-emphasis">{task.name || t('myTasks.untitled')}</span>
              {task.spaceName && <span className="block text-caption text-muted-foreground">{task.spaceName}</span>}
            </>
          );
          return (
            <li key={task.id}>
              {task.href ? (
                <a
                  href={task.href}
                  className="block px-4 py-3 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {content}
                </a>
              ) : (
                <div className="px-4 py-3">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
      {hasMore && (
        <button
          type="button"
          onClick={onShowMore}
          disabled={loadingMore}
          aria-busy={loadingMore}
          className="w-full py-2 text-center text-body-emphasis text-muted-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none rounded-sm disabled:opacity-50"
        >
          {t('activity.showMore')}
        </button>
      )}
    </section>
  );
}
