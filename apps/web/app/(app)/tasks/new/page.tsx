import { PageHeader } from '@/components/business/PageHeader';
import { Card } from '@/components/ui/Card';
import { NewTaskForm } from '@/features/task/NewTaskForm';
import { requireSessionUser } from '@/lib/session';

export const metadata = { title: '发布任务' };
export const dynamic = 'force-dynamic';

export default async function NewTaskPage() {
  const user = await requireSessionUser();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="发布任务" description="写清楚需求与验收标准，更容易被同学接单" backHref="/tasks" backLabel="返回大厅" />

      {!user.verified ? (
        <div className="mb-4 rounded-card bg-warning/10 p-3 text-sm text-warning ring-1 ring-inset ring-warning/25">
          你还没有完成校园认证，发布任务前请先
          <a href="/verify" className="mx-1 font-medium underline">
            提交认证材料
          </a>
          。未认证账号无法发起交易。
        </div>
      ) : null}

      <Card>
        <NewTaskForm user={user} />
      </Card>
    </div>
  );
}
