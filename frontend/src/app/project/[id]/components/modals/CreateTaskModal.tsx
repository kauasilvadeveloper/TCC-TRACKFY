import React, { useState, useEffect } from "react";
import { FiX, FiCheck } from "react-icons/fi";
import styles from "../../page.module.scss";
import { api } from "@/src/services/api";
import {
  Kanban,
  KanbanColumn,
  ProjectMember,
  Sprint,
  Task,
} from "../../types";
import {
  authHeaders,
  formatDate,
  toInputDate,
} from "../../utils/projectHelpers";

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  sprints: Sprint[];
  kanbans: Kanban[];
  columns: KanbanColumn[];
  currentKanbanId: number | null;
  projectMembers: ProjectMember[];
  onTaskCreated: (task: Task) => void;
}

export function CreateTaskModal({
  isOpen,
  onClose,
  sprints,
  kanbans,
  columns,
  currentKanbanId,
  projectMembers,
  onTaskCreated,
}: CreateTaskModalProps) {
  const [selectedKanbanId, setSelectedKanbanId] = useState<string>("");
  const [columnId, setColumnId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [deadline, setDeadline] = useState("");
  const [stack, setStack] = useState("React / Next.js");
  const [status, setStatus] = useState("Pendente");
  const [sprintId, setSprintId] = useState("");
  const [memberIds, setMemberIds] = useState<number[]>([]);
  const [dateErr, setDateErr] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (!sprintId && sprints.length > 0) {
      setSprintId(String(sprints[0].id));
    }
    if (kanbans.length > 0) {
      const activeK =
        kanbans.find((k) => k.id === currentKanbanId) || kanbans[0];
      setSelectedKanbanId(String(activeK.id));
      if (activeK.colunas?.length) {
        setColumnId(String(activeK.colunas[0].id));
      }
    }
  }, [isOpen, sprints, kanbans, currentKanbanId]);

  if (!isOpen) return null;

  const getSprintMaxDate = (sid: string) => {
    const s = sprints.find((x) => String(x.id) === String(sid));
    return s?.prazoSprint ? toInputDate(s.prazoSprint) : "";
  };

  const onTaskDeadlineChange = (val: string) => {
    setDeadline(val);
    const max = getSprintMaxDate(sprintId);
    setDateErr(
      max && val > max
        ? `O prazo não pode ultrapassar o prazo da sprint (${formatDate(max)}).`
        : null
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline || !sprintId || !columnId || dateErr) {
      alert(
        "Preencha todos os campos obrigatórios (incluindo Kanban, Coluna, Sprint e Prazo)."
      );
      return;
    }

    try {
      setIsSubmitting(true);

      const targetKanban = kanbans.find(
        (k) => Number(k.id) === Number(selectedKanbanId)
      );
      const targetCol = (targetKanban?.colunas || columns).find(
        (c) => Number(c.id) === Number(columnId)
      );
      const initialStatus = targetCol?.tituloColuna || status;

      const res = await api.post(
        "/task",
        {
          tituloTarefa: title.trim(),
          descricaoTarefa: desc.trim() || undefined,
          status: initialStatus,
          stack,
          prazoTarefa: new Date(deadline + "T23:59:59").toISOString(),
          fkSprint: Number(sprintId),
          fkColuna: Number(columnId),
          usuarioIds: memberIds.length > 0 ? memberIds : undefined,
        },
        { headers: authHeaders() }
      );

      onTaskCreated({
        ...res.data,
        status: initialStatus,
        fkColuna: Number(columnId),
        colunaNome: targetCol?.tituloColuna || "Coluna",
      });

      setTitle("");
      setDesc("");
      setDeadline("");
      setStack("React / Next.js");
      setStatus("Pendente");
      setSprintId("");
      setSelectedKanbanId("");
      setColumnId("");
      setMemberIds([]);
      setDateErr(null);
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || "Erro ao criar tarefa.");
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
            <h3 className={styles.modalTitle}>Criar Nova Tarefa</h3>
            <p className={styles.modalSubtitle}>
              Adicione uma atividade detalhada ao projeto
            </p>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <FiX />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Título <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              placeholder="Ex: Criar tela de login"
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Descrição (Opcional)</label>
            <textarea
              rows={2}
              className={styles.textarea}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Kanban <span className={styles.required}>*</span>
              </label>
              <select
                className={styles.select}
                value={selectedKanbanId}
                onChange={(e) => {
                  setSelectedKanbanId(e.target.value);
                  setColumnId("");
                }}
                required
              >
                <option value="">Selecione um Kanban...</option>
                {kanbans.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.tituloKanban}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Coluna / Etapa <span className={styles.required}>*</span>
              </label>
              <select
                className={styles.select}
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                disabled={!selectedKanbanId}
                required
              >
                <option value="">
                  {!selectedKanbanId
                    ? "Escolha um Kanban primeiro..."
                    : "Selecione a Coluna..."}
                </option>
                {(
                  kanbans.find((k) => Number(k.id) === Number(selectedKanbanId))
                    ?.colunas || columns
                ).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.tituloColuna}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Prazo <span className={styles.required}>*</span>
              </label>
              <input
                type="date"
                className={`${styles.input} ${dateErr ? styles.inputError : ""}`}
                value={deadline}
                onChange={(e) => onTaskDeadlineChange(e.target.value)}
                max={sprintId ? getSprintMaxDate(sprintId) : undefined}
              />
              {dateErr && <span className={styles.dateErrorMsg}>{dateErr}</span>}
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Stack Tecnológica</label>
              <select
                className={styles.select}
                value={stack}
                onChange={(e) => setStack(e.target.value)}
              >
                <option>React / Next.js</option>
                <option>Node.js / Express</option>
                <option>TypeScript</option>
                <option>CSS / SCSS</option>
                <option>Banco de Dados / Prisma</option>
                <option>Outro</option>
              </select>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Status Inicial</label>
              <select
                className={styles.select}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option>A fazer</option>
                <option>Em Andamento</option>
                <option>Concluído</option>
              </select>
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Sprint <span className={styles.required}>*</span>
              </label>
              <select
                className={styles.select}
                value={sprintId}
                onChange={(e) => {
                  setSprintId(e.target.value);
                  setDeadline("");
                  setDateErr(null);
                }}
                required
              >
                <option value="">Selecione uma sprint...</option>
                {sprints.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tituloSprint}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {projectMembers.length > 0 && (
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Membros Responsáveis (Opcional)
              </label>
              <div className={styles.membersCheckList}>
                {projectMembers.map((m) => (
                  <label key={m.id} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={memberIds.includes(m.id)}
                      onChange={() =>
                        setMemberIds((p) =>
                          p.includes(m.id)
                            ? p.filter((x) => x !== m.id)
                            : [...p, m.id]
                        )
                      }
                    />
                    <span>{m.nome || m.email}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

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
              <span>{isSubmitting ? "Criando..." : "Salvar Tarefa"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
