
// import {
//   Injectable,
//   UnauthorizedException,
// } from '@nestjs/common';

// import { JwtService } from '@nestjs/jwt';

// export interface JwtPayload {
//   sub: number;
//   email: string;
//   role: string;
//   iat?: number;
//   exp?: number;
// }

// @Injectable()
// export class AuthService {
//   constructor(
//     private readonly jwtService: JwtService,
//   ) {}

//   async validarToken(token: string): Promise<JwtPayload> {
//     try {
//       const payload = await this.jwtService.verifyAsync<JwtPayload>(
//         token,
//         {
//           algorithms: ['HS256'],
//         },
//       );

//       if (
//         !payload ||
//         typeof payload.sub !== 'number' ||
//         typeof payload.email !== 'string' ||
//         typeof payload.role !== 'string'
//       ) {
//         throw new UnauthorizedException(
//           'Token com dados invalidos',
//         );
//       }

//       return payload;
//     } catch {
//       throw new UnauthorizedException(
//         'Token invalido ou expirado',
//       );
//     }
//   }
// }


import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

import {
  PERFIS,
  UsuarioAutenticado,
} from './tipos/usuario-autenticado';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
  ) {}

  async validarToken(
    token: string,
  ): Promise<UsuarioAutenticado> {
    try {
      const payload =
        await this.jwtService.verifyAsync<UsuarioAutenticado>(
          token,
          {
            algorithms: ['HS256'],
          },
        );

      if (
        !payload ||
        !Number.isSafeInteger(payload.sub) ||
        payload.sub <= 0 ||
        !PERFIS.includes(payload.role) ||
        !Number.isSafeInteger(payload.exp) ||
        (
          payload.hospitalId !== undefined &&
          (
            !Number.isSafeInteger(payload.hospitalId) ||
            payload.hospitalId <= 0
          )
        )
      ) {
        throw new UnauthorizedException(
          'Token com dados invalidos',
        );
      }

      return payload;
    } catch {
      throw new UnauthorizedException(
        'Token invalido ou expirado',
      );
    }
  }
}
