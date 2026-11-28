
import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import { Request } from 'express';

import { UsuarioAutenticado } from '../tipos/usuario-autenticado';

/**
 * Disponibiliza o usuario autenticado
 * diretamente no controller.
 */
export const UsuarioAtual = createParamDecorator(
  (
    _dados: unknown,
    contexto: ExecutionContext,
  ): UsuarioAutenticado => {
    const requisicao = contexto
      .switchToHttp()
      .getRequest<Request & {
        user?: UsuarioAutenticado;
      }>();

    if (!requisicao.user) {
      throw new UnauthorizedException(
        'Usuario nao autenticado',
      );
    }

    return requisicao.user;
  },
);
