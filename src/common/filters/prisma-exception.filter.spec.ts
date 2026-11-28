
import {
  HttpStatus,
  Logger,
} from '@nestjs/common';

import type {
  ArgumentsHost,
} from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client';

import {
  PrismaExceptionFilter,
} from './prisma-exception.filter';

describe('PrismaExceptionFilter', () => {
  let filter: PrismaExceptionFilter;

  const respostaMock = {
    status: jest.fn(),
    json: jest.fn(),
  };

  const hostMock = {
    switchToHttp: jest.fn().mockReturnValue({
      getResponse: jest.fn().mockReturnValue(
        respostaMock,
      ),
    }),
  } as unknown as ArgumentsHost;

  function criarErro(
    code: string,
    mensagem = 'Erro interno do banco',
  ) {
    return new Prisma.PrismaClientKnownRequestError(
      mensagem,
      {
        code,
        clientVersion: '7.10.1',
      },
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();

    respostaMock.status.mockReturnValue(
      respostaMock,
    );

    jest.spyOn(
      Logger.prototype,
      'warn',
    ).mockImplementation(() => undefined);

    filter = new PrismaExceptionFilter();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve criar o filtro', () => {
    expect(filter).toBeDefined();
  });

  it('deve converter P2002 em HTTP 409', () => {
    filter.catch(
      criarErro('P2002'),
      hostMock,
    );

    expect(
      respostaMock.status,
    ).toHaveBeenCalledWith(HttpStatus.CONFLICT);

    expect(
      respostaMock.json,
    ).toHaveBeenCalledWith({
      statusCode: 409,
      message: 'Ja existe um registro com este valor unico',
      error: 'P2002',
    });
  });

  it('deve converter P2003 em HTTP 400', () => {
    filter.catch(
      criarErro('P2003'),
      hostMock,
    );

    expect(
      respostaMock.status,
    ).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);

    expect(
      respostaMock.json,
    ).toHaveBeenCalledWith({
      statusCode: 400,
      message:
        'Referencia invalida: o registro relacionado nao existe',
      error: 'P2003',
    });
  });

  it('deve converter P2025 em HTTP 404', () => {
    filter.catch(
      criarErro('P2025'),
      hostMock,
    );

    expect(
      respostaMock.status,
    ).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);

    expect(
      respostaMock.json,
    ).toHaveBeenCalledWith({
      statusCode: 404,
      message: 'Registro nao encontrado',
      error: 'P2025',
    });
  });

  it('deve converter outros erros em HTTP 500', () => {
    filter.catch(
      criarErro('P2024'),
      hostMock,
    );

    expect(
      respostaMock.status,
    ).toHaveBeenCalledWith(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );

    expect(
      respostaMock.json,
    ).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Erro ao acessar o banco de dados',
      error: 'P2024',
    });
  });

  it('nao deve expor detalhes internos do banco na resposta', () => {
    const erro = criarErro(
      'P2002',
      'Erro na tabela estoque, indice interno',
    );

    filter.catch(erro, hostMock);

    const resposta =
      respostaMock.json.mock.calls[0][0];

    expect(
      JSON.stringify(resposta),
    ).not.toContain('indice interno');

    expect(
      JSON.stringify(resposta),
    ).not.toContain('tabela estoque');

    expect(resposta).not.toHaveProperty('stack');
  });

  it('deve registrar o erro no log do servidor', () => {
    filter.catch(
      criarErro(
        'P2002',
        'Primeira linha\nDetalhe do erro',
      ),
      hostMock,
    );

    expect(
      Logger.prototype.warn,
    ).toHaveBeenCalledWith(
      'Prisma P2002: Detalhe do erro',
    );
  });
});
