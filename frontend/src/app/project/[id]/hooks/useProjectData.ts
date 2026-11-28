import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/src/services/api";
import { Project, Sprint, Task, Kanban, KanbanColumn } from "../types";
import {
  getToken,
  authHeaders,
  getCurrentUserFromCookie,
} from "../utils/projectHelpers";

export function useProjectData(projectId: string | string[] | undefined) {
  const router = useRouter();

  const [project, setProject] = useState<Project | null>(null);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [kanbans, setKanbans] = useState<Kanban[]>([]);
  const [currentKanbanId, setCurrentKanbanId] = useState<number | null>(null);
  const [columns, setColumns] = useState<KanbanColumn[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [userRole, setUserRole] = useState("aluno");

  const currentKanbanIdRef = useRef<number | null>(null);
  const draggingTaskIdRef = useRef<number | null>(null);

  useEffect(() => {
    currentKanbanIdRef.current = currentKanbanId;
  }, [currentKanbanId]);

  useEffect(() => {
    const parsed = getCurrentUserFromCookie();
    if (parsed) {
      setUserRole(
        parsed.cargoEscola ||
          parsed.role ||
          parsed.user?.role ||
          parsed.user?.cargoEscola ||
          "aluno"
      );
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function syncData(isBackground = false) {
      if (!projectId) {
        if (!isBackground) setLoading(false);
        return;
      }
      if (!getToken()) {
        router.push("/");
        return;
      }

      if (
        isBackground &&
        (document.hidden || draggingTaskIdRef.current !== null)
      ) {
        return;
      }

      try {
        if (!isBackground) setLoading(true);
        const h = authHeaders();

        const [pRes, kRes] = await Promise.all([
          api.get(`/project/${projectId}`, { headers: h }),
          api.get(`/kanban/${projectId}`, { headers: h }).catch((err) => err),
        ]);

        if (!isMounted) return;

        setProject(pRes.data);
        setSprints(Array.isArray(pRes.data?.sprints) ? pRes.data.sprints : []);

        if (kRes?.data) {
          const kanbansList: Kanban[] = Array.isArray(kRes.data)
            ? kRes.data
            : [kRes.data];
          setKanbans(kanbansList);

          if (kanbansList.length > 0) {
            const activeKanban =
              kanbansList.find(
                (k) => Number(k.id) === Number(currentKanbanIdRef.current)
              ) || kanbansList[0];

            setCurrentKanbanId(activeKanban.id);
            setColumns(activeKanban.colunas || []);

            const allTasks: Task[] = kanbansList.flatMap((k) =>
              (k.colunas || []).flatMap((col) =>
                (col.tarefas || []).map((t) => ({
                  ...t,
                  fkColuna: col.id,
                  colunaNome: col.tituloColuna,
                }))
              )
            );
            setTasks(allTasks);
          }
        } else if (!isBackground && kRes?.response?.status === 404) {
          try {
            const kNew = await api.post(
              "/kanban",
              {
                tituloKanban: "Quadro Principal",
                fkProjeto: Number(projectId),
              },
              { headers: h }
            );
            if (kNew.data?.id && isMounted) {
              const kid = kNew.data.id;
              const [c1, c2, c3] = await Promise.all([
                api.post(
                  "/kanban/column",
                  { tituloColuna: "A Fazer", fkKanban: kid },
                  { headers: h }
                ),
                api.post(
                  "/kanban/column",
                  { tituloColuna: "Em Andamento", fkKanban: kid },
                  { headers: h }
                ),
                api.post(
                  "/kanban/column",
                  { tituloColuna: "Concluído", fkKanban: kid },
                  { headers: h }
                ),
              ]);
              const createdCols = [c1.data, c2.data, c3.data];
              const fullKanban = { ...kNew.data, colunas: createdCols };
              setKanbans([fullKanban]);
              setCurrentKanbanId(fullKanban.id);
              setColumns(createdCols);
              setProject((p) =>
                p
                  ? {
                      ...p,
                      kanbans: [...(p.kanbans || []), fullKanban],
                    }
                  : p
              );
            }
          } catch {}
        }
      } catch (err: any) {
        if (!isMounted) return;
        if (err?.response?.status === 401) {
          localStorage.clear();
          router.push("/");
          return;
        }
        if (!isBackground) {
          setErrorMessage("Não foi possível carregar os dados do projeto.");
        }
      } finally {
        if (!isBackground && isMounted) setLoading(false);
      }
    }

    syncData(false);

    const intervalId = setInterval(() => {
      syncData(true);
    }, 5000);

    const handleVisibilityChange = () => {
      if (!document.hidden) syncData(true);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [projectId, router]);

  const handleSelectKanban = (kanbanId: number) => {
    setCurrentKanbanId(kanbanId);
    const selectedK = kanbans.find((k) => Number(k.id) === Number(kanbanId));
    setColumns(selectedK?.colunas || []);
  };

  return {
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
  };
}
