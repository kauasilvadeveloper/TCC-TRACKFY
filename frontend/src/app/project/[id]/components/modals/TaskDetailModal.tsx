import React, { useState, useEffect } from "react";
import {
  FiX,
  FiTrash2,
  FiEdit2,
  FiMessageSquare,
  FiLock,
  FiGitBranch,
  FiGitCommit,
  FiCalendar,
  FiUser,
  FiCheck,
} from "react-icons/fi";
import styles from "../../page.module.scss";
import { api } from "@/src/services/api";
import { Project, ProjectMember, Sprint, Task } from "../../types";
import {
  authHeaders,
  formatDate,
  toInputDate,
} from "../../utils/projectHelpers";

interface TaskDetailModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  sprints: Sprint[];
  projectMembers: ProjectMember[];
  isProfessor: boolean;
  onTaskUpdated: (updated: Task) => void;
  onTaskDeleted: (taskId: number) => void;
}

export function TaskDetailModal({
  task,
  isOpen,
  onClose,
  project,
  sprints,
  projectMembers,
  isProfessor,
  onTaskUpdated,
  onTaskDeleted,
}: TaskDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"details" | "comments">("details");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [deadline, setDeadline] = useState("");
  const [stack, setStack] = useState("React / Next.js");
  const [status, setStatus] = useState("Pendente");
  const [sprintId, setSprintId] = useState("");
  const [memberIds, setMemberIds] = useState<number[]>([]);
  const [dateErr, setDateErr] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Comentários
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // GitHub
  const [branches, setBranches] = useState<string[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [commits, setCommits] = useState<any[]>([]);
  const [loadingBranches, setLoadingBranches] = useState<boolean>(false);
  const [loadingCommits, setLoadingCommits] = useState<boolean>(false);

  useEffect(() => {
    if (task) {
      setTitle(task.tituloTarefa || "");
      setDesc(task.descricaoTarefa || "");
      setDeadline(toInputDate(task.prazoTarefa));
      setStack(task.stack || "React / Next.js");
      setStatus(task.status || "Pendente");
      setSprintId(String(task.fkSprint || ""));
      setMemberIds(
        (task.usuarios || [])
          .map((u) => u.usuario?.id || u.id)
          .filter((id): id is number => Boolean(id))
      );
      setComments(task.comentarios || []);
      setDateErr(null);
      setDeleteConfirmOpen(false);
      setActiveTab("details");
      setNewComment("");
      setSelectedBranch("");
      setCommits([]);
    }
  }, [task]);

  useEffect(() => {
    async function loadBranches() {
      if (!isOpen || !project?.id) return;

      const githubToken =
        project.token_github || project.tokenGithub || project.token;
      if (!githubToken) {
        setBranches([]);
        return;
      }

      try {
        setLoadingBranches(true);
        const response = await api.get("/project/github/branches", {
          params: { projectId: String(project.id) },
          headers: authHeaders(),
        });

        const data = response.data;
        const list = Array.isArray(data)
          ? data.map((b: any) => (typeof b === "string" ? b : b.name))
          : data?.branches || [];

        setBranches(list);
      } catch (err) {
        console.warn("Integração do GitHub indisponível no momento:", err);
        setBranches([]);
      } finally {
        setLoadingBranches(false);
      }
    }

    loadBranches();
  }, [isOpen, project]);

  if (!isOpen || !task) return null;

  const getSprintMaxDate = (sid: string) => {
    const s = sprints.find((x) => String(x.id) === String(sid));
    return s?.prazoSprint ? toInputDate(s.prazoSprint) : "";
  };

  const onEditTaskDeadline = (val: string) => {
    setDeadline(val);
    const max = getSprintMaxDate(sprintId);
    setDateErr(
      max && val > max
        ? `O prazo não pode ultrapassar o prazo da sprint (${formatDate(max)}).`
        : null
    );
  };

  const handleBranchChange = async (branchName: string) => {
    setSelectedBranch(branchName);
    setCommits([]);

    if (!branchName) return;

    try {
      setLoadingCommits(true);
      const response = await api.get(
        `/project/${project.id}/${branchName}/commits`,
        { headers: authHeaders() }
      );

      const data = response.data;
      const commitList = Array.isArray(data) ? data : data?.commits || [];
      setCommits(commitList);
    } catch (err) {
      console.error("Erro ao procurar commits:", err);
    } finally {
      setLoadingCommits(false);
    }
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dateErr) return;

    try {
      setIsSubmitting(true);
      const payload: any = {
        tituloTarefa: title.trim(),
        descricaoTarefa: desc.trim() || undefined,
        status,
        stack,
        fkSprint: sprintId ? Number(sprintId) : undefined,
        usuarioIds: memberIds,
      };
      if (isProfessor && deadline) {
        payload.prazoTarefa = new Date(deadline + "T23:59:59").toISOString();
      }
      const res = await api.patch(`/task/${task.id}`, payload, {
        headers: authHeaders(),
      });
      onTaskUpdated({ ...task, ...res.data, comentarios: comments });
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || "Erro ao atualizar tarefa.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async () => {
    try {
      await api.delete(`/task/${task.id}`, { headers: authHeaders() });
      onTaskDeleted(task.id);
      setDeleteConfirmOpen(false);
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.message || "Erro ao excluir tarefa.");
    }
  };

  const handleCreateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setIsSubmittingComment(true);
      const res = await api.post(
        `/task/${task.id}/comment`,
        { conteudo: newComment.trim() },
        { headers: authHeaders() }
      );
      const commentData = res.data?.data || res.data;
      const updatedComments = [...comments, commentData];
      setComments(updatedComments);
      onTaskUpdated({ ...task, comentarios: updatedComments });
      setNewComment("");
    } catch (err: any) {
      alert(err.response?.data?.message || "Erro ao criar comentário.");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={`${styles.modalContainer} ${styles.modalLarge}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>Detalhes da Tarefa</h3>
            <p className={styles.modalSubtitle}>{task.tituloTarefa}</p>
          </div>
          <div className={styles.headerActions}>
            {isProfessor && (
              <button
                type="button"
                className={styles.dangerIconBtn}
                title="Excluir tarefa"
                onClick={() => setDeleteConfirmOpen(true)}
              >
                <FiTrash2 size={15} />
              </button>
            )}
            <button className={styles.closeBtn} onClick={onClose}>
              <FiX />
            </button>
          </div>
        </div>

        <nav className={styles.tabsNav}>
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`${styles.tabBtn} ${
              activeTab === "details" ? styles.tabBtnActive : ""
            }`}
          >
            <FiEdit2 size={14} /> Detalhes
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("comments")}
            className={`${styles.tabBtn} ${
              activeTab === "comments" ? styles.tabBtnActive : ""
            }`}
          >
            <FiMessageSquare size={14} /> Comentários ({comments.length})
          </button>
        </nav>

        {activeTab === "details" && (
          <form onSubmit={handleUpdateTask} className={styles.modalForm}>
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
              <label className={styles.label}>Descrição</label>
              <textarea
                rows={3}
                className={styles.textarea}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              />
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label}>
                  Prazo
                  {!isProfessor && (
                    <span className={styles.lockedHint}>
                      <FiLock size={12} /> Apenas professor
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  className={`${styles.input} ${
                    dateErr ? styles.inputError : ""
                  }`}
                  value={deadline}
                  onChange={(e) => onEditTaskDeadline(e.target.value)}
                  max={sprintId ? getSprintMaxDate(sprintId) : undefined}
                  disabled={!isProfessor}
                />
                {dateErr && (
                  <span className={styles.dateErrorMsg}>{dateErr}</span>
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Stack</label>
                <select
                  className={styles.select}
                  value={stack}
                  onChange={(e) => setStack(e.target.value)}
                >
                  <option value="React / Next.js">React / Next.js</option>
                  <option value="Node.js / Express">Node.js / Express</option>
                  <option value="TypeScript">TypeScript</option>
                  <option value="CSS / SCSS">CSS / SCSS</option>
                  <option value="Banco de Dados / Prisma">
                    Banco de Dados / Prisma
                  </option>
                  <option value="Outro">Outro</option>
                </select>
              </div>
            </div>

            {/* GitHub Branches */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FiGitBranch /> Branch (GitHub)
              </label>
              <select
                className={styles.select}
                value={selectedBranch}
                onChange={(e) => handleBranchChange(e.target.value)}
                disabled={loadingBranches}
              >
                <option value="">
                  {loadingBranches
                    ? "Carregando branches..."
                    : branches.length === 0
                    ? "Nenhuma branch encontrada ou integração inativa"
                    : "Selecione uma branch..."}
                </option>
                {branches.map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
            </div>

            {/* Commits List */}
            <div className={styles.formGroup}>
              <div className={styles.commitsHeaderRow}>
                <label className={styles.labelCommitHeader}>
                  <FiGitCommit /> Histórico de Commits
                </label>
                {selectedBranch && (
                  <span className={styles.branchBadge}>
                    {selectedBranch} ({commits.length})
                  </span>
                )}
              </div>

              {!selectedBranch ? (
                <div className={styles.emptyCommitsState}>
                  <FiGitBranch size={22} color="#64748b" />
                  <p>Selecione uma branch acima para visualizar os commits.</p>
                </div>
              ) : loadingCommits ? (
                <div className={styles.emptyCommitsState}>
                  <p>Carregando histórico de commits...</p>
                </div>
              ) : commits.length === 0 ? (
                <div className={styles.emptyCommitsState}>
                  <p>Nenhum commit encontrado nesta branch.</p>
                </div>
              ) : (
                <div className={styles.commitsContainer}>
                  {commits.map((c: any, index: number) => {
                    const sha = c.sha || c.id || "";
                    const shortSha = sha.substring(0, 7);
                    const message =
                      c.commit?.message || c.message || "Sem mensagem";
                    const author =
                      c.commit?.author?.name ||
                      c.author?.login ||
                      c.commit?.committer?.name ||
                      "Autor desconhecido";
                    const rawDate =
                      c.commit?.author?.date || c.commit?.committer?.date;
                    const dateFormatted = rawDate
                      ? new Date(rawDate).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "";

                    return (
                      <div key={sha || index} className={styles.commitCard}>
                        <div className={styles.commitCardHeader}>
                          <span className={styles.commitShaBadge}>
                            <FiGitCommit size={12} /> {shortSha}
                          </span>
                          {dateFormatted && (
                            <span className={styles.commitDate}>
                              <FiCalendar size={11} /> {dateFormatted}
                            </span>
                          )}
                        </div>
                        <p className={styles.commitMessage}>{message}</p>
                        <div className={styles.commitAuthor}>
                          <FiUser size={12} />
                          <span>{author}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Status</label>
                <select
                  className={styles.select}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="A fazer">A fazer</option>
                  <option value="Em Andamento">Em Andamento</option>
                  <option value="Concluído">Concluído</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>
                  Sprint
                  {!isProfessor && (
                    <span className={styles.lockedHint}>
                      <FiLock size={12} /> Apenas professor
                    </span>
                  )}
                </label>
                <select
                  className={styles.select}
                  value={sprintId}
                  onChange={(e) => {
                    setSprintId(e.target.value);
                    setDeadline("");
                    setDateErr(null);
                  }}
                  disabled={!isProfessor}
                >
                  <option value="">Selecione...</option>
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
                <label className={styles.label}>Membros Responsáveis</label>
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

            {deleteConfirmOpen && (
              <div className={styles.deleteConfirm}>
                <p>Tem certeza? Esta ação não pode ser desfeita.</p>
                <div className={styles.deleteConfirmActions}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={() => setDeleteConfirmOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className={styles.dangerBtnSolid}
                    onClick={handleDeleteTask}
                  >
                    Excluir Tarefa
                  </button>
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
                Fechar
              </button>
              <button
                type="submit"
                className={styles.submitBtn}
                disabled={isSubmitting || !!dateErr}
              >
                <FiCheck />
                <span>
                  {isSubmitting ? "Salvando..." : "Salvar Alterações"}
                </span>
              </button>
            </div>
          </form>
        )}

        {activeTab === "comments" && (
          <div className={styles.commentsTab}>
            <div className={styles.commentsList}>
              {comments.length === 0 ? (
                <div className={styles.emptyComments}>
                  <FiMessageSquare size={32} color="#64748b" />
                  <p>Nenhum comentário cadastrado nesta tarefa.</p>
                </div>
              ) : (
                comments.map((comment: any, index: number) => {
                  const authorName =
                    comment.usuario?.nome ||
                    comment.usuario?.email ||
                    comment.nomeUsuario ||
                    "Usuário";

                  const initial = authorName.charAt(0).toUpperCase();
                  const commentId = comment.id || `comment-${index}`;
                  const formattedDate =
                    comment.createdAt || comment.criadoEm
                      ? new Date(
                          comment.createdAt || comment.criadoEm
                        ).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : null;

                  return (
                    <div key={commentId} className={styles.commentItem}>
                      <div className={styles.commentAvatar}>{initial}</div>
                      <div className={styles.commentContent}>
                        <div className={styles.commentHeader}>
                          <span className={styles.commentAuthor}>
                            {authorName}
                          </span>
                          {formattedDate && (
                            <span className={styles.commentDate}>
                              {formattedDate}
                            </span>
                          )}
                        </div>
                        <p className={styles.commentText}>{comment.conteudo}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {isProfessor ? (
              <form
                onSubmit={handleCreateComment}
                className={styles.commentForm}
              >
                <textarea
                  placeholder="Escreva um comentário sobre esta tarefa..."
                  rows={3}
                  className={styles.textarea}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  required
                />
                <div className={styles.modalFooterComment}>
                  <button
                    type="submit"
                    className={styles.submitBtn}
                    disabled={isSubmittingComment || !newComment.trim()}
                  >
                    <FiMessageSquare />
                    <span>
                      {isSubmittingComment ? "Enviando..." : "Comentar"}
                    </span>
                  </button>
                </div>
              </form>
            ) : (
              <div className={styles.commentReadOnly}>
                <FiLock size={14} /> Somente professores podem adicionar
                comentários.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
