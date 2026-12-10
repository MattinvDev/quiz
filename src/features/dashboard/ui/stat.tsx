import type { LucideIcon } from 'lucide-react';

import { useBem } from '@/shared/hooks/useBem';

const Stat = ({ icon: Icon, value, label }: { icon: LucideIcon; value: number | string; label: string }) => {
  const { bemClassName } = useBem('admin-stat');

  return (
    <div className={bemClassName()}>
      <span className={bemClassName('icon')}>
        <Icon aria-hidden="true" />
      </span>
      <div>
        <div className={bemClassName('value')}>{value}</div>
        <div className={bemClassName('label')}>{label}</div>
      </div>
    </div>
  );
};

export default Stat;
