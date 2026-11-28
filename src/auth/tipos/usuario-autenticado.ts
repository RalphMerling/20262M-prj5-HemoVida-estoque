// /**
//  * O que o JwtAuthGuard coloca em request.user depois de validar o token.
//  * E tambem o formato do payload assinado no login.
//  */
// export interface UsuarioAutenticado {
//   sub: number;
//   email: string;
//   role: string;
// }

// export const ROLE_ADMIN = 'admin';
// export const ROLE_USER = 'user';


/**
 * Perfis oficiais do MS4 Usuarios.
 */
export const PERFIS = [
  'ADMIN',
  'RECEPCAO',
  'ENFERMAGEM',
  'GESTOR_ESTOQUE',
  'GESTOR_DEMANDA',
  'DOADOR',
] as const;

export type Perfil = (typeof PERFIS)[number];

/**
 * Contrato do token JWT emitido pelo MS4 Usuarios.
 */
export interface UsuarioAutenticado {
  sub: number;
  role: Perfil;
  hospitalId?: number;
  iat?: number;
  exp?: number;
}

export const ROLE_ADMIN = 'ADMIN';
export const ROLE_GESTOR_ESTOQUE = 'GESTOR_ESTOQUE';
export const ROLE_GESTOR_DEMANDA = 'GESTOR_DEMANDA';
export const ROLE_RECEPCAO = 'RECEPCAO';
export const ROLE_ENFERMAGEM = 'ENFERMAGEM';
export const ROLE_DOADOR = 'DOADOR';
