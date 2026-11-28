
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export class AdicionarItemTransacaoDto {
  @IsInt()
  @Min(1)
  estoque_id!: number;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'O destino nao pode conter apenas espacos',
  })
  @MaxLength(45)
  destino!: string;
}
