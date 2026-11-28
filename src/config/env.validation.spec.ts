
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

  // 1. Variaveis obrigatorias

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

    it.each(variaveis)(
      'deve rejeitar valor nulo em %s',
      (variavel) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            [variavel]: null,
          }),
        ).toThrow(variavel);
      },
    );
  });

  // 2. DATABASE_URL

  describe('DATABASE_URL', () => {
    it.each([
      '',
      'postgresql://localhost/banco',
      'localhost:3306',
      'mysql://',
      'mysql://usuario:senha@',
      'mysql://usuario:senha@localhost',
      'mysql://usuario:senha@localhost/',
      'mysql://localhost:3306/banco',
      'mysql://usuario:senha@localhost:99999/banco',
      'mysql://usuario:senha@localhost/banco#fragmento',
      'mysql://usuario:senha@local host/banco',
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

    it.each([
      'mysql://usuario:senha@localhost:3306/banco',
      'mysql://usuario:senha@127.0.0.1:3306/banco',
      'mysql://usuario:senha@servidor/banco',
      'mysql://usuario:senha@localhost/banco?connection_limit=5',
      'mysql://usuario:senha%40teste@localhost/banco',
    ])(
      'deve aceitar DATABASE_URL valida: %s',
      (DATABASE_URL) => {
        const resultado = validateEnv({
          ...ambienteValido,
          DATABASE_URL,
        });

        expect(resultado.DATABASE_URL).toBe(
          DATABASE_URL,
        );
      },
    );

    it('deve rejeitar DATABASE_URL numerica', () => {
      expect(() =>
        validateEnv({
          ...ambienteValido,
          DATABASE_URL: 123456,
        }),
      ).toThrow('DATABASE_URL');
    });
  });

  // 3. JWT_SECRET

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

    it.each([
      'a'.repeat(32) + ' ',
      ' ' + 'a'.repeat(32),
      'a'.repeat(16) + ' ' + 'b'.repeat(16),
      ' '.repeat(40),
      'a'.repeat(32) + '\n',
      'a'.repeat(32) + '\t',
      '"' + 'a'.repeat(32) + '"',
      "'" + 'a'.repeat(32) + "'",
    ])(
      'deve rejeitar JWT_SECRET com espacos ou aspas',
      (JWT_SECRET) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            JWT_SECRET,
          }),
        ).toThrow('JWT_SECRET');
      },
    );

    it('deve rejeitar JWT_SECRET numerico', () => {
      expect(() =>
        validateEnv({
          ...ambienteValido,
          JWT_SECRET: 123456789,
        }),
      ).toThrow('JWT_SECRET');
    });
  });

  // 4. JWT_EXPIRES_IN

  describe('JWT_EXPIRES_IN', () => {
    it.each([
      '1000ms',
      '1500ms',
      '1s',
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
      '0ms',
      '0s',
      '0m',
      '0h',
      '0d',
      '1ms',
      '500ms',
      '999ms',
      '1h ',
      ' 1h',
      '1h\n',
      '999999999999999999999d',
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

    it('deve rejeitar expiracao numerica', () => {
      expect(() =>
        validateEnv({
          ...ambienteValido,
          JWT_EXPIRES_IN: 3600,
        }),
      ).toThrow('JWT_EXPIRES_IN');
    });
  });

  // 5. PORT

  describe('PORT', () => {
    it.each([
      '0',
      '-1',
      '65536',
      'abc',
      '7503.5',
      '',
      ' 7503',
      '7503 ',
      '7503\n',
      '7.503e3',
      '0x1D4F',
      '+7503',
      'Infinity',
    ])(
      'deve rejeitar porta invalida: %s',
      (PORT) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            PORT,
          }),
        ).toThrow('PORT');
      },
    );

    it.each(['1', '65535'])(
      'deve aceitar porta no limite permitido: %s',
      (PORT) => {
        const resultado = validateEnv({
          ...ambienteValido,
          PORT,
        });

        expect(resultado.PORT).toBe(
          Number(PORT),
        );
      },
    );

    it('deve aceitar uma porta numerica valida', () => {
      const resultado = validateEnv({
        ...ambienteValido,
        PORT: 7503,
      });

      expect(resultado.PORT).toBe(7503);
    });

    it.each([
      true,
      false,
      [],
      {},
      NaN,
      Infinity,
      7503.5,
    ])(
      'deve rejeitar tipos ou valores de porta invalidos',
      (PORT) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            PORT,
          }),
        ).toThrow('PORT');
      },
    );
  });

  // 6. MS4_BASE_URL

  describe('MS4_BASE_URL', () => {
    it.each([
      'http://localhost:7505',
      'http://10.136.38.50:7505',
      'https://usuarios.exemplo.com',
      'https://usuarios.exemplo.com/api',
      'http://localhost:7505/',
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
      'http://',
      'https://usuario:senha@servidor.com',
      'http://localhost:99999',
      'http://local host:7505',
      'http://localhost:7505?token=ficticio',
      'http://localhost:7505#fragmento',
      ' http://localhost:7505',
      'http://localhost:7505 ',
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

    it('deve rejeitar MS4_BASE_URL numerica', () => {
      expect(() =>
        validateEnv({
          ...ambienteValido,
          MS4_BASE_URL: 7505,
        }),
      ).toThrow('MS4_BASE_URL');
    });
  });

  // 7. SERVICE_KEY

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

    it.each([
      'a'.repeat(32) + ' ',
      ' ' + 'a'.repeat(32),
      'a'.repeat(16) + ' ' + 'b'.repeat(16),
      ' '.repeat(40),
      'a'.repeat(32) + '\n',
      'a'.repeat(32) + '\t',
      '"' + 'a'.repeat(32) + '"',
      "'" + 'a'.repeat(32) + "'",
    ])(
      'deve rejeitar SERVICE_KEY com espacos ou aspas',
      (SERVICE_KEY) => {
        expect(() =>
          validateEnv({
            ...ambienteValido,
            SERVICE_KEY,
          }),
        ).toThrow('SERVICE_KEY');
      },
    );

    it('deve rejeitar SERVICE_KEY numerica', () => {
      expect(() =>
        validateEnv({
          ...ambienteValido,
          SERVICE_KEY: 123456789,
        }),
      ).toThrow('SERVICE_KEY');
    });
  });

  // 8. Tratamento de erros e seguranca

  describe('Seguranca da validacao', () => {
    it('deve informar multiplas variaveis invalidas', () => {
      expect(() =>
        validateEnv({
          ...ambienteValido,
          JWT_SECRET: '',
          SERVICE_KEY: '',
        }),
      ).toThrow(/JWT_SECRET[\s\S]*SERVICE_KEY/);
    });

    it('nao deve expor DATABASE_URL na mensagem de erro', () => {
      const urlFicticia =
        'postgresql://usuario:senha-ficticia@servidor/banco';

      expect(() =>
        validateEnv({
          ...ambienteValido,
          DATABASE_URL: urlFicticia,
        }),
      ).toThrow('DATABASE_URL');

      expect(() =>
        validateEnv({
          ...ambienteValido,
          DATABASE_URL: urlFicticia,
        }),
      ).not.toThrow('senha-ficticia');
    });

    it('nao deve expor JWT_SECRET na mensagem de erro', () => {
      const segredoFicticio =
        'jwt-ficticio-invalido';

      expect(() =>
        validateEnv({
          ...ambienteValido,
          JWT_SECRET: segredoFicticio,
        }),
      ).toThrow('JWT_SECRET');

      expect(() =>
        validateEnv({
          ...ambienteValido,
          JWT_SECRET: segredoFicticio,
        }),
      ).not.toThrow(segredoFicticio);
    });

    it('nao deve expor SERVICE_KEY na mensagem de erro', () => {
      const chaveFicticia =
        'service-ficticia-invalida';

      expect(() =>
        validateEnv({
          ...ambienteValido,
          SERVICE_KEY: chaveFicticia,
        }),
      ).toThrow('SERVICE_KEY');

      expect(() =>
        validateEnv({
          ...ambienteValido,
          SERVICE_KEY: chaveFicticia,
        }),
      ).not.toThrow(chaveFicticia);
    });

    it('nao deve expor credenciais da URL do MS4', () => {
      expect(() =>
        validateEnv({
          ...ambienteValido,
          MS4_BASE_URL:
            'https://usuario:senha-ficticia@servidor.com',
        }),
      ).toThrow('MS4_BASE_URL');

      expect(() =>
        validateEnv({
          ...ambienteValido,
          MS4_BASE_URL:
            'https://usuario:senha-ficticia@servidor.com',
        }),
      ).not.toThrow('senha-ficticia');
    });

    it('deve preservar variaveis adicionais do ambiente', () => {
      const resultado = validateEnv({
        ...ambienteValido,
        NODE_ENV: 'production',
      });

      expect(resultado).toHaveProperty(
        'NODE_ENV',
        'production',
      );
    });
  });
});
