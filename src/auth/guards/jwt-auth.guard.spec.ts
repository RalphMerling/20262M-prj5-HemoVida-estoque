
import { UnauthorizedException } from '@nestjs/common';

import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import { JwtAuthGuard } from './jwt-auth.guard';

import type { AuthService } from '../auth.service';

import {
  CHAVE_PUBLICA,
} from '../decorators/public.decorator';

import type {
  UsuarioAutenticado,
} from '../tipos/usuario-autenticado';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  const authServiceMock = {
    validarToken: jest.fn(),
  };

  const reflectorMock = {
    getAllAndOverride: jest.fn(),
  };

  const usuarioMock: UsuarioAutenticado = {
    sub: 1,
    role: 'GESTOR_ESTOQUE',
    exp: 2000000000,
  };

  const handlerMock = jest.fn();
  const classeMock = class ControllerTeste {};

  function criarContexto(authorization?: string) {
    const requisicao: {
      headers: {
        authorization?: string;
      };
      user?: UsuarioAutenticado;
    } = {
      headers: {
        authorization,
      },
    };

    const contexto = {
      getHandler: jest.fn().mockReturnValue(
        handlerMock,
      ),

      getClass: jest.fn().mockReturnValue(
        classeMock,
      ),

      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(
          requisicao,
        ),
      }),
    } as unknown as ExecutionContext;

    return {
      contexto,
      requisicao,
    };
  }

  beforeEach(() => {
    jest.resetAllMocks();

    reflectorMock.getAllAndOverride.mockReturnValue(
      false,
    );

    guard = new JwtAuthGuard(
      authServiceMock as unknown as AuthService,
      reflectorMock as unknown as Reflector,
    );
  });

  it('deve criar o guard', () => {
    expect(guard).toBeDefined();
  });

  it('deve permitir acesso a uma rota publica', async () => {
    reflectorMock.getAllAndOverride.mockReturnValue(
      true,
    );

    const { contexto } = criarContexto();

    expect(
      await guard.canActivate(contexto),
    ).toBe(true);

    expect(
      reflectorMock.getAllAndOverride,
    ).toHaveBeenCalledWith(
      CHAVE_PUBLICA,
      [handlerMock, classeMock],
    );

    expect(
      authServiceMock.validarToken,
    ).not.toHaveBeenCalled();
  });

  it('deve rejeitar uma requisicao sem token', async () => {
    const { contexto } = criarContexto();

    await expect(
      guard.canActivate(contexto),
    ).rejects.toThrow(UnauthorizedException);

    expect(
      authServiceMock.validarToken,
    ).not.toHaveBeenCalled();
  });

  it.each([
    '',
    'Bearer',
    'Bearer ',
    'Basic token123',
    'token123',
    'Bearer token123 outro',
    'Bearer token123 ',
  ])(
    'deve rejeitar cabecalho invalido: %s',
    async (authorization) => {
      const { contexto } =
        criarContexto(authorization);

      await expect(
        guard.canActivate(contexto),
      ).rejects.toThrow(UnauthorizedException);

      expect(
        authServiceMock.validarToken,
      ).not.toHaveBeenCalled();
    },
  );

  it('deve validar o token e preencher request.user', async () => {
    authServiceMock.validarToken.mockResolvedValue(
      usuarioMock,
    );

    const { contexto, requisicao } =
      criarContexto('Bearer token123');

    expect(
      await guard.canActivate(contexto),
    ).toBe(true);

    expect(
      authServiceMock.validarToken,
    ).toHaveBeenCalledWith('token123');

    expect(requisicao.user).toEqual(usuarioMock);
  });

  it('deve aceitar bearer em letras minusculas', async () => {
    authServiceMock.validarToken.mockResolvedValue(
      usuarioMock,
    );

    const { contexto } =
      criarContexto('bearer token123');

    expect(
      await guard.canActivate(contexto),
    ).toBe(true);

    expect(
      authServiceMock.validarToken,
    ).toHaveBeenCalledWith('token123');
  });

  it('deve aceitar multiplos espacos depois de Bearer', async () => {
    authServiceMock.validarToken.mockResolvedValue(
      usuarioMock,
    );

    const { contexto } =
      criarContexto('Bearer   token123');

    expect(
      await guard.canActivate(contexto),
    ).toBe(true);

    expect(
      authServiceMock.validarToken,
    ).toHaveBeenCalledWith('token123');
  });

  it('deve rejeitar um token invalidado pelo AuthService', async () => {
    authServiceMock.validarToken.mockRejectedValue(
      new UnauthorizedException('Token invalido'),
    );

    const { contexto, requisicao } =
      criarContexto('Bearer token-invalido');

    await expect(
      guard.canActivate(contexto),
    ).rejects.toThrow(UnauthorizedException);

    expect(requisicao.user).toBeUndefined();
  });
});
