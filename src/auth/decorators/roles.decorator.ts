
import { SetMetadata } from '@nestjs/common';

import { Perfil } from '../tipos/usuario-autenticado';

export const CHAVE_ROLES = 'rolesExigidas';

/**
 * Exige que o usuario autenticado tenha
 * um dos perfis oficiais informados.
 */
export const Roles = (...roles: Perfil[]) =>
  SetMetadata(CHAVE_ROLES, roles);
