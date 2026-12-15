import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StockPerfil } from './entities/stock-perfil.entity';
import { RetazoAluminio } from './entities/retazo-aluminio.entity';

@Injectable()
export class PanolService {
  constructor(
    @InjectRepository(StockPerfil)
    private readonly stockRepo: Repository<StockPerfil>,
    @InjectRepository(RetazoAluminio)
    private readonly retazoRepo: Repository<RetazoAluminio>,
  ) {}

  listarBarras(companyId: string) {
    return this.stockRepo.find({ where: { companyId }, order: { codigoPerfil: 'ASC', colorAluminio: 'ASC' } });
  }

  listarRetazos(companyId: string, soloDisponibles = true) {
    return this.retazoRepo.find({
      where: soloDisponibles ? { companyId, disponible: true } : { companyId },
      order: { codigoPerfil: 'ASC', largoMm: 'DESC' },
    });
  }

  async ajustarBarra(companyId: string, dto: { codigoPerfil: string; colorAluminio: string; deltaBarras: number; ubicacionRack?: string }) {
    let item = await this.stockRepo.findOne({
      where: { companyId, codigoPerfil: dto.codigoPerfil, colorAluminio: dto.colorAluminio },
    });
    if (!item) {
      item = this.stockRepo.create({
        companyId,
        codigoPerfil: dto.codigoPerfil,
        colorAluminio: dto.colorAluminio,
        barrasDisponibles: 0,
        largoBarraMm: 6000,
        ubicacionRack: dto.ubicacionRack ?? 'Rack General',
      });
    }
    item.barrasDisponibles = Math.max(0, item.barrasDisponibles + dto.deltaBarras);
    if (dto.ubicacionRack) item.ubicacionRack = dto.ubicacionRack;
    return this.stockRepo.save(item);
  }

  async registrarRetazo(companyId: string, dto: { codigoPerfil: string; colorAluminio: string; largoMm: number; ubicacionRack?: string; obraOrigenId?: string }) {
    const sufijo = Math.random().toString(36).substring(2, 6).toUpperCase();
    const codigoRetazo = `RET-${dto.codigoPerfil}-${dto.largoMm}-${sufijo}`;
    const retazo = this.retazoRepo.create({
      companyId,
      codigoRetazo,
      codigoPerfil: dto.codigoPerfil,
      colorAluminio: dto.colorAluminio,
      largoMm: Math.round(dto.largoMm),
      ubicacionRack: dto.ubicacionRack ?? 'Cajón Retazos',
      obraOrigenId: dto.obraOrigenId ?? null,
      disponible: true,
    });
    return this.retazoRepo.save(retazo);
  }

  async marcarRetazosConsumidos(companyId: string, ids: string[]) {
    if (!ids.length) return;
    await this.retazoRepo
      .createQueryBuilder()
      .update(RetazoAluminio)
      .set({ disponible: false })
      .where('companyId = :companyId AND id IN (:...ids)', { companyId, ids })
      .execute();
  }
}
