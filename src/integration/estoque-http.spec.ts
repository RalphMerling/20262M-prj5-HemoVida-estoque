
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';

import { AuthModule } from '../auth/auth.module';
import { EstoqueModule } from '../estoque/estoque.module';
import { EstoqueService } from '../estoque/estoque.service';
import { Perfil } from '../auth/tipos/usuario-autenticado';

describe('MS2 Estoque - Integracao HTTP', () => {
  let app: INestApplication | undefined;
  let baseUrl: string;

  const JWT_SECRET_TESTE =
    'chave-ficticia-exclusiva-para-testes-ms2-estoque';

  const jwtService = new JwtService({
    secret: JWT_SECRET_TESTE,
  });

  const estoqueServiceMock = {
    consultarEstoque: jest.fn().mockResolvedValue([]),

    buscarEstoquePorId: jest.fn().mockResolvedValue({
      estoque_id: 1,
      bolsa_id: 10,
      estoque_status: 1,
    }),

    registrarEntradaEstoque: jest.fn().mockResolvedValue({
      estoque_id: 1,
      bolsa_id: 10,
      estoque_status: 1,
    }),

    registrarSaidaEstoque: jest.fn(),
    atualizarStatusEstoque: jest.fn(),

    excluirBolsaEstoque: jest.fn().mockResolvedValue({
      estoque_id: 1,
    }),

    consultarHistoricoEstoque: jest.fn(),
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
        EstoqueModule,
      ],
    })
      .overrideProvider(EstoqueService)
      .useValue(estoqueServiceMock)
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

    // Porta temporaria, sem conflito com a porta 7503
    await app.listen(0, '127.0.0.1');

    baseUrl = await app.getUrl();
  }, 30000);

  afterAll(async () => {
    await app?.close();
  });

  describe('Autenticacao JWT', () => {
    it('deve retornar 401 sem token', async () => {
      const resposta = await requisicao(
        'GET',
        '/estoque',
      );

      expect(resposta.status).toBe(401);
      expect(
        estoqueServiceMock.consultarEstoque,
      ).not.toHaveBeenCalled();
    });

    it('deve retornar 401 com token invalido', async () => {
      const resposta = await requisicao(
        'GET',
        '/estoque',
        'token-invalido',
      );

      expect(resposta.status).toBe(401);
    });

    it('deve retornar 401 com token expirado', async () => {
      const token = gerarToken('ADMIN', -60);

      const resposta = await requisicao(
        'GET',
        '/estoque',
        token,
      );

      expect(resposta.status).toBe(401);
    });

    it('deve retornar 401 com assinatura incorreta', async () => {
      const token = gerarToken(
        'ADMIN',
        3600,
        'outra-chave-ficticia-para-testes',
      );

      const resposta = await requisicao(
        'GET',
        '/estoque',
        token,
      );

      expect(resposta.status).toBe(401);
    });
  });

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
          '/estoque',
          gerarToken(perfil),
        );

        expect(resposta.status).toBe(403);

        expect(
          estoqueServiceMock.consultarEstoque,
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
          '/estoque',
          gerarToken(perfil),
        );

        expect(resposta.status).toBe(200);
        expect(resposta.body).toEqual([]);

        expect(
          estoqueServiceMock.consultarEstoque,
        ).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe('Validacao dos DTOs', () => {
    it.each([
      {},
      { bolsa_id: 0 },
      { bolsa_id: 10, campo_extra: true },
    ])(
      'deve retornar 400 para entrada invalida: %j',
      async (dados) => {
        const resposta = await requisicao(
          'POST',
          '/estoque/entrada',
          gerarToken('GESTOR_ESTOQUE'),
          dados,
        );

        expect(resposta.status).toBe(400);

        expect(
          estoqueServiceMock.registrarEntradaEstoque,
        ).not.toHaveBeenCalled();
      },
    );

    it('deve retornar 201 para entrada valida', async () => {
      const dados = {
        bolsa_id: 10,
      };

      const resposta = await requisicao(
        'POST',
        '/estoque/entrada',
        gerarToken('GESTOR_ESTOQUE'),
        dados,
      );

      expect(resposta.status).toBe(201);

      expect(
        estoqueServiceMock.registrarEntradaEstoque,
      ).toHaveBeenCalledWith(dados);

      expect(resposta.body).toEqual({
        estoque_id: 1,
        bolsa_id: 10,
        estoque_status: 1,
      });
    });

    it('deve retornar 400 para ID invalido', async () => {
      const resposta = await requisicao(
        'GET',
        '/estoque/abc',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(400);

      expect(
        estoqueServiceMock.buscarEstoquePorId,
      ).not.toHaveBeenCalled();
    });
  });

  describe('Exclusao de registros', () => {
    it('deve impedir exclusao por GESTOR_ESTOQUE', async () => {
      const resposta = await requisicao(
        'DELETE',
        '/estoque/1',
        gerarToken('GESTOR_ESTOQUE'),
      );

      expect(resposta.status).toBe(403);

      expect(
        estoqueServiceMock.excluirBolsaEstoque,
      ).not.toHaveBeenCalled();
    });

    it('deve permitir exclusao por ADMIN', async () => {
      const resposta = await requisicao(
        'DELETE',
        '/estoque/1',
        gerarToken('ADMIN'),
      );

      expect(resposta.status).toBe(200);

      expect(
        estoqueServiceMock.excluirBolsaEstoque,
      ).toHaveBeenCalledWith(1);
    });
  });
});
