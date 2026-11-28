import React from "react";
import {
  FiPlus,
  FiCheckSquare,
  FiTag,
  FiLayers,
  FiCalendar,
  FiUsers,
} from "react-icons/fi";
import styles from "../page.module.scss";
import { Sprint, Task } from "../types";
import { formatDate } from "../utils/projectHelpers";

interface TasksTabProps {
  tasks: Task[];
  sprints: Sprint[];
  onOpenCreateTask: () => void;
  onOpenTaskDetail: (task: Task) => void;
}

export function TasksTab({
  tasks,
  sprints,
  onOpenCreateTask,
  onOpenTaskDetail,
}: TasksTabProps) {
  return (
    <div className={styles.tabSection}>
      <div className={styles.sectionHeader}>
        <div>
          <h3>Tarefas do Projeto</h3>
          <p className={styles.sectionSubtitle}>
            Acompanhe o andamento de cada atividade
          </p>
        </div>
        <button className={styles.primaryActionBtn} onClick={onOpenCreateTask}>
          <FiPlus /> Nova Tarefa
        </button>
      </div>

      {tasks.length === 0 ? (
        <div className={styles.emptyState}>
          <FiCheckSquare size={44} color="#64748b" />
          <p>Nenhuma tarefa cadastrada.</p>
        </div>
      ) : (
        <div className={styles.tasksGrid}>
          {tasks.map((task) => {
            const taskSprint = sprints.find((s) => s.id === task.fkSprint);
            const assigned = (task.usuarios || [])
              .map((u) => u.usuario?.nome || u.usuario?.email)
              .filter(Boolean);
            const sl = (task.status || "").toLowerCase();
            const isDone = sl.includes("conclu") || sl === "done";
            const isProgress = sl.includes("andamento");

            return (
              <div
                key={task.id}
                className={styles.taskCard}
                onClick={() => onOpenTaskDetail(task)}
              >
                <div className={styles.taskBadges}>
                  <span
                    className={`${styles.statusBadge} ${
                      isDone
                        ? styles.statusDone
                        : isProgress
                        ? styles.statusProgress
                        : styles.statusPending
                    }`}
                  >
                    {task.status || "Pendente"}
                  </span>
                  {task.stack && (
                    <span className={styles.stackBadge}>
                      <FiTag size={12} /> {task.stack}
                    </span>
                  )}
                  {taskSprint && (
                    <span className={styles.sprintBadge}>
                      <FiLayers size={12} /> {taskSprint.tituloSprint}
                    </span>
                  )}
                </div>
                <h4 className={styles.taskTitle}>{task.tituloTarefa}</h4>
                {task.descricaoTarefa && (
                  <p className={styles.taskDescription}>
                    {task.descricaoTarefa}
                  </p>
                )}
                <div className={styles.taskCardFooter}>
                  {task.prazoTarefa && (
                    <span className={styles.taskDate}>
                      <FiCalendar size={13} /> {formatDate(task.prazoTarefa)}
                    </span>
                  )}
                  {assigned.length > 0 && (
                    <span className={styles.assignedMembers}>
                      <FiUsers size={13} /> {assigned.join(", ")}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
