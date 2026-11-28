
import { EstoqueController } from './estoque.controller';
import type { EstoqueService } from './estoque.service';

describe('EstoqueController', () => {
  let controller: EstoqueController;

  const estoqueServiceMock = {
    consultarEstoque: jest.fn(),
    buscarEstoquePorId: jest.fn(),
    registrarEntradaEstoque: jest.fn(),
    registrarSaidaEstoque: jest.fn(),
    atualizarStatusEstoque: jest.fn(),
    excluirBolsaEstoque: jest.fn(),
    consultarHistoricoEstoque: jest.fn(),
  };

  const bolsaMock = {
    estoque_id: 1,
    bolsa_id: 100,
    estoque_status: 1,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    controller = new EstoqueController(
      estoqueServiceMock as unknown as EstoqueService,
    );
  });

  it('deve criar o controller', () => {
    expect(controller).toBeDefined();
  });

  it('deve consultar o estoque', async () => {
    estoqueServiceMock.consultarEstoque.mockResolvedValue([
      bolsaMock,
    ]);

    expect(
      await controller.consultarEstoque(),
    ).toEqual([bolsaMock]);

    expect(
      estoqueServiceMock.consultarEstoque,
    ).toHaveBeenCalledTimes(1);
  });

  it('deve buscar uma bolsa pelo ID', async () => {
    estoqueServiceMock.buscarEstoquePorId.mockResolvedValue(
      bolsaMock,
    );

    expect(
      await controller.buscarEstoquePorId(1),
    ).toEqual(bolsaMock);

    expect(
      estoqueServiceMock.buscarEstoquePorId,
    ).toHaveBeenCalledWith(1);
  });

  it('deve registrar a entrada de uma bolsa', async () => {
    const dto = {
      bolsa_id: 100,
    };

    estoqueServiceMock.registrarEntradaEstoque.mockResolvedValue(
      bolsaMock,
    );

    expect(
      await controller.registrarEntradaEstoque(dto),
    ).toEqual(bolsaMock);

    expect(
      estoqueServiceMock.registrarEntradaEstoque,
    ).toHaveBeenCalledWith(dto);
  });

  it('deve registrar a saida de uma bolsa', async () => {
    const dto = {
      estoque_id: 1,
      transacao_id: 10,
      destino: 'Hospital',
    };

    const resultado = {
      mensagem: 'Saida registrada com sucesso',
    };

    estoqueServiceMock.registrarSaidaEstoque.mockResolvedValue(
      resultado,
    );

    expect(
      await controller.registrarSaidaEstoque(dto),
    ).toEqual(resultado);

    expect(
      estoqueServiceMock.registrarSaidaEstoque,
    ).toHaveBeenCalledWith(dto);
  });

  it('deve atualizar o status da bolsa', async () => {
    const dto = {
      estoque_status: 0,
    };

    const resultado = {
      ...bolsaMock,
      estoque_status: 0,
    };

    estoqueServiceMock.atualizarStatusEstoque.mockResolvedValue(
      resultado,
    );

    expect(
      await controller.atualizarStatusEstoque(1, dto),
    ).toEqual(resultado);

    expect(
      estoqueServiceMock.atualizarStatusEstoque,
    ).toHaveBeenCalledWith(1, dto);
  });

  it('deve excluir uma bolsa', async () => {
    const resultado = {
      mensagem: 'Bolsa excluida com sucesso',
    };

    estoqueServiceMock.excluirBolsaEstoque.mockResolvedValue(
      resultado,
    );

    expect(
      await controller.excluirBolsaEstoque(1),
    ).toEqual(resultado);

    expect(
      estoqueServiceMock.excluirBolsaEstoque,
    ).toHaveBeenCalledWith(1);
  });

  it('deve consultar o historico da bolsa', async () => {
    const resultado = {
      estoque: bolsaMock,
      movimentacoes: [],
    };

    estoqueServiceMock.consultarHistoricoEstoque.mockResolvedValue(
      resultado,
    );

    expect(
      await controller.consultarHistoricoEstoque(1),
    ).toEqual(resultado);

    expect(
      estoqueServiceMock.consultarHistoricoEstoque,
    ).toHaveBeenCalledWith(1);
  });
});
