
import { plainToInstance } from 'class-transformer';

import {
  IsInt,
  IsString,
  IsNotEmpty,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsString()
  @IsNotEmpty({
    message: 'DATABASE_URL e obrigatoria',
  })
  DATABASE_URL!: string;

  @IsString()
  @MinLength(32, {
    message: 'JWT_SECRET deve ter no minimo 32 caracteres',
  })
  @Matches(/^[^\s'"]+$(?![\s\S])/, {
    message: 'JWT_SECRET nao pode conter espacos ou aspas',
  })
  JWT_SECRET!: string;

  @IsString()
  @IsNotEmpty({
    message: 'JWT_EXPIRES_IN e obrigatoria',
  })
  JWT_EXPIRES_IN!: string;

  @IsInt({
    message: 'PORT deve ser um numero inteiro',
  })
  @Min(1, {
    message: 'PORT deve ser maior ou igual a 1',
  })
  @Max(65535, {
    message: 'PORT deve ser menor ou igual a 65535',
  })
  PORT!: number;

  @IsString()
  @IsNotEmpty({
    message: 'MS4_BASE_URL e obrigatoria',
  })
  MS4_BASE_URL!: string;

  @IsString()
  @IsNotEmpty({
    message: 'SERVICE_KEY e obrigatoria',
  })
  @MinLength(32, {
    message: 'SERVICE_KEY deve ter no minimo 32 caracteres',
  })
  @Matches(/^[^\s'"]+$(?![\s\S])/, {
    message: 'SERVICE_KEY nao pode conter espacos ou aspas',
  })
  SERVICE_KEY!: string;
}

// Validar a estrutura da URL de conexao MySQL.
function databaseUrlValida(valor: unknown): boolean {
  if (
    typeof valor !== 'string' ||
    !valor.startsWith('mysql://') ||
    /\s/.test(valor)
  ) {
    return false;
  }

  try {
    const url = new URL(valor);

    return (
      url.protocol === 'mysql:' &&
      url.hostname.length > 0 &&
      url.username.length > 0 &&
      url.pathname.length > 1 &&
      url.hash === ''
    );
  } catch {
    return false;
  }
}

// Validar o tempo de expiracao do JWT.
function expiracaoJwtValida(valor: unknown): boolean {
  if (
    typeof valor !== 'string' ||
    /\s/.test(valor)
  ) {
    return false;
  }

  const correspondencia = valor.match(
    /^(\d+)(ms|s|m|h|d)$/,
  );

  if (!correspondencia) {
    return false;
  }

  const quantidade = Number(correspondencia[1]);
  const unidade = correspondencia[2];

  const multiplicadores: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  const duracao =
    quantidade * multiplicadores[unidade];

  return (
    Number.isSafeInteger(duracao) &&
    duracao >= 1000
  );
}

// Validar o endereco do MS4 Usuarios.
function ms4UrlValida(valor: unknown): boolean {
  if (
    typeof valor !== 'string' ||
    /\s/.test(valor) ||
    !/^https?:\/\//.test(valor)
  ) {
    return false;
  }

  try {
    const url = new URL(valor);

    return (
      ['http:', 'https:'].includes(url.protocol) &&
      url.hostname.length > 0 &&
      url.username === '' &&
      url.password === '' &&
      url.search === '' &&
      url.hash === ''
    );
  } catch {
    return false;
  }
}

// Converter somente valores de porta validos.
function converterPorta(valor: unknown): unknown {
  if (
    typeof valor === 'string' &&
    /^\d+$/.test(valor) &&
    !/\s/.test(valor)
  ) {
    return Number(valor);
  }

  return valor;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validado = plainToInstance(
    EnvironmentVariables,
    {
      ...config,
      PORT: converterPorta(config.PORT),
    },
    {
      enableImplicitConversion: false,
    },
  );

  const erros = validateSync(validado, {
    skipMissingProperties: false,

    // Nao incluir valores ou objetos de configuracao
    // nos objetos de erro da validacao.
    validationError: {
      target: false,
      value: false,
    },

    dismissDefaultMessages: true,
  });

  const detalhes = erros.map((erro) => {
    const mensagens = Object.values(
      erro.constraints ?? {},
    ).filter(Boolean);

    return mensagens.length > 0
      ? `${erro.property}: ${mensagens.join('; ')}`
      : `${erro.property}: valor invalido`;
  });

  if (!databaseUrlValida(validado.DATABASE_URL)) {
    detalhes.push(
      'DATABASE_URL deve ser uma URL MySQL valida, com usuario, servidor e banco',
    );
  }

  if (!expiracaoJwtValida(validado.JWT_EXPIRES_IN)) {
    detalhes.push(
      'JWT_EXPIRES_IN deve possuir duracao valida de pelo menos 1 segundo',
    );
  }

  if (!ms4UrlValida(validado.MS4_BASE_URL)) {
    detalhes.push(
      'MS4_BASE_URL deve ser uma URL HTTP ou HTTPS valida, sem credenciais, parametros ou fragmentos',
    );
  }

  if (detalhes.length > 0) {
    throw new Error(
      `Configuracao invalida. Revise as variaveis de ambiente:\n - ${detalhes.join('\n - ')}\n`,
    );
  }

  return validado;
}
