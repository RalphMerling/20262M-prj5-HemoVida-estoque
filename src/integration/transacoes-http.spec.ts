
import {
  INestApplication,
  ValidationPipe,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';

import { AuthModule } from '../auth/auth.module';
import { TransacoesModule } from '../transacoes/transacoes.module';
import { TransacoesService } from '../transacoes/transacoes.service';
import { EstoqueService } from '../estoque/estoque.service';
import { Perfil } from '../auth/tipos/usuario-autenticado';

describe('MS2 Estoque - Integracao HTTP de Transacoes', () => {
  let app: INestApplication | undefined;
  let baseUrl: string;

  const JWT_SECRET_TESTE =
    'chave-ficticia-exclusiva-para-testes-ms2-transacoes';

  const jwtService = new JwtService({
    secret: JWT_SECRET_TESTE,
  });

  const transacao = {
    transacao_id: 1,
    transacao_tipo: 'SAIDA_DESCARTE',
    solicitacao_id: null,
    transacao_status: 1,
  };

  const item = {
    transacao_item_id: 1,
    transacao_id: 1,
    estoque_id: 10,
    bolsa_id: 20,
    transacao_item_destino: 'Descarte',
    transacao_item_status: 1,
  };

  const transacoesServiceMock = {
    consultarTransacao: jest.fn(),
    buscarTransacaoPorId: jest.fn(),
    criarTransacao: jest.fn(),
    cancelarTransacao: jest.fn(),
    adicionarItemTransacao: jest.fn(),
    removerItemTransacao: jest.fn(),
    consultarItensTransacao: jest.fn(),
  };

  function gerarToken(
    role: Perfil,
    expiracao = 3600,
    secret = JWT_SECRET_TESTE,
  ): string {
    return jwtService.sign(
      {
        sub: 1,
        role,
      },
      {
        secret,
        algorithm: 'HS256',
        expiresIn: expiracao,
      },
    );
  }

  async function requisicao(
    metodo: string,
    rota: string,
    token?: string,
    dados?: unknown,
  ) {
    const headers: Record<string, string> = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (dados !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const resposta = await fetch(`${baseUrl}${rota}`, {
      method: metodo,
      headers,
      body:
        dados !== undefined
          ? JSON.stringify(dados)
          : undefined,
      signal: AbortSignal.timeout(5000),
    });

    const texto = await resposta.text();

    const corpo: unknown = texto
      ? JSON.parse(texto)
      : undefined;

    return {
      status: resposta.status,
      body: corpo,
    };
  }

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          skipProcessEnv: true,
          load: [
            () => ({
              JWT_SECRET: JWT_SECRET_TESTE,
            }),
          ],
        }),

        AuthModule,
        TransacoesModule,
      ],
    })
      .overrideProvider(TransacoesService)
      .useValue(transacoesServiceMock)
      .overrideProvider(EstoqueService)
      .useValue({})
      .compile();

    app = modulo.createNestApplication({
      logger: false,
    });

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.listen(0, '127.0.0.1');

    baseUrl = await app.getUrl();
  }, 30000);

  beforeEach(() => {
    jest.resetAllMocks();

    transacoesServiceMock.consultarTransacao
      .mockResolvedValue([transacao]);

    transacoesServiceMock.buscarTransacaoPorId
      .mockResolvedValue(transacao);

    transacoesServiceMock.criarTransacao
      .mockResolvedValue(transacao);

    transacoesServiceMock.cancelarTransacao
      .mockResolvedValue({
        ...transacao,
        transacao_tipo: 'CANCELADA',
        transacao_status: 0,
      });

    transacoesServiceMock.adicionarItemTransacao
      .mockResolvedValue(item);

    transacoesServiceMock.removerItemTransacao
      .mockResolvedValue({
        ...item,
        transacao_item_status: 0,
      });

    transacoesServiceMock.consultarItensTransacao
      .mockResolvedValue([item]);
  });

  afterAll(async () => {
    await app?.close();
  });

  // ==========================================
  // AUTENTICACAO JWT
  // ==========================================

  describe('Autenticacao JWT', () => {
    it('deve retornar 401 sem token', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes',
      );

      expect(resposta.status).toBe(401);

      expect(
        transacoesServiceMock.consultarTransacao,
      ).not.toHaveBeenCalled();
    });

    it('deve retornar 401 com token invalido', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes',
        'token-invalido',
      );

      expect(resposta.status).toBe(401);
    });

    it('deve retornar 401 com token expirado', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes',
        gerarToken('ADMIN', -60),
      );

      expect(resposta.status).toBe(401);
    });

    it('deve retornar 401 com assinatura incorreta', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes',
        gerarToken(
          'ADMIN',
          3600,
          'outra-chave-ficticia',
        ),
      );

      expect(resposta.status).toBe(401);
    });
  });

  // ==========================================
  // AUTORIZACAO RBAC
  // ==========================================

  describe('Autorizacao RBAC', () => {
    it.each<Perfil>([
      'DOADOR',
      'RECEPCAO',
      'ENFERMAGEM',
      'GESTOR_DEMANDA',
    ])(
      'deve retornar 403 para o perfil %s',
      async (perfil) => {
        const resposta = await requisicao(
          'GET',
          '/transacoes',
          gerarToken(perfil),
        );

        expect(resposta.status).toBe(403);

        expect(
          transacoesServiceMock.consultarTransacao,
        ).not.toHaveBeenCalled();
      },
    );

    it.each<Perfil>([
      'ADMIN',
      'GESTOR_ESTOQUE',
    ])(
      'deve permitir consulta para o perfil %s',
      async (perfil) => {
        const resposta = await requisicao(
          'GET',
          '/transacoes',
          gerarToken(perfil),
        );

        expect(resposta.status).toBe(200);
        expect(resposta.body).toEqual([transacao]);

        expect(
          transacoesServiceMock.consultarTransacao,
        ).toHaveBeenCalledTimes(1);
      },
    );

    it('deve impedir criacao por DOADOR', async () => {
      const resposta = await requisicao(
        'POST',
        '/transacoes',
        gerarToken('DOADOR'),
        {
          transacao_id: 1,
        },
      );

      expect(resposta.status).toBe(403);

      expect(
        transacoesServiceMock.criarTransacao,
      ).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // CONSULTA DE TRANSACOES
  // ==========================================

  describe('Consulta de transacoes', () => {
    it('deve buscar transacao pelo ID', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes/1',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual(transacao);

      expect(
        transacoesServiceMock.buscarTransacaoPorId,
      ).toHaveBeenCalledWith(1);
    });

    it('deve retornar 400 para ID invalido', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes/abc',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(400);

      expect(
        transacoesServiceMock.buscarTransacaoPorId,
      ).not.toHaveBeenCalled();
    });

    it('deve retornar 404 quando a transacao nao existir', async () => {
      transacoesServiceMock.buscarTransacaoPorId
        .mockRejectedValueOnce(
          new NotFoundException(
            'Transacao nao encontrada',
          ),
        );

      const resposta = await requisicao(
        'GET',
        '/transacoes/999',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(404);
    });
  });

  // ==========================================
  // CRIACAO DE TRANSACOES
  // ==========================================

  describe('Criacao de transacoes', () => {
    it.each([
      {},
      { transacao_id: 0 },
      { transacao_id: -1 },
      { transacao_id: 1.5 },
      { transacao_id: 'abc' },
      {
        transacao_id: 1,
        transacao_tipo: 123,
      },
      {
        transacao_id: 1,
        transacao_tipo: 'A'.repeat(46),
      },
      {
        transacao_id: 1,
        solicitacao_id: 0,
      },
      {
        transacao_id: 1,
        solicitacao_id: 1.5,
      },
      {
        transacao_id: 1,
        campo_extra: true,
      },
    ])(
      'deve retornar 400 para transacao invalida: %j',
      async (dados) => {
        const resposta = await requisicao(
          'POST',
          '/transacoes',
          gerarToken('GESTOR_ESTOQUE'),
          dados,
        );

        expect(resposta.status).toBe(400);

        expect(
          transacoesServiceMock.criarTransacao,
        ).not.toHaveBeenCalled();
      },
    );

    it('deve criar transacao com os dados obrigatorios', async () => {
      const dados = {
        transacao_id: 1,
      };

      const resposta = await requisicao(
        'POST',
        '/transacoes',
        gerarToken('GESTOR_ESTOQUE'),
        dados,
      );

      expect(resposta.status).toBe(201);

      expect(
        transacoesServiceMock.criarTransacao,
      ).toHaveBeenCalledWith(dados);
    });

    it('deve criar transacao com os dados opcionais', async () => {
      const dados = {
        transacao_id: 1,
        transacao_tipo: 'SAIDA_HOSPITAL',
        solicitacao_id: 10,
      };

      const resposta = await requisicao(
        'POST',
        '/transacoes',
        gerarToken('ADMIN'),
        dados,
      );

      expect(resposta.status).toBe(201);

      expect(
        transacoesServiceMock.criarTransacao,
      ).toHaveBeenCalledWith(dados);
    });

    it('deve retornar 409 quando houver conflito', async () => {
      transacoesServiceMock.criarTransacao
        .mockRejectedValueOnce(
          new ConflictException(
            'Transacao ja existente',
          ),
        );

      const resposta = await requisicao(
        'POST',
        '/transacoes',
        gerarToken('ADMIN'),
        {
          transacao_id: 1,
        },
      );

      expect(resposta.status).toBe(409);
    });
  });

  // ==========================================
  // CANCELAMENTO DE TRANSACOES
  // ==========================================

  describe('Cancelamento de transacoes', () => {
    it('deve cancelar transacao autorizada', async () => {
      const resposta = await requisicao(
        'PUT',
        '/transacoes/1/cancelar',
        gerarToken('GESTOR_ESTOQUE'),
      );

      expect(resposta.status).toBe(200);

      expect(
        transacoesServiceMock.cancelarTransacao,
      ).toHaveBeenCalledWith(1);

      expect(resposta.body).toMatchObject({
        transacao_status: 0,
        transacao_tipo: 'CANCELADA',
      });
    });

    it('deve retornar 400 para ID invalido', async () => {
      const resposta = await requisicao(
        'PUT',
        '/transacoes/abc/cancelar',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(400);

      expect(
        transacoesServiceMock.cancelarTransacao,
      ).not.toHaveBeenCalled();
    });

    it('deve retornar 409 quando o service impedir o cancelamento', async () => {
      transacoesServiceMock.cancelarTransacao
        .mockRejectedValueOnce(
          new ConflictException(
            'Transacao nao pode ser cancelada',
          ),
        );

      const resposta = await requisicao(
        'PUT',
        '/transacoes/1/cancelar',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(409);
    });
  });

  // ==========================================
  // ADICAO DE ITENS
  // ==========================================

  describe('Adicao de itens', () => {
    it.each([
      {},
      { estoque_id: 0, destino: 'Descarte' },
      { estoque_id: -1, destino: 'Descarte' },
      { estoque_id: 1.5, destino: 'Descarte' },
      { estoque_id: 10 },
      { estoque_id: 10, destino: '' },
      { estoque_id: 10, destino: '   ' },
      { estoque_id: 10, destino: 123 },
      {
        estoque_id: 10,
        destino: 'A'.repeat(46),
      },
      {
        estoque_id: 10,
        destino: 'Descarte',
        campo_extra: true,
      },
    ])(
      'deve retornar 400 para item invalido: %j',
      async (dados) => {
        const resposta = await requisicao(
          'POST',
          '/transacoes/1/itens',
          gerarToken('GESTOR_ESTOQUE'),
          dados,
        );

        expect(resposta.status).toBe(400);

        expect(
          transacoesServiceMock.adicionarItemTransacao,
        ).not.toHaveBeenCalled();
      },
    );

    it('deve adicionar um item valido', async () => {
      const dados = {
        estoque_id: 10,
        destino: 'Descarte',
      };

      const resposta = await requisicao(
        'POST',
        '/transacoes/1/itens',
        gerarToken('GESTOR_ESTOQUE'),
        dados,
      );

      expect(resposta.status).toBe(201);
      expect(resposta.body).toEqual(item);

      expect(
        transacoesServiceMock.adicionarItemTransacao,
      ).toHaveBeenCalledWith(1, dados);
    });

    it('deve retornar 400 para ID da transacao invalido', async () => {
      const resposta = await requisicao(
        'POST',
        '/transacoes/abc/itens',
        gerarToken('ADMIN'),
        {
          estoque_id: 10,
          destino: 'Descarte',
        },
      );

      expect(resposta.status).toBe(400);

      expect(
        transacoesServiceMock.adicionarItemTransacao,
      ).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // REMOCAO DE ITENS
  // ==========================================

  describe('Remocao de itens', () => {
    it('deve remover logicamente um item', async () => {
      const resposta = await requisicao(
        'DELETE',
        '/transacoes/1/itens/1',
        gerarToken('GESTOR_ESTOQUE'),
      );

      expect(resposta.status).toBe(200);

      expect(
        transacoesServiceMock.removerItemTransacao,
      ).toHaveBeenCalledWith(1, 1);

      expect(resposta.body).toMatchObject({
        transacao_item_status: 0,
      });
    });

    it('deve retornar 400 para ID da transacao invalido', async () => {
      const resposta = await requisicao(
        'DELETE',
        '/transacoes/abc/itens/1',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(400);

      expect(
        transacoesServiceMock.removerItemTransacao,
      ).not.toHaveBeenCalled();
    });

    it('deve retornar 400 para ID do item invalido', async () => {
      const resposta = await requisicao(
        'DELETE',
        '/transacoes/1/itens/abc',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(400);

      expect(
        transacoesServiceMock.removerItemTransacao,
      ).not.toHaveBeenCalled();
    });

    it('deve retornar 404 quando o item nao existir', async () => {
      transacoesServiceMock.removerItemTransacao
        .mockRejectedValueOnce(
          new NotFoundException(
            'Item nao encontrado',
          ),
        );

      const resposta = await requisicao(
        'DELETE',
        '/transacoes/1/itens/999',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(404);
    });
  });

  // ==========================================
  // CONSULTA DE ITENS
  // ==========================================

  describe('Consulta de itens', () => {
    it('deve consultar os itens da transacao', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes/1/itens',
        gerarToken('GESTOR_ESTOQUE'),
      );

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual([item]);

      expect(
        transacoesServiceMock.consultarItensTransacao,
      ).toHaveBeenCalledWith(1);
    });

    it('deve retornar 400 para ID invalido', async () => {
      const resposta = await requisicao(
        'GET',
        '/transacoes/abc/itens',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(400);

      expect(
        transacoesServiceMock.consultarItensTransacao,
      ).not.toHaveBeenCalled();
    });

    it('deve retornar lista vazia quando nao houver itens', async () => {
      transacoesServiceMock.consultarItensTransacao
        .mockResolvedValueOnce([]);

      const resposta = await requisicao(
        'GET',
        '/transacoes/1/itens',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(200);
      expect(resposta.body).toEqual([]);
    });
  });
});
