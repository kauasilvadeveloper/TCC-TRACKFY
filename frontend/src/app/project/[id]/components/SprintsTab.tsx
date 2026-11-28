import React from "react";
import { FiPlus, FiLayers, FiCalendar, FiCheckSquare } from "react-icons/fi";
import styles from "../page.module.scss";
import { Sprint, Task } from "../types";
import { formatDate, getSprintStatus } from "../utils/projectHelpers";

interface SprintsTabProps {
  sprints: Sprint[];
  tasks: Task[];
  activeSprint: Sprint | null;
  onOpenCreateSprint: () => void;
  onOpenSprintDetail: (sprint: Sprint) => void;
}

export function SprintsTab({
  sprints,
  tasks,
  activeSprint,
  onOpenCreateSprint,
  onOpenSprintDetail,
}: SprintsTabProps) {
  return (
    <div className={styles.tabSection}>
      <div className={styles.sectionHeader}>
        <div>
          <h3>Sprints do Projeto</h3>
          <p className={styles.sectionSubtitle}>
            Ciclos de desenvolvimento e prazos
          </p>
        </div>
        <button
          className={styles.primaryActionBtn}
          onClick={onOpenCreateSprint}
        >
          <FiPlus /> Nova Sprint
        </button>
      </div>

      {sprints.length === 0 ? (
        <div className={styles.emptyState}>
          <FiLayers size={44} color="#64748b" />
          <p>Nenhuma sprint cadastrada.</p>
          <button
            className={styles.secondaryActionBtn}
            onClick={onOpenCreateSprint}
          >
            Criar Primeira Sprint
          </button>
        </div>
      ) : (
        <div className={styles.sprintsGrid}>
          {sprints.map((sprint) => {
            const { label: sLabel, color: sColor } = getSprintStatus(sprint);
            const isActive = activeSprint?.id === sprint.id;
            const sprintTasks = tasks.filter((t) => t.fkSprint === sprint.id);

            return (
              <div
                key={sprint.id}
                className={`${styles.sprintCard} ${
                  isActive ? styles.activeSprintCard : ""
                }`}
                onClick={() => onOpenSprintDetail(sprint)}
              >
                <div className={styles.sprintCardHeader}>
                  <h4>{sprint.tituloSprint}</h4>
                  <span
                    className={styles.sprintStatusBadge}
                    style={{
                      background: `${sColor}20`,
                      color: sColor,
                      border: `1px solid ${sColor}40`,
                    }}
                  >
                    {sLabel}
                  </span>
                </div>
                {sprint.descricaoSprint && (
                  <p className={styles.sprintDescription}>
                    {sprint.descricaoSprint}
                  </p>
                )}
                <div className={styles.sprintCardFooter}>
                  <span className={styles.sprintDateBadge}>
                    <FiCalendar size={13} /> {formatDate(sprint.prazoSprint)}
                  </span>
                  <span className={styles.tasksCountBadge}>
                    <FiCheckSquare size={13} /> {sprintTasks.length} tarefa
                    {sprintTasks.length !== 1 ? "s" : ""}
                  </span>
                </div>
                {isActive && (
                  <div className={styles.activeSprintIndicator}>
                    <span className={styles.pulsingDot} /> Sprint em andamento
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
