
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';
import { EstoqueService } from './estoque.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('EstoqueService', () => {
  let service: EstoqueService;

  const prismaMock = {
    estoque: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      delete: jest.fn(),
    },

    transacao: {
      findUnique: jest.fn(),
    },

    transacaoItem: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
    },

    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  };

  const bolsaMock = {
    estoque_id: 1,
    bolsa_id: 100,
    estoque_data_entrada: new Date('2026-11-28'),
    estoque_data_saida: null,
    estoque_status: 1,
  };

  const bolsaIndisponivelMock = {
    ...bolsaMock,
    estoque_status: 0,
    estoque_data_saida: new Date('2026-11-28'),
  };

  const transacaoMock = {
    transacao_id: 10,
    transacao_tipo: 'SAIDA_HOSPITAL',
    transacao_status: 1,
    solicitacao_id: 20,
  };

  const itemMock = {
    transacao_item_id: 1,
    transacao_id: 10,
    estoque_id: 1,
    bolsa_id: 100,
    transacao_item_destino: 'Hospital',
    transacao_item_status: 1,
  };

  const saidaDto = {
    estoque_id: 1,
    transacao_id: 10,
    destino: 'Hospital',
  };

  beforeEach(() => {
    jest.resetAllMocks();

    prismaMock.$transaction.mockImplementation(
      async (callback) => callback(prismaMock),
    );

    service = new EstoqueService(
      prismaMock as unknown as PrismaService,
    );
  });

  it('deve criar o servico', () => {
    expect(service).toBeDefined();
  });

  // 1. Consultar estoque

  describe('consultarEstoque', () => {
    it('deve retornar os registros do estoque', async () => {
      prismaMock.estoque.findMany.mockResolvedValue([
        bolsaMock,
      ]);

      expect(
        await service.consultarEstoque(),
      ).toEqual([bolsaMock]);

      expect(
        prismaMock.estoque.findMany,
      ).toHaveBeenCalledWith({
        orderBy: {
          estoque_id: 'asc',
        },
      });
    });

    it('deve retornar uma lista vazia', async () => {
      prismaMock.estoque.findMany.mockResolvedValue([]);

      expect(
        await service.consultarEstoque(),
      ).toEqual([]);
    });
  });

  // 2. Buscar estoque pelo ID

  describe('buscarEstoquePorId', () => {
    it('deve retornar uma bolsa existente', async () => {
      prismaMock.estoque.findUnique.mockResolvedValue(
        bolsaMock,
      );

      expect(
        await service.buscarEstoquePorId(1),
      ).toEqual(bolsaMock);

      expect(
        prismaMock.estoque.findUnique,
      ).toHaveBeenCalledWith({
        where: {
          estoque_id: 1,
        },
      });
    });

    it('deve rejeitar uma bolsa inexistente', async () => {
      prismaMock.estoque.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.buscarEstoquePorId(999),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // 3. Registrar entrada

  describe('registrarEntradaEstoque', () => {
    it('deve registrar uma nova bolsa', async () => {
      prismaMock.estoque.findFirst.mockResolvedValue(
        null,
      );

      prismaMock.estoque.create.mockResolvedValue(
        bolsaMock,
      );

      expect(
        await service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).toEqual(bolsaMock);

      expect(
        prismaMock.estoque.create,
      ).toHaveBeenCalledWith({
        data: {
          bolsa_id: 100,
          estoque_data_entrada: expect.any(Date),
          estoque_data_saida: null,
          estoque_status: 1,
        },
      });
    });

    it('deve impedir o cadastro de bolsa duplicada', async () => {
      prismaMock.estoque.findFirst.mockResolvedValue(
        bolsaMock,
      );

      await expect(
        service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.estoque.create,
      ).not.toHaveBeenCalled();
    });

    // Controle de concorrencia na entrada

    const criarErroP2034 = () =>
      new Prisma.PrismaClientKnownRequestError(
        'Conflito de escrita ou deadlock simulado',
        {
          code: 'P2034',
          clientVersion: '7.10.1',
        },
      );

    it('deve utilizar isolamento Serializable na entrada', async () => {
      prismaMock.estoque.findFirst.mockResolvedValue(
        null,
      );

      prismaMock.estoque.create.mockResolvedValue(
        bolsaMock,
      );

      await service.registrarEntradaEstoque({
        bolsa_id: 100,
      });

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledWith(
        expect.any(Function),
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    });

    it('deve repetir a operacao apos um conflito P2034', async () => {
      prismaMock.estoque.findFirst.mockResolvedValue(
        null,
      );

      prismaMock.estoque.create
        .mockRejectedValueOnce(criarErroP2034())
        .mockResolvedValueOnce(bolsaMock);

      await expect(
        service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).resolves.toEqual(bolsaMock);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(2);

      expect(
        prismaMock.estoque.findFirst,
      ).toHaveBeenCalledTimes(2);

      expect(
        prismaMock.estoque.create,
      ).toHaveBeenCalledTimes(2);
    });

    it('deve conseguir registrar a bolsa na terceira tentativa', async () => {
      prismaMock.estoque.findFirst.mockResolvedValue(
        null,
      );

      prismaMock.estoque.create
        .mockRejectedValueOnce(criarErroP2034())
        .mockRejectedValueOnce(criarErroP2034())
        .mockResolvedValueOnce(bolsaMock);

      await expect(
        service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).resolves.toEqual(bolsaMock);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(3);

      expect(
        prismaMock.estoque.findFirst,
      ).toHaveBeenCalledTimes(3);

      expect(
        prismaMock.estoque.create,
      ).toHaveBeenCalledTimes(3);
    });

    it('deve retornar conflito HTTP 409 apos tres falhas P2034', async () => {
      prismaMock.$transaction.mockRejectedValue(
        criarErroP2034(),
      );

      await expect(
        service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).rejects.toMatchObject({
        status: 409,
        message:
          'Conflito ao registrar a bolsa. Tente novamente.',
      });

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(3);
    });

    it('deve rejeitar duplicidade identificada na nova tentativa', async () => {
      prismaMock.estoque.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(bolsaMock);

      prismaMock.estoque.create.mockRejectedValueOnce(
        criarErroP2034(),
      );

      await expect(
        service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(2);

      expect(
        prismaMock.estoque.findFirst,
      ).toHaveBeenCalledTimes(2);

      expect(
        prismaMock.estoque.create,
      ).toHaveBeenCalledTimes(1);
    });

    it('deve propagar erros diferentes de P2034 sem repetir', async () => {
      const erro =
        new Prisma.PrismaClientKnownRequestError(
          'Erro de banco simulado',
          {
            code: 'P2003',
            clientVersion: '7.10.1',
          },
        );

      prismaMock.estoque.findFirst.mockResolvedValue(
        null,
      );

      prismaMock.estoque.create.mockRejectedValueOnce(
        erro,
      );

      await expect(
        service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).rejects.toBe(erro);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.estoque.create,
      ).toHaveBeenCalledTimes(1);
    });

    it('nao deve repetir a operacao quando a bolsa ja existe', async () => {
      prismaMock.estoque.findFirst.mockResolvedValue(
        bolsaMock,
      );

      await expect(
        service.registrarEntradaEstoque({
          bolsa_id: 100,
        }),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.estoque.findFirst,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.estoque.create,
      ).not.toHaveBeenCalled();
    });
  });

  // 4. Registrar saida

  describe('registrarSaidaEstoque', () => {
    it('deve registrar a saida de uma bolsa disponivel', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.estoque.updateMany.mockResolvedValue({
        count: 1,
      });

      prismaMock.estoque.findUniqueOrThrow.mockResolvedValue(
        bolsaIndisponivelMock,
      );

      prismaMock.transacaoItem.create.mockResolvedValue(
        itemMock,
      );

      const resultado =
        await service.registrarSaidaEstoque(saidaDto);

      expect(resultado.estoque).toEqual(
        bolsaIndisponivelMock,
      );

      expect(resultado.transacao_item).toEqual(
        itemMock,
      );

      expect(
        prismaMock.$transaction,
      ).toHaveBeenCalledTimes(1);

      expect(
        prismaMock.$queryRaw,
      ).toHaveBeenCalled();

      expect(
        prismaMock.estoque.updateMany,
      ).toHaveBeenCalledWith({
        where: {
          estoque_id: 1,
          estoque_status: 1,
          estoque_data_saida: null,
        },

        data: {
          estoque_status: 0,
          estoque_data_saida: expect.any(Date),
        },
      });

      expect(
        prismaMock.transacaoItem.create,
      ).toHaveBeenCalledWith({
        data: {
          transacao_item_destino: 'Hospital',
          transacao_item_data_saida: expect.any(Date),
          transacao_item_status: 1,
          bolsa_id: 100,

          transacao: {
            connect: {
              transacao_id: 10,
            },
          },

          estoque: {
            connect: {
              estoque_id: 1,
            },
          },
        },
      });
    });

    it('deve rejeitar um destino vazio', async () => {
      await expect(
        service.registrarSaidaEstoque({
          ...saidaDto,
          destino: '   ',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(
        prismaMock.$transaction,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar uma transacao inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.registrarSaidaEstoque(saidaDto),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.estoque.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar uma transacao cancelada', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue({
        ...transacaoMock,
        transacao_tipo: 'CANCELADA',
        transacao_status: 0,
      });

      await expect(
        service.registrarSaidaEstoque(saidaDto),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.estoque.updateMany,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar a saida de uma bolsa inexistente', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.estoque.updateMany.mockResolvedValue({
        count: 0,
      });

      prismaMock.estoque.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.registrarSaidaEstoque(saidaDto),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.transacaoItem.create,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar a saida de uma bolsa indisponivel', async () => {
      prismaMock.transacao.findUnique.mockResolvedValue(
        transacaoMock,
      );

      prismaMock.estoque.updateMany.mockResolvedValue({
        count: 0,
      });

      prismaMock.estoque.findUnique.mockResolvedValue(
        bolsaIndisponivelMock,
      );

      await expect(
        service.registrarSaidaEstoque(saidaDto),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.transacaoItem.create,
      ).not.toHaveBeenCalled();
    });
  });

  // 5. Atualizar status

  describe('atualizarStatusEstoque', () => {
    it('deve disponibilizar uma bolsa sem saida registrada', async () => {
      prismaMock.estoque.updateMany.mockResolvedValue({
        count: 1,
      });

      prismaMock.estoque.findUniqueOrThrow.mockResolvedValue(
        bolsaMock,
      );

      expect(
        await service.atualizarStatusEstoque(1, {
          estoque_status: 1,
        }),
      ).toEqual(bolsaMock);

      expect(
        prismaMock.estoque.updateMany,
      ).toHaveBeenCalledWith({
        where: {
          estoque_id: 1,
          estoque_data_saida: null,
        },

        data: {
          estoque_status: 1,
        },
      });
    });

    it('deve tornar uma bolsa indisponivel', async () => {
      const bolsa = {
        ...bolsaMock,
        estoque_status: 0,
      };

      prismaMock.estoque.updateMany.mockResolvedValue({
        count: 1,
      });

      prismaMock.estoque.findUniqueOrThrow.mockResolvedValue(
        bolsa,
      );

      expect(
        await service.atualizarStatusEstoque(1, {
          estoque_status: 0,
        }),
      ).toEqual(bolsa);

      expect(
        prismaMock.estoque.updateMany,
      ).toHaveBeenCalledWith({
        where: {
          estoque_id: 1,
        },

        data: {
          estoque_status: 0,
        },
      });
    });

    it('deve impedir a reativacao de uma bolsa que ja saiu', async () => {
      prismaMock.estoque.updateMany.mockResolvedValue({
        count: 0,
      });

      prismaMock.estoque.findUnique.mockResolvedValue(
        bolsaIndisponivelMock,
      );

      await expect(
        service.atualizarStatusEstoque(1, {
          estoque_status: 1,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve rejeitar a atualizacao de bolsa inexistente', async () => {
      prismaMock.estoque.updateMany.mockResolvedValue({
        count: 0,
      });

      prismaMock.estoque.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.atualizarStatusEstoque(999, {
          estoque_status: 1,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // 6. Excluir bolsa

  describe('excluirBolsaEstoque', () => {
    it('deve excluir uma bolsa sem movimentacoes', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        { estoque_id: 1 },
      ]);

      prismaMock.transacaoItem.count.mockResolvedValue(
        0,
      );

      prismaMock.estoque.delete.mockResolvedValue(
        bolsaMock,
      );

      const resultado =
        await service.excluirBolsaEstoque(1);

      expect(resultado.estoque).toEqual(bolsaMock);

      expect(
        prismaMock.estoque.delete,
      ).toHaveBeenCalledWith({
        where: {
          estoque_id: 1,
        },
      });
    });

    it('deve impedir a exclusao de bolsa com movimentacoes', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        { estoque_id: 1 },
      ]);

      prismaMock.transacaoItem.count.mockResolvedValue(
        2,
      );

      await expect(
        service.excluirBolsaEstoque(1),
      ).rejects.toThrow(ConflictException);

      expect(
        prismaMock.estoque.delete,
      ).not.toHaveBeenCalled();
    });

    it('deve rejeitar a exclusao de bolsa inexistente', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);

      await expect(
        service.excluirBolsaEstoque(999),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.estoque.delete,
      ).not.toHaveBeenCalled();
    });
  });

  // 7. Consultar historico

  describe('consultarHistoricoEstoque', () => {
    it('deve retornar a bolsa e suas movimentacoes', async () => {
      prismaMock.estoque.findUnique.mockResolvedValue(
        bolsaMock,
      );

      prismaMock.transacaoItem.findMany.mockResolvedValue([
        itemMock,
      ]);

      expect(
        await service.consultarHistoricoEstoque(1),
      ).toEqual({
        estoque: bolsaMock,
        movimentacoes: [itemMock],
      });

      expect(
        prismaMock.transacaoItem.findMany,
      ).toHaveBeenCalledWith({
        where: {
          estoque_id: 1,
        },

        include: {
          transacao: true,
        },

        orderBy: {
          transacao_item_id: 'asc',
        },
      });
    });

    it('deve rejeitar o historico de bolsa inexistente', async () => {
      prismaMock.estoque.findUnique.mockResolvedValue(
        null,
      );

      await expect(
        service.consultarHistoricoEstoque(999),
      ).rejects.toThrow(NotFoundException);

      expect(
        prismaMock.transacaoItem.findMany,
      ).not.toHaveBeenCalled();
    });
  });
});
