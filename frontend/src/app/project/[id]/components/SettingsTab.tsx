import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  FiEdit3,
  FiUserPlus,
  FiAlertTriangle,
  FiTrash2,
} from "react-icons/fi";
import styles from "../page.module.scss";
import { api } from "@/src/services/api";
import { Project } from "../types";
import {
  authHeaders,
  extractCurrentUserId,
  toInputDate,
} from "../utils/projectHelpers";

interface SettingsTabProps {
  project: Project;
  setProject: React.Dispatch<React.SetStateAction<Project | null>>;
}

export function SettingsTab({ project, setProject }: SettingsTabProps) {
  const router = useRouter();

  const [editProjectTitle, setEditProjectTitle] = useState(
    project.title || project.tituloProjeto || ""
  );
  const [editProjectDesc, setEditProjectDesc] = useState(
    project.description || project.descricao || ""
  );
  const [editProjectToken, setEditProjectToken] = useState(
    project.token_github || project.token || ""
  );
  const [editProjectDeadline, setEditProjectDeadline] = useState(
    toInputDate(project.prazo || project.term)
  );

  const [isSubmittingProjectEdit, setIsSubmittingProjectEdit] = useState(false);
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);

  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  useEffect(() => {
    setEditProjectTitle(project.title || project.tituloProjeto || "");
    setEditProjectDesc(project.description || project.descricao || "");
    setEditProjectDeadline(toInputDate(project.prazo || project.term));
  }, [project]);

  useEffect(() => {
    async function fetchClassUsers() {
      try {
        const headers = authHeaders();
        const currentUserId = extractCurrentUserId();

        const response = await api.get("/classes", { headers });
        const classes = Array.isArray(response.data) ? response.data : [];

        const userPromises = classes.map((cls: any) =>
          api.get(`/class/${cls.id}/users`, { headers }).catch(() => null)
        );

        const responses = await Promise.all(userPromises);
        const usersMap = new Map<string, any>();

        responses.forEach((res) => {
          if (!res?.data) return;

          const rawMembers: any[] = Array.isArray(res.data)
            ? res.data
            : res.data.users ||
              res.data.usuarios ||
              res.data.alunos ||
              res.data.members ||
              [];

          rawMembers.forEach((item) => {
            const userObj = item.usuario || item.user || item.aluno || item;

            const uid =
              item?.fkUsuario ??
              item?.FK_usuario ??
              item?.fk_usuario ??
              userObj?.fkUsuario ??
              userObj?.FK_usuario ??
              userObj?.id ??
              userObj?.usuarioId ??
              item?.usuarioId ??
              item?.id;

            const displayName =
              userObj?.nome ??
              userObj?.name ??
              userObj?.email ??
              item?.nome ??
              item?.name ??
              item?.email ??
              `Usuário #${uid}`;

            if (
              uid !== undefined &&
              uid !== null &&
              String(uid) !== String(currentUserId)
            ) {
              usersMap.set(String(uid), {
                ...item,
                ...userObj,
                id: uid,
                displayName,
              });
            }
          });
        });

        setAvailableUsers(Array.from(usersMap.values()));
      } catch (err) {
        console.error("Erro ao carregar alunos da turma:", err);
      }
    }

    fetchClassUsers();
  }, []);

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProjectTitle.trim()) return;

    try {
      setIsSubmittingProjectEdit(true);

      let formattedTerm: string | null = null;
      if (editProjectDeadline) {
        const d = new Date(`${editProjectDeadline}T23:59:59.000Z`);
        if (!isNaN(d.getTime())) {
          formattedTerm = d.toISOString();
        }
      }

      const payload = {
        id: Number(project.id),
        tituloProjeto: editProjectTitle.trim(),
        descricao: editProjectDesc.trim() || null,
        prazo: formattedTerm,
        tokenGithub: editProjectToken || null,
      };

      const res = await api.patch(`/project/${project.id}`, payload, {
        headers: authHeaders(),
      });

      setProject((prev) =>
        prev
          ? {
              ...prev,
              ...res.data,
              title: editProjectTitle.trim(),
              tituloProjeto: editProjectTitle.trim(),
              description: editProjectDesc.trim(),
              descricao: editProjectDesc.trim(),
              term: formattedTerm || prev.term,
              prazo: formattedTerm || prev.prazo,
            }
          : prev
      );

      alert("Projeto atualizado com sucesso!");
    } catch (err: any) {
      console.error("Erro ao atualizar projeto:", err);
      alert(
        err.response?.data?.message ||
          "Erro ao atualizar o projeto. Verifique o backend."
      );
    } finally {
      setIsSubmittingProjectEdit(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;

    try {
      setIsSubmittingInvite(true);
      const currentUserId = extractCurrentUserId();

      if (!currentUserId) {
        alert(
          "Sessão inválida. Não foi possível obter o ID do usuário logado."
        );
        return;
      }

      await api.post(
        "/project/member",
        {
          projectId: Number(project.id),
          targetUserId: Number(selectedUserId),
          usuarioId: Number(currentUserId),
          funcaoId: 1,
        },
        { headers: authHeaders() }
      );

      alert("Membro adicionado com sucesso ao projeto!");
      setSelectedUserId("");
    } catch (err: any) {
      if (err.response?.status === 409) {
        alert("Este aluno já faz parte do projeto.");
      } else {
        alert(
          err.response?.data?.message ||
            "Ocorreu um erro ao adicionar o membro."
        );
      }
    } finally {
      setIsSubmittingInvite(false);
    }
  };

  const handleDeleteProject = async () => {
    try {
      setIsDeletingProject(true);
      await api.delete(`/project/${project.id}`, { headers: authHeaders() });
      alert("Projeto excluído com sucesso!");
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Erro ao deletar projeto:", err);
      alert(
        err.response?.data?.message ||
          "Erro ao deletar o projeto. Verifique se possui permissão."
      );
    } finally {
      setIsDeletingProject(false);
    }
  };

  return (
    <div className={styles.tabSection}>
      <div className={styles.sectionHeader}>
        <div>
          <h3>Configurações do Projeto</h3>
          <p className={styles.sectionSubtitle}>
            Gerencie dados, colaboradores e permissões do projeto
          </p>
        </div>
      </div>

      <div className={styles.settingsGrid}>
        {/* Formulário de Edição do Projeto */}
        <div className={styles.settingsCard}>
          <div className={styles.settingsCardHeader}>
            <FiEdit3 size={18} color="#3b82f6" />
            <h4>Editar Informações</h4>
          </div>
          <form onSubmit={handleUpdateProject} className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Título do Projeto</label>
              <input
                type="text"
                className={styles.input}
                value={editProjectTitle}
                onChange={(e) => setEditProjectTitle(e.target.value)}
                required
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Descrição</label>
              <textarea
                rows={3}
                className={styles.textarea}
                value={editProjectDesc}
                onChange={(e) => setEditProjectDesc(e.target.value)}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Token github ℹ️</label>
              <textarea
                className={styles.textarea}
                value={editProjectToken}
                onChange={(e) => setEditProjectToken(e.target.value)}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Prazo do Projeto</label>
              <input
                type="date"
                className={styles.input}
                value={editProjectDeadline}
                onChange={(e) => setEditProjectDeadline(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className={styles.primaryActionBtn}
              disabled={isSubmittingProjectEdit}
            >
              {isSubmittingProjectEdit ? "Salvando..." : "Salvar Alterações"}
            </button>
          </form>
        </div>

        {/* Formulário de Convite de Membros */}
        <div className={styles.settingsCard}>
          <div className={styles.settingsCardHeader}>
            <FiUserPlus size={18} color="#10b981" />
            <h4>Convidar Membro da Sala</h4>
          </div>
          <form onSubmit={handleInviteMember} className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label className={styles.label}>SELECIONE UM MEMBRO DA SALA</label>
              <select
                className={styles.select}
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                required
              >
                <option value="">Selecione um usuário...</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className={styles.secondaryActionBtn}
              disabled={isSubmittingInvite || !selectedUserId}
            >
              {isSubmittingInvite ? "Adicionando..." : "Adicionar ao Projeto"}
            </button>
          </form>
        </div>

        {/* Zona de Perigo */}
        <div className={`${styles.settingsCard} ${styles.dangerZoneCard}`}>
          <div className={styles.settingsCardHeader}>
            <FiAlertTriangle size={18} color="#f87171" />
            <h4 style={{ color: "#f87171" }}>Zona de Perigo</h4>
          </div>
          <p className={styles.dangerText}>
            Esta ação excluirá permanentemente o projeto, incluindo todas as
            sprints, tarefas e históricos associados.
          </p>

          {!confirmDeleteProject ? (
            <button
              type="button"
              className={styles.dangerBtnSolid}
              onClick={() => setConfirmDeleteProject(true)}
            >
              <FiTrash2 /> Deletar Projeto
            </button>
          ) : (
            <div className={styles.deleteConfirm}>
              <p>Tem certeza absoluta? Esta ação não pode ser desfeita.</p>
              <div className={styles.deleteConfirmActions}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setConfirmDeleteProject(false)}
                  disabled={isDeletingProject}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className={styles.dangerBtnSolid}
                  onClick={handleDeleteProject}
                  disabled={isDeletingProject}
                >
                  {isDeletingProject ? "Excluindo..." : "Confirmar Exclusão"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
