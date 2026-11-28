
import { ForbiddenException } from '@nestjs/common';

import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import { RolesGuard } from './roles.guard';

import {
  CHAVE_ROLES,
} from '../decorators/roles.decorator';

import {
  ROLE_ADMIN,
  ROLE_GESTOR_ESTOQUE,
  ROLE_GESTOR_DEMANDA,
  ROLE_RECEPCAO,
  ROLE_ENFERMAGEM,
  ROLE_DOADOR,
} from '../tipos/usuario-autenticado';

import type {
  Perfil,
  UsuarioAutenticado,
} from '../tipos/usuario-autenticado';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const reflectorMock = {
    getAllAndOverride: jest.fn(),
  };

  const handlerMock = jest.fn();
  const classeMock = class ControllerTeste {};

  const perfisPermitidos: Perfil[] = [
    ROLE_ADMIN,
    ROLE_GESTOR_ESTOQUE,
  ];

  const perfisBloqueados: Perfil[] = [
    ROLE_GESTOR_DEMANDA,
    ROLE_RECEPCAO,
    ROLE_ENFERMAGEM,
    ROLE_DOADOR,
  ];

  function criarContexto(role?: Perfil) {
    const usuario: UsuarioAutenticado | undefined =
      role
        ? {
            sub: 1,
            role,
          }
        : undefined;

    return {
      getHandler: jest.fn().mockReturnValue(
        handlerMock,
      ),

      getClass: jest.fn().mockReturnValue(
        classeMock,
      ),

      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({
          user: usuario,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    jest.resetAllMocks();

    reflectorMock.getAllAndOverride.mockReturnValue(
      perfisPermitidos,
    );

    guard = new RolesGuard(
      reflectorMock as unknown as Reflector,
    );
  });

  it('deve criar o guard', () => {
    expect(guard).toBeDefined();
  });

  it('deve permitir rota sem perfis definidos', () => {
    reflectorMock.getAllAndOverride.mockReturnValue(
      undefined,
    );

    expect(
      guard.canActivate(criarContexto()),
    ).toBe(true);
  });

  it('deve permitir rota com lista vazia de perfis', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([]);

    expect(
      guard.canActivate(criarContexto()),
    ).toBe(true);
  });

  it('deve consultar os metadados do handler e da classe', () => {
    guard.canActivate(
      criarContexto(ROLE_ADMIN),
    );

    expect(
      reflectorMock.getAllAndOverride,
    ).toHaveBeenCalledWith(
      CHAVE_ROLES,
      [handlerMock, classeMock],
    );
  });

  it.each<Perfil>(perfisPermitidos)(
    'deve permitir acesso ao perfil %s',
    (role) => {
      expect(
        guard.canActivate(criarContexto(role)),
      ).toBe(true);
    },
  );

  it.each<Perfil>(perfisBloqueados)(
    'deve bloquear acesso ao perfil %s',
    (role) => {
      expect(() =>
        guard.canActivate(criarContexto(role)),
      ).toThrow(ForbiddenException);
    },
  );

  it('deve rejeitar requisicao sem usuario autenticado', () => {
    expect(() =>
      guard.canActivate(criarContexto()),
    ).toThrow(ForbiddenException);
  });

  it('deve permitir ADMIN em rota exclusiva de ADMIN', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([
      ROLE_ADMIN,
    ]);

    expect(
      guard.canActivate(
        criarContexto(ROLE_ADMIN),
      ),
    ).toBe(true);
  });

  it('deve bloquear GESTOR_ESTOQUE em rota exclusiva de ADMIN', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([
      ROLE_ADMIN,
    ]);

    expect(() =>
      guard.canActivate(
        criarContexto(ROLE_GESTOR_ESTOQUE),
      ),
    ).toThrow(ForbiddenException);
  });
});
