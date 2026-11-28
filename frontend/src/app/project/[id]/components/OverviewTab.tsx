import React, { useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiUsers,
  FiCalendar,
  FiPlus,
  FiGrid,
  FiTag,
  FiLayers,
} from "react-icons/fi";
import styles from "../page.module.scss";
import { api } from "@/src/services/api";
import {
  Kanban,
  KanbanColumn,
  ProjectMember,
  Sprint,
  Task,
} from "../types";
import { authHeaders, formatDate } from "../utils/projectHelpers";

interface OverviewTabProps {
  sprints: Sprint[];
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  kanbans: Kanban[];
  currentKanbanId: number | null;
  columns: KanbanColumn[];
  projectMembers: ProjectMember[];
  activeSprint: Sprint | null;
  draggingTaskIdRef: React.MutableRefObject<number | null>;
  onSelectKanban: (kanbanId: number) => void;
  onOpenCreateSprint: () => void;
  onOpenCreateTask: () => void;
  onOpenCreateKanban: () => void;
  onOpenTaskDetail: (task: Task) => void;
}

export function OverviewTab({
  sprints,
  tasks,
  setTasks,
  kanbans,
  currentKanbanId,
  columns,
  projectMembers,
  activeSprint,
  draggingTaskIdRef,
  onSelectKanban,
  onOpenCreateSprint,
  onOpenCreateTask,
  onOpenCreateKanban,
  onOpenTaskDetail,
}: OverviewTabProps) {
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<number | null>(null);

  const pendingCount = tasks.filter((t) => {
    const s = (t.status || "").toLowerCase();
    return !s.includes("conclu") && s !== "done";
  }).length;

  const doneCount = tasks.filter((t) => {
    const s = (t.status || "").toLowerCase();
    return s.includes("conclu") || s === "done";
  }).length;

  const getTasksByCol = (colId: number) =>
    tasks.filter((t) => Number(t.fkColuna) === Number(colId));

  const updateDraggingId = (id: number | null) => {
    setDraggingTaskId(id);
    draggingTaskIdRef.current = id;
  };

  const handleDrop = async (e: React.DragEvent, targetCol: KanbanColumn) => {
    e.preventDefault();
    setDragOverColumnId(null);

    if (!draggingTaskId || !targetCol?.id) return;

    const task = tasks.find((t) => String(t.id) === String(draggingTaskId));
    if (!task || String(task.fkColuna) === String(targetCol.id)) {
      updateDraggingId(null);
      return;
    }

    const newStatusName =
      targetCol.tituloColuna || targetCol.nome || targetCol.title || task.status;
    const targetColumnIdNum = Number(targetCol.id);
    const prevTasks = [...tasks];

    setTasks((ts) =>
      ts.map((t) =>
        String(t.id) === String(draggingTaskId)
          ? {
              ...t,
              fkColuna: targetColumnIdNum,
              colunaNome: newStatusName,
              status: newStatusName,
            }
          : t
      )
    );

    try {
      const headers = authHeaders();
      const payload = {
        targetColumnId: String(targetCol.id),
        newStatus: newStatusName,
        fkColuna: targetColumnIdNum,
        status: newStatusName,
      };

      try {
        await api.patch(`/task/${draggingTaskId}/move`, payload, { headers });
      } catch {
        await api.patch(`/task/${draggingTaskId}`, payload, { headers });
      }
    } catch (err) {
      console.error("Erro ao atualizar status e coluna no banco de dados:", err);
      setTasks(prevTasks);
      alert("Não foi possível salvar o novo status da tarefa no servidor.");
    } finally {
      updateDraggingId(null);
    }
  };

  return (
    <>
      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <div className={styles.cardHeader}>
            <span>Tarefas Pendentes</span>
            <FiAlertCircle color="#f59e0b" size={18} />
          </div>
          <div className={styles.cardContent}>
            <div className={styles.bigNumber}>{pendingCount}</div>
            <div className={styles.subtext}>Aguardando conclusão</div>
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={styles.cardHeader}>
            <span>Tarefas Concluídas</span>
            <FiCheckCircle color="#10b981" size={18} />
          </div>
          <div className={styles.cardContent}>
            <div className={styles.bigNumber}>{doneCount}</div>
            <div className={styles.subtext}>Finalizadas com sucesso</div>
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={styles.cardHeader}>
            <span>Membros do Projeto</span>
            <FiUsers color="#3b82f6" size={18} />
          </div>
          <div className={styles.cardContent}>
            <div className={styles.bigNumber}>{projectMembers.length || 1}</div>
            <div className={styles.subtext}>Colaboradores ativos</div>
          </div>
        </div>
      </div>

      {activeSprint && (
        <div className={styles.activeSprintBanner}>
          <span className={styles.pulsingDot} />
          <strong>Sprint Ativa:</strong>
          <span>{activeSprint.tituloSprint}</span>
          <span className={styles.activeSprintDate}>
            <FiCalendar size={13} /> Encerra em:{" "}
            {formatDate(activeSprint.prazoSprint)}
          </span>
        </div>
      )}

      <div className={styles.quickActionsRow}>
        <button
          className={styles.secondaryActionBtn}
          onClick={onOpenCreateSprint}
        >
          <FiPlus /> Criar Sprint
        </button>
        <button className={styles.secondaryActionBtn} onClick={onOpenCreateTask}>
          <FiPlus /> Adicionar Tarefa
        </button>
      </div>

      <div className={styles.kanbanSection}>
        <div className={styles.kanbanSectionHeader}>
          <h3>Quadro de Tarefas</h3>
          <div className={styles.kanbanSelectRow}>
            <select
              className={styles.kanbanSelect}
              value={currentKanbanId || ""}
              onChange={(e) => onSelectKanban(Number(e.target.value))}
            >
              {kanbans.length === 0 ? (
                <option value="">Quadro Principal</option>
              ) : (
                kanbans.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.tituloKanban}
                  </option>
                ))
              )}
            </select>
            <button
              className={styles.miniActionBtn}
              onClick={onOpenCreateKanban}
            >
              <FiPlus /> Novo Quadro
            </button>
          </div>
        </div>

        {columns.length === 0 ? (
          <div className={styles.emptyState}>
            <FiGrid size={40} color="#64748b" />
            <p>Nenhuma coluna no quadro.</p>
          </div>
        ) : (
          <div className={styles.kanbanBoard}>
            {columns.map((col) => {
              const colTasks = getTasksByCol(col.id);
              return (
                <div
                  key={col.id}
                  className={`${styles.kanbanColumn} ${
                    dragOverColumnId === col.id ? styles.dragOver : ""
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverColumnId(col.id);
                  }}
                  onDragLeave={() => setDragOverColumnId(null)}
                  onDrop={(e) => handleDrop(e, col)}
                >
                  <div className={styles.kanbanColumnHeader}>
                    <span className={styles.kanbanColumnTitle}>
                      {col.tituloColuna}
                    </span>
                    <span className={styles.kanbanColumnCount}>
                      {colTasks.length}
                    </span>
                  </div>
                  <div className={styles.kanbanCards}>
                    {colTasks.map((task) => {
                      const taskSprint = sprints.find(
                        (s) => s.id === task.fkSprint
                      );
                      return (
                        <div
                          key={task.id}
                          className={`${styles.kanbanCard} ${
                            draggingTaskId === task.id ? styles.dragging : ""
                          }`}
                          draggable
                          onDragStart={() => updateDraggingId(task.id)}
                          onDragEnd={() => {
                            updateDraggingId(null);
                            setDragOverColumnId(null);
                          }}
                          onClick={() => onOpenTaskDetail(task)}
                        >
                          <div className={styles.kanbanCardTitle}>
                            {task.tituloTarefa}
                          </div>
                          {task.stack && (
                            <span className={styles.stackBadgeSmall}>
                              <FiTag size={10} /> {task.stack}
                            </span>
                          )}
                          <div className={styles.kanbanCardFooter}>
                            {task.prazoTarefa && (
                              <span className={styles.kanbanCardMeta}>
                                <FiCalendar size={11} />{" "}
                                {formatDate(task.prazoTarefa)}
                              </span>
                            )}
                            {taskSprint && (
                              <span className={styles.kanbanCardMeta}>
                                <FiLayers size={11} />{" "}
                                {taskSprint.tituloSprint}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {colTasks.length === 0 && (
                      <div className={styles.emptyColumn}>
                        Arraste tarefas aqui
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
