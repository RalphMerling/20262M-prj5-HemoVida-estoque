// import { SetMetadata } from '@nestjs/common';

// export const CHAVE_ROLES = 'rolesExigidas';

// /** Exige que o usuario autenticado tenha uma das roles listadas. */
// export const Roles = (...roles: string[]) => SetMetadata(CHAVE_ROLES, roles);


import { SetMetadata } from '@nestjs/common';

import { Perfil } from '../tipos/usuario-autenticado';

export const CHAVE_ROLES = 'rolesExigidas';

/**
 * Exige que o usuario autenticado tenha
 * um dos perfis oficiais informados.
 */
export const Roles = (...roles: Perfil[]) =>
  SetMetadata(CHAVE_ROLES, roles);
