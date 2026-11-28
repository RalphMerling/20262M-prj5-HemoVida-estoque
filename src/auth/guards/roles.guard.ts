
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import { Request } from 'express';

import { CHAVE_ROLES } from '../decorators/roles.decorator';

import {
  Perfil,
  UsuarioAutenticado,
} from '../tipos/usuario-autenticado';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
  ) {}

  canActivate(contexto: ExecutionContext): boolean {
    const rolesExigidas =
      this.reflector.getAllAndOverride<Perfil[]>(
        CHAVE_ROLES,
        [
          contexto.getHandler(),
          contexto.getClass(),
        ],
      );

    if (!rolesExigidas?.length) return true;

    const requisicao = contexto
      .switchToHttp()
      .getRequest<Request & {
        user?: UsuarioAutenticado;
      }>();

    const usuario = requisicao.user;

    if (
      !usuario ||
      !rolesExigidas.includes(usuario.role)
    ) {
      throw new ForbiddenException(
        `Esta operacao exige um dos perfis: ${rolesExigidas.join(', ')}`,
      );
    }

    return true;
  }
}
