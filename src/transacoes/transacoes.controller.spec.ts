
import { TransacoesController } from './transacoes.controller';

import type { TransacoesService } from './transacoes.service';

describe('TransacoesController', () => {
  let controller: TransacoesController;

  const transacoesServiceMock = {
    consultarTransacao: jest.fn(),
    buscarTransacaoPorId: jest.fn(),
    criarTransacao: jest.fn(),
    cancelarTransacao: jest.fn(),
    adicionarItemTransacao: jest.fn(),
    removerItemTransacao: jest.fn(),
    consultarItensTransacao: jest.fn(),
  };

  const transacaoMock = {
    transacao_id: 10,
    transacao_tipo: 'SAIDA_HOSPITAL',
    solicitacao_id: 20,
    transacao_status: 1,
  };

  const itemMock = {
    transacao_item_id: 1,
    transacao_id: 10,
    estoque_id: 1,
    bolsa_id: 100,
    transacao_item_status: 1,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    controller = new TransacoesController(
      transacoesServiceMock as unknown as TransacoesService,
    );
  });

  it('deve criar o controller', () => {
    expect(controller).toBeDefined();
  });

  it('deve consultar as transacoes', async () => {
    transacoesServiceMock.consultarTransacao.mockResolvedValue([
      transacaoMock,
    ]);

    expect(
      await controller.consultarTransacao(),
    ).toEqual([transacaoMock]);

    expect(
      transacoesServiceMock.consultarTransacao,
    ).toHaveBeenCalledTimes(1);
  });

  it('deve buscar uma transacao pelo ID', async () => {
    transacoesServiceMock.buscarTransacaoPorId.mockResolvedValue(
      transacaoMock,
    );

    expect(
      await controller.buscarTransacaoPorId(10),
    ).toEqual(transacaoMock);

    expect(
      transacoesServiceMock.buscarTransacaoPorId,
    ).toHaveBeenCalledWith(10);
  });

  it('deve criar uma nova transacao', async () => {
    const dto = {
      transacao_id: 10,
      transacao_tipo: 'SAIDA_HOSPITAL',
      solicitacao_id: 20,
    };

    transacoesServiceMock.criarTransacao.mockResolvedValue(
      transacaoMock,
    );

    expect(
      await controller.criarTransacao(dto),
    ).toEqual(transacaoMock);

    expect(
      transacoesServiceMock.criarTransacao,
    ).toHaveBeenCalledWith(dto);
  });

  it('deve cancelar uma transacao', async () => {
    const resultado = {
      ...transacaoMock,
      transacao_tipo: 'CANCELADA',
      transacao_status: 0,
    };

    transacoesServiceMock.cancelarTransacao.mockResolvedValue(
      resultado,
    );

    expect(
      await controller.cancelarTransacao(10),
    ).toEqual(resultado);

    expect(
      transacoesServiceMock.cancelarTransacao,
    ).toHaveBeenCalledWith(10);
  });

  it('deve adicionar um item a transacao', async () => {
    const dto = {
      estoque_id: 1,
      destino: 'Hospital',
    };

    const resultado = {
      mensagem: 'Saida registrada com sucesso',
      transacao_item: itemMock,
    };

    transacoesServiceMock.adicionarItemTransacao.mockResolvedValue(
      resultado,
    );

    expect(
      await controller.adicionarItemTransacao(10, dto),
    ).toEqual(resultado);

    expect(
      transacoesServiceMock.adicionarItemTransacao,
    ).toHaveBeenCalledWith(10, dto);
  });

  it('deve remover logicamente um item', async () => {
    const resultado = {
      mensagem: 'Item removido logicamente com sucesso',
      item: {
        ...itemMock,
        transacao_item_status: 0,
      },
    };

    transacoesServiceMock.removerItemTransacao.mockResolvedValue(
      resultado,
    );

    expect(
      await controller.removerItemTransacao(10, 1),
    ).toEqual(resultado);

    expect(
      transacoesServiceMock.removerItemTransacao,
    ).toHaveBeenCalledWith(10, 1);
  });

  it('deve consultar os itens de uma transacao', async () => {
    transacoesServiceMock.consultarItensTransacao.mockResolvedValue([
      itemMock,
    ]);

    expect(
      await controller.consultarItensTransacao(10),
    ).toEqual([itemMock]);

    expect(
      transacoesServiceMock.consultarItensTransacao,
    ).toHaveBeenCalledWith(10);
  });
});
