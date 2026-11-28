import React, { useState } from "react";
import { FiX, FiGrid } from "react-icons/fi";
import styles from "../../page.module.scss";
import { api } from "@/src/services/api";
import { Kanban } from "../../types";
import { authHeaders } from "../../utils/projectHelpers";

interface CreateKanbanModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  onKanbanCreated: (kanban: Kanban) => void;
}

export function CreateKanbanModal({
  isOpen,
  onClose,
  projectId,
  onKanbanCreated,
}: CreateKanbanModalProps) {
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      const headers = authHeaders();
      const res = await api.post(
        "/kanban",
        { tituloKanban: name.trim(), fkProjeto: Number(projectId) },
        { headers }
      );
      if (res.data?.id) {
        const kid = res.data.id;
        const [c1, c2, c3] = await Promise.all([
          api.post(
            "/kanban/column",
            { tituloColuna: "A Fazer", fkKanban: kid },
            { headers }
          ),
          api.post(
            "/kanban/column",
            { tituloColuna: "Em Andamento", fkKanban: kid },
            { headers }
          ),
          api.post(
            "/kanban/column",
            { tituloColuna: "Concluído", fkKanban: kid },
            { headers }
          ),
        ]);
        const createdCols = [c1.data, c2.data, c3.data];
        onKanbanCreated({ ...res.data, colunas: createdCols });
      }
      setName("");
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || "Erro ao criar quadro.");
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
            <h3 className={styles.modalTitle}>Novo Quadro Kanban</h3>
            <p className={styles.modalSubtitle}>
              Crie um quadro para organizar as tarefas
            </p>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <FiX />
          </button>
        </div>
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Nome do Quadro <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              placeholder="Ex: Sprint Board, Backlog, Bugs"
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <p className={styles.helperText}>
            Colunas padrão criadas automaticamente: A Fazer, Em Andamento,
            Concluído.
          </p>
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
              disabled={isSubmitting}
            >
              <FiGrid />{" "}
              <span>{isSubmitting ? "Criando..." : "Criar Quadro"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
