import { AppError } from "../../errors/AppError";
import { prisma } from "../../prisma";

export interface AddProjectMemberDTO {
  projectId: number;
  targetUserId: number;
  funcaoId?: number;
}

export class AddProjectMemberService {
  async execute({ projectId, targetUserId, funcaoId }: AddProjectMemberDTO) {
    const parsedProjectId = Number(projectId);
    if (!projectId || Number.isNaN(parsedProjectId) || parsedProjectId <= 0) {
      throw new AppError(
        "O ID do projeto é obrigatório e deve ser um número válido.",
        400,
      );
    }

    const parsedTargetUserId = Number(targetUserId);
    if (
      !targetUserId ||
      Number.isNaN(parsedTargetUserId) ||
      parsedTargetUserId <= 0
    ) {
      throw new AppError(
        "O ID do usuário a ser adicionado é obrigatório e deve ser um número válido.",
        400,
      );
    }

    // 1. Valida projeto e usuário
    const [projectExists, userExists] = await Promise.all([
      prisma.projeto.findUnique({
        where: { id: parsedProjectId },
        select: { id: true },
      }),
      prisma.usuario.findUnique({
        where: { id: parsedTargetUserId },
        select: { id: true },
      }),
    ]);

    if (!projectExists) {
      throw new AppError("Projeto não encontrado.", 404);
    }

    if (!userExists) {
      throw new AppError("Usuário não encontrado.", 404);
    }

    // 2. Resolve a função no projeto (usa o ID informado ou busca/cria uma padrão)
    let resolvedFuncaoId: number | null = null;
    const parsedFuncaoId = Number(funcaoId);

    if (funcaoId && !Number.isNaN(parsedFuncaoId) && parsedFuncaoId > 0) {
      const functionExists = await prisma.funcaoProjeto.findUnique({
        where: { id: parsedFuncaoId },
        select: { id: true },
      });

      if (functionExists) {
        resolvedFuncaoId = functionExists.id;
      }
    }

    if (!resolvedFuncaoId) {
      const defaultFunction =
        (await prisma.funcaoProjeto.findFirst({
          orderBy: { id: "asc" },
          select: { id: true },
        })) ??
        (await prisma.funcaoProjeto.create({
          data: { tituloFuncaoProjeto: "Membro" },
          select: { id: true },
        }));

      resolvedFuncaoId = defaultFunction.id;
    }

    // 3. Checagem de existência do membro com a mesma função
    const existingRelation = await prisma.projetoUsuario.findUnique({
      where: {
        fkProjeto_fkUsuario_fkFuncaoProjeto: {
          fkProjeto: parsedProjectId,
          fkUsuario: parsedTargetUserId,
          fkFuncaoProjeto: resolvedFuncaoId,
        },
      },
    });

    if (existingRelation) {
      throw new AppError(
        "O aluno já está cadastrado neste projeto com esta mesma função.",
        409,
      );
    }

    // 4. Inserção na tabela pivô projeto_usuario
    const newMember = await prisma.projetoUsuario.create({
      data: {
        fkProjeto: parsedProjectId,
        fkUsuario: parsedTargetUserId,
        fkFuncaoProjeto: resolvedFuncaoId,
      },
      select: {
        fkProjeto: true,
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
          },
        },
        funcaoProjeto: {
          select: {
            id: true,
            tituloFuncaoProjeto: true,
          },
        },
      },
    });

    return newMember;
  }
}
