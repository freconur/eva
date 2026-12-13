import React from 'react';
import Image from 'next/image';
import sidebarShapeSvg from '@/assets/shape_3.svg';
import styles from './sidebar.module.css';

/**
 * Fondo decorativo estático (sin animación) basado en SVG geométrico
 * para los menús laterales y la vista previa de configuración.
 */
export const SidebarShapeBackdrop: React.FC = () => (
  <div aria-hidden="true" className={styles.sidebarShapeBackdrop}>
    <div className={styles.sidebarShapeInner}>
      <Image
        src={sidebarShapeSvg}
        alt=""
        fill
        sizes="260px"
        className="object-contain"
      />
    </div>
  </div>
);

export default SidebarShapeBackdrop;
