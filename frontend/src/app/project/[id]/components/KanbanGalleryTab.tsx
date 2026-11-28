import React from "react";
import {
  FiPlus,
  FiGrid,
  FiLayers,
  FiCheckSquare,
  FiChevronRight,
} from "react-icons/fi";
import styles from "../page.module.scss";
import { Kanban, Task } from "../types";

interface KanbanGalleryTabProps {
  kanbans: Kanban[];
  tasks: Task[];
  onOpenCreateKanban: () => void;
  onSelectAndViewKanban: (kanbanId: number) => void;
}

export function KanbanGalleryTab({
  kanbans,
  tasks,
  onOpenCreateKanban,
  onSelectAndViewKanban,
}: KanbanGalleryTabProps) {
  return (
    <div className={styles.tabSection}>
      <div className={styles.sectionHeader}>
        <div>
          <h3>Quadros Kanban</h3>
          <p className={styles.sectionSubtitle}>
            Gerencie todos os quadros deste projeto
          </p>
        </div>
        <button
          className={styles.primaryActionBtn}
          onClick={onOpenCreateKanban}
        >
          <FiPlus /> Novo Quadro
        </button>
      </div>

      {kanbans.length === 0 ? (
        <div className={styles.emptyState}>
          <FiGrid size={44} color="#64748b" />
          <p>Nenhum quadro Kanban criado.</p>
          <button
            className={styles.secondaryActionBtn}
            onClick={onOpenCreateKanban}
          >
            Criar Primeiro Quadro
          </button>
        </div>
      ) : (
        <div className={styles.kanbanGallery}>
          {kanbans.map((k) => (
            <div key={k.id} className={styles.kanbanGalleryCard}>
              <div className={styles.kanbanGalleryIcon}>
                <FiGrid size={22} color="#3b82f6" />
              </div>
              <h4 className={styles.kanbanGalleryTitle}>{k.tituloKanban}</h4>
              {k.descricaoKanban && (
                <p className={styles.kanbanGalleryDesc}>{k.descricaoKanban}</p>
              )}
              <div className={styles.kanbanGalleryMeta}>
                <span>
                  <FiLayers size={13} /> {(k.colunas || []).length} colunas
                </span>
                <span>
                  <FiCheckSquare size={13} />{" "}
                  {
                    tasks.filter((t) =>
                      (k.colunas || []).some((c) => c.id === t.fkColuna)
                    ).length
                  }{" "}
                  tarefas
                </span>
              </div>
              <button
                className={styles.kanbanOpenBtn}
                onClick={() => onSelectAndViewKanban(k.id)}
              >
                Ver no Quadro <FiChevronRight size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
