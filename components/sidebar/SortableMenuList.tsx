import React, { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragStartEvent,
  DragEndEvent,
  CollisionDetection,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MdDragIndicator } from 'react-icons/md';

export interface SortableMenuEntry {
  id: string;
}

const multiContainerCollision: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    // Preferir ítems sobre contenedores cuando el puntero apunta directamente a un ítem
    const itemHits = pointerCollisions.filter(
      (c) => !String(c.id).startsWith('drop:')
    );
    return itemHits.length > 0 ? itemHits : pointerCollisions;
  }
  return closestCenter(args);
};

interface SortableItemRowProps {
  id: string;
  scopeKey: string;
  index: number;
  dragDisabled?: boolean;
  dragLabel?: string;
  children: (dragHandle: React.ReactNode, isDragging: boolean) => React.ReactNode;
}

const SortableItemRow: React.FC<SortableItemRowProps> = ({
  id,
  scopeKey,
  index,
  dragDisabled = false,
  dragLabel = 'Reordenar o mover elemento',
  children,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    disabled: dragDisabled,
    data: {
      type: 'item',
      itemId: id,
      scopeKey,
      index,
    },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
    zIndex: isDragging ? 30 : undefined,
    position: 'relative',
  };

  const dragHandle = (
    <button
      type="button"
      {...attributes}
      {...listeners}
      disabled={dragDisabled}
      aria-label={dragLabel}
      title={
        dragDisabled
          ? 'Limpia la búsqueda para reordenar o mover'
          : 'Arrastra para reordenar o mover a otra sección / submenú'
      }
      onClick={(e) => e.stopPropagation()}
      className={`p-1.5 rounded-lg transition-colors shrink-0 ${
        dragDisabled
          ? 'text-slate-300 cursor-not-allowed'
          : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-grab active:cursor-grabbing'
      } focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500`}
    >
      <MdDragIndicator className="text-base" />
    </button>
  );

  return (
    <div ref={setNodeRef} style={style}>
      {children(dragHandle, isDragging)}
    </div>
  );
};

interface RoleMultiContainerDndProps {
  roleId: string;
  disabled?: boolean;
  getDragOverlayLabel?: (itemId: string) => string;
  onMoveItem: (
    itemId: string,
    targetScopeKey: string,
    targetIndex?: number
  ) => void;
  children: React.ReactNode;
}

/**
 * Contexto Dnd único por rol que permite arrastrar y soltar menús y submenús
 * entre secciones y menús padre dentro del mismo rol.
 */
export const RoleMultiContainerDnd: React.FC<RoleMultiContainerDndProps> = ({
  roleId,
  disabled = false,
  getDragOverlayLabel,
  onMoveItem,
  children,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    if (disabled) return;
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    if (disabled) return;

    const { active, over } = event;
    if (!over) return;

    const activeItemId = String(active.id);
    const overData = over.data.current as
      | { type?: string; scopeKey?: string; index?: number }
      | undefined;

    if (!overData?.scopeKey) return;

    if (overData.type === 'container') {
      onMoveItem(activeItemId, overData.scopeKey, undefined);
      return;
    }

    if (overData.type === 'item') {
      if (activeItemId === String(over.id)) return;
      onMoveItem(activeItemId, overData.scopeKey, overData.index);
    }
  };

  return (
    <DndContext
      id={`dnd-role-${roleId}`}
      sensors={sensors}
      collisionDetection={multiContainerCollision}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      {children}
      <DragOverlay>
        {activeId ? (
          <div className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-xl border border-indigo-400 inline-flex items-center gap-2 pointer-events-none">
            <MdDragIndicator className="text-base" />
            <span className="truncate max-w-[240px]">
              {getDragOverlayLabel ? getDragOverlayLabel(activeId) : activeId}
            </span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

interface SortableMenuListProps<T extends SortableMenuEntry> {
  scopeKey: string;
  items: T[];
  dragDisabled?: boolean;
  emptyDropLabel?: string;
  getDragLabel?: (item: T) => string;
  className?: string;
  renderItem: (
    item: T,
    dragHandle: React.ReactNode,
    isDragging: boolean
  ) => React.ReactNode;
}

/**
 * Contenedor ordenable y receptivo (`useDroppable`) para una sección o submenú.
 */
export function SortableMenuList<T extends SortableMenuEntry>({
  scopeKey,
  items,
  dragDisabled = false,
  emptyDropLabel = 'Suelta aquí un menú o submenú',
  getDragLabel,
  className = 'space-y-2',
  renderItem,
}: SortableMenuListProps<T>) {
  const { setNodeRef, isOver } = useDroppable({
    id: `drop:${scopeKey}`,
    disabled: dragDisabled,
    data: {
      type: 'container',
      scopeKey,
    },
  });

  const itemIds = items.map((item) => item.id);

  return (
    <SortableContext
      id={scopeKey}
      items={itemIds}
      strategy={verticalListSortingStrategy}
    >
      <div
        ref={setNodeRef}
        data-dnd-scope={scopeKey}
        className={`${className} rounded-xl transition-colors ${
          isOver ? 'ring-2 ring-indigo-400/70 bg-indigo-50/50 p-1 -m-1' : ''
        }`}
      >
        {items.length === 0 ? (
          <div
            className={`py-2.5 px-3 rounded-xl border border-dashed text-[11px] text-center transition-colors ${
              isOver
                ? 'border-indigo-400 bg-indigo-50 text-indigo-700 font-semibold'
                : 'border-slate-300 text-slate-400 bg-white/50'
            }`}
          >
            {emptyDropLabel}
          </div>
        ) : (
          items.map((item, idx) => (
            <SortableItemRow
              key={item.id}
              id={item.id}
              scopeKey={scopeKey}
              index={idx}
              dragDisabled={dragDisabled}
              dragLabel={getDragLabel ? getDragLabel(item) : `Mover o reordenar ${item.id}`}
            >
              {(dragHandle, isDragging) => renderItem(item, dragHandle, isDragging)}
            </SortableItemRow>
          ))
        )}
      </div>
    </SortableContext>
  );
}

export default SortableMenuList;
