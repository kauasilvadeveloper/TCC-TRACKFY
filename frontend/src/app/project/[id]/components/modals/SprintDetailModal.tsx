import React, { useState, useEffect } from "react";
import { FiX, FiLock, FiCheck } from "react-icons/fi";
import styles from "../../page.module.scss";
import { api } from "@/src/services/api";
import { Sprint, Task } from "../../types";
import {
  authHeaders,
  formatDate,
  getSprintStatus,
  toInputDate,
} from "../../utils/projectHelpers";

interface SprintDetailModalProps {
  sprint: Sprint | null;
  isOpen: boolean;
  onClose: () => void;
  isProfessor: boolean;
  projectMaxDate: string;
  tasks: Task[];
  onSprintUpdated: (updated: Sprint) => void;
}

export function SprintDetailModal({
  sprint,
  isOpen,
  onClose,
  isProfessor,
  projectMaxDate,
  tasks,
  onSprintUpdated,
}: SprintDetailModalProps) {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [desc, setDesc] = useState("");
  const [dateErr, setDateErr] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (sprint) {
      setTitle(sprint.tituloSprint || "");
      setDeadline(toInputDate(sprint.prazoSprint));
      setDesc(sprint.descricaoSprint || "");
      setDateErr(null);
    }
  }, [sprint]);

  if (!isOpen || !sprint) return null;

  const { label, color } = getSprintStatus(sprint);

  const onEditSprintDeadline = (val: string) => {
    setDeadline(val);
    setDateErr(
      projectMaxDate && val > projectMaxDate
        ? `A sprint não pode ultrapassar o prazo do projeto (${formatDate(projectMaxDate)}).`
        : null
    );
  };

  const handleUpdateSprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dateErr) return;

    try {
      setIsSubmitting(true);
      const payload: any = {
        tituloSprint: title.trim(),
        descricaoSprint: desc.trim() || undefined,
      };
      if (isProfessor && deadline) {
        payload.prazoSprint = new Date(deadline + "T23:59:59").toISOString();
      }
      const res = await api.patch(`/sprint/${sprint.id}`, payload, {
        headers: authHeaders(),
      });
      onSprintUpdated({ ...sprint, ...res.data });
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || "Erro ao atualizar sprint.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const linkedTasks = tasks.filter((t) => t.fkSprint === sprint.id);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modalContainer}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>Detalhes da Sprint</h3>
            <span
              className={styles.detailStatusPill}
              style={{
                background: `${color}20`,
                color,
                border: `1px solid ${color}40`,
              }}
            >
              {label}
            </span>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <FiX />
          </button>
        </div>

        <form onSubmit={handleUpdateSprint} className={styles.modalForm}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Título</label>
            <input
              type="text"
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              Data de Término
              {!isProfessor && (
                <span className={styles.lockedHint}>
                  <FiLock size={12} /> Apenas professor
                </span>
              )}
            </label>
            <input
              type="date"
              className={`${styles.input} ${dateErr ? styles.inputError : ""}`}
              value={deadline}
              onChange={(e) => onEditSprintDeadline(e.target.value)}
              max={projectMaxDate || undefined}
              disabled={!isProfessor}
            />
            {dateErr && <span className={styles.dateErrorMsg}>{dateErr}</span>}
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Descrição</label>
            <textarea
              rows={3}
              className={styles.textarea}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Tarefas Vinculadas</label>
            <div className={styles.linkedList}>
              {linkedTasks.length === 0 ? (
                <p className={styles.helperText}>
                  Nenhuma tarefa vinculada a esta sprint.
                </p>
              ) : (
                linkedTasks.map((t) => (
                  <div key={t.id} className={styles.linkedItem}>
                    <span>{t.tituloTarefa}</span>
                    <span className={styles.linkedItemStatus}>{t.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Fechar
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting || !!dateErr}
            >
              <FiCheck />{" "}
              <span>{isSubmitting ? "Salvando..." : "Salvar Alterações"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
