
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AuthService } from './auth.service';
import { PERFIS } from './tipos/usuario-autenticado';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;

  const SECRET_TESTE =
    'chave-ficticia-exclusiva-para-testes-unitarios';

  const payloadValido = {
    sub: 1,
    role: 'GESTOR_ESTOQUE',
  };

  beforeEach(() => {
    jwtService = new JwtService({
      secret: SECRET_TESTE,
    });

    service = new AuthService(jwtService);
  });

  function gerarToken(
    payload: Record<string, unknown>,
  ): string {
    return jwtService.sign(payload, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
  }

  it('deve criar o servico', () => {
    expect(service).toBeDefined();
  });

  it('deve validar um token com assinatura correta', async () => {
    const token = gerarToken(payloadValido);

    const resultado =
      await service.validarToken(token);

    expect(resultado).toMatchObject(payloadValido);

    expect(resultado.exp).toEqual(
      expect.any(Number),
    );
  });

  it.each(PERFIS)(
    'deve reconhecer o perfil %s',
    async (role) => {
      const token = gerarToken({
        sub: 1,
        role,
      });

      const resultado =
        await service.validarToken(token);

      expect(resultado.role).toBe(role);
    },
  );

  it('deve aceitar hospitalId valido', async () => {
    const token = gerarToken({
      ...payloadValido,
      hospitalId: 10,
    });

    const resultado =
      await service.validarToken(token);

    expect(resultado.hospitalId).toBe(10);
  });

  it('deve rejeitar um token malformado', async () => {
    await expect(
      service.validarToken('token-invalido'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('deve rejeitar um token expirado', async () => {
    const token = jwtService.sign(payloadValido, {
      algorithm: 'HS256',
      expiresIn: -60,
    });

    await expect(
      service.validarToken(token),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('deve rejeitar uma assinatura incorreta', async () => {
    const outroJwt = new JwtService({
      secret: 'outra-chave-ficticia-de-testes',
    });

    const token = outroJwt.sign(payloadValido, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });

    await expect(
      service.validarToken(token),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('deve rejeitar algoritmo diferente de HS256', async () => {
    const token = jwtService.sign(payloadValido, {
      algorithm: 'HS512',
      expiresIn: '1h',
    });

    await expect(
      service.validarToken(token),
    ).rejects.toThrow(UnauthorizedException);
  });

  it.each([
    0,
    -1,
    1.5,
    '1',
    null,
    undefined,
    Number.MAX_SAFE_INTEGER + 1,
  ])(
    'deve rejeitar sub invalido: %s',
    async (sub) => {
      const token = gerarToken({
        ...payloadValido,
        sub,
      });

      await expect(
        service.validarToken(token),
      ).rejects.toThrow(UnauthorizedException);
    },
  );

  it.each([
    'admin',
    'operador',
    'DESCONHECIDO',
    '',
    null,
    undefined,
  ])(
    'deve rejeitar perfil invalido: %s',
    async (role) => {
      const token = gerarToken({
        ...payloadValido,
        role,
      });

      await expect(
        service.validarToken(token),
      ).rejects.toThrow(UnauthorizedException);
    },
  );

  it.each([
    0,
    -1,
    1.5,
    '10',
    null,
    Number.MAX_SAFE_INTEGER + 1,
  ])(
    'deve rejeitar hospitalId invalido: %s',
    async (hospitalId) => {
      const token = gerarToken({
        ...payloadValido,
        hospitalId,
      });

      await expect(
        service.validarToken(token),
      ).rejects.toThrow(UnauthorizedException);
    },
  );

  it('deve rejeitar um token sem expiracao', async () => {
    const token = jwtService.sign(payloadValido, {
      algorithm: 'HS256',
    });

    await expect(
      service.validarToken(token),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('deve rejeitar expiracao fracionaria', async () => {
    const token = jwtService.sign({
      ...payloadValido,
      exp: Math.floor(Date.now() / 1000) + 3600.5,
    });

    await expect(
      service.validarToken(token),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('deve rejeitar um payload ausente', async () => {
    const spy = jest.spyOn(
      jwtService,
      'verifyAsync',
    ).mockResolvedValue(
      null as unknown as object,
    );

    try {
      await expect(
        service.validarToken('token-teste'),
      ).rejects.toThrow(UnauthorizedException);
    } finally {
      spy.mockRestore();
    }
  });
});
