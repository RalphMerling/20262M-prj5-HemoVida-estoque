
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export class RegistrarSaidaEstoqueDto {
  @IsInt()
  @Min(1)
  estoque_id!: number;

  @IsInt()
  @Min(1)
  transacao_id!: number;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'O destino nao pode conter apenas espacos',
  })
  @MaxLength(45)
  destino!: string;
}
