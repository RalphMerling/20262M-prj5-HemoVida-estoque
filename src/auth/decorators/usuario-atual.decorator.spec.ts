
import 'reflect-metadata';

import {
  UnauthorizedException,
} from '@nestjs/common';

import type {
  ExecutionContext,
} from '@nestjs/common';

import {
  ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants';

import {
  UsuarioAtual,
} from './usuario-atual.decorator';

import type {
  UsuarioAutenticado,
} from '../tipos/usuario-autenticado';

describe('UsuarioAtual', () => {
  type Factory = (
    dados: unknown,
    contexto: ExecutionContext,
  ) => UsuarioAutenticado;

  function obterFactory(): Factory {
    class ControllerTeste {
      metodo() {
        return undefined;
      }
    }

    UsuarioAtual()(
      ControllerTeste.prototype,
      'metodo',
      0,
    );

    const metadados = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      ControllerTeste,
      'metodo',
    ) as Record<
      string,
      { factory: Factory }
    >;

    return Object.values(metadados)[0].factory;
  }

  function criarContexto(
    usuario?: UsuarioAutenticado,
  ): ExecutionContext {
    return {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({
          user: usuario,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('deve disponibilizar o usuario autenticado', () => {
    const usuario: UsuarioAutenticado = {
      sub: 1,
      role: 'GESTOR_ESTOQUE',
      exp: 2000000000,
    };

    const factory = obterFactory();

    expect(
      factory(
        undefined,
        criarContexto(usuario),
      ),
    ).toEqual(usuario);
  });

  it('deve disponibilizar hospitalId quando existente', () => {
    const usuario: UsuarioAutenticado = {
      sub: 2,
      role: 'GESTOR_DEMANDA',
      hospitalId: 10,
      exp: 2000000000,
    };

    const factory = obterFactory();

    const resultado = factory(
      undefined,
      criarContexto(usuario),
    );

    expect(resultado.hospitalId).toBe(10);
  });

  it('deve rejeitar requisicao sem usuario autenticado', () => {
    const factory = obterFactory();

    expect(() =>
      factory(
        undefined,
        criarContexto(),
      ),
    ).toThrow(UnauthorizedException);
  });

  it('deve retornar a mensagem correta quando nao houver usuario', () => {
    const factory = obterFactory();

    expect(() =>
      factory(
        undefined,
        criarContexto(),
      ),
    ).toThrow('Usuario nao autenticado');
  });
});
