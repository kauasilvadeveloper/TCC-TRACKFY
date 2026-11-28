import React, { useState } from "react";
import { FiX, FiCheck } from "react-icons/fi";
import styles from "../../page.module.scss";
import { api } from "@/src/services/api";
import { Sprint } from "../../types";
import { authHeaders, formatDate } from "../../utils/projectHelpers";

interface CreateSprintModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  projectMaxDate: string;
  onSprintCreated: (sprint: Sprint) => void;
}

export function CreateSprintModal({
  isOpen,
  onClose,
  projectId,
  projectMaxDate,
  onSprintCreated,
}: CreateSprintModalProps) {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [desc, setDesc] = useState("");
  const [dateErr, setDateErr] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const onSprintDeadlineChange = (val: string) => {
    setDeadline(val);
    setDateErr(
      projectMaxDate && val > projectMaxDate
        ? `A sprint não pode ultrapassar o prazo do projeto (${formatDate(projectMaxDate)}).`
        : null
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline || dateErr) return;

    try {
      setIsSubmitting(true);
      const res = await api.post(
        "/sprint",
        {
          tituloSprint: title.trim(),
          prazoSprint: new Date(deadline + "T23:59:59").toISOString(),
          descricaoSprint: desc.trim() || undefined,
          projetoId: projectId,
        },
        { headers: authHeaders() }
      );

      onSprintCreated(res.data);
      setTitle("");
      setDeadline("");
      setDesc("");
      setDateErr(null);
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || "Erro ao criar sprint.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modalContainer}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>Criar Nova Sprint</h3>
            <p className={styles.modalSubtitle}>
              Defina o ciclo de entregas para a equipe
            </p>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <FiX />
          </button>
        </div>
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Título da Sprint <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              placeholder="Ex: Sprint 1 — Autenticação"
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Data de Término / Prazo <span className={styles.required}>*</span>
            </label>
            <input
              type="date"
              className={`${styles.input} ${dateErr ? styles.inputError : ""}`}
              value={deadline}
              onChange={(e) => onSprintDeadlineChange(e.target.value)}
              max={projectMaxDate || undefined}
            />
            {dateErr && <span className={styles.dateErrorMsg}>{dateErr}</span>}
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Descrição (Opcional)</label>
            <textarea
              placeholder="Descreva as metas desta sprint..."
              rows={3}
              className={styles.textarea}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting || !!dateErr}
            >
              <FiCheck />{" "}
              <span>{isSubmitting ? "Criando..." : "Salvar Sprint"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
