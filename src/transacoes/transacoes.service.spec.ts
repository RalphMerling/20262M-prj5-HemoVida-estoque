
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';

import { TransacoesService } from './transacoes.service';

import type { PrismaService } from '../prisma/prisma.service';
import type { EstoqueService } from '../estoque/estoque.service';

describe('TransacoesService', () => {
  let service: TransacoesService;

  const prismaMock = {
    transacao: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },

    transacaoItem: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },

    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  };

  const estoqueServiceMock = {
    registrarSaidaEstoque: jest.fn(),
  };

  const transacaoMock = {
    transacao_id: 10,
    transacao_tipo: 'SAIDA_HOSPITAL',
    solicitacao_id: 20,
    transacao_status: 1,
  };

  const transacaoCanceladaMock = {
    ...transacaoMock,
    transacao_tipo: 'CANCELADA',
    transacao_status: 0,
  };

  const itemMock = {
    transacao_item_id: 1,
    transacao_id: 10,
    estoque_id: 1,
    bolsa_id: 100,
    transacao_item_destino: 'Hospital',
    transacao_item_data_saida: new Date('2026-11-28'),
    transacao_item_status: 1,
  };

  const itemRemovidoMock = {
    ...itemMock,
    transacao_item_status: 0,
  };

  const criarDto = {
    transacao_id: 10,
    transacao_tipo: 'SAIDA_HOSPITAL',
    solicitacao_id: 20,
  };

  const adicionarDto = {
    estoque_id: 1,
    destino: 'Hospital',
  };

  beforeEach(() => {
    jest.resetAllMocks();

    prismaMock.$transaction.mockImplementation(
      async (callback) => callback(prismaMock),
    );

    service = new TransacoesService(
      prismaMock as unknown as PrismaService,
      estoqueServiceMock as unknown as EstoqueService,
    );
  });

  it('deve criar o servico', () => {
    expect(service).toBeDefined();
  });

  // 1. Consultar transacoes

  describe('consultarTransacao', () => {
    it('deve retornar todas as transacoes', async () => {
      prismaMock.transacao.findMany.mockResolvedValue([
        transacaoMock,
      ]);

      expect(
        await service.consultarTransacao(),
      ).toEqual([transacaoMock]);

      expect(
        prismaMock.transacao.findMany,
      ).toHaveBeenCalledWith({
        orderBy: {
          transacao_id: 'asc',
        },
      });
    });

    it('deve retornar uma lista vazia', async () => {
      prismaMock.transacao.findMany.mockResolvedValue([]);

      expect(
        await service.consultarTransacao(),
      ).toEqual([]);
    });
  });

  // 2. Buscar transacao pelo ID

  describe('buscarTransacaoPorId', () => {
    it('deve retornar uma transacao existente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      expect(
        await service.buscarTransacaoPorId(10),
      ).toEqual(transacaoMock);

      expect(
        prismaMock.transacao.findUnique,
      ).toHaveBeenCalledWith({
        where: {
          transacao_id: 10,
        },
      });
    });

    it('deve rejeitar uma transacao inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.buscarTransacaoPorId(999),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // 3. Criar transacao

  describe('criarTransacao', () => {
    it('deve criar uma nova transacao', async () => {
      prismaMock.transacao.create.mockResolvedValue(
        transacaoMock,
      );

      expect(
        await service.criarTransacao(criarDto),
      ).toEqual(transacaoMock);

      expect(
        prismaMock.transacao.create,
      ).toHaveBeenCalledWith({
        data: {
          transacao_id: 10,
          transacao_tipo: 'SAIDA_HOSPITAL',
          solicitacao_id: 20,
          transacao_status: 1,
        },
      });
    });

    it('deve aceitar campos opcionais ausentes', async () => {
      const transacao = {
        transacao_id: 11,
        transacao_tipo: null,
        solicitacao_id: null,
        transacao_status: 1,
      };

      prismaMock.transacao.create.mockResolvedValue(
        transacao,
      );

      expect(
        await service.criarTransacao({
          transacao_id: 11,
        }),
      ).toEqual(transacao);

      expect(
        prismaMock.transacao.create,
      ).toHaveBeenCalledWith({
        data: {
          transacao_id: 11,
          transacao_tipo: null,
          solicitacao_id: null,
          transacao_status: 1,
        },
      });
    });

    it('deve impedir a criacao com tipo CANCELADA', async () => {
      await expect(
        service.criarTransacao({
          ...criarDto,
          transacao_tipo: ' cancelada ',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(
        prismaMock.transacao.create,
      ).not.toHaveBeenCalled();
    });

    it('deve impedir a criacao com ID duplicado', async () => {
      const erro =
        new Prisma.PrismaClientKnownRequestError(
          'Registro duplicado',
          {
            code: 'P2002',
            clientVersion: '7.10.1',
          },
        );

      prismaMock.transacao.create.mockRejectedValue(
        erro,
      );

      await expect(
        service.criarTransacao(criarDto),
      ).rejects.toThrow(ConflictException);
    });

    it('deve propagar outros erros do banco', async () => {
      const erro = new Error('Falha inesperada');

      prismaMock.transacao.create.mockRejectedValue(
        erro,
      );

      await expect(
        service.criarTransacao(criarDto),
      ).rejects.toBe(erro);
    });
  });

  // 4. Cancelar transacao

  describe('cancelarTransacao', () => {
    it('deve cancelar uma transacao sem itens', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue({
        ...transacaoMock,
        itens: [],
      });

      prismaMock.transacao.updateMany.mockResolvedValue({
        count: 1,
      });

      prismaMock.transacao.findUniqueOrThrow.mockResolvedValue(
        transacaoCanceladaMock,
      );

      expect(
        await service.cancelarTransacao(10),
      ).toEqual(transacaoCanceladaMock);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.$queryRaw,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.transacao.updateMany,
      ).toHaveBeenCalledWith({
        where: {
          transacao_id: 10,
          transacao_tipo: 'SAIDA_HOSPITAL',
          itens: {
            none: {},
          },
        },
        data: {
          transacao_tipo: 'CANCELADA',
          transacao_status: 0,
        },
      });
    });

    it('deve rejeitar o cancelamento de transacao inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.cancelarTransacao(999),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.transacao.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar uma transacao ja cancelada', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue({
        ...transacaoCanceladaMock,
        itens: [],
      });

      await expect(
        service.cancelarTransacao(10),
      ).rejects.toThrow(BadRequestException);

      expect(
        prismaMock.transacao.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve impedir o cancelamento de transacao com itens', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue({
        ...transacaoMock,
        itens: [itemMock],
      });

      await expect(
        service.cancelarTransacao(10),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.transacao.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar uma alteracao concorrente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue({
        ...transacaoMock,
        itens: [],
      });

      prismaMock.transacao.updateMany.mockResolvedValue({
        count: 0,
      });

      await expect(
        service.cancelarTransacao(10),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.transacao.findUniqueOrThrow,
      ).not.toHaveBeenCalled();
    });
  });

  // 5. Adicionar item

  describe('adicionarItemTransacao', () => {
    it('deve adicionar um item e registrar a saida', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      const resultado = {
        mensagem: 'Saida registrada com sucesso',
        transacao_item: itemMock,
      };

      estoqueServiceMock.registrarSaidaEstoque.mockResolvedValue(
        resultado,
      );

      expect(
        await service.adicionarItemTransacao(
          10,
          adicionarDto,
        ),
      ).toEqual(resultado);

      expect(
        estoqueServiceMock.registrarSaidaEstoque,
      ).toHaveBeenCalledWith({
        estoque_id: 1,
        transacao_id: 10,
        destino: 'Hospital',
      });
    });

    it('deve rejeitar uma transacao inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.adicionarItemTransacao(
          999,
          adicionarDto,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(
        estoqueServiceMock.registrarSaidaEstoque,
      ).not.toHaveBeenCalled();
    });

    it('deve impedir adicionar item em transacao cancelada', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoCanceladaMock,
      );

      await expect(
        service.adicionarItemTransacao(
          10,
          adicionarDto,
        ),
      ).rejects.toThrow(ConflictException);

      expect(
        estoqueServiceMock.registrarSaidaEstoque,
      ).not.toHaveBeenCalled();
    });
  });

  // 6. Remover item

  describe('removerItemTransacao', () => {
    // Novo teste 1: verificar o bloqueio e a ordem das operacoes

    it('deve bloquear a transacao correta antes de consultar seus itens', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findFirst.mockResolvedValue(
        itemMock,
      );

      prismaMock.transacaoItem.updateMany.mockResolvedValue({
        count: 1,
      });

      prismaMock.transacaoItem.findUniqueOrThrow.mockResolvedValue(
        itemRemovidoMock,
      );

      await service.removerItemTransacao(10, 1);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.$queryRaw,
      ).toHaveBeenCalledTimes(1);

      const [sql, id] =
        prismaMock.$queryRaw.mock.calls[0];

      expect(
        Array.from(sql as TemplateStringsArray).join('?'),
      ).toMatch(
        /SELECT\s+transacao_id\s+FROM\s+transacao\s+WHERE\s+transacao_id\s*=\s*\?\s+FOR UPDATE/i,
      );

      expect(id).toBe(10);

      expect(
        prismaMock.$queryRaw.mock.invocationCallOrder[0],
      ).toBeLessThan(
        prismaMock.transacao.findUnique.mock
          .invocationCallOrder[0],
      );

      expect(
        prismaMock.transacao.findUnique.mock
          .invocationCallOrder[0],
      ).toBeLessThan(
        prismaMock.transacaoItem.findFirst.mock
          .invocationCallOrder[0],
      );

      expect(
        prismaMock.transacaoItem.findFirst.mock
          .invocationCallOrder[0],
      ).toBeLessThan(
        prismaMock.transacaoItem.updateMany.mock
          .invocationCallOrder[0],
      );
    });

    // Novo teste 2: aguardar a conclusao do bloqueio

    it('deve aguardar a conclusao do bloqueio antes de consultar a transacao', async () => {
      let liberarBloqueio!: (value: unknown) => void;

      prismaMock.$queryRaw.mockReturnValue(
        new Promise((resolve) => {
          liberarBloqueio = resolve;
        }),
      );

      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findFirst.mockResolvedValue(
        itemMock,
      );

      prismaMock.transacaoItem.updateMany.mockResolvedValue({
        count: 1,
      });

      prismaMock.transacaoItem.findUniqueOrThrow.mockResolvedValue(
        itemRemovidoMock,
      );

      const operacao =
        service.removerItemTransacao(10, 1);

      expect(
        prismaMock.$queryRaw,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.transacao.findUnique,
      ).not.toHaveBeenCalled();

      expect(
        prismaMock.transacaoItem.updateMany,
      ).not.toHaveBeenCalled();

      liberarBloqueio([
        {
          transacao_id: 10,
        },
      ]);

      await expect(operacao).resolves.toMatchObject({
        item: itemRemovidoMock,
      });

      expect(
        prismaMock.transacaoItem.updateMany,
      ).toHaveBeenCalledTimes(1);
    });

    // Novo teste 3: interromper a operacao se o bloqueio falhar

    it('deve interromper a remocao quando o bloqueio falhar', async () => {
      const erro = new Error(
        'Falha simulada no bloqueio',
      );

      prismaMock.$queryRaw.mockRejectedValueOnce(
        erro,
      );

      await expect(
        service.removerItemTransacao(10, 1),
      ).rejects.toBe(erro);

      expect(
        prismaMock.transacao.findUnique,
      ).not.toHaveBeenCalled();

      expect(
        prismaMock.transacaoItem.findFirst,
      ).not.toHaveBeenCalled();

      expect(
        prismaMock.transacaoItem.updateMany,
      ).not.toHaveBeenCalled();
    });

    // Testes anteriores de remocao

    it('deve remover logicamente um item', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findFirst.mockResolvedValue(
        itemMock,
      );

      prismaMock.transacaoItem.updateMany.mockResolvedValue({
        count: 1,
      });

      prismaMock.transacaoItem.findUniqueOrThrow.mockResolvedValue(
        itemRemovidoMock,
      );

      const resultado =
        await service.removerItemTransacao(10, 1);

      expect(resultado).toEqual({
        mensagem: 'Item removido logicamente com sucesso',
        item: itemRemovidoMock,
      });

      expect(
        prismaMock.transacaoItem.findFirst,
      ).toHaveBeenCalledWith({
        where: {
          transacao_item_id: 1,
          transacao_id: 10,
        },
      });

      expect(
        prismaMock.transacaoItem.updateMany,
      ).toHaveBeenCalledWith({
        where: {
          transacao_item_id: 1,
          transacao_id: 10,
          transacao_item_status: 1,
        },
        data: {
          transacao_item_status: 0,
        },
      });
    });

    it('deve rejeitar uma transacao inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.removerItemTransacao(999, 1),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.transacaoItem.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar uma transacao cancelada', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoCanceladaMock,
      );

      await expect(
        service.removerItemTransacao(10, 1),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.transacaoItem.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar um item inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findFirst.mockResolvedValue(
        null,
      );

      await expect(
        service.removerItemTransacao(10, 999),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.transacaoItem.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar um item ja removido', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findFirst.mockResolvedValue(
        itemRemovidoMock,
      );

      await expect(
        service.removerItemTransacao(10, 1),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.transacaoItem.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar uma alteracao concorrente no item', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findFirst.mockResolvedValue(
        itemMock,
      );

      prismaMock.transacaoItem.updateMany.mockResolvedValue({
        count: 0,
      });

      await expect(
        service.removerItemTransacao(10, 1),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.transacaoItem.findUniqueOrThrow,
      ).not.toHaveBeenCalled();
    });
  });

  // 7. Consultar itens

  describe('consultarItensTransacao', () => {
    it('deve retornar os itens da transacao', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findMany.mockResolvedValue([
        itemMock,
      ]);

      expect(
        await service.consultarItensTransacao(10),
      ).toEqual([itemMock]);

      expect(
        prismaMock.transacaoItem.findMany,
      ).toHaveBeenCalledWith({
        where: {
          transacao_id: 10,
        },
        orderBy: {
          transacao_item_id: 'asc',
        },
      });
    });

    it('deve retornar uma lista vazia de itens', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.transacaoItem.findMany.mockResolvedValue([]);

      expect(
        await service.consultarItensTransacao(10),
      ).toEqual([]);
    });

    it('deve rejeitar uma transacao inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.consultarItensTransacao(999),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.transacaoItem.findMany,
      ).not.toHaveBeenCalled();
    });
  });
});
