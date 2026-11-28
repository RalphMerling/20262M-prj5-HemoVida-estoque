
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import { Response } from 'express';
import { Prisma } from '../../generated/prisma/client';

/**
 * Trata erros conhecidos do Prisma que escaparem
 * do tratamento realizado pelos services.
 *
 * Os logs e as respostas utilizam mensagens controladas,
 * sem expor detalhes internos do banco de dados.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(
    PrismaExceptionFilter.name,
  );

  catch(
    erro: Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ): void {
    const resposta = host
      .switchToHttp()
      .getResponse<Response>();

    const { status, mensagem } = this.traduzir(erro);

    // Registrar apenas informacoes controladas.
    this.logger.warn(
      `Prisma ${erro.code}: HTTP ${status} - ${mensagem}`,
    );

    resposta.status(status).json({
      statusCode: status,
      message: mensagem,
      error: erro.code,
    });
  }

  private traduzir(
    erro: Prisma.PrismaClientKnownRequestError,
  ): {
    status: number;
    mensagem: string;
  } {
    switch (erro.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          mensagem:
            'Ja existe um registro com este valor unico',
        };

      case 'P2003':
        return {
          status: HttpStatus.BAD_REQUEST,
          mensagem:
            'Referencia invalida: o registro relacionado nao existe',
        };

      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          mensagem: 'Registro nao encontrado',
        };

      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          mensagem: 'Erro ao acessar o banco de dados',
        };
    }
  }
}
