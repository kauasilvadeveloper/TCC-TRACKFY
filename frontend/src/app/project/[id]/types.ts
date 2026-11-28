export type ActiveTabType =
  | "overview"
  | "sprints"
  | "tasks"
  | "kanban"
  | "settings"
  | "metrics";

export interface ProjectMember {
  id: number;
  nome?: string;
  email?: string;
}

export interface Project {
  id: number;
  title?: string;
  tituloProjeto?: string;
  description?: string;
  descricao?: string;
  prazo?: string;
  term?: string;
  token_github?: string;
  tokenGithub?: string;
  token?: string;
  sprints?: Sprint[];
  usuarios?: Array<{ usuario?: ProjectMember }>;
  kanbans?: Kanban[];
}

export interface Sprint {
  id: number;
  tituloSprint: string;
  descricaoSprint?: string;
  prazoSprint?: string;
}

export interface TaskComment {
  id?: number;
  conteudo: string;
  createdAt?: string;
  criadoEm?: string;
  nomeUsuario?: string;
  usuario?: {
    id?: number;
    nome?: string;
    email?: string;
  };
}

export interface Task {
  id: number;
  tituloTarefa: string;
  descricaoTarefa?: string;
  status: string;
  stack?: string;
  prazoTarefa?: string;
  fkSprint?: number;
  fkColuna: number;
  colunaNome?: string;
  usuarios?: Array<{ id?: number; usuario?: ProjectMember }>;
  comentarios?: TaskComment[];
}

export interface KanbanColumn {
  id: number;
  tituloColuna: string;
  nome?: string;
  title?: string;
  tarefas?: Task[];
}

export interface Kanban {
  id: number;
  tituloKanban: string;
  descricaoKanban?: string;
  colunas?: KanbanColumn[];
}
