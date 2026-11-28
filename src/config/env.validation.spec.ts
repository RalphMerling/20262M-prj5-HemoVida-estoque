
import 'reflect-metadata';

import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const ambienteValido = {
    DATABASE_URL:
      'mysql://usuario:senha@localhost:3306/hemovida_teste',

    JWT_SECRET:
      'chave-ficticia-jwt-para-testes-unitarios',

    JWT_EXPIRES_IN: '1d',

    PORT: '7503',

    MS4_BASE_URL: 'http://localhost:7505',

    SERVICE_KEY:
      'chave-ficticia-service-para-testes-unitarios',
  };

  it('deve aceitar uma configuracao valida', () => {
    const resultado = validateEnv(ambienteValido);

    expect(resultado).toEqual({
      ...ambienteValido,
      PORT: 7503,
    });
  });

  it('deve converter PORT para numero', () => {
    const resultado = validateEnv(ambienteValido);

    expect(typeof resultado.PORT).toBe('number');
    expect(resultado.PORT).toBe(7503);
  });

  describe('Variaveis obrigatorias', () => {
    const variaveis = [
      'DATABASE_URL',
      'JWT_SECRET',
      'JWT_EXPIRES_IN',
      'PORT',
      'MS4_BASE_URL',
      'SERVICE_KEY',
    ] as const;

    it.each(variaveis)(
      'deve rejeitar ausencia de %s',
      (variavel) => {
        const config: Record<string, unknown> = {
          ...ambienteValido,
        };

        delete config[variavel];

        expect(() =>
          validateEnv(config),
        ).toThrow('Configuracao invalida');
      },
    );
  });

  describe('DATABASE_URL', () => {
    it.each([
      '',
      'postgresql://localhost/banco',
      'localhost:3306',
    ])(
      'deve rejeitar DATABASE_URL invalida: %s',
      (DATABASE_URL) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            DATABASE_URL,
          }),
        ).toThrow('DATABASE_URL');
      },
    );
  });

  describe('JWT_SECRET', () => {
    it.each([
      '',
      '123456',
      'a'.repeat(31),
    ])(
      'deve rejeitar JWT_SECRET curto',
      (JWT_SECRET) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            JWT_SECRET,
          }),
        ).toThrow('JWT_SECRET');
      },
    );

    it('deve aceitar uma chave com 32 caracteres', () => {
      const resultado = validateEnv({
        ...ambienteValido,
        JWT_SECRET: 'a'.repeat(32),
      });

      expect(resultado.JWT_SECRET).toHaveLength(32);
    });
  });

  describe('JWT_EXPIRES_IN', () => {
    it.each([
      '500ms',
      '30s',
      '15m',
      '1h',
      '7d',
    ])(
      'deve aceitar expiracao %s',
      (JWT_EXPIRES_IN) => {
        const resultado = validateEnv({
          ...ambienteValido,
          JWT_EXPIRES_IN,
        });

        expect(resultado.JWT_EXPIRES_IN).toBe(
          JWT_EXPIRES_IN,
        );
      },
    );

    it.each([
      '',
      'abc',
      '1 semana',
      '1.5h',
      '-1d',
    ])(
      'deve rejeitar expiracao invalida: %s',
      (JWT_EXPIRES_IN) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            JWT_EXPIRES_IN,
          }),
        ).toThrow('JWT_EXPIRES_IN');
      },
    );
  });

  describe('PORT', () => {
    it.each([
      '0',
      '-1',
      '65536',
      'abc',
      '7503.5',
      '',
    ])(
      'deve rejeitar porta invalida: %s',
      (PORT) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            PORT,
          }),
        ).toThrow('Configuracao invalida');
      },
    );

    it.each(['1', '65535'])(
      'deve aceitar porta no limite permitido: %s',
      (PORT) => {
        const resultado = validateEnv({
          ...ambienteValido,
          PORT,
        });

        expect(resultado.PORT).toBe(Number(PORT));
      },
    );
  });

  describe('MS4_BASE_URL', () => {
    it.each([
      'http://localhost:7505',
      'http://10.136.38.50:7505',
      'https://usuarios.exemplo.com',
    ])(
      'deve aceitar endereco valido: %s',
      (MS4_BASE_URL) => {
        const resultado = validateEnv({
          ...ambienteValido,
          MS4_BASE_URL,
        });

        expect(resultado.MS4_BASE_URL).toBe(
          MS4_BASE_URL,
        );
      },
    );

    it.each([
      '',
      'localhost:7505',
      'ftp://servidor.com',
      'endereco-invalido',
    ])(
      'deve rejeitar endereco invalido: %s',
      (MS4_BASE_URL) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            MS4_BASE_URL,
          }),
        ).toThrow('MS4_BASE_URL');
      },
    );
  });

  describe('SERVICE_KEY', () => {
    it.each([
      '',
      '123456',
      'a'.repeat(31),
    ])(
      'deve rejeitar SERVICE_KEY curta',
      (SERVICE_KEY) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            SERVICE_KEY,
          }),
        ).toThrow('SERVICE_KEY');
      },
    );

    it('deve aceitar SERVICE_KEY com 32 caracteres', () => {
      const resultado = validateEnv({
        ...ambienteValido,
        SERVICE_KEY: 'a'.repeat(32),
      });

      expect(resultado.SERVICE_KEY).toHaveLength(32);
    });
  });

  it('deve informar multiplas variaveis invalidas', () => {
    expect(() =>
      validateEnv({
        ...ambienteValido,
        JWT_SECRET: '',
        SERVICE_KEY: '',
      }),
    ).toThrow(/JWT_SECRET[\s\S]*SERVICE_KEY/);
  });
});
