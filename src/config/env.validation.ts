// import { plainToInstance } from 'class-transformer';
// import {
//   IsInt, IsNotEmpty, IsString, Matches, Max, Min, MinLength, validateSync,
// } from 'class-validator';

// class EnvironmentVariables {
//   @IsString()
//   @IsNotEmpty({ message: 'DATABASE_URL e obrigatoria' })
//   @Matches(/^mysql:\/\//, { message: 'DATABASE_URL deve comecar com mysql://' })
//   DATABASE_URL!: string;

//   @IsString()
//   @MinLength(32, { message: 'JWT_SECRET deve ter no minimo 32 caracteres' })
//   JWT_SECRET!: string;

//   @IsString()
//   @Matches(/^\d+(ms|s|m|h|d)$/, {
//     message: 'JWT_EXPIRES_IN deve ser algo como 15m, 1h ou 7d',
//   })

//   JWT_EXPIRES_IN!: string;

//   @IsInt({ message: 'PORT deve ser um numero inteiro' })
//   @Min(1)
//   @Max(65535)
//   PORT!: number;
// }

// export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
//   const validado = plainToInstance(EnvironmentVariables, config, {
//     enableImplicitConversion: true,
//   });

//   const erros = validateSync(validado, { skipMissingProperties: false });

//   if (erros.length > 0) {
//     const detalhes = erros
//       .map((erro) => Object.values(erro.constraints ?? {}).join('; '))
//       .join('\n - ');

//     throw new Error(`Configuracao invalida. Revise o seu .env:\n - ${detalhes}\n`);
//   }

//   return validado;
// }


import { plainToInstance } from 'class-transformer';

import {
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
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
  @Matches(/^mysql:\/\//, {
    message: 'DATABASE_URL deve comecar com mysql://',
  })
  DATABASE_URL!: string;

  @IsString()
  @MinLength(32, {
    message: 'JWT_SECRET deve ter no minimo 32 caracteres',
  })
  JWT_SECRET!: string;

  @IsString()
  @Matches(/^\d+(ms|s|m|h|d)$/, {
    message: 'JWT_EXPIRES_IN deve ser algo como 15m, 1h ou 7d',
  })
  JWT_EXPIRES_IN!: string;

  @IsInt({
    message: 'PORT deve ser um numero inteiro',
  })
  @Min(1)
  @Max(65535)
  PORT!: number;

  // Endereco do MS4 Usuarios
  @IsString()
  @IsNotEmpty({
    message: 'MS4_BASE_URL e obrigatoria',
  })
  @IsUrl(
    {
      protocols: ['http', 'https'],
      require_protocol: true,
      require_tld: false,
    },
    {
      message: 'MS4_BASE_URL deve ser uma URL HTTP ou HTTPS valida',
    },
  )
  MS4_BASE_URL!: string;

  // Chave de comunicacao entre microsservicos
  @IsString()
  @IsNotEmpty({
    message: 'SERVICE_KEY e obrigatoria',
  })
  @MinLength(32, {
    message: 'SERVICE_KEY deve ter no minimo 32 caracteres',
  })
  SERVICE_KEY!: string;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validado = plainToInstance(
    EnvironmentVariables,
    config,
    {
      enableImplicitConversion: true,
    },
  );

  const erros = validateSync(validado, {
    skipMissingProperties: false,
  });

  if (erros.length > 0) {
    const detalhes = erros
      .map((erro) =>
        Object.values(erro.constraints ?? {}).join('; '),
      )
      .join('\n - ');

    throw new Error(
      `Configuracao invalida. Revise as variaveis de ambiente:\n - ${detalhes}\n`,
    );
  }

  return validado;
}
