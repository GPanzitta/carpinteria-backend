import { IsString, IsNotEmpty, MaxLength, IsEnum, IsBoolean, IsOptional } from 'class-validator';
import { WalletType } from '../entities/wallet.entity';

export class CreateWalletDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsEnum(WalletType)
  @IsNotEmpty()
  type: WalletType;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
