import React from 'react';
import { useActiveUsers } from '@/features/hooks/useActiveUsers';
import { InicioPalette } from '@/components/inicio/inicioPalettes';
import styles from './ActiveUsersBadge.module.css';

interface Props {
  className?: string;
  showAlways?: boolean;
  palette?: InicioPalette;
}

export const ActiveUsersBadge: React.FC<Props> = ({
  className,
  showAlways = true,
}) => {
  const { activeUsers, isLoading } = useActiveUsers(180000); // Actualiza cada 3 min cuando la pestaña está activa

  if (!showAlways && activeUsers === 0 && !isLoading) {
    return null;
  }

  return (
    <div
      data-testid="active-users-badge"
      className={`inline-flex items-center gap-2 min-h-[30px] px-2.5 py-1 rounded-full border backdrop-blur-xs text-xs font-semibold select-none ${styles.liveBadge} ${className || ''}`}
      style={{
        color: 'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))',
      }}
      title="Usuarios navegando en la plataforma (Google Analytics en tiempo real, actualizado cada 3 minutos)"
    >
      <div className={styles.pulseWrapper} aria-hidden="true">
        <span className={styles.pulsePing} />
        <span className={styles.pulseDot} />
      </div>
      <div className="flex items-center gap-1 tracking-wide">
        <span className="font-extrabold">{isLoading ? '...' : activeUsers}</span>
        <span className="hidden lg:inline font-medium opacity-80">en línea</span>
      </div>
    </div>
  );
};

export default ActiveUsersBadge;
