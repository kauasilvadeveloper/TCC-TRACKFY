"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiArrowLeft,
  FiPlus,
  FiCalendar,
  FiLayers,
  FiCheckSquare,
  FiBarChart2,
  FiGrid,
  FiSettings,
} from "react-icons/fi";
import { BiChart } from "react-icons/bi";
import styles from "./page.module.scss";

import { GithubAnalyticsTab } from "@/src/components/projects/GithubAnalyticsTab/GithubAnalyticsTab";
import { ActiveTabType, ProjectMember, Sprint, Task } from "./types";
import { formatDate, toInputDate } from "./utils/projectHelpers";
import { useProjectData } from "./hooks/useProjectData";

import { OverviewTab } from "./components/OverviewTab";
import { SprintsTab } from "./components/SprintsTab";
import { TasksTab } from "./components/TasksTab";
import { KanbanGalleryTab } from "./components/KanbanGalleryTab";
import { SettingsTab } from "./components/SettingsTab";

import { CreateSprintModal } from "./components/modals/CreateSprintModal";
import { CreateTaskModal } from "./components/modals/CreateTaskModal";
import { SprintDetailModal } from "./components/modals/SprintDetailModal";
import { TaskDetailModal } from "./components/modals/TaskDetailModal";
import { CreateKanbanModal } from "./components/modals/CreateKanbanModal";

export default function ProjectDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params?.id;

  const {
    project,
    setProject,
    sprints,
    setSprints,
    tasks,
    setTasks,
    kanbans,
    setKanbans,
    currentKanbanId,
    setCurrentKanbanId,
    columns,
    setColumns,
    loading,
    errorMessage,
    userRole,
    draggingTaskIdRef,
    handleSelectKanban,
  } = useProjectData(projectId);

  const [activeTab, setActiveTab] = useState<ActiveTabType>("overview");

  // Modal visibility states
  const [isSprintModalOpen, setIsSprintModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isKanbanModalOpen, setIsKanbanModalOpen] = useState(false);

  const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null);
  const [isSprintDetailOpen, setIsSprintDetailOpen] = useState(false);

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isTaskDetailOpen, setIsTaskDetailOpen] = useState(false);

  // Derived values
  const isProfessor =
    userRole.toLowerCase() === "professor" ||
    userRole.toLowerCase() === "docente";

  const projectMaxDate = (() => {
    const d = project?.prazo || project?.term;
    return d ? toInputDate(d) : "";
  })();

  const projectMembers: ProjectMember[] = (project?.usuarios || [])
    .map((u) => u.usuario)
    .filter((u): u is ProjectMember => Boolean(u));

  const activeSprint = (() => {
    const now = new Date();
    const future = sprints.filter(
      (s) => s.prazoSprint && new Date(s.prazoSprint) >= now
    );
    if (!future.length) return null;
    return future.reduce((a, b) =>
      new Date(a.prazoSprint!) < new Date(b.prazoSprint!) ? a : b
    );
  })();

  const guardedOpenTask = () => {
    if (sprints.length === 0) {
      alert("Crie ao menos uma sprint antes de adicionar tarefas.");
      setIsSprintModalOpen(true);
      return;
    }
    setIsTaskModalOpen(true);
  };

  if (loading) {
    return (
      <div
        className={styles.container}
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <p style={{ color: "#94a3b8" }}>Carregando painel do projeto...</p>
      </div>
    );
  }

  if (errorMessage || !project) {
    return (
      <div
        className={styles.container}
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: "1rem",
          height: "100vh",
        }}
      >
        <p style={{ color: "#f87171" }}>
          {errorMessage || "Projeto não encontrado."}
        </p>
        <Link
          href="/dashboard"
          style={{ color: "#3b82f6", textDecoration: "underline" }}
        >
          Voltar para o Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.mainContent}>
        {/* Header */}
        <header className={styles.topHeader}>
          <div className={styles.headerLeft}>
            <Link href="/dashboard" className={styles.backLink}>
              <FiArrowLeft /> Projetos
            </Link>
            <div className={styles.projectTitleRow}>
              <h1>{project.title || project.tituloProjeto}</h1>
              <span>
                <FiCalendar />
                Prazo: {formatDate(project?.prazo || project?.term)}
              </span>
            </div>
          </div>
          <div className={styles.headerRight}>
            <button
              className={styles.newProjectBtn}
              onClick={() => router.push("/project/newProject")}
            >
              <FiPlus /> Novo Projeto
            </button>
          </div>
        </header>

        {/* Tabs */}
        <div className={styles.navTabsContainer}>
          {(
            [
              { key: "overview", icon: <FiBarChart2 />, label: "Visão Geral" },
              { key: "metrics", icon: <BiChart />, label: "Gráficos" },
              {
                key: "sprints",
                icon: <FiLayers />,
                label: `Sprints (${sprints.length})`,
              },
              {
                key: "tasks",
                icon: <FiCheckSquare />,
                label: `Tarefas (${tasks.length})`,
              },
              { key: "kanban", icon: <FiGrid />, label: "Kanban" },
              { key: "settings", icon: <FiSettings />, label: "Configurações" },
            ] as const
          ).map(({ key, icon, label }) => (
            <button
              key={key}
              className={`${styles.tabBtn} ${
                activeTab === key ? styles.activeTab : ""
              }`}
              onClick={() => setActiveTab(key)}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className={styles.dashboardBody}>
          {activeTab === "overview" && (
            <OverviewTab
              sprints={sprints}
              tasks={tasks}
              setTasks={setTasks}
              kanbans={kanbans}
              currentKanbanId={currentKanbanId}
              columns={columns}
              projectMembers={projectMembers}
              activeSprint={activeSprint}
              draggingTaskIdRef={draggingTaskIdRef}
              onSelectKanban={handleSelectKanban}
              onOpenCreateSprint={() => setIsSprintModalOpen(true)}
              onOpenCreateTask={guardedOpenTask}
              onOpenCreateKanban={() => setIsKanbanModalOpen(true)}
              onOpenTaskDetail={(task) => {
                setSelectedTask(task);
                setIsTaskDetailOpen(true);
              }}
            />
          )}

          {activeTab === "metrics" && (
            <div className={styles.tabSection}>
              <div className={styles.sectionHeader}>
                <div>
                  <h3>Métricas de Engenharia (GitHub)</h3>
                  <p className={styles.sectionSubtitle}>
                    Desempenho da equipe, fluxo de Pull Requests e distribuição
                    de commits
                  </p>
                </div>
              </div>
              <GithubAnalyticsTab projectId={Number(project.id)} />
            </div>
          )}

          {activeTab === "sprints" && (
            <SprintsTab
              sprints={sprints}
              tasks={tasks}
              activeSprint={activeSprint}
              onOpenCreateSprint={() => setIsSprintModalOpen(true)}
              onOpenSprintDetail={(sprint) => {
                setSelectedSprint(sprint);
                setIsSprintDetailOpen(true);
              }}
            />
          )}

          {activeTab === "tasks" && (
            <TasksTab
              tasks={tasks}
              sprints={sprints}
              onOpenCreateTask={guardedOpenTask}
              onOpenTaskDetail={(task) => {
                setSelectedTask(task);
                setIsTaskDetailOpen(true);
              }}
            />
          )}

          {activeTab === "kanban" && (
            <KanbanGalleryTab
              kanbans={kanbans}
              tasks={tasks}
              onOpenCreateKanban={() => setIsKanbanModalOpen(true)}
              onSelectAndViewKanban={(kanbanId) => {
                handleSelectKanban(kanbanId);
                setActiveTab("overview");
              }}
            />
          )}

          {activeTab === "settings" && (
            <SettingsTab project={project} setProject={setProject} />
          )}
        </div>
      </div>

      {/* Modals */}
      <CreateSprintModal
        isOpen={isSprintModalOpen}
        onClose={() => setIsSprintModalOpen(false)}
        projectId={project.id}
        projectMaxDate={projectMaxDate}
        onSprintCreated={(newSprint) => setSprints((p) => [...p, newSprint])}
      />

      <CreateTaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        sprints={sprints}
        kanbans={kanbans}
        columns={columns}
        currentKanbanId={currentKanbanId}
        projectMembers={projectMembers}
        onTaskCreated={(newTask) => setTasks((p) => [...p, newTask])}
      />

      <SprintDetailModal
        sprint={selectedSprint}
        isOpen={isSprintDetailOpen}
        onClose={() => setIsSprintDetailOpen(false)}
        isProfessor={isProfessor}
        projectMaxDate={projectMaxDate}
        tasks={tasks}
        onSprintUpdated={(updated) =>
          setSprints((p) =>
            p.map((s) => (s.id === updated.id ? updated : s))
          )
        }
      />

      <TaskDetailModal
        task={selectedTask}
        isOpen={isTaskDetailOpen}
        onClose={() => setIsTaskDetailOpen(false)}
        project={project}
        sprints={sprints}
        projectMembers={projectMembers}
        isProfessor={isProfessor}
        onTaskUpdated={(updated) =>
          setTasks((p) =>
            p.map((t) => (t.id === updated.id ? updated : t))
          )
        }
        onTaskDeleted={(deletedId) =>
          setTasks((p) => p.filter((t) => t.id !== deletedId))
        }
      />

      <CreateKanbanModal
        isOpen={isKanbanModalOpen}
        onClose={() => setIsKanbanModalOpen(false)}
        projectId={project.id}
        onKanbanCreated={(newK) => {
          setKanbans((prev) => [...prev, newK]);
          setCurrentKanbanId(newK.id);
          setColumns(newK.colunas || []);
        }}
      />
    </div>
  );
}
