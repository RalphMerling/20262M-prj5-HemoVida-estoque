
import {
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { HealthController } from './health.controller';

import type {
  PrismaService,
} from '../prisma/prisma.service';

describe('HealthController', () => {
  let controller: HealthController;

  const prismaMock = {
    $queryRaw: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    jest.spyOn(
      Logger.prototype,
      'error',
    ).mockImplementation(() => undefined);

    controller = new HealthController(
      prismaMock as unknown as PrismaService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve criar o controller', () => {
    expect(controller).toBeDefined();
  });

  it('deve retornar status ok quando o banco estiver disponivel', async () => {
    prismaMock.$queryRaw.mockResolvedValue([
      { resultado: 1 },
    ]);

    const resultado =
      await controller.verificar();

    expect(resultado).toEqual({
      status: 'ok',
      database: 'up',
      timestamp: expect.any(String),
    });
  });

  it('deve executar a consulta SELECT 1', async () => {
    prismaMock.$queryRaw.mockResolvedValue([]);

    await controller.verificar();

    expect(
      prismaMock.$queryRaw,
    ).toHaveBeenCalledTimes(1);

    expect(
      prismaMock.$queryRaw,
    ).toHaveBeenCalledWith(['SELECT 1']);
  });

  it('deve retornar timestamp valido no formato ISO', async () => {
    prismaMock.$queryRaw.mockResolvedValue([]);

    const resultado =
      await controller.verificar();

    expect(
      new Date(resultado.timestamp).toISOString(),
    ).toBe(resultado.timestamp);
  });

  it('deve retornar erro quando o banco estiver indisponivel', async () => {
    prismaMock.$queryRaw.mockRejectedValue(
      new Error('Conexao indisponivel'),
    );

    await expect(
      controller.verificar(),
    ).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('deve retornar HTTP 503 e database down', async () => {
    prismaMock.$queryRaw.mockRejectedValue(
      new Error('Conexao indisponivel'),
    );

    try {
      await controller.verificar();

      throw new Error(
        'Era esperada uma falha de conexao',
      );
    } catch (erro) {
      expect(erro).toBeInstanceOf(
        ServiceUnavailableException,
      );

      const excecao =
        erro as ServiceUnavailableException;

      expect(excecao.getStatus()).toBe(503);

      expect(excecao.getResponse()).toEqual({
        status: 'erro',
        database: 'down',
      });
    }
  });

  it('deve registrar falha de conexao no log', async () => {
    prismaMock.$queryRaw.mockRejectedValue(
      new Error('Conexao indisponivel'),
    );

    await expect(
      controller.verificar(),
    ).rejects.toThrow(
      ServiceUnavailableException,
    );

    expect(
      Logger.prototype.error,
    ).toHaveBeenCalledWith(
      'Banco inacessivel: falha na verificacao de conectividade',
    );

    expect(
      Logger.prototype.error,
    ).toHaveBeenCalledTimes(1);
  });

  // Novo teste 1: proteger credenciais de conexao.

  it('nao deve expor credenciais de conexao no log', async () => {
    const urlFicticia =
      'mysql://usuario:senha-ficticia@servidor:3306/banco';

    prismaMock.$queryRaw.mockRejectedValue(
      new Error(
        `Falha ao conectar: ${urlFicticia}`,
      ),
    );

    await expect(
      controller.verificar(),
    ).rejects.toThrow(
      ServiceUnavailableException,
    );

    const logs = JSON.stringify(
      jest.mocked(Logger.prototype.error).mock.calls,
    );

    expect(logs).not.toContain(urlFicticia);

    expect(logs).not.toContain(
      'senha-ficticia',
    );

    expect(
      Logger.prototype.error,
    ).toHaveBeenCalledWith(
      'Banco inacessivel: falha na verificacao de conectividade',
    );
  });

  // Novo teste 2: proteger detalhes internos da excecao.

  it('nao deve expor detalhes internos na resposta ou nos logs', async () => {
    const erro = new Error(
      'Falha SQL no servidor-interno-ficticio',
    );

    erro.stack =
      'STACK_TRACE_INTERNA_FICTICIA';

    prismaMock.$queryRaw.mockRejectedValue(
      erro,
    );

    try {
      await controller.verificar();

      throw new Error(
        'Era esperada uma falha de conexao',
      );
    } catch (excecao) {
      expect(excecao).toBeInstanceOf(
        ServiceUnavailableException,
      );

      const resposta =
        excecao as ServiceUnavailableException;

      expect(resposta.getStatus()).toBe(503);

      expect(resposta.getResponse()).toEqual({
        status: 'erro',
        database: 'down',
      });

      const conteudo = JSON.stringify(
        resposta.getResponse(),
      );

      expect(conteudo).not.toContain(
        'servidor-interno-ficticio',
      );

      expect(conteudo).not.toContain(
        'STACK_TRACE_INTERNA_FICTICIA',
      );
    }

    const logs = JSON.stringify(
      jest.mocked(Logger.prototype.error).mock.calls,
    );

    expect(logs).not.toContain(
      'servidor-interno-ficticio',
    );

    expect(logs).not.toContain(
      'STACK_TRACE_INTERNA_FICTICIA',
    );

    expect(
      Logger.prototype.error,
    ).toHaveBeenCalledWith(
      'Banco inacessivel: falha na verificacao de conectividade',
    );
  });
});
